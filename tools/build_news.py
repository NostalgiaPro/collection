#!/usr/bin/env python3
"""Build /news/ from public gaming RSS feeds and official trailers.

    python3 tools/build_news.py

Writes news/index.html, the newest five headlines in index.html, data/news.json,
and the /news/ line in sitemap.xml.
If every feed fails, the last good page is left in place.

Trailer search uses the YouTube Data API when YOUTUBE_API_KEY is set
(GitHub Actions secret: YOUTUBE_API_KEY). With no key, it uses YouTube's
public search and still requires an official channel and a title match.
"""
import datetime as dt
import json
import os
import re
import sys
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import newsfeed as nf
import sitedata as sd
import site_config as cfg

ROOT = sd.ROOT
JSON_PATH = os.path.join(ROOT, "data", "news.json")
HTML_PATH = os.path.join(ROOT, "news", "index.html")
HOME_PATH = os.path.join(ROOT, "index.html")
SITEMAP = os.path.join(ROOT, "sitemap.xml")
HOME_START = "<!-- latest headlines: written by tools/build_news.py -->"
HOME_END = "<!-- /latest headlines -->"
PHOENIX = dt.timezone(dt.timedelta(hours=-7))
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
OUTLET_COLOR = {
    "IGN": "#d23b2e",
    "GameSpot": "#e0a106",
    "Polygon": "#e23e78",
    "Eurogamer": "#8b6cff",
    "VGC": "#3db4f0",
    "Nintendo Life": "#e60012",
    "Push Square": "#4aa3ff",
    "Pure Xbox": "#3dba6a",
}


def phoenix(when):
    if when.tzinfo is None:
        when = when.replace(tzinfo=dt.timezone.utc)
    return when.astimezone(PHOENIX)


def nice_date(when):
    local = phoenix(when)
    return "%s %d, %d" % (MONTHS[local.month - 1], local.day, local.year)


