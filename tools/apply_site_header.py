#!/usr/bin/env python3
"""Install the unified sticky header on every public HTML page.

    python3 tools/apply_site_header.py

Adds css/site-header.css and js/site-header.js, removes the old shop bar
and 12–18 button nav grids, and leaves page body content in place.
The Games dropdown (including Timeline) is rendered by js/site-header.js.
Safe to re-run. Test folders, /play/, /preview/, and individual arcade
games are left alone.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SKIP_DIR = re.compile(
    r"(^|/)(?:[^/]*-test|preview|play|ios-app|\.git|node_modules|favicon-options)(/|$)"
)
ARCADE_GAME = re.compile(r"^arcade/(?!index\.html$|trophies(?:/|$)).+")

CSS_TAG = '<link rel="stylesheet" href="/css/site-header.css">'
JS_TAG = '<script src="/js/site-header.js"></script>'
CHROME_RE = re.compile(
    r'\s*<script src="(?:/|\.\./)*site-chrome\.js"(?: defer)?></script>\s*',
    re.I,
)
NAV_MENU_RE = re.compile(
    r'\s*<nav class="navmenu"[\s\S]*?</nav>\s*'
    r'(?:<script>\(function\(\)\{var m=document\.currentScript\.previousElementSibling[\s\S]*?</script>\s*)?'
    r'(?:<noscript><style>\.navmenu[\s\S]*?</style></noscript>\s*)?',
    re.I,
)
NAV_ROW_RE = re.compile(r'\s*<div class="navrow"[^>]*>[\s\S]*?</div>\s*', re.I)
SITE_NAV_HINT = re.compile(
    r"The shelf|The numbers|>Digital<|>Reviews<|>Lists<|>Rankings<|>Best games<|>Movies<|>TV<",
    re.I,
)
WORDMARK_RE = re.compile(r'\s*<p class="wordmark">[\s\S]*?</p>\s*', re.I)
SHOPHEAD_RE = re.compile(
    r'\s*<header class="o1 ht-head shophead">[\s\S]*?</header>\s*'
    r'(?:<script>\s*\(function\(\)\{\s*var d = document\.querySelector\("\.shopmenu"\);[\s\S]*?</script>\s*)?',
    re.I,
)
HOME_FIND_RE = re.compile(
    r'/\* Another page can send us here with \?find=<title> — run it as a search\. \*/\s*'
    r'\(function\(\)\{\s*const want = new URLSearchParams\(location\.search\)\.get\("find"\);[\s\S]*?\}\)\(\);',
)
HOME_SEARCH_INPUT_RE = re.compile(
    r'\s*<input id="q" type="search"[^>]*>\s*'
    r'<p class="hp-qhint" id="qHint">[\s\S]*?</p>\s*'
    r'<button class="btn" id="lucky" type="button">Random game</button>\s*',
)


def skip(rel):
    if rel == "best/n64.html":
        return True
    if SKIP_DIR.search(rel):
        return True
    if rel.startswith("arcade/") and rel != "arcade/index.html" and not rel.startswith("arcade/trophies"):
        return True
    if rel.startswith("google") and rel.endswith(".html"):
        return True
    return False


def pages():
    for dp, dn, fn in os.walk(ROOT):
        rel_dir = os.path.relpath(dp, ROOT).replace(os.sep, "/")
        rel_dir = "" if rel_dir == "." else rel_dir
        if rel_dir and skip(rel_dir + "/index.html") and rel_dir != "arcade" and not rel_dir.startswith("arcade/trophies"):
            dn[:] = []
            continue
        for f in fn:
            if not f.endswith(".html") or f.startswith("google"):
                continue
            rel = (rel_dir + "/" + f).lstrip("/")
            if skip(rel):
                continue
            yield rel


def inject_assets(src):
    if CSS_TAG not in src:
        if 'href="/type.css"' in src:
            src = src.replace(
                '<link rel="stylesheet" href="/type.css">',
                '<link rel="stylesheet" href="/type.css">\n' + CSS_TAG,
                1,
            )
        elif "</head>" in src:
            src = src.replace("</head>", CSS_TAG + "\n</head>", 1)
    src = CHROME_RE.sub("\n", src)
    if JS_TAG not in src:
        if '<script src="/eras.js"></script>' in src:
            src = src.replace(
                '<script src="/eras.js"></script>',
                '<script src="/eras.js"></script>\n' + JS_TAG,
                1,
            )
        elif "<body" in src:
            src = re.sub(r"(<body[^>]*>)", r"\1\n" + JS_TAG, src, count=1)
    return src


def strip_chrome(src, rel):
    src = SHOPHEAD_RE.sub("\n", src)
    src = NAV_MENU_RE.sub("\n", src)
    src = NAV_ROW_RE.sub(lambda m: m.group(0) if not SITE_NAV_HINT.search(m.group(0)) else "\n", src)
    # Keep the homepage photo-strip header; drop duplicate wordmarks elsewhere.
    if rel != "index.html":
        src = WORDMARK_RE.sub("\n", src)
    return src


def patch_home(src):
    src = HOME_FIND_RE.sub(
        "/* Site-wide search lives in the sticky header. ?find= is handled there. */",
        src,
        count=1,
    )
    src = HOME_SEARCH_INPUT_RE.sub("\n", src, count=1)
    src = src.replace(
        '<button class="btn" id="whatnext" type="button">What should I play?</button>',
        '<label class="np-hero-search-label" for="npHeroSearch">Search the collection</label>\n'
        '        <input id="npHeroSearch" type="search" placeholder="Search 870 photographed games, reviews, consoles, movies..." '
        'autocomplete="off" spellcheck="false" aria-label="Search 870 photographed games, reviews, consoles, movies">\n'
        '        <div class="np-results" id="npResultsHero" hidden></div>',
    )
    src = src.replace('class="searchbar"', 'class="searchbar np-hero-search"', 1)
    # Guard homepage search listeners if the old input is gone.
    if 'document.getElementById("q")' in src and 'id="q"' not in src.split("<body", 1)[-1]:
        src = src.replace(
            'const qEl = document.getElementById("q");\n'
            'qEl.addEventListener("input", () => { query = fold(qEl.value.trim()); Q = parseQuery(qEl.value); render(); });',
            'const qEl = document.getElementById("q");\n'
            'if (qEl) qEl.addEventListener("input", () => { query = fold(qEl.value.trim()); Q = parseQuery(qEl.value); render(); });',
        )
        src = src.replace(
            'document.getElementById("lucky").addEventListener("click", () => {',
            'var luckyBtn = document.getElementById("lucky");\n'
            'if (luckyBtn) luckyBtn.addEventListener("click", () => {',
        )
    return src


def patch(src, rel):
    if "</head>" not in src or "<body" not in src:
        return src
    out = inject_assets(src)
    out = strip_chrome(out, rel)
    if rel == "index.html":
        out = patch_home(out)
    return out


def main():
    n = 0
    for rel in pages():
        path = os.path.join(ROOT, rel)
        src = open(path, encoding="utf-8").read()
        out = patch(src, rel)
        if out != src:
            open(path, "w", encoding="utf-8").write(out)
            n += 1
    print("apply_site_header: %d pages updated" % n)


if __name__ == "__main__":
    main()
