#!/usr/bin/env python3
"""Build console/<id>.html: one page per console with what's on the shelf
past the handful of games everybody names for it.

    python3 tools/build_console_pages.py

Two parts per page:

1. RC's own "the library goes deeper" thread for that console, if he
   posted one (Genesis, SNES and N64 so far): the opening post, the ten
   games in his order with his text for each, and his closing post, all
   quoted as posted and linked to X. Found in tools/data/x_posts.json: a
   thread-starting post that mentions the "library" and has a run of
   "No <game>." sentences, for a system named in it.

2. The shelf, A to Z:
     - on a console with RC's thread, "Also on the shelf" is every game
       owned except the "usual few" his thread names ("No Sonic. No
       Streets of Rage. ..."), exactly as posted (every shelf game whose
       title contains a name), and the ten games from part 1;
     - on every other console, every game owned, A to Z, nothing left out.

Every console with at least one game gets a page, including the small
shelves (Famicom, Switch 2, Game & Watch, Master System, Atari 7800+,
Intellivision, Arcade1Up) so those games are not left without a console
page. Safe to re-run; re-run build_game_pages.py afterwards to refresh
sitemap.xml."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd
import site_config as cfg
from pagekit import wordmark, head, nav, FOOT_JS, BODY_JS, post_date, clean_post_text, post_block, NAV_CSS, FOOT_CSS, elsewhere
from postmatch import Matcher, SYS_ALIASES

esc = sd.esc
OUT = os.path.join(sd.ROOT, "console")
MIN_GAMES = 1       # every console on the shelf gets a page

CSS = """  .crumb{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.08em;margin:30px 0 0}
  .crumb a{color:var(--dim);text-decoration:none}
  .crumb a:hover{color:var(--hot)}
  h1{color:var(--c)}
  .sec{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.1em;color:var(--c);margin:44px 0 6px}
  .why{font-size:14px;color:var(--dim);margin:0 0 18px;max-width:70ch}
  .why a{color:var(--dim)}
  .pick{display:grid;grid-template-columns:110px 1fr;gap:18px;margin:0 0 16px;background:var(--bg2);
    border:1px solid var(--line);border-left:4px solid var(--c);border-radius:2px;padding:16px}
  .pick img,.pick .nopic{width:110px;border:1px solid var(--line);border-radius:2px;display:block}
  .pick .nopic{aspect-ratio:3/4;border-style:dashed;display:flex;align-items:center;justify-content:center;
    font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim);text-align:center;padding:6px}
  .pick h3{font-family:"Titillium Web",sans-serif;font-size:20px;margin:0 0 8px;line-height:1.25}
  .pick h3 a{color:inherit;text-decoration:none}
  .pick h3 a:hover{color:var(--c)}
  .pick h3 em{font-style:normal;font-family:"Righteous",sans-serif;font-size:12px;color:var(--c);margin-right:10px}
  .pick blockquote{margin:0;white-space:pre-line;font-size:14.5px}
  .pick .meta{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.05em;color:var(--dim);margin:12px 0 0;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  .pick .meta a{color:var(--dim);text-decoration:none;border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .pick .meta a:hover{border-color:var(--hot);color:var(--hot)}
  .shelfgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:14px;margin:8px 0 0}
  .tile{text-decoration:none;color:inherit;display:block}
  .tile .im{aspect-ratio:3/4;background:var(--panel) center/cover no-repeat;border:1px solid var(--line);border-radius:2px;
    display:flex;align-items:center;justify-content:center;font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim);
    text-align:center;padding:6px}
  .tile:hover .im{border-color:var(--c)}
  .tile span{display:block;font-size:14px;line-height:1.3;margin-top:6px}
  .famous{font-size:14px;color:var(--dim)}
  .famous a{color:var(--dim)}
  @media (max-width:600px){ .pick{grid-template-columns:80px 1fr} .pick img,.pick .nopic{width:80px}
    .shelfgrid{grid-template-columns:repeat(3,1fr)} }