def relative(when, now):
    if when.tzinfo is None:
        when = when.replace(tzinfo=dt.timezone.utc)
    hours = (now - when).total_seconds() / 3600.0
    if hours < 1:
        return "%d min ago" % max(1, int(hours * 60))
    if hours < 22:
        n = int(round(hours))
        return "1 hour ago" if n == 1 else "%d hours ago" % n
    if hours < 48:
        return "Yesterday"
    days = int(hours // 24)
    return "1 day ago" if days == 1 else "%d days ago" % days


def load_previous():
    if not os.path.exists(JSON_PATH):
        return None
    with open(JSON_PATH, encoding="utf-8") as f:
        return json.load(f)


def fetch_stories():
    stories = []
    errors = []
    for feed in nf.FEEDS:
        try:
            raw = nf.fetch(feed["url"])
            got = nf.parse_feed(raw, feed["outlet"], feed["gaming_only"])
            print("%s: %d" % (feed["outlet"], len(got)))
            stories.extend(got)
        except Exception as ex:
            errors.append("%s: %s" % (feed["outlet"], ex.__class__.__name__))
            print("feed failed: %s (%s)" % (feed["outlet"], ex.__class__.__name__))
    return stories, errors


def find_trailers(cards):
    key = nf.api_key()
    if key:
        print("trailer search: YouTube Data API")
    else:
        print("trailer search: public YouTube search (no %s set)" % nf.API_ENV)
    cache = {}

    def search(query):
        if query in cache:
            return cache[query]
        time.sleep(0.2)
        videos = nf.youtube_search(query, key or None)
        cache[query] = videos
        return videos

    matched = 0
    for card in cards:
        game, video = nf.match_trailer(card["headline"], search)
        card["game"] = game
        if video:
            matched += 1
            card["trailer"] = {
                "id": video["id"],
                "title": video["title"],
                "channel": video["channel"],
                "url": "https://www.youtube.com/watch?v=" + video["id"],
            }
            print("trailer  %s  |  %s  |  %s" % (video["channel"], game, card["headline"][:80]))
        else:
            card["trailer"] = None
            if game:
                print("no match %s  |  %s" % (game, card["headline"][:80]))
    print("trailers matched: %d / %d" % (matched, len(cards)))
    return matched


def serializable(cards, now):
    out = []
    for card in cards:
        out.append({
            "headline": card["headline"],
            "url": card["url"],
            "outlet": card["outlet"],
            "published": nf.isoformat(card["published"]),
            "excerpt": card["excerpt"],
            "also": card["also"],
            "shelf": card["shelf"],
            "game": card.get("game"),
            "trailer": card.get("trailer"),
        })
    return {
        "generated": nf.isoformat(now),
        "source": "Public RSS from IGN, GameSpot, Polygon, Eurogamer, VGC, Nintendo Life, Push Square, and Pure Xbox.",
        "stories": out,
    }


def signature(data):
    return json.dumps(data.get("stories") or [], sort_keys=True, ensure_ascii=False)


def write_json(data):
    os.makedirs(os.path.dirname(JSON_PATH), exist_ok=True)
    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def story_html(story, eager):
    color = OUTLET_COLOR.get(story["outlet"], "#A81622")
    when = story["published"]
    if isinstance(when, str):
        when = nf.parse_date(when)
    now = dt.datetime.now(dt.timezone.utc)
    trailer = story.get("trailer")
    cls = "story has-trailer" if trailer else "story"
    parts = ['<article class="%s" style="--o:%s">' % (cls, color)]
    parts.append('<div class="story-top">')
    parts.append('<p class="meta"><span class="outlet">%s</span> <time datetime="%s">%s · %s</time></p>' % (
        sd.esc(story["outlet"]), sd.esc(nf.isoformat(when)),
        sd.esc(relative(when, now)), sd.esc(nice_date(when))))
    parts.append('<h2><a href="%s" rel="noopener noreferrer">%s</a></h2>' % (
        sd.esc(story["url"]), sd.esc(story["headline"])))
    if story.get("excerpt"):
        parts.append('<p class="excerpt">%s</p>' % sd.esc(story["excerpt"]))
    if story.get("shelf"):
        links = []
        for game in story["shelf"]:
            links.append('<a href="%s">On my shelf: %s (%s)</a>' % (
                sd.esc(game["href"]), sd.esc(game["title"]), sd.esc(game["system"])))
        parts.append('<p class="shelf">%s</p>' % "".join(links))
    parts.append('<p class="actions"><a class="read" href="%s" rel="noopener noreferrer">Read at %s</a>' % (
        sd.esc(story["url"]), sd.esc(story["outlet"])))
    if story.get("also"):
        also = ", ".join('<a href="%s" rel="noopener noreferrer">%s</a>' % (sd.esc(a["url"]), sd.esc(a["outlet"])) for a in story["also"])
        parts.append('<span class="also">Also: %s</span>' % also)
    parts.append("</p></div>")
    if trailer and re.fullmatch(r"[\w-]{11}", trailer.get("id") or ""):
        loading = "eager" if eager else "lazy"
        title = trailer["title"] or (story.get("game") or "Game") + " trailer"
        parts.append(
            '<div class="trailer"><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/%s" '
            'title="%s" loading="%s" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
            'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
            '<p class="watch"><a href="%s" rel="noopener noreferrer">Watch on YouTube</a> '
            '<span>· %s</span></p></div>' % (
                trailer["id"], sd.esc(title), loading, sd.esc(trailer["url"]), sd.esc(trailer["channel"]))
        )
    parts.append("</article>")
    return "\n".join(parts)


def json_ld(stories):
    items = []
    for i, story in enumerate(stories, 1):
        article = {
            "@type": "NewsArticle",
            "headline": story["headline"],
            "url": story["url"],
            "mainEntityOfPage": story["url"],
            "datePublished": story["published"] if isinstance(story["published"], str) else nf.isoformat(story["published"]),
            "publisher": {"@type": "Organization", "name": story["outlet"]},
            "isBasedOn": story["url"],
        }
        if story.get("excerpt"):
            article["description"] = story["excerpt"]
        items.append({
            "@type": "ListItem",
            "position": i,
            "url": story["url"],
            "name": story["headline"],
            "item": article,
        })
    graph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "name": "Gaming News",
                "url": cfg.SITE_URL + "/news/",
                "description": "Latest gaming headlines with links to the original articles.",
                "isPartOf": {"@type": "WebSite", "name": "The Nostalgia Pro", "url": cfg.SITE_URL + "/"},
            },
            {
                "@type": "ItemList",
                "name": "Latest gaming headlines",
                "numberOfItems": len(items),
                "itemListElement": items,
            },
        ],
    }
    blob = json.dumps(graph, ensure_ascii=False).replace("<", "\\u003c")
    return '<script type="application/ld+json">%s</script>' % blob


def render(data):
    stories = data["stories"]
    updated = nf.parse_date(data["generated"])
    desc = ("Latest gaming headlines from IGN, GameSpot, Polygon, Eurogamer, VGC, "
            "Nintendo Life, Push Square, and Pure Xbox. Short excerpts and links to the original articles.")
    title = "Gaming News | The Nostalgia Pro"
    cards = []
    eager_left = 2
    for story in stories:
        eager = bool(story.get("trailer")) and eager_left > 0
        if eager:
            eager_left -= 1
        # story_html wants a datetime for published; JSON has strings.
        row = dict(story)
        row["published"] = nf.parse_date(story["published"])
        cards.append(story_html(row, eager))
    stand = ("Breaking headlines from IGN, GameSpot, Polygon, Eurogamer, VGC, Nintendo Life, "
             "Push Square, and Pure Xbox. Updated %s, Arizona time. Each card is the headline, "
             "a short excerpt, and a link to the original story." % nice_when(updated))
    page = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- np-head -->
