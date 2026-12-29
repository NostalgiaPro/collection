#!/usr/bin/env python3
"""Build Wave 2 inner pages from the live collection data.

Reads existing reviews, shelf counts, and the movie/TV/music ITEMS already
published on those pages. Does not invent reviews, scores, or collection items.
"""
import json
import os
import re
import unicodedata
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = "266"

HEAD_COMMON = """<!DOCTYPE html>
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
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#15161B">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Nostalgia Pro">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
"""

FOOT = """<footer>
  <div class="elsewhere">
    <a href="https://x.com/NostalgiaPro" target="_blank" rel="noopener">X / Twitter</a>
    <a href="https://www.youtube.com/@TheNostalgiaPro?sub_confirmation=1" target="_blank" rel="noopener">YouTube</a>
    <a href="https://nostalgiapro.substack.com/" target="_blank" rel="noopener">Substack</a>
    <a href="https://www.tiktok.com/@rc.the.nostalgia.pro" target="_blank" rel="noopener">TikTok</a>
    <a href="https://www.instagram.com/thenostalgiapro/" target="_blank" rel="me noopener">Instagram</a>
    <a href="https://club.com/nostalgiapro" target="_blank" rel="me noopener">Club</a>
    <a href="https://shop.thenostalgiapro.com/" target="_blank" rel="noopener">Merch</a>
    <a class="applink" data-np-applink hidden href="https://play.google.com/store/apps/details?id=com.thenostalgiapro.shelf" target="_blank" rel="noopener">Get the Android app</a>
    <a class="applink" data-np-applink hidden href="https://apps.apple.com/us/app/nostalgia-pro-retro-arcade/id6842320360" target="_blank" rel="noopener">Get the iOS app</a>
    <a href="/">The shelf</a>
    <a href="/reviews.html">Reviews</a>
    <a href="/consoles.html">Consoles</a>
    <a href="/stats.html">Stats</a>
    <a href="/movies.html">Movies</a>
    <a href="/tv.html">TV</a>
    <a href="/music.html">Music</a>
    <a href="/news/">News</a>
    <a href="/media.html">Partnerships</a>
  </div>
  <p>The Nostalgia Pro. <a href="/">The shelf</a> &middot; <a href="/stats.html">The numbers</a> &middot; <a href="/credits.html">Image credits</a></p>
</footer>
"""

TAIL_JS = """<script>
if ("serviceWorker" in navigator)
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(()=>{}));
</script>
<script>
(function(){
  var b = document.createElement("button");
  b.id = "totop";
  b.type = "button";
  b.setAttribute("aria-label", "Back to top");
  b.innerHTML = "&#9650;";
  b.addEventListener("click", function(){
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(b);
  function check(){ b.classList.toggle("on", window.scrollY > 600); }
  addEventListener("scroll", check, { passive: true });
  check();
})();
</script>
<script src="/growth.js"></script>
</body>
</html>
"""

