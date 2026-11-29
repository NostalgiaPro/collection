#!/usr/bin/env python3
"""Build one page per game: /game/<slug>.html, plus sitemap.xml.

    python3 tools/build_game_pages.py

Reads everything from the site itself (the shelf, beaten and no-ending
lists in index.html, tools/data/reviews.json, lists.html) and RC's X posts in
tools/data/x_posts.json. Publisher, developer, players, co-op and region come
from tools/data/game_facts.json, and release dates missing from index.html
come from tools/data/released_fills.json (both joined in sitedata.py). Safe
to run again any time: it rewrites every page, deletes pages for games no
longer on the shelf, and rewrites the game section of sitemap.xml. Run it
after changing the shelf, ticking games beaten, adding a list, or adding
posts."""
import json, os, re, sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd
import site_config as cfg
from pagekit import wordmark, head, nav, FOOT_JS, BODY_JS, post_block, MONTHS, NAV_CSS, FOOT_CSS, elsewhere
from postmatch import Matcher

OUT = os.path.join(sd.ROOT, "game")
esc = sd.esc

# GameEye added a second shelf line for a game that was already on the shelf.
# The extra line is gone. The old url stays as a redirect to the copy we kept,
# so the builder does not delete the page.
REDIRECTS = {
    "hellraiser-revival-xbox-series-x-s": "clive-barker-s-hellraiser-revival-xbox-series-x-s",
    "super-mario-galaxy-1-2-nintendo-switch": "super-mario-galaxy-super-mario-galaxy-2-nintendo-switch",
}

COND = {"cib": "Complete in box", "cib+": "Complete in box", "loose": "Loose", "sealed": "Sealed"}

CSS = """  .crumb{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.08em;margin:30px 0 0}
  .crumb a{color:var(--dim);text-decoration:none}
  .crumb a:hover{color:var(--hot)}
  .game{display:grid;grid-template-columns:minmax(0,300px) 1fr;gap:28px;margin:18px 0 0;align-items:start}
  .photo{width:100%;border:2px solid var(--line);border-radius:2px;background:#0a0c11;display:block;cursor:zoom-in}
  .nophoto{
    aspect-ratio:3/4;border:2px dashed var(--line);border-radius:2px;display:flex;align-items:center;
    justify-content:center;font-family:"Righteous",sans-serif;font-size:10px;color:var(--dim);text-align:center;padding:14px;
  }
  .sysname{display:inline-block;font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.06em;
    color:var(--ink);background:var(--c);padding:5px 10px;border-radius:2px;margin:0 0 16px;text-decoration:none}
  .facts{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  .facts li{display:flex;gap:14px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px}
  .facts b{flex:0 0 120px;font-family:"Righteous",sans-serif;font-weight:400;font-size:10px;
    letter-spacing:.08em;color:var(--dim);padding-top:4px}
  .facts .yes{color:#3fbf6a}
  .hundo{display:inline-block;vertical-align:2px;margin-left:8px;font-style:normal;
    font-family:"Righteous",sans-serif;font-size:9px;line-height:1;letter-spacing:.03em;
    padding:3px 4px 2px;border:1px solid #f2c94c;border-radius:2px;background:#f2c94c;color:#14110a}
  .links{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}
  .links a{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.05em;border:1px solid var(--line);
    border-radius:2px;padding:6px 10px;color:var(--dim);text-decoration:none}
  .links a:hover{border-color:var(--hot);color:var(--hot)}
  .mentions{margin:0;padding:0;list-style:none}
  .mentions li{padding:9px 12px;background:var(--bg2);border:1px solid var(--line);border-left:4px solid var(--hot);
    border-radius:2px;margin:0 0 7px;font-size:15px}
  .mentions a{color:inherit;text-decoration:none}
  .mentions a:hover{color:var(--hot)}
  .mentions em{font-style:normal;font-family:"Righteous",sans-serif;font-size:11px;color:var(--hot);margin-right:10px}
  .ranks{margin:0;padding:0;list-style:none}
  .ranks li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:9px 12px;background:var(--bg2);
    border:1px solid var(--line);border-left:4px solid var(--hot);border-radius:2px;margin:0 0 7px;font-size:15px}
  .ranks em{font-style:normal;font-family:"Righteous",sans-serif;font-size:11px;color:var(--hot)}
  .ranks .rt{flex:1 1 220px;color:inherit;text-decoration:none}
  .ranks .rt:hover{color:var(--hot)}
  .ranks .rx{font-family:"Righteous",sans-serif;font-size:9px;letter-spacing:.06em;color:var(--dim);text-decoration:none;
    border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .ranks .rx:hover{border-color:var(--hot);color:var(--hot)}
  .short{max-width:360px}
  .short .frame{position:relative;width:100%;aspect-ratio:9/16;background:#0a0c11;border:2px solid var(--line);border-radius:2px;overflow:hidden}
  .short iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .short p{margin:8px 0 0;font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.05em}
  .short p a{color:var(--dim)}
  .short p a:hover{color:var(--hot)}
  .lightbox{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(6,7,11,.92)}
  .lightbox.on{display:flex}
  .lightbox img{max-width:100%;max-height:86vh;border:2px solid var(--line);border-radius:2px}
  footer{margin:56px 0 0;padding:22px 0 30px;border-top:1px solid var(--line);color:var(--dim);font-size:13.5px}
  footer a{color:var(--dim)}
  .photo{height:auto}
  @media (max-width:640px){ .game{grid-template-columns:1fr} .photo,.nophoto{max-width:300px} }
"""