<link rel="icon" href="/favicon.ico?v=3" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=3">
<link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png?v=3">
<link rel="preload" href="/fonts/TitilliumWeb-400-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/Righteous-400-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<script src="/count.js" defer></script>
<!-- /np-head -->
<meta name="description" content="%s">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Nostalgia Pro">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:url" content="%s/news/">
<meta property="og:image" content="%s/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Nostalgia Pro">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@NostalgiaPro">
<meta name="twitter:title" content="%s">
<meta name="twitter:description" content="%s">
<meta name="twitter:image" content="%s/og-image.png">
<link rel="canonical" href="%s/news/">
<title>%s</title>
<link rel="stylesheet" href="/fonts/site.css">
<link rel="stylesheet" href="/retro.css">
<link rel="stylesheet" href="/themes.css">
<link rel="stylesheet" href="/eras.css">
<link rel="stylesheet" href="/type.css">
<link rel="stylesheet" href="/merch.css">
<link rel="stylesheet" href="/shop-layout.css">
<link rel="stylesheet" href="/news.css">
<link rel="preconnect" href="https://www.youtube-nocookie.com">
<script src="/theme.js"></script>
<script src="/site-chrome.js" defer></script>
%s
</head>
<body>
<script src="/eras.js"></script>
<div class="wrap news-wrap">
<header>
  <p class="wordmark"><a href="/"><img src="/images/np-script.webp" width="1800" height="748" alt="The Nostalgia Pro"></a></p>
  <p class="news-kicker">The Nostalgia Pro</p>
  <h1>Gaming News</h1>
  <p class="standfirst">%s</p>
</header>
<main>
  <ol class="news-list">
    %s
  </ol>
</main>
<footer>
  <p class="news-foot">Headlines and excerpts are from the outlets named on each card. This page does not republish their articles. Trailers play from YouTube when the story is about one game and the newest official trailer is a confident match.</p>
  <div class="elsewhere">
    <a href="/">Shelf</a>
    <a href="/news/">News</a>
    <a href="/reviews.html">Reviews</a>
    <a href="/time-machine.html">Time Machine</a>
    <a href="https://x.com/NostalgiaPro" target="_blank" rel="noopener">X</a>
    <a href="https://www.youtube.com/@TheNostalgiaPro?sub_confirmation=1" target="_blank" rel="noopener">YouTube</a>
  </div>