BASE_STYLE = """<style>
  :root{
    --bg:#101219; --bg2:#171a23; --panel:#1d2029;
    --text:#eceae2; --dim:#8e93a2; --line:#2c3040; --hot:#ff4b3e;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    background:var(--bg);color:var(--text);
    font-family:"Titillium Web",system-ui,sans-serif;font-size:16px;line-height:1.5;
    -webkit-font-smoothing:antialiased;
  }
  body::before{
    content:"";position:fixed;inset:0;pointer-events:none;z-index:0;
    background:
      radial-gradient(circle at 50% 0%, rgba(90,110,180,.14), transparent 62%),
      repeating-linear-gradient(to bottom, rgba(255,255,255,.018) 0 1px, transparent 1px 3px);
  }
  .wrap{position:relative;z-index:1;max-width:1180px;margin:0 auto;padding:0 16px 90px}
</style>
"""

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
COLORS = {
    "NES": "#d3d0c8", "Famicom": "#d1553f", "SNES": "#8f6fd6", "Nintendo 64": "#3fa65b",
    "GameCube": "#6f68c9", "Game Boy": "#9bbc0f", "Game Boy Color": "#3fb8b0",
    "Nintendo DS": "#5aa2e0", "Nintendo 3DS": "#e0466f", "Wii": "#7fd4f5",
    "Nintendo Switch": "#f0413f", "Nintendo Switch 2": "#ff3c5f",
    "PlayStation 1": "#a9b0c4", "PlayStation 2": "#3b6fd4", "PlayStation 3": "#c9a94a",
    "PlayStation 4": "#2b8ce0", "Xbox": "#8ec63f", "Xbox 360": "#5fbf3a",
    "Xbox One": "#3aa832", "Xbox Series X/S": "#2ed15a", "Sega Genesis": "#e04a3c",
    "Sega Dreamcast": "#f2793f", "Sega Saturn": "#4a63c9", "Atari 7800+": "#e07a35", "PC": "#9aa3b5",
}
CONSOLE_SLUG = {
    "NES": "nes", "Famicom": "famicom", "SNES": "snes", "Nintendo 64": "nintendo-64",
    "GameCube": "gamecube", "Game Boy": "game-boy", "Nintendo 64 ": "nintendo-64",
    "PlayStation 1": "playstation-1", "PlayStation 2": "playstation-2",
    "PlayStation 3": "playstation-3", "Xbox": "xbox", "Xbox 360": "xbox-360",
    "Xbox One": "xbox-one", "Xbox Series X/S": "xbox-series-x-s",
    "Sega Genesis": "sega-genesis", "Sega Dreamcast": "sega-dreamcast",
    "Nintendo Switch 2": "nintendo-switch-2",
}


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def write(rel, text):
    path = os.path.join(ROOT, rel)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", rel, "(%d bytes)" % len(text.encode("utf-8")))


