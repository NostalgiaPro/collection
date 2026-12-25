#!/usr/bin/env python3
"""Compare shelf game counts across the pages that publish them.

    python3 tools/check_counts.py

Reads the RAW block in index.html, data/shelf-games.json, the fallback /
share-image counts on consoles.html and stats.html, and the per-console
counts on /best/. Exits non-zero if any of those disagree.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BEST_SYSTEMS = {
    "nes-games.html": "NES",
    "snes-games.html": "SNES",
    "sega-genesis-games.html": "Sega Genesis",
    "n64-games.html": "Nintendo 64",
    "ps1-games.html": "PlayStation 1",
    "gamecube-games.html": "GameCube",
    "original-xbox-games.html": "Xbox",
    "xbox-360-games.html": "Xbox 360",
}


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def cond_cls(raw):
    c = (raw or "unknown").strip().lower()
    if c in ("cib", "cib+", "sealed"):
        return "cib"
    if c.startswith("missing") or c in ("partial", "manual only"):
        return "part"
    return "loose"


def parse_raw(src, label):
    m = re.search(r"(?:const|var) RAW = `([\s\S]*?)`;", src)
    if not m:
        return None
    systems = {}
    cur = None
    cond = {"cib": 0, "part": 0, "loose": 0}
    for line in m.group(1).split("\n"):
        line = line.strip()
        if not line:
            continue
        if line.startswith("## "):
            cur = line[3:].strip()
            systems.setdefault(cur, 0)
            continue
        if not cur:
            continue
        systems[cur] += 1
        mm = re.search(r"\(([^()]*)\)$", line)
        cond[cond_cls(mm.group(1) if mm else "")] += 1
    total = sum(systems.values())
    return {"label": label, "total": total, "systems": systems, "cond": cond}


def parse_json():
    data = json.loads(read("data/shelf-games.json"))
    names = [s["n"] for s in data["systems"]]
    systems = {n: 0 for n in names}
    cond = {"cib": 0, "part": 0, "loose": 0}
    for g in data["games"]:
        systems[names[g["s"]]] += 1
        cond[cond_cls(g.get("c"))] += 1
    return {
        "label": "data/shelf-games.json",
        "total": len(data["games"]),
        "systems": systems,
        "cond": cond,
    }


def fallback_counts(src, label):
    """OG / no-JS fallbacks that state the photographed shelf catalog size."""
    found = []
    for m in re.finditer(r"(\d{3,4}) (?:photographed )?games (?:on the shelf|in the shelf catalog)", src):
        found.append(int(m.group(1)))
    for m in re.finditer(r'data-count="games"[^>]*>\s*(\d+)', src):
        found.append(int(m.group(1)))
    for m in re.finditer(r'id="gamecount">(\d+)', src):
        found.append(int(m.group(1)))
    return found


def page_reads_json(src):
    return "data/shelf-games.json" in src or "/data/shelf-games.json" in src


def best_counts():
    hub = read("best/index.html")
    hub_m = re.search(r"photographed shelf catalog has (\d+) games across these consoles", hub)
    cards = {
        BEST_SYSTEMS[slug]: int(n)
        for slug, n in re.findall(
            r'href="/best/([^"]+)"[\s\S]*?<p>\d+ picks\. (\d+) ', hub
        )
        if slug in BEST_SYSTEMS
    }
    pages = {}
    for slug, system in BEST_SYSTEMS.items():
        src = read(f"best/{slug}")
        m = re.search(r"shelf catalog has (\d+) games", src)
        pages[system] = int(m.group(1)) if m else None
        meta = re.search(r"from (\d+) photographed", src)
        if meta:
            pages[system + " meta"] = int(meta.group(1))
    return {
        "hub_total": int(hub_m.group(1)) if hub_m else None,
        "hub_cards": cards,
        "pages": pages,
    }


def main():
    errors = []
    catalog_rel = "data/catalog-home.js"
    catalog_path = os.path.join(ROOT, catalog_rel)
    if os.path.exists(catalog_path):
        index_src = read(catalog_rel)
        index = parse_raw(index_src, catalog_rel)
        if not index:
            print("check_counts: data/catalog-home.js has no RAW block", file=sys.stderr)
            return 1
    else:
        index_src = read("index.html")
        index = parse_raw(index_src, "index.html")
        if not index:
            print("check_counts: index.html has no RAW block", file=sys.stderr)
            return 1
    shelf = parse_json()

    if index["total"] != shelf["total"]:
        errors.append(
            f"index.html has {index['total']} games, data/shelf-games.json has {shelf['total']}"
        )
    for name in sorted(set(index["systems"]) | set(shelf["systems"])):
        a, b = index["systems"].get(name, 0), shelf["systems"].get(name, 0)
        if a != b:
            errors.append(f"{name}: index.html {a}, shelf-games.json {b}")
    for k in ("cib", "part", "loose"):
        if index["cond"][k] != shelf["cond"][k]:
            errors.append(
                f"{k}: index.html {index['cond'][k]}, shelf-games.json {shelf['cond'][k]}"
            )

    expect = shelf["total"]
    for rel in ("consoles.html", "stats.html"):
        src = read(rel)
        raw = parse_raw(src, rel)
        if raw:
            if raw["total"] != expect:
                errors.append(f"{rel} RAW has {raw['total']} games, expected {expect}")
            for name, n in shelf["systems"].items():
                if raw["systems"].get(name, 0) != n:
                    errors.append(
                        f"{rel} {name}: {raw['systems'].get(name, 0)}, expected {n}"
                    )
        elif not page_reads_json(src):
            errors.append(f"{rel} neither carries a RAW list nor reads data/shelf-games.json")
        falls = fallback_counts(src, rel)
        if not falls:
            errors.append(f"{rel} has no static fallback/OG game count")
        for n in falls:
            if n != expect:
                errors.append(f"{rel} fallback/OG count {n}, expected {expect}")

    best = best_counts()
    hub_expect = sum(shelf["systems"][s] for s in BEST_SYSTEMS.values())
    if best["hub_total"] != hub_expect:
        errors.append(
            f"/best/ hub total {best['hub_total']}, expected {hub_expect} from shelf-games.json"
        )
    for system, n in shelf["systems"].items():
        if system not in BEST_SYSTEMS.values():
            continue
        card = best["hub_cards"].get(system)
        if card != n:
            errors.append(f"/best/ hub {system}: {card}, expected {n}")
        page_n = best["pages"].get(system)
        if page_n != n:
            errors.append(f"/best/ {system} page: {page_n}, expected {n}")
        meta_n = best["pages"].get(system + " meta")
        if meta_n is not None and meta_n != n:
            errors.append(f"/best/ {system} meta: {meta_n}, expected {n}")

    if errors:
        print("check_counts: mismatch")
        for e in errors:
            print("  " + e)
        return 1

    print(
        f"check_counts: {expect} games "
        f"({shelf['cond']['cib']} complete, {shelf['cond']['loose']} loose) "
        f"agree across the homepage catalog, data/shelf-games.json, consoles.html, stats.html, and /best/"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