"""

def find_threads(posts, matcher):
    """{system name: thread dict} for RC's 'library goes deeper' threads."""
    by_parent = {}
    for p in posts:
        if p.get("reply_to"):
            by_parent.setdefault(p["reply_to"], []).append(p)
    threads = {}
    for p in posts:
        t = p["text"]
        if p.get("reply_to") or "library" not in t.lower():
            continue
        nos = re.findall(r"\bNo ([A-Z0-9][^.!?\n]{1,40})\.", t)
        if len(nos) < 2:
            continue
        head = " ".join(t.split("\n")[:3]).lower()
        named = [v for k, v in SYS_ALIASES.items() if re.search(r"\b" + re.escape(k) + r"\b", head)]
        named = [n for n in named if n not in ("NES",) or "snes" not in head]
        if not named:
            continue
        system = max(set(named), key=lambda n: len(n))  # most specific
        # walk the reply chain
        chain, cur = [], p["id"]
        while by_parent.get(cur):
            nxt = sorted(by_parent[cur], key=lambda x: x["created_at"])[0]
            chain.append(nxt); cur = nxt["id"]
        entries, closers = [], []
        for c in chain:
            lines = [l for l in c["text"].split("\n") if l.strip()]
            title = clean_post_text(lines[0]).strip()
            games = [g for g in matcher.match_piece(title) if g["system"] == system]
            if not games and len(lines) > 1:   # "The Strike Trilogy" / "Desert Strike, Jungle Strike, Urban Strike"
                for piece in lines[1].split(","):
                    games += [g for g in matcher.match_piece(piece.strip()) if g["system"] == system]
            if games or not closers and len(entries) < 10 and len(lines) > 1 and len(title) < 60 and not title.endswith("."):
                entries.append({"post": c, "title": title, "games": games})
            else:
                closers.append(c)
        if len(entries) >= 5:
            threads[system] = {"root": p, "nos": [n.strip() for n in nos], "entries": entries, "closers": closers}
    return threads


HW_PHOTO = {
    "NES": "/images/nintendo-entertainment-system-console.webp",
    "Famicom": "/images/famicom-console.webp",
    "SNES": "/images/super-nintendo-console.webp",
    "Nintendo 64": "/images/nintendo-64-console.webp",
    "GameCube": "/images/nintendo-gamecube-console.webp",
    "Nintendo DS": "/images/nintendo-ds-console.webp",
    "Wii": "/images/nintendo-wii-console.webp",
    "PlayStation 1": "/images/sony-playstation-console.webp",
    "PlayStation 2": "/images/playstation-2-console.webp",
    "PlayStation 3": "/images/playstation-3-console.webp",
    "PlayStation 4": "/images/playstation-4-console.webp",
    "Xbox": "/images/xbox-console.webp",
    "Xbox 360": "/images/xbox-360-console.webp",
    "Xbox One": "/images/xbox-one-x-console.webp",
    "Xbox Series X/S": "/images/xbox-series-x-console.webp",
    "Sega Genesis": "/images/sega-genesis-console.webp",
    "Sega Dreamcast": "/images/sega-dreamcast-console.webp",
    "Sega Saturn": "/images/sega-saturn-console.webp",
    "Atari 2600": "/images/e-t-the-extra-terrestrial-boxed-atari-2600.webp",
    "Atari 7800+": "/images/atari-7800-console.webp",
    # No hardware photo on file: use a real photographed copy from that shelf.
    "Game Boy Color": "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp",
    "Nintendo 3DS": "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp",
    "Nintendo Switch": "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp",
    "Nintendo Switch 2": "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp",
    "PC": "/images/battlefield-2-pc.webp",
    "Game Boy": "/images/tetris-game-boy.webp",
    "PSP": "/images/metal-gear-solid-peace-walker-limited-edition-psp.webp",
    "Sega Master System": "/images/ghostbusters-sega-master-system.webp",
    "Intellivision": "/images/pitfall-intellivision.webp",
    "Game & Watch": "/images/super-mario-bros-game-watch-game-watch.webp",
    "Arcade1Up": "/images/arcade1up-teenage-mutant-ninja-turtles-turtles-in-time-arcade-machine-arcade1up.webp",
}
HW_YEAR = {
    "NES": 1985, "Famicom": 1983, "SNES": 1991, "Nintendo 64": 1996, "GameCube": 2001,
    "Game Boy Color": 1998, "Nintendo DS": 2004, "Nintendo 3DS": 2011, "Wii": 2006,
    "Nintendo Switch": 2017, "Nintendo Switch 2": 2025, "PlayStation 1": 1995,
    "PlayStation 2": 2000, "PlayStation 3": 2006, "PlayStation 4": 2013, "Xbox": 2001,
    "Xbox 360": 2005, "Xbox One": 2013, "Xbox Series X/S": 2020, "Sega Genesis": 1989,
    "Sega Dreamcast": 1999, "Sega Saturn": 1995,
}
BEST_SLUG = {
    "NES": "nes-games", "SNES": "snes-games", "Sega Genesis": "sega-genesis-games",
    "Nintendo 64": "n64-games", "PlayStation 1": "ps1-games", "GameCube": "gamecube-games",
    "Xbox": "original-xbox-games", "Xbox 360": "xbox-360-games",
}