def nkey(title):
    s = unicodedata.normalize("NFD", title.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def slugify(title, fmt):
    s = (title + "-" + fmt).lower()
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def shot_path(slug):
    for rel in (f"images/{slug}.webp", f"images/{slug}.jpg", f"images/placeholders/{slug}.webp"):
        if os.path.exists(os.path.join(ROOT, rel)):
            return "/" + rel
    return ""


def review_href(n, title):
    files = [f for f in os.listdir(os.path.join(ROOT, "reviews")) if f.startswith(f"no-{n}-") and f.endswith(".html")]
    if files:
        return "/reviews/" + files[0]
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return f"/reviews/no-{n}-{slug}.html"


def excerpt_from_review_page(review):
    href = review_href(review["n"], review["title"]).lstrip("/")
    path = os.path.join(ROOT, href)
    if not os.path.exists(path):
        return ""
    text = read(href)
    m = re.search(r'<div class="review">([\s\S]*?)</div>', text)
    if not m:
        return ""
    title = str(review.get("title") or "")
    cleaned = []
    for p in re.findall(r"<p>([\s\S]*?)</p>", m.group(1)):
        t = re.sub(r"<[^>]+>", " ", p)
        t = re.sub(r"\s+", " ", t).strip()
        t = (t.replace("&amp;", "&").replace("&quot;", '"').replace("&#x27;", "'")
             .replace("&middot;", "·"))
        if not t:
            continue
        low = t.lower()
        if low.startswith("honest and unpopular reviews"):
            continue
        if t.lower() == title.lower() or (len(t) < 90 and title.lower() in t.lower() and not t.endswith(".")):
            continue
        if low.startswith("i'm starting a new thing") or low in {"here's the first one:"}:
            continue
        cleaned.append(t)
    blob = " ".join(cleaned).strip()
    if len(blob) > 180:
        blob = blob[:177].rsplit(" ", 1)[0] + "..."
    return blob


def excerpt_from_html(html, n):
    m = re.search(rf'id="r-{n}"[\s\S]*?<p class="(?:np-)?excerpt">([\s\S]*?)</p>', html)
    if m:
        text = re.sub(r"<[^>]+>", "", m.group(1))
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            return text
    return excerpt_from_blurbs(n)


def excerpt_from_blurbs(n):
    path = os.path.join(ROOT, "data/review-blurbs.json")
    if not os.path.exists(path):
        return ""
    data = json.load(open(path, encoding="utf-8"))
    for group in data.values():
        if not isinstance(group, dict):
            continue
        for item in group.values():
            if isinstance(item, dict) and item.get("n") == n:
                blurb = re.sub(r"\s+", " ", str(item.get("blurb") or "")).strip()
                title = str(item.get("title") or "")
                systems = item.get("systems") or []
                prefix = title + (f" ({' / '.join(systems)})" if systems else "")
                if prefix and blurb.startswith(prefix):
                    blurb = blurb[len(prefix):].strip()
                return blurb
    return ""


def fmt_score(v):
    if v is None:
        return ""
    return str(int(v)) if float(v) == int(v) else str(v)


def nice_date(d):
    y, m, dd = d.split("-")
    return f"{MONTHS[int(m) - 1]} {int(dd)}, {y}"


def page_head(title, desc, url, extra=""):
    t, d = escape(title), escape(desc)
    return (
        HEAD_COMMON
        + f'<meta name="description" content="{d}">\n'
        + '<meta property="og:type" content="website">\n'
        + '<meta property="og:site_name" content="The Nostalgia Pro">\n'
        + f'<meta property="og:title" content="{t}">\n'
        + f'<meta property="og:description" content="{d}">\n'
        + f'<meta property="og:url" content="{url}">\n'
        + '<meta property="og:image" content="https://thenostalgiapro.com/og-image.png?v=870">\n'
        + '<meta property="og:image:width" content="1200">\n'
        + '<meta property="og:image:height" content="630">\n'
        + f'<meta property="og:image:alt" content="{t}">\n'
        + '<meta name="twitter:card" content="summary_large_image">\n'
        + '<meta name="twitter:site" content="@NostalgiaPro">\n'
        + f'<meta name="twitter:title" content="{t}">\n'
        + f'<meta name="twitter:description" content="{d}">\n'
        + '<meta name="twitter:image" content="https://thenostalgiapro.com/og-image.png?v=870">\n'
        + f'<link rel="canonical" href="{url}">\n'
        + f"<title>{t}</title>\n"
        + '<link rel="stylesheet" href="/fonts/site.css">\n'
        + '<link rel="stylesheet" href="/retro.css">\n'
        + '<link rel="stylesheet" href="/themes.css">\n'
        + '<link rel="stylesheet" href="/eras.css">\n'
        + '<link rel="stylesheet" href="/growth.css">\n'
        + '<link rel="stylesheet" href="/type.css">\n'
        + f'<link rel="stylesheet" href="/css/site-header.css?v={V}">\n'
        + f'<link rel="stylesheet" href="/css/inner-pages.css?v={V}">\n'
        + f'<link rel="stylesheet" href="/css/live.css?v=261">\n'
        + '<script src="/theme.js"></script>\n'
        + BASE_STYLE
        + extra
        + '<link rel="stylesheet" href="/merch.css">\n'
        + '<link rel="stylesheet" href="/shop-layout.css">\n'
        + "</head>\n<body class=\"np-inner\">\n"
        + '<script src="/eras.js"></script>\n'
        + f'<script src="/js/site-header.js?v={V}"></script>\n'
        + '<div class="wrap">\n'
    )


def az_buttons():
    bits = ['<button type="button" data-az="all" aria-pressed="true">All</button>']
    for ch in list("ABCDEFGHIJKLMNOPQRSTUVWXYZ") + ["#"]:
        bits.append(f'<button type="button" data-az="{ch}" aria-pressed="false">{ch}</button>')
    return "\n    ".join(bits)


def build_reviews():
    revs = json.load(open(os.path.join(ROOT, "tools/data/reviews.json"), encoding="utf-8"))
    old = read("reviews.html")
    revs_sorted = sorted(revs, key=lambda r: (r["date"], r.get("time") or ""), reverse=True)
    latest = revs_sorted[0]
    scores = [r["score"] for r in revs if r["score"] is not None]
    avg = sum(scores) / len(scores)
    fives = sum(1 for v in scores if v == 5)
    tally = {}
    for r in revs:
        for s in r["systems"]:
            tally[s] = tally.get(s, 0) + 1
    order = sorted(tally, key=lambda s: (-tally[s], s))

    index = []
    cards = []
    ld_items = []
    for i, r in enumerate(revs_sorted, 1):
        href = review_href(r["n"], r["title"])
        img = (r.get("image") or {}).get("src") or ""
        img_href = "/" + img if img and os.path.exists(os.path.join(ROOT, img)) else ""
        excerpt = excerpt_from_review_page(r) or excerpt_from_html(old, r["n"]) or excerpt_from_blurbs(r["n"])
        sysl = " / ".join(r["systems"])
        color = COLORS.get(r["systems"][0], "#7b8294")
        game = ""
        for sh in r.get("shelf") or []:
            slug = sh.get("slug")
            if slug and os.path.exists(os.path.join(ROOT, "game", slug + ".html")):
                game = "/game/" + slug + ".html"
                break
        if not game and r.get("kind") == "console":
            slug = CONSOLE_SLUG.get(r["systems"][0])
            if slug:
                game = "/console/" + slug + ".html"
        when = r["date"] + (f'T{r["time"]}' if r.get("time") else "")
        score = r["score"]
        index.append({
            "n": r["n"], "title": r["title"], "systems": r["systems"],
            "score": score, "date": r["date"], "href": href, "image": img_href,
        })
        ld_items.append({
            "@type": "ListItem",
            "position": i,
            "url": "https://thenostalgiapro.com" + href,
            "name": f'{r["title"]} ({sysl}) Review - {fmt_score(score)}/5',
        })
        game_link = f'<a href="{game}">Game page</a>' if game and game.startswith("/game/") else (
            f'<a href="{game}">Console hub</a>' if game else ""
        )
        img_tag = (
            f'<img src="{img_href}" alt="{escape(r["title"])}" width="600" height="797" loading="lazy" decoding="async">'
            if img_href else f'<div class="np-ph">{escape(r["title"])}</div>'
        )
        cards.append(
            f'<article class="np-card" id="r-{r["n"]}" data-n="{r["n"]}" data-t="{when}" '
            f'data-v="{"" if score is None else score}" data-k="{escape(nkey(r["title"]))}" '
            f'data-sys="{escape("|".join(r["systems"]))}" style="--c:{color}">\n'
            f'  <a href="{href}">{img_tag}</a>\n'
            f'  <div class="np-card-body">\n'
            f'    <div class="np-meta"><span class="np-badge">No. {r["n"]}</span>'
            f'<span class="np-score">{fmt_score(score)}/5</span>'
            f'<span class="np-plat">{escape(sysl)}</span></div>\n'
            f'    <h2 class="np-title">{escape(r["title"])}</h2>\n'
            f'    <p class="np-excerpt">{escape(excerpt)}</p>\n'
            f'    <div class="np-card-actions"><a href="{href}">Read review</a>{game_link}</div>\n'
            f"  </div>\n</article>\n"
        )

    latest_href = review_href(latest["n"], latest["title"])
    latest_img = "/" + latest["image"]["src"]
    latest_excerpt = excerpt_from_review_page(latest) or excerpt_from_html(old, latest["n"]) or excerpt_from_blurbs(latest["n"])
    latest_game = ""
    for sh in latest.get("shelf") or []:
        slug = sh.get("slug")
        if slug and os.path.exists(os.path.join(ROOT, "game", slug + ".html")):
            latest_game = "/game/" + slug + ".html"
    latest_links = [f'<a href="{latest_href}">Read Review No. {latest["n"]}</a>']
    if latest.get("substack_url"):
        latest_links.append(f'<a href="{escape(latest["substack_url"])}" target="_blank" rel="noopener">Read on Substack</a>')
    if latest.get("url"):
        latest_links.append(f'<a href="{escape(latest["url"])}" target="_blank" rel="noopener">Read on X</a>')
    if latest.get("youtube_url"):
        latest_links.append('<a href="/index.html#npTheater">Watch gameplay</a>')
    if latest_game:
        latest_links.append(f'<a href="{latest_game}">Open the game page</a>')
    elif latest.get("kind") == "console":
        slug = CONSOLE_SLUG.get((latest.get("systems") or [""])[0])
        if slug:
            latest_links.append(f'<a href="/console/{slug}.html">Open the console hub</a>')

    ld = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Honest and Unpopular Reviews",
        "url": "https://thenostalgiapro.com/reviews.html",
        "numberOfItems": len(revs),
        "itemListOrder": "https://schema.org/ItemListOrderDescending",
        "itemListElement": ld_items,
    }
    desc = f"My Honest and Unpopular Reviews, all {len(revs)} of them: the score out of five, a short excerpt, and a link to the full review."
    html = page_head(
        "The Nostalgia Pro | Honest and Unpopular Reviews",
        desc,
        "https://thenostalgiapro.com/reviews.html",
        extra=f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n',
    )
    html = html.replace(
        '<link rel="stylesheet" href="/css/live.css?v=261">\n',
        '<link rel="stylesheet" href="/css/live.css?v=261">\n'
        '<link rel="stylesheet" href="/css/flagship-live.css?v=272">\n'
        '<link rel="stylesheet" href="/css/premier.css?v=275">\n',
        1,
    )
    html = html.replace(
        '<link rel="stylesheet" href="/shop-layout.css">\n',
        '<link rel="stylesheet" href="/shop-layout.css">\n'
        '<link rel="stylesheet" href="/css/standout.css?v=275">\n',
        1,
    )
    html = html.replace('<body class="np-inner">', '<body class="np-inner np-premier">', 1)
    latest_score = latest.get("score")
    latest_score_attr = "" if latest_score is None else latest_score
    html += f"""<section class="np-review-desk" aria-label="Review Desk">
  <header>
    <p class="np-kicker">The Review Desk · Issue {latest["n"]}</p>
    <h1>Honest and Unpopular Reviews</h1>
    <p class="np-standfirst">Every review I've posted, newest first. Scores are out of five. RC's score sits next to The World's live average on every review.</p>
    <div class="np-kpis">
      <div class="np-kpi"><b>{len(revs)}</b><span>Reviews</span></div>
      <div class="np-kpi"><b>{len(order)}</b><span>Systems</span></div>
      <div class="np-kpi"><b>{avg:.1f}</b><span>Average</span></div>
      <div class="np-kpi"><b>{fives}</b><span>Perfect scores</span></div>
    </div>
  </header>

  <div class="np-review-desk-grid">
    <div class="np-spot np-spot-flagship" data-n="{latest["n"]}" data-v="{latest_score_attr}">
      <a class="np-spot-frame" href="{latest_href}">
        <img class="np-spot-blur" src="{latest_img}" alt="" aria-hidden="true" width="600" height="799" decoding="async">
        <img class="np-spot-photo" src="{latest_img}" alt="{escape(latest["title"])}" width="600" height="799" decoding="async" fetchpriority="high">
      </a>
      <div class="np-spot-copy">
        <p class="np-kicker">Cover review · The Verdict</p>
        <div class="np-meta"><span class="np-badge">No. {latest["n"]}</span><span class="np-score np-score-hero">{fmt_score(latest["score"])} / 5</span><span class="np-plat">{escape(" / ".join(latest["systems"]))}</span></div>
        <h2>{escape(latest["title"])}</h2>
        <p>{escape(latest_excerpt)}</p>
        <div class="np-spot-actions">
          {"".join(latest_links)}
        </div>
      </div>
    </div>
    <section class="np-flagship" id="npRcWorldBoard" aria-labelledby="npRcWorldH"></section>
  </div>
</section>

<section class="np-flagship" id="npShowdownReviews" data-np-showdown aria-label="Nostalgia Pro Showdown"></section>

<section class="np-standout" id="npScoreBreak" aria-labelledby="npScoreH">
  <p class="np-kicker">{len(revs)} posted reviews</p>
  <h2 id="npScoreH">Score Breakdown</h2>
  <p class="np-standout-lead">Click a score bar to filter the review grid. Hall of Fame is 4.5 to 5. Hardware covers the console and controller reviews.</p>
  <div class="np-review-tabs" id="npReviewTabs" role="group" aria-label="Review tabs">
    <button type="button" data-tab="all" aria-pressed="true">All</button>
    <button type="button" data-tab="hof" aria-pressed="false">Hall of Fame 4.5-5/5</button>
    <button type="button" data-tab="low" aria-pressed="false">Lowest Rated</button>
    <button type="button" data-tab="hardware" aria-pressed="false">Hardware</button>
  </div>
  <div class="np-scoreboard" id="npScoreBoard"></div>
</section>

<div class="np-toolbar np-toolbar-compact">
  <div class="np-tool-search">
    <label for="find">Search</label>
    <input id="find" type="search" placeholder="Search reviews instantly" autocomplete="off" spellcheck="false">
  </div>
  <div>
    <label for="sysSelect">System</label>
    <select id="sysSelect">
      <option value="all">All systems</option>
    </select>
  </div>
  <div class="np-tool-score">
    <p class="np-barlabel">Score</p>
    <div class="np-pills" id="scoreChips">
      <button type="button" data-score="all" aria-pressed="true">All</button>
      <button type="button" data-score="5" aria-pressed="false">5/5</button>
      <button type="button" data-score="4.5" aria-pressed="false">4.5/5</button>
      <button type="button" data-score="4" aria-pressed="false">4/5</button>
      <button type="button" data-score="3.5" aria-pressed="false">3.5/5</button>
      <button type="button" data-score="3" aria-pressed="false">3/5</button>
      <button type="button" data-score="under3" aria-pressed="false">Under 3</button>
    </div>
  </div>
  <div>
    <label for="sortReviews">Sort</label>
    <select id="sortReviews">
      <option value="new">Newest</option>
      <option value="high">Highest Rated</option>
      <option value="az">A-Z</option>
    </select>
  </div>
</div>
<p class="np-countline" id="shownCount">{len(revs)} reviews</p>
<div class="np-grid" id="reviewGrid">
{"".join(cards)}</div>
<p class="np-empty" id="empty" hidden>Nothing reviewed on that one yet.</p>
<p class="np-note">Each card opens the full review, copied from my post. Scores are out of five.</p>
{FOOT}</div>
<script src="/js/reviews-hub.js?v={V}"></script>
<script src="/js/live-api.js?v=272"></script>
<script src="/js/live-votes.js?v=261"></script>
<script src="/js/showdown.js?v=274"></script>
<script src="/js/review-ratings.js?v=273"></script>
{TAIL_JS}"""
    write("reviews.html", html)
    index_json = json.dumps(index, ensure_ascii=False, indent=2) + "\n"
    write("data/reviews-index.json", index_json)
    write("data/reviews.json", index_json)


