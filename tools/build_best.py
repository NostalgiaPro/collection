#!/usr/bin/env python3
"""Best-games pages: one indexable list per console with a real ranking.

    python3 tools/build_best.py

A console gets a page when a ranking in tools/data/rankings.json is filed
under that console and names at least MIN_PICKS games. The order is the
order he posted. N64 keeps the top 10 and then 20 through 11, because that
second thread is the rest of the same ranking. Shorter posts that only
repeat part of a list (a top 3 taken from someone else's list, a grid
column, an anniversary four) are not pages.

A review score is shown only when Honest and Unpopular Reviews scores that
same shelf copy. The line under a game is his ranking reason, verbatim.
When the ranking has no reason, the line is the first sentence of the
review. Nothing is paraphrased, and a game with neither is listed with no
line. Photos are the shelf photo already in the repo.

Pages are indexable (no noindex), added to sitemap.xml, and linked from
rankings.html, the matching console page, and the site menu. Game pages
are not rewritten.
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd
import site_config as cfg
from pagekit import wordmark, head, nav, FOOT_JS, BODY_JS, MONTHS, NAV_CSS, FOOT_CSS, elsewhere

esc = sd.esc
MIN_PICKS = 5
OUT = os.path.join(sd.ROOT, "best")
MARKER = re.compile(r"[ \t]*<!-- best-games -->[\s\S]*?<!-- /best-games -->\n?")

# Shelf title for a ranking name the strict matcher cannot see.
# NES "X-Men" is the LJN cart; the shelf title is Uncanny X-Men (publisher LJN).
EXTRA = {("NES", "x men"): ("Uncanny X-Men", "NES")}

# Published console rankings, in the same order as the Rankings page.
# `lists` are rankings.json keys. A second key is a continuation, not a new page.
CONSOLES = [
    {"system": "NES", "slug": "nes-games", "h1": "Best NES Games", "menu": "NES",
     "console_id": "nes", "lists": ["nes-top-10"], "own": "NES"},
    {"system": "SNES", "slug": "snes-games", "h1": "Best SNES Games", "menu": "SNES",
     "console_id": "snes", "lists": ["snes-top-10"], "own": "SNES"},
    {"system": "Sega Genesis", "slug": "sega-genesis-games", "h1": "Best Sega Genesis Games", "menu": "Genesis",
     "console_id": "sega-genesis", "lists": ["genesis-top-10"], "own": "Sega Genesis"},
    {"system": "Nintendo 64", "slug": "n64-games", "h1": "Best N64 Games", "menu": "N64",
     "console_id": "nintendo-64", "lists": ["n64-top-10", "n64-20-11"], "own": "Nintendo 64"},
    {"system": "PlayStation 1", "slug": "ps1-games", "h1": "Best PS1 Games", "menu": "PS1",
     "console_id": "playstation-1", "lists": ["ps1-top-10"], "own": "PlayStation 1"},
    {"system": "GameCube", "slug": "gamecube-games", "h1": "Best GameCube Games", "menu": "GameCube",
     "console_id": "gamecube", "lists": ["gamecube-top-5"], "own": "GameCube"},
    {"system": "Xbox", "slug": "original-xbox-games", "h1": "Best Original Xbox Games", "menu": "Xbox",
     "console_id": "xbox", "lists": ["xbox-top-10"], "own": "original Xbox"},
    {"system": "Xbox 360", "slug": "xbox-360-games", "h1": "Best Xbox 360 Games", "menu": "Xbox 360",
     "console_id": "xbox-360", "lists": ["xbox-360-top-5"], "own": "Xbox 360"},
]

CSS = """  h1{color:var(--c,var(--hot))}
  .crumb{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.08em;margin:30px 0 0}
  .crumb a{color:var(--dim);text-decoration:none}
  .crumb a:hover{color:var(--hot)}
  ol.best{list-style:none;margin:28px 0 0;padding:0}
  ol.best>li{display:grid;grid-template-columns:64px 110px minmax(0,1fr);gap:8px 16px;align-items:start;
    margin:0 0 14px;background:var(--bg2);border:1px solid var(--line);border-left:4px solid var(--c);
    border-radius:2px;padding:14px 16px}
  .rank{font-family:"Righteous",sans-serif;font-size:22px;line-height:1;color:var(--c);padding-top:6px}
  .art img{width:110px;height:auto;display:block;border:1px solid var(--line);border-radius:2px;background:#0a0c11}
  .art .nopic{width:110px;aspect-ratio:3/4;border:1px dashed var(--line);border-radius:2px;display:flex;
    align-items:center;justify-content:center;font-family:"Righteous",sans-serif;font-size:8px;
    letter-spacing:.04em;color:var(--dim);text-align:center;padding:6px}
  .best h2{font-family:"Titillium Web",sans-serif;font-size:22px;font-weight:700;line-height:1.25;margin:0}
  .best h2 a{color:inherit;text-decoration:none}
  .best h2 a:hover{color:var(--c)}
  .score{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.04em;color:var(--c);margin:6px 0 0}
  blockquote.take{margin:8px 0 0;font-size:15.5px;line-height:1.45}
  .src,.shelfnote{margin:6px 0 0;font-size:13px;color:var(--dim)}
  .src a,.shelfnote a{color:var(--dim)}
  .src a:hover,.shelfnote a:hover{color:var(--hot)}
  .links{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
  .links a{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.05em;color:var(--dim);
    text-decoration:none;border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .links a:hover{border-color:var(--hot);color:var(--hot)}
  ul.hub{list-style:none;margin:28px 0 0;padding:0;display:grid;gap:12px}
  ul.hub a.card{display:grid;grid-template-columns:72px minmax(0,1fr);gap:14px;align-items:center;
    text-decoration:none;color:inherit;background:var(--bg2);border:1px solid var(--line);
    border-left:4px solid var(--c);border-radius:2px;padding:14px 16px}
  ul.hub a.card:hover{border-color:var(--c)}
  ul.hub img{width:72px;height:auto;display:block;border:1px solid var(--line);border-radius:2px;background:#0a0c11}
  ul.hub h2{font-family:"Titillium Web",sans-serif;font-size:22px;font-weight:700;margin:0;line-height:1.25}
  ul.hub p{margin:4px 0 0;color:var(--dim);font-size:15px}
  @media (max-width:640px){
    ol.best>li{grid-template-columns:56px 72px minmax(0,1fr);gap:8px 10px;padding:12px}
    .art img,.art .nopic{width:72px}
    .rank{font-size:16px}
    .best h2{font-size:18px}
    ul.hub a.card{grid-template-columns:56px minmax(0,1fr);gap:12px;padding:12px}
    ul.hub img{width:56px}
    ul.hub h2{font-size:18px}
  }
"""


def flat(s):
    return re.sub(r"\s+", " ", s or "").strip()


def sentences(text):
    t = flat(text)
    return [s.strip() for s in re.findall(r"[^.!?]+[.!?]+|[^.!?]+$", t) if s.strip()]


def one_line(text, limit=180):
    """His words, unbroken. The whole reason when it is already short;
    otherwise the first sentence. A very short first sentence keeps the next
    one too ("Unfair? Yes.", "Fourth. I said what I said.")."""
    t = flat(text)
    if not t:
        return None
    if len(t) <= limit:
        return t
    parts = sentences(t)
    if not parts:
        return None
    out = parts[0]
    if len(parts) > 1 and len(out) < 40:
        nxt = out + " " + parts[1]
        if len(nxt) <= limit:
            out = nxt
    return out


def nice_date(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{MONTHS[m - 1]} {d}, {y}"


def fmt_score(score):
    s = float(score)
    if s == int(s):
        return f"{int(s)}/5"
    return f"{s:.1f}".rstrip("0").rstrip(".") + "/5"


def stub_more(more):
    """When the ranking reason is only a stub ("I know."), the line is the
    next sentences he actually wrote under it, still word for word."""
    out = ""
    for s in sentences(more):
        nxt = (out + " " + s).strip()
        if out and len(nxt) > 180:
            break
        out = nxt
        if len(out) >= 60:
            break
    return out or None


def ranking_take(it):
    reason = it.get("reason") or ""
    line = one_line(reason) if reason else None
    if (not line or len(line) < 20) and it.get("more"):
        extra = stub_more(it["more"])
        if extra:
            return extra, it["more"]
    return line, reason


def review_take(text):
    """First sentence of the review body, after the numbered header."""
    started, lines = False, []
    for line in text.split("\n"):
        s = line.strip()
        if not started:
            if not s or s.lower().startswith("honest and unpopular"):
                continue
            if re.search(r"\([^()]{1,40}\)\s*$", s) and len(s) < 90:
                continue
            started = True
        lines.append(line)
    paras = [p.strip() for p in re.split(r"\n\s*\n", "\n".join(lines)) if p.strip()]
    for p in paras:
        if re.match(r"i rate\b", flat(p), re.I):
            continue
        if not re.search(r"[.!?]", p):
            continue
        return one_line(p)
    return None


def rankings_links_html():
    links = "".join(
        f'    <a class="navbtn" href="/best/{c["slug"]}.html">{esc(c["menu"])}</a>\n' for c in CONSOLES)
    return (
        "  <!-- best-games -->\n"
        "  <p class=\"standfirst\">Best games by system, in the order I ranked them.</p>\n"
        "  <div class=\"navrow\">\n" + links + "  </div>\n"
        "  <!-- /best-games -->\n"
    )


def console_best_block(system_name):
    c = next((x for x in CONSOLES if x["system"] == system_name), None)
    if not c:
        return ""
    return (
        "  <!-- best-games -->\n"
        f'  <p class="standfirst"><a href="/best/{c["slug"]}.html" style="color:inherit">{esc(c["h1"])}</a>'
        f", in the order I ranked them.</p>\n"
        "  <!-- /best-games -->\n"
    )


def _upsert(path, block, anchor, before=False):
    src = open(path, encoding="utf-8").read()
    src = MARKER.sub("", src)
    if not block:
        open(path, "w", encoding="utf-8").write(src)
        return
    i = src.find(anchor)
    if i < 0:
        sys.exit(f"best-games anchor missing in {path}: {anchor!r}")
    at = i if before else i + len(anchor)
    open(path, "w", encoding="utf-8").write(src[:at] + block + src[at:])


def patch_existing_pages():
    rankings = os.path.join(sd.ROOT, "rankings.html")
    anchor = '  <p class="standfirst">Every ranking I\'ve posted on X, word for word, with a link back to each post.</p>\n'
    _upsert(rankings, rankings_links_html(), anchor, before=False)
    for c in CONSOLES:
        path = os.path.join(sd.ROOT, "console", c["console_id"] + ".html")
        src = open(path, encoding="utf-8").read()
        # Console hubs already link the ranking from the hero and the Best Games strip.
        if 'class="hub-banner"' in src:
            cleaned = MARKER.sub("", src)
            if cleaned != src:
                open(path, "w", encoding="utf-8").write(cleaned)
            continue
        _upsert(path, console_best_block(c["system"]), "</header>", before=True)


def img_attrs(site_path):
    if not site_path or "/placeholders/" in site_path:
        return None
    disk = os.path.join(sd.ROOT, site_path.lstrip("/"))
    if not os.path.exists(disk):
        return None
    wh = ""
    try:
        from PIL import Image
        with Image.open(disk) as im:
            wh = f' width="{im.size[0]}" height="{im.size[1]}"'
    except Exception:
        pass
    return site_path, wh


def prefer_copy(pool, picked):
    same = [g for g in pool if g["nkey"] == picked["nkey"]]
    if not same:
        return picked
    same.sort(key=lambda g: (len(g["title"]), g["slug"]))
    return same[0]


def find_game(linker, by_system, name, system, text):
    key = sd.nkey(name)
    alias = EXTRA.get((system, key))
    g = linker.by.get(alias) if alias else None
    if g is None or g["system"] != system:
        g = linker._game(name, system, text)
    if not g or g["system"] != system:
        return None
    return prefer_copy(by_system[system], g)


def reviews_by_slug(reviews):
    out = {}
    for r in reviews:
        if r.get("kind") != "game" or r.get("score") is None:
            continue
        for s in r.get("shelf") or []:
            if s.get("system") not in r.get("systems") or not s.get("slug"):
                continue
            prev = out.get(s["slug"])
            if not prev or r["n"] > prev["n"]:
                out[s["slug"]] = r
    return out


def join_names(names):
    if len(names) == 1:
        return names[0]
    if len(names) == 2:
        return f"{names[0]} and {names[1]}"
    return ", ".join(names[:-1]) + ", and " + names[-1]


def ld_json(obj):
    raw = json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c")
    return f'<script type="application/ld+json">{raw}</script>\n'


def finish_head(html, data):
    html = html.replace(
        "<!-- /np-head -->\n",
        '<!-- /np-head -->\n<meta name="robots" content="index, follow">\n',
        1)
    return html.replace("</head>\n", ld_json(data) + "</head>\n", 1)


def entry_bits(it, c, game, review):
    """name, href, take, take_href, take_label, score, photo, shelf_note, missing."""
    name = it["name"]
    href, note, photo = None, None, None
    if game:
        game_path = f'/game/{game["slug"]}.html'
        if os.path.exists(os.path.join(sd.ROOT, game_path.lstrip("/"))):
            href = game_path
        photo = img_attrs(sd.photo_for(game["slug"]))
        if sd.nkey(name) != game["nkey"]:
            note = f'On the shelf as {game["title"]}.'
    take, take_href, take_label, source = None, None, None, None
    if it.get("reason") or it.get("more"):
        take, source = ranking_take(it)
        if take:
            take_href = "/rankings.html#" + c["list_key"]
            take_label = c["list_heading"]
    if not take and review:
        take = review_take(review["text"])
        source = review["text"]
        page = sd.review_page_path(review["n"], review["title"])
        if os.path.exists(os.path.join(sd.ROOT, page.lstrip("/"))):
            take_href = page
            if not href:
                href = page
        take_label = f'Honest and Unpopular Review No. {review["n"]}'
    if take and flat(take) not in flat(source or ""):
        sys.exit(f"take is not verbatim for {name!r}: {take!r}")
    score = fmt_score(review["score"]) if review else None
    review_href = None
    if review:
        page = sd.review_page_path(review["n"], review["title"])
        if os.path.exists(os.path.join(sd.ROOT, page.lstrip("/"))):
            review_href = page
    return {
        "n": it["n"], "name": name, "href": href, "photo": photo, "note": note,
        "take": take, "take_href": take_href, "take_label": take_label,
        "score": score, "review_href": review_href, "list_key": c["list_key"],
        "on_shelf": bool(game),
    }


def render_entry(e):
    if e["photo"]:
        path, wh = e["photo"]
        art = f'<img loading="lazy" src="{esc(path)}" alt="{esc(e["name"])}"{wh}>'
    else:
        art = '<div class="nopic">No photo</div>'
    title = esc(e["name"])
    if e["href"]:
        title = f'<a href="{esc(e["href"])}">{title}</a>'
    bits = [f'<h2>{title}</h2>']
    if e["score"]:
        bits.append(f'<p class="score">Review score {esc(e["score"])}</p>')
    if e["note"]:
        bits.append(f'<p class="shelfnote">{esc(e["note"])}</p>')
    if not e["on_shelf"]:
        bits.append('<p class="shelfnote">Not on the shelf as its own copy.</p>')
    if e["take"]:
        bits.append(f'<blockquote class="take">{esc(e["take"])}</blockquote>')
        if e["take_href"]:
            bits.append(f'<p class="src">From my <a href="{esc(e["take_href"])}">{esc(e["take_label"])}</a>.</p>')
    links = []
    if e["href"] and e["href"].startswith("/game/"):
        links.append(f'<a href="{esc(e["href"])}">Game page</a>')
    if e["review_href"]:
        links.append(f'<a href="{esc(e["review_href"])}">Review</a>')
    links.append(f'<a href="/rankings.html#{esc(e["list_key"])}">Ranking</a>')
    bits.append('<p class="links">' + "".join(links) + "</p>")
    n = esc(e["n"])
    return f'<li value="{n}"><span class="rank">#{n}</span><div class="art">{art}</div><div>{"".join(bits)}</div></li>\n'


def list_intro(c, groups, owned, missing):
    if len(groups) == 1:
        e, items = groups[0]
        order = f'This is my top {len(items)}, in the order I posted on {nice_date(e["date"])}.'
    else:
        a, a_items = groups[0]
        b, b_items = groups[1]
        order = (f'Numbers {a_items[0]["n"]} through {a_items[-1]["n"]} are my top {len(a_items)} '
                 f'from {nice_date(a["date"])}. Numbers {b_items[0]["n"]} through {b_items[-1]["n"]} '
                 f'are the follow-up I posted on {nice_date(b["date"])}.')
    own = f'The photographed <a href="/console/{c["console_id"]}.html">{esc(c["own"])}</a> shelf catalog has {owned} games.'
    extra = ""
    if missing:
        verb = "is" if len(missing) == 1 else "are"
        extra = f' {esc(join_names(missing))} {verb} on this list and not on the shelf as a separate copy.'
    return f"{own} {order}{extra}"


def list_desc(c, groups, owned, entries=None):
    top = [e["name"] for e in (entries or [])[:3]]
    top_txt = ""
    if len(top) == 3:
        top_txt = f" Ranked from {owned} photographed {c['own']} games, led by {top[0]}, {top[1]}, and {top[2]}."
    elif top:
        top_txt = f" Ranked from {owned} photographed {c['own']} games, starting with {top[0]}."
    count = sum(len(its) for _, its in groups)
    base = f'My top {count} {c["menu"]} games, ranked from my personal collection.'
    desc = (base + top_txt).strip()
    if len(desc) > 160:
        if len(top) >= 2:
            desc = f'My top {count} {c["menu"]} games from {owned} photographed games, led by {top[0]} and {top[1]}.'
        if len(desc) > 160 and top:
            desc = f'My top {count} {c["menu"]} games from {owned} photographed games, with {top[0]} at #1.'
        if len(desc) > 160:
            desc = f'My top {count} {c["menu"]} games, ranked from the {owned} photographed {c["own"]} games.'
    return desc


def build_list_page(c, groups, entries, owned, color):
    items = [e for _, its in groups for e in its]
    missing = [e["name"] for e in entries if not e["on_shelf"]]
    title = f'{c["h1"]}: My Top Picks From My Collection | The Nostalgia Pro'
    desc = list_desc(c, groups, owned, entries)
    card = next((e["photo"][0] for e in entries if e["photo"]), None)
    html = head(title, desc, f'/best/{c["slug"]}.html', card, "980px",
                CSS + NAV_CSS + FOOT_CSS + "\n",
                image_alt=entries[0]["name"] if entries else None)
    html = html.replace("</head>",
                        '<link rel="stylesheet" href="/css/challenge-card.css">\n</head>', 1)
    elements = []
    for e in entries:
        el = {"@type": "ListItem", "position": e["n"], "name": e["name"]}
        if e["href"]:
            el["url"] = cfg.SITE_URL + e["href"]
        if e["photo"]:
            el["image"] = cfg.SITE_URL + e["photo"][0]
        elements.append(el)
    page_url = cfg.SITE_URL + f'/best/{c["slug"]}.html'
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "ItemList",
                "name": c["h1"],
                "description": desc,
                "url": page_url,
                "numberOfItems": len(entries),
                "itemListOrder": "https://schema.org/ItemListOrderAscending",
                "itemListElement": elements,
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home", "item": cfg.SITE_URL + "/"},
                    {"@type": "ListItem", "position": 2, "name": "Best Games", "item": cfg.SITE_URL + "/best/"},
                    {"@type": "ListItem", "position": 3, "name": c["h1"], "item": page_url},
                ],
            },
        ],
    }
    html = finish_head(html, data)
    intro = list_intro(c, groups, owned, missing)
    parts = [html, f'<body style="--c:{color}">\n', BODY_JS, '<div class="wrap">\n\n<header>\n  ',
             wordmark(), "\n", nav("/best/", collapse=True),
             '  <p class="crumb"><a href="/best/">&larr; Best games</a></p>\n',
             f'  <h1>{esc(c["h1"])}</h1>\n',
             f'  <p class="standfirst">{intro}</p>\n'
             '  <button type="button" class="np-challenge-launch" id="npChallengeLaunch">Share / Challenge My List</button>\n'
             '</header>\n\n',
             '<ol class="best">\n', "".join(render_entry(e) for e in entries), "</ol>\n"]
    rank_links = ", ".join(
        f'<a href="/rankings.html#{esc(e["key"])}" style="color:inherit">{esc(e["heading"])}</a>'
        for e, _ in groups)
    parts.append(f'\n<p class="note">The <a href="/console/{c["console_id"]}.html" style="color:inherit">'
                 f'{esc(c["own"])} shelf</a> has every copy. This order is from {rank_links}.</p>\n\n')
    parts.append(elsewhere())
    parts.append('\n<footer>\n  <p>The Nostalgia Pro. <a href="/best/">Best games</a> &middot; '
                 f'<a href="/rankings.html">Rankings</a></p>\n</footer>\n\n</div>\n')
    parts.append('<script src="/js/challenge-card.js"></script>\n')
    parts.append(FOOT_JS)
    page = "".join(parts)
    if "noindex" in page:
        sys.exit(f"noindex leaked into {c['slug']}")
    if page.count("<li ") != len(entries):
        sys.exit(f"list length mismatch on {c['slug']}")
    return page


def build_hub(pages, total_owned):
    title = "Best Games by Console: My Top Picks From My Collection | The Nostalgia Pro"
    names = ", ".join(c["menu"] for c in CONSOLES[:-1]) + f', and {CONSOLES[-1]["menu"]}'
    desc = f"My best-of lists for {names}, in the order I ranked them, from the photographed shelf catalog."
    if len(desc) > 170:
        desc = "My best-of lists by console, in the order I ranked them, from the photographed shelf catalog."
    html = head(title, desc, "/best/", None, "980px", CSS + NAV_CSS + FOOT_CSS)
    elements = []
    cards = []
    for i, (c, info) in enumerate(pages, 1):
        url = f'/best/{c["slug"]}.html'
        elements.append({"@type": "ListItem", "position": i, "name": c["h1"], "url": cfg.SITE_URL + url})
        img = ""
        if info["photo"]:
            path, wh = info["photo"]
            img = f'<img loading="lazy" src="{esc(path)}" alt="{esc(info["top"])}"{wh}>'
        else:
            img = ""
        cards.append(
            f'<li><a class="card" href="{url}" style="--c:{info["color"]}">'
            f'{img}<div><h2>{esc(c["h1"])}</h2>'
            f'<p>{info["count"]} picks. {info["owned"]} photographed {esc(c["own"])} games. '
            f'Number 1 is {esc(info["top"])}.</p></div></a></li>\n')
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "ItemList",
                "name": "Best Games by Console",
                "description": desc,
                "url": cfg.SITE_URL + "/best/",
                "numberOfItems": len(pages),
                "itemListOrder": "https://schema.org/ItemListOrderAscending",
                "itemListElement": elements,
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home", "item": cfg.SITE_URL + "/"},
                    {"@type": "ListItem", "position": 2, "name": "Best Games by Console", "item": cfg.SITE_URL + "/best/"},
                ],
            },
        ],
    }
    html = finish_head(html, data)
    intro = (f"The photographed shelf catalog has {total_owned} games across these consoles. "
             "Each page is a ranking I posted, in that order. "
             "The line under a game is quoted from that ranking, or from the review when the ranking has no line. "
             "A score is included only when I reviewed that game.")
    parts = [html, '<body>\n', BODY_JS, '<div class="wrap">\n\n<header>\n  ', wordmark(), "\n",
             nav("/best/", collapse=True),
             "  <h1>Best Games by Console</h1>\n",
             f'  <p class="standfirst">{esc(intro)}</p>\n</header>\n\n',
             '<ul class="hub">\n', "".join(cards), "</ul>\n",
             '\n<p class="note">The word-for-word posts are on <a href="/rankings.html" style="color:inherit">Rankings</a>. '
             'Every copy is on the <a href="/consoles.html" style="color:inherit">console pages</a>.</p>\n\n',
             elsewhere(),
             '\n<footer>\n  <p>The Nostalgia Pro. <a href="/rankings.html">Rankings</a> &middot; '
             '<a href="/consoles.html">Consoles</a></p>\n</footer>\n\n</div>\n',
             FOOT_JS]
    page = "".join(parts)
    if "noindex" in page:
        sys.exit("noindex leaked into the best-games hub")
    return page


def skip_report(systems, reviews):
    counts = {}
    for r in reviews:
        if r.get("kind") != "game":
            continue
        for s in r.get("systems") or []:
            counts[s] = counts.get(s, 0) + 1
    built = {c["system"] for c in CONSOLES}
    lines = []
    for s in systems:
        if s["name"] in built:
            continue
        n = counts.get(s["name"], 0)
        if n:
            why = f"no published ranking of {MIN_PICKS} or more; {n} game review{'s' if n != 1 else ''}"
        else:
            why = f"no published ranking of {MIN_PICKS} or more, and no game reviews"
        lines.append(f"  {s['name']}: {why} ({len(s['games'])} on the shelf)")
    return lines


def main():
    # The short-sentence rule, checked here so a later edit can't silently clip his words.
    assert one_line("Unfair? Yes.") == "Unfair? Yes."
    assert one_line("Fourth. I said what I said.") == "Fourth. I said what I said."
    assert one_line("The greatest game ever made. Not just on the NES, but of all time.") == \
        "The greatest game ever made. Not just on the NES, but of all time."

    from build_rankings import Linker, load
    from build_overrated import add_to_sitemap

    systems, games = sd.load_shelf()
    by_system = {}
    colors = {}
    owned = {}
    for s in systems:
        colors[s["name"]] = s["color"]
        owned[s["name"]] = len(s["games"])
        by_system[s["name"]] = s["games"]
    linker = Linker()
    reviews = json.load(open(os.path.join(sd.DATA, "reviews.json"), encoding="utf-8"))
    by_slug = reviews_by_slug(reviews)
    lists = {e["key"]: e for e in load()["lists"] if e.get("group") == "console"}

    os.makedirs(OUT, exist_ok=True)
    pages = []
    total = 0
    for c in CONSOLES:
        groups = []
        entries = []
        for key in c["lists"]:
            e = lists.get(key)
            if not e or e.get("system") != c["system"]:
                sys.exit(f"{key} is not a {c['system']} ranking")
            groups.append((e, e["items"]))
            for it in e["items"]:
                if it.get("n") is None:
                    sys.exit(f"{key} item {it['name']!r} has no rank")
                text = " ".join(x for x in (it.get("reason"), it.get("more")) if x)
                game = find_game(linker, by_system, it["name"], c["system"], text)
                review = by_slug.get(game["slug"]) if game else None
                if review and c["system"] not in review["systems"]:
                    review = None
                row = dict(c)
                row["list_key"] = key
                row["list_heading"] = e["heading"]
                entries.append(entry_bits(it, row, game, review))
        if len(entries) < MIN_PICKS:
            sys.exit(f"{c['system']} has only {len(entries)} ranked games")
        n_owned = owned[c["system"]]
        total += n_owned
        html = build_list_page(c, groups, entries, n_owned, colors.get(c["system"], "#ff4b3e"))
        open(os.path.join(OUT, c["slug"] + ".html"), "w", encoding="utf-8").write(html)
        top = entries[0]
        print(f'{c["h1"]}: {len(entries)} picks, {n_owned} owned, '
              f'{sum(1 for e in entries if e["take"])} lines, {sum(1 for e in entries if e["score"])} scores')
        for e in entries:
            line = e["take"] or "(no line)"
            shelf = "shelf" if e["on_shelf"] else "NOT ON SHELF"
            print(f'  #{e["n"]} {e["name"]} [{shelf}] {e["score"] or ""} {line}')
        pages.append((c, {"count": len(entries), "owned": n_owned, "top": top["name"],
                          "photo": top["photo"], "color": colors.get(c["system"], "#ff4b3e")}))

    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(build_hub(pages, total))
    # Drop a page whose console fell out of CONSOLES.
    keep = {c["slug"] + ".html" for c in CONSOLES} | {"index.html", "n64.html"}
    for f in os.listdir(OUT):
        if f.endswith(".html") and f not in keep:
            os.remove(os.path.join(OUT, f))

    add_to_sitemap("/best/")
    for c in CONSOLES:
        add_to_sitemap(f'/best/{c["slug"]}.html')
    patch_existing_pages()
    print(f"\n{len(pages)} best-games pages, {total} games owned across them")
    print("Skipped:")
    print("\n".join(skip_report(systems, reviews)))


if __name__ == "__main__":
    main()
