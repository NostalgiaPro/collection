#!/usr/bin/env python3
"""Rebuild the site after GameEye sync adds or restores games.

    python3 tools/gameye_publish.py

Run automatically by tools/gameye_sync.py whenever data/catalog-home.js changes.
Never deletes files, and checks the published counts before finishing.
"""
import csv
import glob
import os
import re
import runpy
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import sitedata as sd


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8", newline="") as f:
        return f.read()


def write(rel, text):
    with open(os.path.join(ROOT, rel), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rewrite(rel, fn):
    old = read(rel)
    new = fn(old)
    if new != old:
        write(rel, new)


def builder(name):
    def no_delete(path, *args, **kwargs):
        raise RuntimeError(f"GameEye rebuild would delete {path}; stopping")

    os.remove = no_delete
    os.unlink = no_delete
    os.rmdir = no_delete
    path = os.path.join(ROOT, "tools", name + ".py")
    sys.argv = [path]
    runpy.run_path(path, run_name="__main__")


def run(name):
    print(f"running tools/{name}.py", flush=True)
    subprocess.run(
        [sys.executable, os.path.abspath(__file__), "--builder", name],
        cwd=ROOT,
        check=True,
    )


def add_seo_rows(games):
    rel = "tools/data/seo_games.csv"
    path = os.path.join(ROOT, rel)
    with open(path, encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        existing = {r["slug"] for r in reader}
    missing = [g for g in games if g["slug"] not in existing]
    if not missing:
        return
    with open(path, "a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        for g in missing:
            row = {k: "" for k in fields}
            photo = sd.photo_for(g["slug"])
            rel_date = g.get("released")
            row.update({
                "slug": g["slug"],
                "title": g["title"],
                "platform": g["system"],
                "cib": g["cond"],
                "photo_path": photo.lstrip("/") if photo else "",
                "photo_shared_with_n_pages": "0",
                "n_takes_available": "0",
                "year": str(rel_date[2]) if rel_date else "",
                "genre": g.get("genre") or "",
                "publisher": g.get("publisher") or "",
                "developer": g.get("developer") or "",
                "inbound_internal_links": "0",
                "url": "https://thenostalgiapro.com/game/" + g["slug"] + ".html",
            })
            w.writerow(row)


def main():
    _, games = sd.load_shelf()
    n = len(games)
    old = re.search(r'OG_FALLBACK\s*=\s*"/og-image\.png\?v=(\d+)"', read("tools/site_config.py"))
    if not old:
        raise SystemExit("OG_FALLBACK count not found")
    previous = int(old.group(1))

    rewrite("tools/site_config.py", lambda s: re.sub(
        r'(OG_FALLBACK\s*=\s*"/og-image\.png\?v=)\d+',
        lambda m: m.group(1) + str(n), s))
    add_seo_rows(games)

    for name in ("build_console_pages", "build_game_pages", "build_best",
                 "build_daily", "build_search_index", "sync_counts"):
        run(name)

    if previous != n:
        p = str(previous)
        patterns = [
            rf"(?<![\d,])({p})(?= photographed\b)",
            rf"(?<![\d,])({p})(?=-game photographed\b)",
            rf"(?<![\d,])({p})(?= Photographed Shelf Games\b)",
            rf"(?<=og-image\.png\?v=)({p})(?!\d)",
            rf'(?<=data-count="games">)({p})(?=<)',
            rf'(?<=id="shownCount">)({p})(?= games<)',
            rf'(?<=id="gamecount">)({p})(?=<)',
            rf"(?<=FALLBACK_GAMES = )({p})(?=;)",
            rf"(?<=TOTAL_GAMES = )({p})(?=;)",
            rf"(?<=Photographed shelf catalog · )({p})(?= games · 24 owned consoles)",
        ]
        combined = re.compile("|".join(patterns))
        paths = set()
        for pat in ("*.html", "game/*.html", "console/*.html", "best/*.html",
                    "games/*.html", "reviews/*.html", "js/*.js"):
            for full in glob.glob(os.path.join(ROOT, pat)):
                paths.add(os.path.relpath(full, ROOT))
        for rel in sorted(paths):
            rewrite(rel, lambda s: combined.sub(str(n), s))

    rewrite("sw.js", lambda s: re.sub(
        r'(const CACHE = "nostalgiapro-v)(\d+)(";)',
        lambda m: m.group(1) + str(int(m.group(2)) + 1) + m.group(3), s))
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "check_counts.py")],
                   cwd=ROOT, check=True)


if __name__ == "__main__":
    os.chdir(ROOT)
    if len(sys.argv) == 3 and sys.argv[1] == "--builder":
        builder(sys.argv[2])
    else:
        main()
