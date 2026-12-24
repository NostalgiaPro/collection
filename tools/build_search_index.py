#!/usr/bin/env python3
"""Build data/search-index.json for the site-wide Content Router search.

    python3 tools/build_search_index.py

Combines the 870-game shelf, console hubs, Honest and Unpopular Reviews
(X / Substack / local review pages), Best Games ranks, YouTube matches,
and the movie / TV / music / comics shelves. Random Game uses the same
file and only keeps slugs whose /game/<slug>.html page exists.
"""
import csv
import json
import os
import re
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd

ROOT = sd.ROOT
OUT = os.path.join(ROOT, "data", "search-index.json")

BEST_PAGES = {
    "nes-games.html": "NES",
    "snes-games.html": "SNES",
    "sega-genesis-games.html": "GEN",
    "n64-games.html": "N64",
    "ps1-games.html": "PS1",
    "gamecube-games.html": "GCN",
    "original-xbox-games.html": "Xbox",
    "xbox-360-games.html": "360",
}

SYS_SHORT = {
    "NES": "NES",
    "SNES": "SNES",
    "Nintendo 64": "N64",
    "GameCube": "GCN",
    "Nintendo Switch": "Switch",
    "Nintendo Switch 2": "Switch 2",
    "Nintendo 3DS": "3DS",
    "Nintendo DS": "DS",
    "Game Boy": "GB",
    "Game Boy Color": "GBC",
    "PlayStation 1": "PS1",
    "PlayStation 2": "PS2",
    "PlayStation 3": "PS3",
    "PlayStation 4": "PS4",
    "PSP": "PSP",
    "Sega Genesis": "GEN",
    "Sega Saturn": "SAT",
    "Sega Dreamcast": "DC",
    "Sega Master System": "SMS",
    "Xbox": "Xbox",
    "Xbox 360": "360",
    "Xbox One": "XB1",
    "Xbox Series X/S": "XSX",
    "Xbox Series X|S": "XSX",
    "Wii": "Wii",
    "PC": "PC",
    "Famicom": "FC",
    "Atari 7800+": "7800",
}

MEDIA_PAGE = {
    "film": "/movies.html",
    "tv": "/tv.html",
    "music": "/music.html",
    "comics & books": "/comics.html",
    "book": "/books.html",
    "board game": "/boardgames.html",
    "trading card": "/cards.html",
}


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def best_ranks():
    """slug -> '#N SYS' from the Best Games pages."""
    ranks = {}
    best_dir = os.path.join(ROOT, "best")
    for fname, label in BEST_PAGES.items():
        path = os.path.join(best_dir, fname)
        if not os.path.exists(path):
            continue
        html = open(path, encoding="utf-8").read()
        for m in re.finditer(
            r'<li value="(\d+)">[\s\S]*?href="/game/([^"]+)\.html"', html
        ):
            slug = m.group(2)
            ranks.setdefault(slug, "#%s %s" % (m.group(1), label))
    return ranks


def youtube_ids():
    path = os.path.join(ROOT, "tools", "data", "seo_games.csv")
    out = {}
    if not os.path.exists(path):
        return out
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            slug = (row.get("slug") or "").strip()
            vid = (row.get("youtube_id") or "").strip()
            conf = (row.get("match_confidence") or "").strip()
            fuzzy = (row.get("fuzzy_flag") or "").strip()
            if slug and vid and conf == "high" and not fuzzy:
                out[slug] = vid
    return out


def media_index():
    src = sd.read("index.html")
    m = re.search(r"const MEDIA_INDEX = (\[.*?\]);", src)
    if not m:
        return []
    items = []
    for row in json.loads(m.group(1)):
        kind = row.get("k") or ""
        page = MEDIA_PAGE.get(kind)
        if not page:
            continue
        title = row.get("t") or ""
        items.append({
            "t": title,
            "k": kind,
            "f": row.get("f") or "",
            "h": page + "?q=" + urllib.parse.quote(title),
        })
    return items


def consoles(shelf):
    systems = shelf.get("systems") or []
    games = shelf.get("games") or []
    counts = {}
    for g in games:
        counts[g.get("s")] = counts.get(g.get("s"), 0) + 1
    out = []
    for i, sysinfo in enumerate(systems):
        name = sysinfo.get("n") or ""
        sid = sd.sys_id(name)
        page = "/console/%s.html" % sid
        if not os.path.exists(os.path.join(ROOT, "console", sid + ".html")):
            page = "/consoles.html"
        out.append({
            "t": name,
            "h": page,
            "n": counts.get(i, 0),
            "c": sysinfo.get("c") or "",
        })
    return out