def build_consoles():
    desc = "The 24 consoles I own, with the photographed games in the shelf catalog for each one, how much of it is complete in box, and when each system launched. 870 photographed games across 30 systems."
    html = page_head(
        "Retro Game Consoles I Collect | The Nostalgia Pro",
        desc,
        "https://thenostalgiapro.com/consoles.html",
    )
    html = html.replace(
        'content="The Nostalgia Pro | Honest and Unpopular Reviews"',
        'content="The Nostalgia Pro: 870 photographed games in the shelf catalog"',
    )
    html += f"""<header>
  <p class="np-kicker">Owned hardware museum</p>
  <h1>The consoles</h1>
  <p class="np-standfirst">The 24 consoles I own, what I have for each one, and how much of it is complete in box. Counts come from the same <b data-count="games">870</b> photographed games across 30 systems (<a href="/data/shelf-games.json">shelf list</a>).</p>
</header>
<div class="np-legend">
  <span><i style="background:#3fbf6a"></i>Complete in box</span>
  <span><i style="background:#c9c34a"></i>Missing a piece</span>
  <span><i style="background:#6b7185"></i>Loose</span>
</div>
<div class="np-toolbar">
  <div>
    <p class="np-barlabel">Generation</p>
    <div class="np-pills" id="genChips">
      <button type="button" data-gen="all" aria-pressed="true">All</button>
      <button type="button" data-gen="8-bit" aria-pressed="false">8-Bit</button>
      <button type="button" data-gen="16-bit" aria-pressed="false">16-Bit</button>
      <button type="button" data-gen="32-64" aria-pressed="false">32/64-Bit</button>
      <button type="button" data-gen="6th" aria-pressed="false">6th Gen</button>
      <button type="button" data-gen="7th" aria-pressed="false">7th Gen</button>
      <button type="button" data-gen="modern" aria-pressed="false">Modern</button>
      <button type="button" data-gen="handheld" aria-pressed="false">Handhelds</button>
    </div>
  </div>
  <div>
    <label for="sortConsoles">Sort</label>
    <select id="sortConsoles">
      <option value="games">Most Games</option>
      <option value="tier">Tier</option>
      <option value="year">Release Year</option>
      <option value="az">A–Z</option>
    </select>
  </div>
</div>
<p class="np-countline" id="shownCount">24 consoles</p>
<div class="np-grid consoles" id="grid"><p class="np-note">Loading <b data-count="games">870</b> games across the consoles I own.</p></div>
<p class="np-empty" id="empty" hidden>No owned consoles in that generation.</p>
<p class="np-note">Launch dates are North American where there was one. Every photo is a real copy from my shelves. Game Boy, PSP, Sega Master System, Intellivision, Game &amp; Watch, and Arcade1Up copies stay on the shelf, but that hardware is not in this owned-console list.</p>
{FOOT}</div>
<script src="/js/consoles-museum.js?v={V}"></script>
{TAIL_JS}"""
    # restore OG image alt that check_counts looks for
    html = html.replace(
        'og:image:alt" content="Retro Game Consoles I Collect | The Nostalgia Pro"',
        'og:image:alt" content="The Nostalgia Pro: 870 photographed games in the shelf catalog"',
    )
    html = html.replace(
        'twitter:image:alt',
        'twitter:image:alt',
    )
    write("consoles.html", html)