</footer>
</div>
<script src="/growth.js"></script>
</body>
</html>
""" % (
        sd.esc(desc), sd.esc(title), sd.esc(desc), cfg.SITE_URL, cfg.SITE_URL,
        sd.esc(title), sd.esc(desc), cfg.SITE_URL, cfg.SITE_URL, sd.esc(title),
        json_ld(stories), sd.esc(stand),
        "\n    ".join("<li>\n%s\n    </li>" % c for c in cards),
    )
    # The standfirst was escaped above, which would escape the sentence we
    # already built as plain text. sd.esc is correct for that. Good.
    return page


def short_when(when):
    """Publication time in Arizona, short enough for the homepage row."""
    local = phoenix(when)
    hour = local.hour % 12 or 12
    ampm = "AM" if local.hour < 12 else "PM"
    mon = MONTHS[local.month - 1][:3]
    return "%s %d, %d:%02d %s" % (mon, local.day, hour, local.minute, ampm)


def home_block(stories):
    """Static homepage HTML for the newest stories. No trailers, no excerpts."""
    rows = []
    for story in stories[:5]:
        when = story["published"]
        if isinstance(when, str):
            when = nf.parse_date(when)
        if not when:
            continue
        url = story.get("url") or ""
        if not (url.startswith("https://") or url.startswith("http://")):
            continue
        rows.append(
            "        <li>\n"
            "          <div class=\"hp-news-when\">\n"
            "            <span class=\"hp-news-label\">%s</span>\n"
            "            <time class=\"hp-news-date\" datetime=\"%s\">%s</time>\n"
            "          </div>\n"
            "          <p class=\"hp-news-utext\"><a href=\"%s\" rel=\"noopener noreferrer\"><b>%s</b></a></p>\n"
            "        </li>" % (
                sd.esc(story["outlet"]),
                sd.esc(nf.isoformat(when)),
                sd.esc(short_when(when)),
                sd.esc(url),
                sd.esc(story["headline"]),
            )
        )
    if not rows:
        raise SystemExit("no headlines to put on the homepage")
    return (
        "    <section class=\"hp-news\" id=\"hpHeadlines\" aria-labelledby=\"hpNewsH\">\n"
        "      <div class=\"hp-news-item\">\n"
        "        <div class=\"hp-news-head\">\n"
        "          <span class=\"hp-news-tag\">Gaming news</span>\n"
        "          <h2 class=\"hp-news-title\" id=\"hpNewsH\">Latest Headlines</h2>\n"
        "          <p class=\"hp-news-text\">The newest stories from the gaming outlets. Each headline links to the original article.</p>\n"
        "        </div>\n"
        "        <div class=\"hp-news-acts\">\n"
        "          <a class=\"hp-news-cta\" href=\"/news/\">All gaming news <span aria-hidden=\"true\">&#8599;</span></a>\n"
        "        </div>\n"
        "        <ul class=\"hp-news-updates\" aria-label=\"Latest headlines\">\n"
        + "\n".join(rows) + "\n"
        "        </ul>\n"
        "      </div>\n"
        "    </section>"
    )


def write_home(stories):
    """Replace the marked block in index.html. Returns True if the file changed."""
    with open(HOME_PATH, encoding="utf-8") as f:
        src = f.read()
    if src.count(HOME_START) != 1 or src.count(HOME_END) != 1:
        raise SystemExit("index.html must contain the latest headlines markers once each")
    block = home_block(stories)
    pattern = re.compile(re.escape(HOME_START) + r"[\s\S]*?" + re.escape(HOME_END))
    new, n = pattern.subn(HOME_START + "\n" + block + "\n    " + HOME_END, src, count=1)
    if n != 1:
        raise SystemExit("could not update the homepage headlines")
    if "youtube" in block.lower() or "<iframe" in block.lower():
        raise SystemExit("homepage headlines must not embed a trailer")
    if new == src:
        return False
    with open(HOME_PATH, "w", encoding="utf-8") as f:
        f.write(new)
    return True


def nice_when(when):
    local = phoenix(when)
    hour = local.hour % 12 or 12
    ampm = "AM" if local.hour < 12 else "PM"
    return "%s %d, %d, %d:%02d %s" % (
        MONTHS[local.month - 1], local.day, local.year, hour, local.minute, ampm)


def touch_sitemap(day):
    src = open(SITEMAP, encoding="utf-8").read()
    loc = cfg.SITE_URL + "/news/"
    if loc in src:
        src2, n = re.subn(
            r"(<loc>%s</loc>\s*<lastmod>)[^<]+(</lastmod>)" % re.escape(loc),
            r"\g<1>%s\2" % day,
            src,
            count=1,
        )
        if n != 1:
            raise SystemExit("sitemap has /news/ but the lastmod could not be updated")
        src = src2
    else:
        row = ("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n"
               "    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>\n" % (loc, day))
        marker = "  <!-- game pages"
        if marker not in src:
            raise SystemExit("sitemap is missing the game pages marker")
        src = src.replace(marker, row + marker, 1)
    if src.count("<!-- game pages") != 1 or src.count("<!-- end game pages") != 1:
        raise SystemExit("refusing to write sitemap: game-page markers changed")
    open(SITEMAP, "w", encoding="utf-8").write(src)


def main():
    now = dt.datetime.now(dt.timezone.utc)
    stories, errors = fetch_stories()
    if len(stories) < 8:
        print("not enough headlines (%d). leaving the last page in place." % len(stories))
        if errors:
            print("feed errors: " + "; ".join(errors))
        return 0 if os.path.exists(HTML_PATH) else 1
    cards = nf.cluster_stories(stories)
    cards = nf.select_cards(cards, now)
    print("stories after dedupe: %d" % len(cards))
    _systems, games = sd.load_shelf()
    for card in cards:
        nf.attach_shelf(card, games)
    shelf_n = sum(1 for c in cards if c["shelf"])
    print("shelf links: %d" % shelf_n)
    try:
        find_trailers(cards)
    except Exception:
        traceback.print_exc()
        print("trailer search failed; publishing headlines without new trailers")
        for card in cards:
            card.setdefault("trailer", None)
            card.setdefault("game", None)
    data = serializable(cards, now)
    previous = load_previous()
    changed = not previous or signature(previous) != signature(data)
    if changed:
        write_json(data)
        os.makedirs(os.path.dirname(HTML_PATH), exist_ok=True)
        with open(HTML_PATH, "w", encoding="utf-8") as f:
            f.write(render(data))
        touch_sitemap(phoenix(now).date().isoformat())
    home_changed = write_home(data["stories"])
    if not changed and not home_changed:
        print("unchanged")
        return 0
    wrote = []
    if changed:
        wrote.append(os.path.relpath(HTML_PATH, ROOT))
        wrote.append(os.path.relpath(JSON_PATH, ROOT))
    if home_changed:
        wrote.append("index.html")
    print("wrote " + ", ".join(wrote))
    return 0


if __name__ == "__main__":
    sys.exit(main())
