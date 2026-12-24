#!/usr/bin/env python3
"""Normalize RC's Dec 21, 2026 Top 3 games per year (1985-2026).

    python3 tools/build_timeline.py

Reads the hand-ranked order from the bot export when it is present, then
matches each title to data/shelf-games.json for slug, console, year, and
cover. ranked_order.json is the source of truth for #1 -> #2 -> #3.
rc_picks.json supplies platform / tier metadata only.
"""
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "timeline-top3.json")
EXPORT_CANDIDATES = [
    "/cursor/stores/bot/top3year_export",
    os.path.join(ROOT, "tools", "data", "top3year_export"),
]

PLATFORM_ALIASES = {
    "nes": "NES",
    "nintendo": "NES",
    "famicom": "Famicom",
    "snes": "SNES",
    "super nintendo": "SNES",
    "n64": "Nintendo 64",
    "nintendo 64": "Nintendo 64",
    "gamecube": "GameCube",
    "game boy": "Game Boy",
    "game boy color": "Game Boy Color",
    "nintendo ds": "Nintendo DS",
    "nintendo 3ds": "Nintendo 3DS",
    "wii": "Wii",
    "nintendo switch": "Nintendo Switch",
    "nintendo switch 2": "Nintendo Switch 2",
    "playstation": "PlayStation 1",
    "playstation 1": "PlayStation 1",
    "ps1": "PlayStation 1",
    "psx": "PlayStation 1",
    "playstation 2": "PlayStation 2",
    "ps2": "PlayStation 2",
    "playstation 3": "PlayStation 3",
    "ps3": "PlayStation 3",
    "playstation 4": "PlayStation 4",
    "ps4": "PlayStation 4",
    "psp": "PSP",
    "xbox": "Xbox",
    "original xbox": "Xbox",
    "xbox 360": "Xbox 360",
    "xbox one": "Xbox One",
    "xbox series x/s": "Xbox Series X/S",
    "xbox series x": "Xbox Series X/S",
    "sega genesis": "Sega Genesis",
    "genesis": "Sega Genesis",
    "sega dreamcast": "Sega Dreamcast",
    "dreamcast": "Sega Dreamcast",
    "sega saturn": "Sega Saturn",
    "saturn": "Sega Saturn",
    "pc": "PC",
}


def fold(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\s*\[[^\]]*\]", "", s)
    s = re.sub(r"^the\s+", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def export_dir():
    for path in EXPORT_CANDIDATES:
        if os.path.isfile(os.path.join(path, "ranked_order.json")):
            return path
    return None


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def system_name(raw, systems):
    if not raw:
        return None
    key = fold(raw)
    if key in PLATFORM_ALIASES:
        return PLATFORM_ALIASES[key]
    for s in systems:
        if fold(s["n"]) == key:
            return s["n"]
    return raw


def score_match(game, title, platform, year, systems):
    names = [game.get("d") or "", game.get("t") or ""]
    keys = {fold(n) for n in names if n}
    want = fold(title)
    if want not in keys and not any(want == k or k.startswith(want + " ") or want.startswith(k + " ") for k in keys):
        # allow "legend of zelda" vs "legend of zelda ocarina of time" only when exact-ish
        if not any(k == want or k.replace(" the ", " ") == want for k in keys):
            return None
        if want not in keys:
            return None
    sys_name = systems[game["s"]]["n"]
    score = 0
    if want in keys:
        score += 50
    if platform and sys_name == platform:
        score += 30
    if year and game.get("y") == year:
        score += 20
    # Prefer the plain copy over Greatest Hits / Player's Choice when both match.
    title_l = (game.get("t") or "").lower()
    if "[" in title_l:
        score -= 4
    if game.get("ph"):
        score += 2
    return score


def match_game(title, platform, year, games, systems):
    best = None
    best_score = -1
    for g in games:
        sc = score_match(g, title, platform, year, systems)
        if sc is None:
            continue
        if sc > best_score:
            best, best_score = g, sc
    if best:
        return best
    # Looser fallback: nkey containment on the same platform.
    want = fold(title)
    pool = []
    for g in games:
        sys_name = systems[g["s"]]["n"]
        if platform and sys_name != platform:
            continue
        keys = {fold(g.get("d") or ""), fold(g.get("t") or "")}
        if any(want == k or k.startswith(want) or want.startswith(k) for k in keys if k):
            pool.append(g)
    if not pool and platform:
        return match_game(title, None, year, games, systems)
    if not pool:
        return None
    pool.sort(key=lambda g: (
        0 if g.get("y") == year else 1,
        0 if "[" not in (g.get("t") or "") else 1,
        len(g.get("t") or ""),
    ))
    return pool[0]


def cover_for(game):
    if not game:
        return None
    path = game.get("i") or ""
    disk = os.path.join(ROOT, path)
    if path and os.path.exists(disk):
        return "/" + path.lstrip("/")
    slug = game.get("k")
    for ext in (".webp", ".jpg"):
        rel = f"images/{slug}{ext}"
        if os.path.exists(os.path.join(ROOT, rel)):
            return "/" + rel
    return "/" + path.lstrip("/") if path else None


def pick_meta(picks, year, title):
    want = fold(title)
    for p in picks:
        if int(p.get("year") or 0) == int(year) and fold(p.get("title")) == want:
            return p
    return {}


def main():
    src = export_dir()
    if not src:
        if os.path.exists(OUT):
            print("build_timeline: export missing, keeping existing", OUT)
            return 0
        print("build_timeline: ranked_order.json not found", file=sys.stderr)
        return 1

    ranked = load_json(os.path.join(src, "ranked_order.json"))
    picks = load_json(os.path.join(src, "rc_picks.json")) if os.path.exists(os.path.join(src, "rc_picks.json")) else []
    shelf = load_json(os.path.join(ROOT, "data", "shelf-games.json"))
    systems, games = shelf["systems"], shelf["games"]

    years = {}
    unmatched = []
    for year in sorted(ranked, key=lambda y: int(y)):
        rows = []
        for i, title in enumerate(ranked[year], 1):
            meta = pick_meta(picks, year, title)
            platform = system_name(meta.get("platform"), systems)
            game = match_game(title, platform, int(year), games, systems)
            sys_name = systems[game["s"]]["n"] if game else platform
            row = {
                "rank": i,
                "title": title,
                "console": sys_name,
                "year": int(year),
                "tier": meta.get("tier") or meta.get("grade"),
                "slug": game["k"] if game else None,
                "href": f"/game/{game['k']}.html" if game else None,
                "cover": cover_for(game),
                "shelfTitle": (game.get("d") or game.get("t")) if game else title,
            }
            if not game:
                unmatched.append(f"{year} #{i} {title} ({platform})")
            rows.append(row)
        years[str(year)] = rows

    payload = {
        "source": "RC hand-ranked Top 3 games per year, December 21, 2026",
        "order": "ranked_order.json",
        "years": years,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"build_timeline: wrote {OUT} ({len(years)} years)")
    y1998 = years.get("1998") or []
    if y1998:
        print("  1998:", " -> ".join(f"#{r['rank']} {r['title']}" for r in y1998))
    if unmatched:
        print("  unmatched:")
        for line in unmatched:
            print("   ", line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