def cond_key(g):
    c = (g.get("cond") or "").strip().lower()
    if c == "sealed":
        return "sealed"
    if c in ("cib", "cib+"):
        return "cib"
    if c.startswith("missing") or c in ("partial", "manual only"):
        return "part"
    return "loose"


def tile(g):
    ph = sd.thumb_for(sd.photo_for(g["slug"]))
    im = (f'<div class="im" style="background-image:url(\'{esc(ph)}\')"></div>' if ph
          else f'<div class="im">No photo yet</div>')
    year = ""
    if g.get("released") and g["released"][-1]:
        year = str(g["released"][-1])
    reviewed = "1" if g.get("review") else "0"
    ranked = "1" if g.get("ranks") else "0"
    return (
        f'<a class="tile" href="/game/{g["slug"]}.html" data-cond="{cond_key(g)}" '
        f'data-year="{esc(year)}" data-reviewed="{reviewed}" data-ranked="{ranked}" '
        f'data-title="{esc(g["title"])}">{im}<span>{esc(g["title"])}</span></a>'
    )


def best_strip(system_name):
    slug = BEST_SLUG.get(system_name)
    if not slug:
        return ""
    path = os.path.join(sd.ROOT, "best", slug + ".html")
    if not os.path.exists(path):
        return ""
    src = open(path, encoding="utf-8").read()
    items = re.findall(
        r'<li value="(\d+)">[\s\S]*?<img[^>]+src="([^"]+)"[\s\S]*?<h2><a href="([^"]+)">([^<]+)</a>',
        src,
    )[:6]
    if not items:
        return ""
    cards = []
    for n, img, href, title in items:
        cards.append(
            f'<a href="{esc(href)}"><img src="{esc(sd.thumb_for(img))}" alt="" loading="lazy" decoding="async" width="240" height="320">'
            f'<b>{esc(title)}</b><em>#{esc(n)}</em></a>'
        )
    return (
        '<section class="hub-strip"><h2>Best Games on This System</h2>'
        f'<p class="why"><a href="/best/{slug}.html">See the full ranking</a></p>'
        '<div class="hub-rail">' + "".join(cards) + "</div></section>\n"
    )


def review_strip(system_name, games):
    slugs = {g["slug"] for g in games}
    path = os.path.join(sd.DATA, "reviews.json")
    if not os.path.exists(path):
        return ""
    rows = []
    for r in json.load(open(path, encoding="utf-8")):
        if r.get("kind") != "game":
            continue
        hit = next((s for s in (r.get("shelf") or []) if s.get("slug") in slugs), None)
        if not hit:
            continue
        href = sd.review_page_path(r["n"], r["title"])
        photo = sd.thumb_for(sd.photo_for(hit["slug"]) or "") or ""
        img = f'<img src="{esc(photo)}" alt="" loading="lazy" decoding="async" width="240" height="320">' if photo else '<div class="hub-ph"></div>'
        score = r.get("score")
        rows.append((r["n"], f'<a href="{esc(href)}">{img}<b>{esc(r["title"])}</b>'
                     f'<em>No. {r["n"]}' + (f" · {score}/5" if score is not None else "") + "</em></a>"))
    rows.sort(key=lambda x: -x[0])
    rows = [h for _, h in rows[:8]]
    if not rows:
        return ""
    return (
        '<section class="hub-strip"><h2>RC\'s Reviews on This System</h2>'
        '<div class="hub-rail">' + "".join(rows) + "</div></section>\n"
    )