def build_stats():
    html = page_head(
        "The Nostalgia Pro | The numbers",
        "The photographed shelf catalog by the numbers. Games per system, complete vs loose, generation breakdown, and review scores.",
        "https://thenostalgiapro.com/stats.html",
    )
    html = html.replace(
        'og:image:alt" content="The Nostalgia Pro | The numbers"',
        'og:image:alt" content="The Nostalgia Pro: 870 photographed games in the shelf catalog"',
    )
    html += f"""<header>
  <p class="np-kicker">Photographed shelf catalog analytics</p>
  <h1>The numbers</h1>
  <p class="np-standfirst">What the <b data-count="games">870</b> photographed games in the shelf catalog look like when you add them up. Totals update from the live shelf list.</p>
  <div class="np-kpis" id="kpis">
    <div class="np-kpi"><b data-count="games">870</b><span>Games</span></div>
    <div class="np-kpi"><b>646</b><span>Complete</span></div>
    <div class="np-kpi"><b>177</b><span>Loose</span></div>
    <div class="np-kpi"><b>24</b><span>Owned Consoles</span></div>
    <div class="np-kpi"><b>245</b><span>Movies</span></div>
    <div class="np-kpi"><b>72</b><span>Total Reviews</span></div>
  </div>
</header>

<section class="np-chart">
  <h2>Games by system</h2>
  <div id="bySys"></div>
</section>

<section class="np-chart">
  <h2>Complete vs. loose by system</h2>
  <div class="np-legend">
    <span><i style="background:#3fbf6a"></i>Complete in box</span>
    <span><i style="background:#c9c34a"></i>Missing a piece</span>
    <span><i style="background:#6b7185"></i>Loose</span>
  </div>
  <div id="byCondSys"></div>
</section>

<section class="np-chart">
  <h2>Collection by era / generation</h2>
  <div id="byEra"></div>
</section>

<section class="np-chart">
  <h2>Review score distribution</h2>
  <div id="byScore"></div>
</section>

<p class="np-note">Built from the same shelf data as the rest of the site (<a href="/data/shelf-games.json">shelf-games.json</a>), plus the movie shelf and the review index.</p>
{FOOT}</div>
<script src="/js/stats-dashboard.js?v={V}"></script>
{TAIL_JS}"""
    write("stats.html", html)