def reviews_by_slug(revs):
    by_slug = {}
    cards = []
    for r in revs:
        page = sd.review_page_path(r["n"], r["title"])
        cards.append({
            "t": r["title"],
            "n": r["n"],
            "sc": r.get("score"),
            "h": page,
            "x": r.get("url") or "",
            "ss": r.get("substack_url") or "",
            "sys": (r.get("systems") or [r.get("posted_system") or ""])[0],
        })
        for s in r.get("shelf") or []:
            slug = s.get("slug")
            if slug:
                by_slug[slug] = r
    return by_slug, cards


def ranked_fallback(nkey, ranked):
    rows = ranked.get(nkey) or []
    if not rows:
        return ""
    title, pos = rows[0]
    short = ""
    for needle, label in (
        ("Nintendo 64", "N64"),
        ("SNES", "SNES"),
        ("NES", "NES"),
        ("Genesis", "GEN"),
        ("PlayStation 1", "PS1"),
        ("GameCube", "GCN"),
        ("Xbox 360", "360"),
        ("original Xbox", "Xbox"),
        ("Zelda", "Zelda"),
        ("Mario", "Mario"),
    ):
        if needle.lower() in title.lower():
            short = label
            break
    if not short:
        short = title.split()[0] if title else ""
    return "#%s %s" % (pos, short)


def main():
    shelf = load_json(os.path.join(ROOT, "data", "shelf-games.json"))
    revs = load_json(os.path.join(ROOT, "tools", "data", "reviews.json"))
    systems, loaded = sd.load_shelf()
    ranked = {}
    src = sd.read("index.html")
    m = re.search(r"const RANKED = (\{.*?\});", src)
    if m:
        ranked = json.loads(m.group(1))
    by_slug, review_cards = reviews_by_slug(revs)
    best = best_ranks()
    yt = youtube_ids()
    sys_names = [s.get("n") or "" for s in (shelf.get("systems") or [])]
    loaded_by_slug = {g["slug"]: g for g in loaded}

    games = []
    random_pool = []
    missing = []
    for g in shelf.get("games") or []:
        slug = g.get("k") or ""
        page = os.path.join(ROOT, "game", slug + ".html")
        exists = bool(slug) and os.path.isfile(page)
        if not exists:
            missing.append(slug)
            continue
        sys_name = sys_names[g["s"]] if isinstance(g.get("s"), int) and g["s"] < len(sys_names) else ""
        rev = by_slug.get(slug)
        cover = g.get("i") or ""
        if cover and not os.path.exists(os.path.join(ROOT, cover)):
            cover = ""
        rank = best.get(slug) or ""
        if not rank:
            meta = loaded_by_slug.get(slug) or {}
            rank = ranked_fallback(meta.get("nkey") or sd.nkey(g.get("d") or g.get("t") or ""), ranked)
        item = {
            "k": slug,
            "t": g.get("d") or g.get("t") or slug,
            "s": sys_name,
            "ssys": SYS_SHORT.get(sys_name, sys_name),
            "y": g.get("y") or "",
            "i": cover,
            "h": "/game/%s.html" % slug,
        }
        if rev:
            if rev.get("score") is not None:
                item["sc"] = rev["score"]
            item["rv"] = sd.review_page_path(rev["n"], rev["title"])
            if rev.get("url"):
                item["x"] = rev["url"]
            if rev.get("substack_url"):
                item["sub"] = rev["substack_url"]
        if rank:
            item["rk"] = rank
        if slug in yt:
            item["yt"] = "https://www.youtube.com/watch?v=" + yt[slug]
        games.append(item)
        random_pool.append(slug)

    index = {
        "games": games,
        "random": random_pool,
        "consoles": consoles(shelf),
        "reviews": review_cards,
        "media": media_index(),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print("search-index: %d games, %d random, %d consoles, %d reviews, %d media"
          % (len(games), len(random_pool), len(index["consoles"]),
             len(review_cards), len(index["media"])))
    if missing:
        print("search-index: skipped %d shelf slugs with no game page" % len(missing))
    if len(random_pool) != len(shelf.get("games") or []):
        print("search-index: random pool is smaller than the shelf")


if __name__ == "__main__":
    main()
