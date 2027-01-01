"""Shelf data for Shelf vs. Mine (match.html), Which Came First? (first.html),
the spine shelf and Play tonight.

    python3 tools/build_daily.py

Writes data/shelf-games.json: every game on the shelf (title, system,
condition, photo, release year, beaten, genre, game page, review number).
Same source as everything else: the RAW block in data/catalog-home.js.
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd

ROOT = sd.ROOT
OUT_GAMES = os.path.join(ROOT, "data", "shelf-games.json")


def display_title(t):
    """Drop [edition] tags, e.g. 'Excitebike [5 Screw]' -> 'Excitebike'."""
    return re.sub(r"\s*\[[^\]]*\]", "", t).strip()


def build_games():
    systems, games = sd.load_shelf()
    sys_list = [{"n": s["name"], "c": s["color"]} for s in systems]
    sidx = {s["name"]: i for i, s in enumerate(systems)}
    reviewed = {}
    for n, _t, _s, _score, slugs, _url in sd.load_reviews():
        for k in slugs:
            reviewed.setdefault(k, n)
    # Keep the edition tag in display title when two games on the same system
    # share the same stripped title (e.g. Metroid and Metroid [Classic Series]).
    base_counts = {}
    for g in games:
        key = (display_title(g["title"]).lower(), g["system"])
        base_counts[key] = base_counts.get(key, 0) + 1
    out = []
    for g in games:
        p = sd.photo_for(g["slug"])
        rel = g.get("released")
        stripped = display_title(g["title"])
        disp = g["title"] if base_counts.get((stripped.lower(), g["system"]), 0) > 1 else stripped
        out.append({
            "t": g["title"],
            "d": disp,
            "s": sidx[g["system"]],
            "c": g["cond"],
            "k": g["slug"],
            "i": (p.lstrip("/") if p else None),
            "ph": bool(p and "placeholders" not in p),   # a real photo of my copy
            "y": (rel[2] if rel else None),
            "b": bool(g["beaten"]),
            "g": g.get("genre"),
            "p": os.path.exists(os.path.join(ROOT, "game", g["slug"] + ".html")),
            "rv": reviewed.get(g["slug"]),                 # review number on reviews.html (#r-N)
        })
    return {"systems": sys_list, "games": out}


def main():
    data = build_games()
    os.makedirs(os.path.dirname(OUT_GAMES), exist_ok=True)
    with open(OUT_GAMES, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    n = sum(g["ph"] for g in data["games"])
    print(f"{len(data['games'])} games, {n} with a photo")


if __name__ == "__main__":
    main()