def entry_text(post, title):
    """Post text minus the title line it starts with (shown as the heading)."""
    lines = post["text"].split("\n")
    i = next(i for i, l in enumerate(lines) if l.strip())
    return clean_post_text("\n".join(lines[i + 1:])).strip()


def build_page(sysinfo, games, thread, matcher):
    name, sid, color = sysinfo["name"], sysinfo["id"], sysinfo["color"]
    n = len(games)
    h = []
    games_txt = "1 game" if n == 1 else f"{n} games"
    desc = f"My {name} photographed shelf catalog: {games_txt}, with the condition of each copy" + (", and my thread on the rest of the {0} library.".format(name) if thread else ".")
    # share picture: the console's best-ranked game that has a photo (else the site card)
    pick = sorted((g for g in games if sd.photo_for(g["slug"])),
                  key=lambda g: (min((r[1] for r in g.get("ranks") or [] if isinstance(r[1], int)), default=999), g["title"]))
    card = pick[0] if pick else None
    page_url = f"{cfg.SITE_URL}/console/{sid}.html"
    con_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "name": f"{name} Photographed Shelf Catalog ({games_txt})",
                "url": page_url,
                "description": desc,
                "isPartOf": {"@type": "WebSite", "name": "The Nostalgia Pro", "url": cfg.SITE_URL + "/"},
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home", "item": cfg.SITE_URL + "/"},
                    {"@type": "ListItem", "position": 2, "name": "Consoles", "item": cfg.SITE_URL + "/consoles.html"},
                    {"@type": "ListItem", "position": 3, "name": name, "item": page_url},
                ],
            },
        ],
    }
    ld_tag = '<script type="application/ld+json">\n' + json.dumps(con_ld, ensure_ascii=False, indent=2).replace("<", "\\u003c") + '\n</script>\n'
    page_head = head(f"{name} Photographed Shelf Catalog ({games_txt}) | The Nostalgia Pro", desc, f"/console/{sid}.html", sd.photo_for(card["slug"]) if card else None,
                  "1100px", CSS + NAV_CSS + FOOT_CSS,
                  image_alt=f"{card['title']}, one of my {name} games" if card else None).replace("</head>\n", ld_tag + "</head>\n", 1)
    page_head = page_head.replace("</head>",
        '<link rel="stylesheet" href="/css/console-hub.css?v=258">\n'
        '<link rel="stylesheet" href="/css/challenge-card.css">\n</head>', 1)
    h.append(page_head)
    h.append(f'<body style="--c:{color}">\n' + BODY_JS + f'<div class="wrap">\n\n<header>\n  ' + wordmark() + '\n')
    h.append(nav("/consoles.html", collapse=True))
    h.append(f'  <p class="crumb"><a href="/consoles.html">&larr; All consoles</a></p>\n')
    complete = sum(1 for g in games if cond_key(g) == "cib")
    loose = sum(1 for g in games if cond_key(g) in ("loose", "part"))
    sealed = sum(1 for g in games if cond_key(g) == "sealed")
    photo = HW_PHOTO.get(name)
    year = HW_YEAR.get(name)
    era = ""
    if year:
        era = f"{year} · {(year // 10) * 10}s"
    h.append('<div class="hub-banner">')
    if photo:
        hw_shot = photo.endswith("-console.webp")
        alt = f"{name} hardware" if hw_shot else f"{name}, a photographed copy from my shelf"
        h.append(f'<img src="{esc(photo)}" alt="{esc(alt)}" width="360" decoding="async" fetchpriority="high">')
    else:
        h.append('<div></div>')
    h.append(f'<div><h1>{esc(name)}</h1>')
    h.append(f'<p class="standfirst">{n} photographed game{"s" if n != 1 else ""} in the shelf catalog'
             + (f" · launched {year}" if year else "")
             + (f" · {era.split(' · ')[-1]} hardware" if era else "") + ".</p>")
    h.append('<div class="hub-stats">'
             f'<span><b>{n}</b> photographed</span>'
             f'<span><b>{complete}</b> complete</span>'
             f'<span><b>{loose}</b> loose</span>'
             f'<span><b>{sealed}</b> sealed</span>'
             + (f'<span><b>{year}</b> era / year</span>' if year else "")
             + "</div>")
    if BEST_SLUG.get(name):
        h.append(f'<p class="standfirst"><a class="hub-best" href="/best/{BEST_SLUG[name]}.html">{esc(name)} best games</a></p>')
        h.append('<button type="button" class="np-challenge-launch" id="hubChallenge">Share / Challenge My List</button>')
    h.append("</div></div>\n")
    h.append("</header>\n")
    h.append(best_strip(name))
    h.append(review_strip(name, games))

    shown = set()
    if thread:
        root = thread["root"]
        h.append(f'\n<p class="sec">THE {esc(name.upper())} LIBRARY GOES DEEPER</p>\n')
        h.append('<p class="why">My thread from X, as posted.</p>\n')
        h.append(post_block(root, color) + "\n")
        for i, e in enumerate(thread["entries"], 1):
            p = e["post"]
            gs = e["games"]
            for g in gs:
                shown.add(g["slug"])
            ph = sd.thumb_for(sd.photo_for(gs[0]["slug"])) if gs else None
            pic = (f'<img loading="lazy" decoding="async" width="220" height="292" src="{esc(ph)}" alt="{esc(gs[0]["title"])}">' if ph
                   else f'<div class="nopic">{"No photo yet" if gs else "Not on the shelf"}</div>')
            title = esc(e["title"])
            if len(gs) == 1:
                title = f'<a href="/game/{gs[0]["slug"]}.html">{title}</a>'
            h.append(f'<div class="pick"><div>{pic}</div><div>\n  <h3><em>{i}</em>{title}</h3>\n'
                     f'  <blockquote>{esc(entry_text(p, e["title"]))}</blockquote>\n  <p class="meta">'
                     f'<span>{post_date(p["created_at"])}</span>'
                     f'<a href="https://x.com/{cfg.X_HANDLE}/status/{p["id"]}" target="_blank" rel="noopener">View on X</a>')
            if len(gs) > 1:
                for g in gs:
                    h.append(f'<a href="/game/{g["slug"]}.html">{esc(g["title"])}</a>')
            h.append('</p>\n</div></div>\n')
        for c in thread["closers"]:
            h.append(post_block(c, color) + "\n")

    # the "usual few": only where RC's own thread names them, exactly as posted
    famous, why = [], ""
    if thread:
        for x in thread["nos"]:
            exact = [g for g in matcher.match_piece(x) if g["system"] == name]
            if exact:      # "Mario 64" is Super Mario 64, not Dr. Mario 64; sequels that start
                           # with the same name count too ("Streets of Rage 2")
                keys = {g["nkey"] for g in exact}
                famous += [g for g in games if any(g["nkey"] == k or g["nkey"].startswith(k + " ") for k in keys)]
            else:          # "Sonic", "Mario Kart": every title with that name in it
                k = sd.nkey(x)
                famous += [g for g in games if re.search(r"(^| )" + re.escape(k) + r"( |$)", g["nkey"])]
        why = (f'Leaving out the games my thread names as the ones everybody played '
               f'(&ldquo;{esc(" ".join("No " + x + "." for x in thread["nos"]))}&rdquo;) and the ten above.')
    fam = {g["slug"] for g in famous}
    rest = sorted((g for g in games if g["slug"] not in fam and g["slug"] not in shown),
                  key=lambda g: g["nkey"])
    # Hub shelf lists every owned game so the filter pills can find Complete / Loose / Sealed copies.
    shelf_games = sorted(games, key=lambda g: g["nkey"])
    h.append(f'\n<section class="hub-shelf"><h2>Shelf · {len(shelf_games)} games</h2>\n')
    h.append('<div class="hub-tools" id="hubPills">'
             '<button type="button" data-mode="all" aria-pressed="true">All</button>'
             '<button type="button" data-mode="complete" aria-pressed="false">Complete</button>'
             '<button type="button" data-mode="loose" aria-pressed="false">Loose</button>'
             '<button type="button" data-mode="sealed" aria-pressed="false">Sealed</button>'
             '<button type="button" data-mode="reviewed" aria-pressed="false">Reviewed</button>'
             '<button type="button" data-mode="ranked" aria-pressed="false">Ranked</button>'
             '<select id="hubSort" aria-label="Sort shelf">'
             '<option value="title">Sort by title</option>'
             '<option value="year-desc">Year (Newest)</option>'
             '<option value="year">Year (Oldest)</option></select>'
             '<input id="hubFilter" type="search" placeholder="Filter titles" aria-label="Filter titles">'
             '</div>\n')
    h.append('<div class="hub-grid shelfgrid" id="hubGrid">\n' + "\n".join(tile(g) for g in shelf_games) + '\n</div>\n')
    if thread:
        h.append(f'<p class="why">{why}</p>\n')
    h.append("</section>\n")
    h.append("\n" + elsewhere())
    h.append('\n<footer>\n  <p>The Nostalgia Pro. <a href="/consoles.html">All consoles</a> &middot; '
             f'<a href="https://x.com/{cfg.X_HANDLE}" target="_blank" rel="noopener">@{cfg.X_HANDLE} on X</a></p>\n</footer>\n\n</div>\n')
    h.append('<script src="/js/console-hub.js?v=256"></script>\n')
    h.append('<script src="/js/challenge-card.js"></script>\n')
    if BEST_SLUG.get(name):
        h.append(
            "<script>document.getElementById('hubChallenge')&&document.getElementById('hubChallenge')"
            ".addEventListener('click',function(){if(!window.npChallenge)return;"
            "var cards=[].slice.call(document.querySelectorAll('.hub-strip .hub-rail a')).slice(0,5).map(function(a,i){"
            "var img=a.querySelector('img');return {rank:i+1,title:(a.querySelector('b')||{}).textContent||'',"
            "cover:img?img.getAttribute('src'):'',href:a.getAttribute('href'),"
            "slug:(a.getAttribute('href')||'').replace(/^\\/game\\//,'').replace(/\\.html$/,'')};});"
            "var pool=[].slice.call(document.querySelectorAll('#hubGrid a')).map(function(a){"
            "var img=a.querySelector('.im');var bg=img?img.style.backgroundImage:'';"
            "var cover=(bg.match(/url\\(['\\\"]?(.*?)['\\\"]?\\)/)||[])[1]||'';"
            "return {title:a.getAttribute('data-title'),cover:cover,href:a.getAttribute('href'),"
            "slug:(a.getAttribute('href')||'').replace(/^\\/game\\//,'').replace(/\\.html$/,'')};});"
            "window.npChallenge.open({kind:'console',title:'Best " + name.replace("'", "\\'") + " Games',"
            "shareText:'The Nostalgia Pro\\'s Top 5 " + name.replace("'", "\\'") + " Games — thenostalgiapro.com/console/" + sid + ".html',"
            "picks:cards,pool:pool,count:Math.min(5,cards.length||5)});});</script>\n"
        )
    h.append(FOOT_JS)
    return "".join(h), len(rest), len(famous)


def main():
    systems, games = sd.load_shelf()
    matcher = Matcher(games)
    threads = find_threads(sd.load_posts(), matcher)
    os.makedirs(OUT, exist_ok=True)
    keep = set()
    for s in systems:
        gs = [g for g in games if g["system"] == s["name"]]
        if len(gs) < MIN_GAMES:
            continue
        html, nrest, nfam = build_page(s, gs, threads.get(s["name"]), matcher)
        keep.add(s["id"] + ".html")
        open(os.path.join(OUT, s["id"] + ".html"), "w", encoding="utf-8").write(html)
        t = threads.get(s["name"])
        print(f"  {s['name']:<18} {len(gs):>3} games, {nfam} left out, {nrest} listed"
              + (f", thread {t['root']['id']} ({len(t['entries'])} picks)" if t else ""))
    for f in os.listdir(OUT):
        if f.endswith(".html") and f not in keep:
            os.remove(os.path.join(OUT, f))
    print(f"{len(keep)} console pages, {len(threads)} with RC's thread")


if __name__ == "__main__":
    main()
