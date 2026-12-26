"""Read the site's own data (the shelf, beaten lists, reviews, lists) out of
the HTML files, so every generator works from the same source of truth.
Nothing here writes files."""
import json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "tools", "data")

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_config as cfg


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return f.read()


def _template(src, name):
    m = re.search(r"(?:const|var) %s = `([\s\S]*?)`;" % name, src)
    return m.group(1) if m else ""


def _json_const(src, name):
    m = re.search(r"(?:const|var) %s = (\{.*?\});\n" % name, src)
    return json.loads(m.group(1)) if m else {}


def catalog_src():
    """Homepage shelf blobs live in data/catalog-home.js after the v262 split.
    index.html and js/home-app.js stay in the search so older copies still load."""
    chunks = []
    for rel in ("data/catalog-home.js", "js/home-app.js", "index.html"):
        path = os.path.join(ROOT, rel)
        if os.path.exists(path):
            chunks.append(read(rel))
    return "\n".join(chunks)


def fold(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def slug(title, system):
    """Same as slug(g) in index.html."""
    s = fold(title + "-" + system)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def sys_id(name):
    """Same as the shelf section id in index.html."""
    return re.sub(r"[^a-z0-9]+", "-", name.lower())


def nkey(t):
    """Same as nkey() in index.html: drop [edition] tags, a leading 'the',
    and punctuation."""
    t = t.lower()
    t = re.sub(r"\s*\[[^\]]*\]", "", t)
    t = re.sub(r"^the\s+", "", t)
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def review_page_path(n, title):
    """Static review page. The slug keeps his title, punctuation stripped."""
    slug_ = re.sub(r"[^a-z0-9]+", "-", fold(title)).strip("-")
    return f"/reviews/no-{n}-{slug_}.html"


# Gameye facts copied onto each shelf game, with the value a game gets when
# game_facts.json has nothing for it. A blank string means Gameye has no value.
FACT_DEFAULTS = {
    "publisher": "",
    "developer": "",
    "players": "",
    "players_possibly_online": False,
    "co_op": "",
    "region": "",
    "region_abbr": "",
}

_loaded = {}


def load_facts():
    """tools/data/game_facts.json, the "games" object: slug -> facts.
    Read from disk once, then reused."""
    if "facts" not in _loaded:
        p = os.path.join(DATA, "game_facts.json")
        games = {}
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                games = json.load(f).get("games") or {}
        _loaded["facts"] = games
    return _loaded["facts"]


def load_released_fills():
    """tools/data/released_fills.json as slug -> [month, day, year], for shelf
    games that have no date in RELEASED. Day 0 means month and year only,
    month 0 means year only. Read from disk once, then reused."""
    if "fills" not in _loaded:
        p = os.path.join(DATA, "released_fills.json")
        fills = {}
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                rows = json.load(f).get("fills") or []
            for x in rows:
                r = x.get("released")
                if x.get("slug") and isinstance(r, list) and len(r) == 3:
                    fills[x["slug"]] = r
        _loaded["fills"] = fills
    return _loaded["fills"]


def load_shelf():
    src = catalog_src()
    raw = _template(src, "RAW")
    beaten = {x.strip().lower() for x in _template(src, "BEATEN").split("\n") if x.strip()}
    endless = {x.strip().lower() for x in _template(src, "NO_ENDING").split("\n") if x.strip()}
    completed = {x.strip().lower() for x in _template(src, "COMPLETED").split("\n") if x.strip()}
    genres = _json_const(src, "GENRES")
    reviewed = _json_const(src, "REVIEWED")
    ranked = _json_const(src, "RANKED")
    released = _json_const(src, "RELEASED")
    facts = load_facts()
    fills = load_released_fills()
    m = re.search(r"(?:const|var) VIDEOS = \{([\s\S]*?)\n\};", src)
    videos = dict(re.findall(r'"([^"]+)":"([^"]+)"', m.group(1))) if m else {}
    color_src = src.split("COLORS = {", 1)[1].split("};", 1)[0] if "COLORS = {" in src else ""
    colors = dict((k, v) for k, v in re.findall(r'"([^"]+)":\s*\["(#[0-9a-fA-F]+)"', color_src))
    systems, games, cur = [], [], None
    for line in raw.split("\n"):
        line = line.strip()
        if not line:
            continue
        if line.startswith("## "):
            cur = {"name": line[3:].strip(), "games": []}
            cur["id"] = sys_id(cur["name"])
            cur["color"] = colors.get(cur["name"], "#9aa3b5")
            systems.append(cur)
            continue
        if cur is None:
            continue
        m = re.match(r"^(.*)\s\(([^()]*)\)$", line)
        title = m.group(1).strip() if m else line
        cond = m.group(2).strip() if m else "unknown"
        c = cond.lower()
        cls = ("cib" if c in ("cib", "cib+") else "sealed" if c == "sealed"
               else "part" if (c.startswith("missing") or c in ("partial", "manual only")) else "")
        g = {"title": title, "cond": cond, "cls": cls, "system": cur["name"],
             "system_id": cur["id"], "color": cur["color"], "slug": slug(title, cur["name"])}
        tl, tsl = title.lower(), (title + " | " + cur["name"]).lower()
        g["beaten"] = tl in beaten or tsl in beaten
        g["endless"] = (not g["beaten"]) and (tl in endless or tsl in endless)
        g["completed"] = tl in completed or tsl in completed   # 100%
        g["genre"] = genres.get(title + "|" + cur["name"])
        k = nkey(title)
        g["nkey"] = k
        # A title on two consoles (Ocarina of Time on N64 and Switch 2) keeps
        # a system key so the two reviews don't share one score.
        g["review"] = reviewed.get(k + "|" + cur["name"]) or reviewed.get(k)
        g["ranks"] = ranked.get(k) or []         # [[list title, position], ...]
        g["video"] = videos.get(k + "|" + cur["name"])
        g["released"] = released.get(k + "|" + cur["name"])
        # A verified fill only applies when RELEASED has no date for this game.
        # A date that came from RELEASED is never replaced.
        if not g["released"] and g["slug"] in fills:
            g["released"] = list(fills[g["slug"]])
        row = facts.get(g["slug"]) or {}
        for field, blank in FACT_DEFAULTS.items():
            g[field] = row.get(field, blank)
        cur["games"].append(g)
        games.append(g)
    return systems, games


def photo_for(slug_):
    """First photo file that exists for this slug, as a site path, or None."""
    for pat in cfg.IMAGE_TRIES:
        p = pat.format(slug=slug_)
        if os.path.exists(os.path.join(ROOT, p)):
            return "/" + p
    return None


def thumb_for(path):
    """Display-sized WebP under /images/thumbs/ when that file exists."""
    if not path:
        return path
    rel = path[1:] if path.startswith("/") else path
    # Always prefer a real photo over a leftover placeholder path.
    if "/placeholders/" in rel.replace("\\", "/"):
        stem = os.path.splitext(os.path.basename(rel))[0]
        real = photo_for(stem)
        if real and "/placeholders/" not in real:
            rel = real[1:] if real.startswith("/") else real
    base = os.path.basename(rel)
    stem, _ext = os.path.splitext(base)
    thumb = os.path.join("images", "thumbs", stem + ".webp")
    if os.path.exists(os.path.join(ROOT, thumb)):
        return "/" + thumb.replace(os.sep, "/")
    return path if path.startswith("/") else "/" + rel


def _js_to_json(s):
    """lists.html writes LISTS as a JS literal; make it JSON."""
    s = re.sub(r"/\*[\s\S]*?\*/", "", s)
    s = re.sub(r'(?m)^(\s*)([A-Za-z_]\w*):', r'\1"\2":', s)
    s = re.sub(r'([{,]\s*)([A-Za-z_]\w*):', r'\1"\2":', s)
    s = re.sub(r",(\s*[\]}])", r"\1", s)
    return s


def load_lists():
    js_path = os.path.join(DATA, "lists.json")
    if os.path.exists(js_path):
        with open(js_path, encoding="utf-8") as f:
            return json.load(f)
    src = read("lists.html")
    m = re.search(r"const LISTS = (\[[\s\S]*?\n\]);", src)
    return json.loads(_js_to_json(m.group(1)))


def load_reviews():
    """tools/data/reviews.json (built into reviews.html by build_reviews.py):
    [number, title, system, score, [shelf slugs], X post url or None] per system it's filed under."""
    p = os.path.join(DATA, "reviews.json")
    out = []
    for r in json.load(open(p, encoding="utf-8")):
        for s in r["systems"]:
            out.append([r["n"], r["title"], s, r["score"],
                        [x["slug"] for x in r["shelf"] if x["system"] == s], r.get("url")])
    return out


def load_posts():
    p = os.path.join(DATA, "x_posts.json")
    if not os.path.exists(p):
        return []
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))