def parse_items(page):
    src = read(page)
    m = re.search(r"const ITEMS = (\[[\s\S]*?\]);", src)
    if m:
        return json.loads(m.group(1)), src
    m = re.search(r"window\.NP_MEDIA = (\{.*\});", src)
    if not m:
        raise SystemExit("no ITEMS in " + page)
    payload = json.loads(m.group(1))
    items = []
    for x in payload.get("items") or []:
        rec = {"t": x["t"], "f": x["f"], "y": x.get("y")}
        if x.get("s"):
            rec["s"] = True
        if x.get("back"):
            rec["back"] = True
        items.append(rec)
    return items, src


def media_payload(items, music=False):
    out = []
    for x in items:
        slug = slugify(x["t"], x["f"])
        rec = {"t": x["t"], "f": x["f"], "y": x.get("y"), "img": shot_path(slug)}
        if x.get("s"):
            rec["s"] = True
        if music and x.get("back"):
            back = shot_path(slug + "-back")
            if back:
                rec["back"] = back
        out.append(rec)
    return out


def build_media(page, title, heading, kicker, standfirst, kind, wiki, music=False):
    items, _src = parse_items(page)
    payload = media_payload(items, music=music)
    formats = []
    for x in items:
        if x["f"] not in formats:
            formats.append(x["f"])
    options = ['<option value="all">All formats</option>'] + [
        f'<option value="{escape(f)}">{escape(f)}</option>' for f in formats
    ]
    html = page_head(title, standfirst, f"https://thenostalgiapro.com/{page}")
    html = html.replace(
        f'og:image:alt" content="{escape(title)}"',
        'og:image:alt" content="The Nostalgia Pro: 870 photographed games in the shelf catalog"',
    )
    html += f"""<header>
  <p class="np-kicker">{kicker}</p>
  <h1>{heading}</h1>
  <p class="np-standfirst">{standfirst} <b id="mediaTotal">{len(items)}</b> {kind} on the shelf.</p>
</header>
<div class="np-toolbar">
  <div>
    <label for="q">Search</label>
    <input id="q" type="search" placeholder="Search" autocomplete="off" spellcheck="false" aria-label="Search">
  </div>
  <div>
    <label for="formatFilter">Format</label>
    <select id="formatFilter">{"".join(options)}</select>
  </div>
  <div>
    <label for="sortMedia">Sort</label>
    <select id="sortMedia">
      <option value="az">A–Z</option>
      <option value="za">Z–A</option>
      <option value="year">Year</option>
      <option value="format">Format</option>
    </select>
  </div>
  <div>
    <p class="np-barlabel">A–Z</p>
    <div class="np-pills" id="azChips">
    {az_buttons()}
    </div>
  </div>
</div>
<p class="np-countline" id="shownCount">{len(items)} {kind}</p>
<div class="np-grid" id="mediaGrid"></div>
<p class="np-empty" id="empty" hidden>Nothing matches that.</p>
<div class="np-lightbox" id="lightbox" role="dialog" aria-label="Cover">
  {"<div class='sides' hidden><button type='button' data-side='front' aria-pressed='true'>Front</button><button type='button' data-side='back' aria-pressed='false'>Back</button></div>" if music else ""}
  <img alt="" hidden>
</div>
<p class="np-note">Covers I haven't photographed yet are stand-ins (<a href="credits.html">image credits</a>).</p>
{FOOT}</div>
<script>
window.NP_MEDIA = {{kind:{json.dumps(kind)}, wiki:{json.dumps(wiki)}, items:{json.dumps(payload, ensure_ascii=False)}}};
</script>
<script src="/js/media-shelf.js?v={V}"></script>
{TAIL_JS}"""
    write(page, html)


def main():
    build_reviews()
    build_consoles()
    build_stats()
    build_media("movies.html", "The Nostalgia Pro | Movies", "Movies", "Movie shelf",
                "Every film on my shelf on VHS, DVD, Blu-ray and 4K Ultra HD.", "movies", "film")
    build_media("tv.html", "The Nostalgia Pro | TV shows", "TV shows", "TV shelf",
                "Every TV series and special I own on physical media.", "titles", "TV series")
    build_media("music.html", "The Nostalgia Pro | Music", "Music", "Music shelf",
                "The records, tapes and CDs on my shelf.", "albums", "album", music=True)


if __name__ == "__main__":
    main()