VIDEO_DATES = os.path.join(sd.DATA, "video_dates.json")


def image_size(path):
    """(width, height) of a .webp or .jpg on disk, read from its header
    (standard library only), or None."""
    p = os.path.join(sd.ROOT, path.lstrip("/"))
    try:
        b = open(p, "rb").read(65536)
    except OSError:
        return None
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        kind = b[12:16]
        if kind == b"VP8X":
            return (1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little"))
        if kind == b"VP8 ":
            return (int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF)
        if kind == b"VP8L":
            v = int.from_bytes(b[21:25], "little")
            return ((v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1)
        return None
    if b[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(b):
            if b[i] != 0xFF:
                i += 1; continue
            marker, size = b[i + 1], int.from_bytes(b[i + 2:i + 4], "big")
            if marker in (0xC0, 0xC1, 0xC2):
                return (int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big"))
            i += 2 + size
    return None


def iso_date(r):
    """[month, day, year] as an ISO date (or year-month, or year) for structured data."""
    if not r or not r[-1]:
        return None
    m, d, y = r
    if not m:
        return str(y)
    return f"{y}-{m:02d}-{d:02d}" if d else f"{y}-{m:02d}"


def structured_data(g, path, photo, title, desc, vid, upload):
    """schema.org JSON-LD: the game (VideoGame, with my ASMR short as a
    VideoObject when there is one) and the breadcrumb Home > console > game."""
    url = cfg.SITE_URL + path
    game = {"@type": "VideoGame", "@id": url + "#game", "name": g["title"], "url": url,
            "gamePlatform": g["system"], "description": desc}
    if photo:
        game["image"] = cfg.SITE_URL + photo
    if g.get("genre"):
        game["genre"] = g["genre"]
    if _has(g.get("publisher")):
        game["publisher"] = {"@type": "Organization", "name": g["publisher"]}
    if _has(g.get("developer")):
        game["author"] = {"@type": "Organization", "name": g["developer"]}
    d = iso_date(g.get("released"))
    if d:
        game["datePublished"] = d
    if isinstance(g.get("players"), int):
        game["numberOfPlayers"] = {"@type": "QuantitativeValue", "maxValue": g["players"]}
    if vid and upload:
        game["subjectOf"] = {"@type": "VideoObject", "name": f"{g['title']} on a real {g['system']} (ASMR short)",
                             "description": f"No-voice ASMR short of {g['title']} for the {g['system']}, on real hardware.",
                             "thumbnailUrl": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg", "uploadDate": upload,
                             "embedUrl": f"https://www.youtube.com/embed/{vid}", "url": f"https://www.youtube.com/shorts/{vid}"}
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "The Nostalgia Pro", "item": cfg.SITE_URL + "/"},
        {"@type": "ListItem", "position": 2, "name": g["system"], "item": cfg.SITE_URL + "/#" + g["system_id"]},
        {"@type": "ListItem", "position": 3, "name": g["title"], "item": url}]}
    data = {"@context": "https://schema.org", "@graph": [game, crumbs]}
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/ld+json">{js}</script>\n'


def released_text(r):
    """[month, day, year] as text. Day 0 is month and year only ("April 1993"),
    month 0 is the year only ("1998")."""
    if not r:
        return None
    m, d, y = r
    if not m:
        return str(y) if y else None
    return f"{MONTHS[m-1]} {d}, {y}" if d else f"{MONTHS[m-1]} {y}"


def release_year(r):
    """The year out of a [month, day, year] release value, or None."""
    return r[-1] if r and r[-1] else None


def _has(v):
    """True when a fact has a value. Blank facts are "" (or missing)."""
    return v is not None and v != ""


def describe(g, cond, status, total, review):
    """The meta description: the game, its year, publisher and developer when
    known, then my copy. Any part with no value is left out."""
    year = release_year(g.get("released"))
    pub, dev = g.get("publisher"), g.get("developer")
    lead = f"{g['title']} for the {g['system']}"
    if year:
        lead += f", released in {year}"
        if _has(pub):
            lead += f" by {pub}"
    elif _has(pub):
        lead += f", published by {pub}"
    if _has(dev):
        lead += f", developed by {dev}"
    if not lead.endswith("."):   # names like "Mindscape, Inc." already end the sentence
        lead += "."
    desc = f"{lead} {cond}. {status}{' (100%)' if g.get('completed') else ''}. One of {total} games in my collection."
    if review:
        desc += f" Reviewed {review[1]:g}/5."
    return desc


def fact_rows(g):
    """The Gameye rows for the facts list. A row is only written when its value is there."""
    out = []
    if _has(g.get("publisher")):
        out.append(f'      <li><b>PUBLISHER</b><span>{esc(g["publisher"])}</span></li>\n')
    if _has(g.get("developer")):
        out.append(f'      <li><b>DEVELOPER</b><span>{esc(g["developer"])}</span></li>\n')
    if _has(g.get("players")):
        players = str(g["players"])
        if g.get("players_possibly_online") is True:
            players += " (possibly online)"
        out.append(f'      <li><b>PLAYERS</b><span>{esc(players)}</span></li>\n')
    if isinstance(g.get("co_op"), bool):
        out.append(f'      <li><b>CO-OP</b><span>{"Yes" if g["co_op"] else "No"}</span></li>\n')
    region = g.get("region")
    us = g.get("region_abbr") == "USA" or region == "United States of America"
    if _has(region) and not us:
        out.append(f'      <li><b>REGION</b><span>{esc(region)}</span></li>\n')
    return "".join(out)


def list_mentions(lists, matcher):
    """slug -> [(list title, position, label)]"""
    out = {}
    for L in lists:
        if L.get("solo"):
            continue
        for i, pick in enumerate(L["picks"]):
            t, c = pick[0], pick[1] if len(pick) > 1 else None
            if not t:
                continue
            systems = c if isinstance(c, list) else [c]
            label = pick[2] if len(pick) > 2 and pick[2] else str(i + 1)
            for s in systems:
                if not s:
                    continue
                for g in matcher.match_piece(f"{t} ({s})") or matcher.match_piece(t):
                    if g["system"] != s:
                        continue
                    out.setdefault(g["slug"], [])
                    if (L["title"], label) not in [(a, c_) for a, _, c_ in out[g["slug"]]]:
                        out[g["slug"]].append((L["title"], i + 1, label))
    return out


def review_for(reviews, matcher):
    out = {}
    for n, t, s, v, slugs, url in reviews:
        for sl in slugs:
            out[sl] = (n, v, url)
    return out


def posts_for(posts, matcher):
    by_id = {p["id"]: p for p in posts}
    out = {}
    for p in posts:
        root = p
        seen = 0
        while root.get("reply_to") and root["reply_to"] in by_id and seen < 50:
            root = by_id[root["reply_to"]]; seen += 1
        ctx = root["text"] if root is not p else ""
        for g in matcher.games_in(p["text"], ctx):
            out.setdefault(g["slug"], []).append(p)
    for k in out:
        out[k].sort(key=lambda p: p["created_at"], reverse=True)
    return out


def youtube_id(url):
    """The video id from a youtu.be, /shorts/, /embed/ or watch?v= link, or None."""
    m = re.search(r"(?:youtu\.be/|/shorts/|/embed/|[?&]v=)([A-Za-z0-9_-]{11})", url or "")
    return m.group(1) if m else None


def rank_rows(rows):
    out = []
    for r in rows:
        x = (f'<a class="rx" href="{esc(r["x"])}" target="_blank" rel="noopener">View on X</a>' if r.get("x") else "")
        out.append(f'  <li><em>{esc(r["place"])}</em><a class="rt" href="{esc(r["href"])}">{esc(r["title"])}</a>{x}</li>\n')
    return "".join(out)


def page(g, total, photo, review, mentions, posts, ranks=(), overrated=()):
    cond = COND.get(g["cond"].lower(), g["cond"])
    status = ("Beaten" if g["beaten"] else "No ending" if g["endless"] else "Not beaten yet")
    path = f"/game/{g['slug']}.html"
    year = release_year(g.get("released"))
    if year:
        title = f"{g['title']} ({g['system']}, {year}) | The Nostalgia Pro"
    else:
        title = f"{g['title']} ({g['system']}) | The Nostalgia Pro"
    desc = describe(g, cond, status, total, review)
    ink = "#0b0d12"
    vid = youtube_id(g.get("video"))
    h = [head(title, desc, path, photo, "980px", CSS + NAV_CSS + FOOT_CSS, image_alt=f"{g['title']} for the {g['system']}")]
    h[0] = h[0].replace("</head>\n", structured_data(g, path, photo, title, desc, vid, VIDEO_DATES_MAP.get(vid)) + "</head>\n", 1)
    h.append(f'<body>\n' + BODY_JS + '<div class="wrap">\n\n<header>\n  ' + wordmark() + '\n')
    h.append(nav(collapse=True))
    h.append(f'  <p class="crumb"><a href="/#{g["system_id"]}">&larr; {esc(g["system"])} shelf</a></p>\n</header>\n\n')
    h.append(f'<div class="game" style="--c:{g["color"]};--ink:{ink}">\n  <div>')
    if photo:
        wh = image_size(photo)
        dims = f' width="{wh[0]}" height="{wh[1]}"' if wh else ""
        h.append(f'<img class="photo" src="{esc(photo)}"{dims} alt="{esc(g["title"])}, {esc(g["system"])}" fetchpriority="high">')
    else:
        h.append('<div class="nophoto">No photo yet</div>')
    h.append('</div>\n  <div>\n')
    h.append(f'    <a class="sysname" href="/#{g["system_id"]}">{esc(g["system"])}</a>\n')
    h.append(f'    <h1>{esc(g["title"])}</h1>\n    <ul class="facts" style="margin-top:22px">\n')
    h.append(f'      <li><b>CONDITION</b><span>{esc(cond)}</span></li>\n')
    cls = ' class="yes"' if g["beaten"] else ""
    badge = ' <i class="hundo" title="100% complete">100%</i>' if g.get("completed") else ""
    h.append(f'      <li><b>BEATEN</b><span{cls}>{status}{badge}</span></li>\n')
    if g.get("genre"):
        h.append(f'      <li><b>GENRE</b><span>{esc(g["genre"])}</span></li>\n')
    rel = released_text(g.get("released"))
    if rel:
        h.append(f'      <li><b>RELEASED</b><span>{rel}</span></li>\n')
    h.append(fact_rows(g))
    if review:
        h.append(f'      <li><b>MY REVIEW</b><span><a href="/reviews.html#r-{review[0]}" style="color:inherit">'
                 f'{review[1]:g} out of 5 &middot; Honest and Unpopular Reviews No. {review[0]}</a></span></li>\n')
    h.append('    </ul>\n    <div class="links">\n')
    if vid:
        h.append(f'      <a href="{esc(g["video"])}" target="_blank" rel="noopener">Watch my ASMR short on YouTube</a>\n')
    h.append(f'      <a href="/?find={esc(_q(g["title"]))}">Find it on the shelf</a>\n')
    if review:
        if review[2]:
            h.append(f'      <a href="{esc(review[2])}" target="_blank" rel="noopener">Read my review on X</a>\n')
        else:   # not on X: the review lives on reviews.html
            h.append(f'      <a href="/reviews.html#r-{review[0]}">Read my review</a>\n')
    if g.get("video") and not vid:
        h.append(f'      <a href="{esc(g["video"])}" target="_blank" rel="noopener">ASMR short on YouTube</a>\n')
    h.append(f'      <a href="https://en.wikipedia.org/w/index.php?search={_q(g["title"] + " video game")}" target="_blank" rel="noopener">Look it up on Wikipedia</a>\n')
    h.append('    </div>\n  </div>\n</div>\n')
    if ranks or overrated:
        h.append('\n<p class="barlabel" id="rankings">IN MY RANKINGS</p>\n<ul class="ranks">\n')
        h.append(rank_rows(ranks))
        h.append(rank_rows(overrated))
        if review:
            h.append(rank_rows([{"place": f"No. {review[0]}", "title": "Honest and Unpopular Reviews",
                                 "href": f"/reviews.html#r-{review[0]}", "x": review[2]}]))
        h.append('</ul>\n')
    if vid:
        h.append(f'\n<p class="barlabel">MY ASMR SHORT</p>\n<div class="short">\n'
                 f'  <div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/{vid}" loading="lazy" '
                 f'title="{esc(g["title"])} ASMR short on YouTube" '
                 f'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" '
                 f'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>\n'
                 f'  <p><a href="{esc(g["video"])}" target="_blank" rel="noopener">Watch on YouTube</a></p>\n</div>\n')
    if mentions:
        h.append('\n<p class="barlabel">ON MY LISTS</p>\n<ul class="mentions">\n')
        for lt, pos, label in mentions:
            lab = (f"No. {label}" if label.isdigit() else f"{label} tier" if len(label) == 1 else label)
            h.append(f'  <li><a href="/lists.html#game={_q(g["title"])}"><em>{esc(lab)}</em>{esc(lt)}</a></li>\n')
        h.append('</ul>\n')
    if posts:
        h.append('\n<p class="barlabel">WHAT I\'VE POSTED ABOUT IT ON X</p>\n')
        for p in posts:
            h.append(post_block(p, g["color"]) + "\n")
    h.append('\n<div class="lightbox" id="lightbox" role="dialog" aria-label="Photo"><img alt=""></div>\n')
    h.append("\n" + elsewhere("Watch my ASMR shorts, get the free weekly roundup, grab a shirt, or play the free arcade."))
    h.append('\n<footer>\n  <p>The Nostalgia Pro. <a href="/">Search all ' + str(total) +
             ' games</a> &middot; <a href="https://x.com/' + cfg.X_HANDLE + '" target="_blank" rel="noopener">@' +
             cfg.X_HANDLE + ' on X</a></p>\n</footer>\n\n</div>\n')
    h.append("""<script>
/* Tap the photo for a bigger look. */
(function(){
  var lb = document.getElementById("lightbox"), ph = document.querySelector(".photo");
  if (ph) ph.addEventListener("click", function(){ lb.querySelector("img").src = ph.src; lb.classList.add("on"); });
  lb.addEventListener("click", function(){ lb.classList.remove("on"); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") lb.classList.remove("on"); });
})();
</script>
""")
    h.append(FOOT_JS)
    return "".join(h)


def _q(s):
    from urllib.parse import quote
    return quote(s, safe="")


SITEMAP_START = "  <!-- game pages: written by tools/build_game_pages.py -->"
SITEMAP_END = "  <!-- end game pages -->"


def redirect_page(new_slug):
    """A kept url for a shelf line that was the same game under another name."""
    dest = f"/game/{new_slug}.html"
    url = cfg.SITE_URL + dest
    return (
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        f"<title>Redirect | The Nostalgia Pro</title>\n"
        f"<link rel=\"canonical\" href=\"{url}\">\n"
        f"<meta http-equiv=\"refresh\" content=\"0; url={dest}\">\n"
        f"<script>location.replace({json.dumps(dest)});</script>\n"
        "</head>\n<body>\n"
        f"<p><a href=\"{dest}\">This game is on the shelf here.</a></p>\n"
        "</body>\n</html>\n"
    )


def write_sitemap(slugs, extra_paths=()):
    p = os.path.join(sd.ROOT, "sitemap.xml")
    src = open(p, encoding="utf-8").read()
    src = re.sub(r"\n?" + re.escape(SITEMAP_START) + r"[\s\S]*?" + re.escape(SITEMAP_END) + r"\n?", "\n", src)
    today = date.today().isoformat()
    rows = [SITEMAP_START]
    for path in list(extra_paths) + [f"/game/{s}.html" for s in slugs]:
        rows.append(f"  <url>\n    <loc>{cfg.SITE_URL}{path}</loc>\n    <lastmod>{today}</lastmod>\n"
                    f"    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>")
    rows.append(SITEMAP_END)
    src = src.replace("</urlset>", "\n".join(rows) + "\n</urlset>")
    src = re.sub(r"\n{3,}", "\n\n", src)
    open(p, "w", encoding="utf-8").write(src)


VIDEO_DATES_MAP = {}


def main():
    VIDEO_DATES_MAP.update(json.load(open(VIDEO_DATES)) if os.path.exists(VIDEO_DATES) else {})
    systems, games = sd.load_shelf()
    matcher = Matcher(games)
    lists = sd.load_lists()
    reviews = review_for(sd.load_reviews(), matcher)
    mentions = list_mentions(lists, matcher)
    posts = posts_for(sd.load_posts(), matcher)
    import build_rankings, build_overrated
    linker = build_rankings.Linker()
    ranks, missed = build_rankings.game_rankings(linker)
    overrated = build_overrated.game_overrated(linker)
    os.makedirs(OUT, exist_ok=True)
    keep = set()
    for g in games:
        name = g["slug"] + ".html"
        keep.add(name)
        html = page(g, len(games), sd.photo_for(g["slug"]), reviews.get(g["slug"]),
                    mentions.get(g["slug"], []), posts.get(g["slug"], []),
                    ranks.get(g["slug"], []), overrated.get(g["slug"], []))
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(html)
    for old, new in REDIRECTS.items():
        name = old + ".html"
        keep.add(name)
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(redirect_page(new))
    for f in os.listdir(OUT):
        if f.endswith(".html") and f not in keep:
            os.remove(os.path.join(OUT, f))
    extra = []
    if os.path.exists(os.path.join(sd.ROOT, "console")):
        extra = sorted("/console/" + f for f in os.listdir(os.path.join(sd.ROOT, "console")) if f.endswith(".html"))
    # Redirect stubs stay on disk (written above, and kept so they are not
    # deleted) so old links still work. They are not listed in the sitemap:
    # a sitemap URL that meta-refreshes is a Search Console "Page with redirect".
    write_sitemap([g["slug"] for g in games], extra)
    print(f"{len(games)} game pages, {sum(1 for g in games if posts.get(g['slug']))} with X posts, "
          f"{sum(1 for g in games if mentions.get(g['slug']))} on lists, {len(reviews)} reviewed, "
          f"{sum(1 for g in games if sd.photo_for(g['slug']))} with photos, "
          f"{sum(1 for g in games if ranks.get(g['slug']) or overrated.get(g['slug']))} with rankings, "
          f"{sum(1 for g in games if youtube_id(g.get('video')))} with an embedded short")
    print(f"{sum(1 for g in games if released_text(g.get('released')))} with a release date, "
          f"{sum(1 for g in games if _has(g.get('publisher')))} with a publisher, "
          f"{sum(1 for g in games if _has(g.get('developer')))} with a developer, "
          f"{sum(1 for g in games if _has(g.get('players')))} with players, "
          f"{sum(1 for g in games if _has(g.get('region')) and g.get('region_abbr') != 'USA' and g.get('region') != 'United States of America')} non-US copies")
    if missed:
        print(f"{len(missed)} ranked names with no game page (not on the shelf, or more than one console fits)")
    # the "From my shelf" box on onthisday.html follows the same shelf
    import build_otd_shelf
    build_otd_shelf.main()
    # and so does the game list on anniversaries.html
    import build_anniversaries
    build_anniversaries.main()
    # and the game counts in the hand-made pages' titles and share tags
    import sync_counts
    sync_counts.main()


if __name__ == "__main__":
    main()
