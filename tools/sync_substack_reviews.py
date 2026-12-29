#!/usr/bin/env python3
"""Add new Honest and Unpopular Reviews from Substack.

    python3 tools/sync_substack_reviews.py
    python3 tools/sync_substack_reviews.py --dry-run

Reads the public feed at https://nostalgiapro.substack.com/feed (title, link,
date, and the post HTML). The archive JSON API is used only when the feed
cannot be read, or a feed item has no body. Every request sends a browser
User-Agent and Accept headers and is retried with backoff. If Substack blocks
the client, the run logs an error and exits non-zero without writing.

For each post titled "Honest and Unpopular Reviews No. N" that is not already
in tools/data/reviews.json, the review is copied word for word, filed on the
shelf console, and the game photo is saved as a 600px .webp.

Nothing is written until every new post has parsed. A post that is not a
numbered review is skipped. A numbered review that is missing a game, a
console, a rating, or a photo aborts the run and leaves the tree untouched.

When tools/data/x_review_posts.json has that number and the X text includes
a rating, the X post is the wording, the link, and the date. Substack is a
copy, and it sometimes edits a sentence. The rating line is the end of the
review: nothing after it is kept.

Then build_reviews.py (reviews.html, one page per review, the sitemap, the
shelf REVIEWED map) and, when a new review is a game on the shelf,
build_game_pages.py. The service worker cache version is bumped only when a
review was added. Running it again with nothing new changes nothing.
"""
import html as htmllib
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd

FEED = "https://nostalgiapro.substack.com/feed"
ARCHIVE = "https://nostalgiapro.substack.com/api/v1/archive?sort=new&limit=20"
POST = "https://nostalgiapro.substack.com/api/v1/posts/"
# A normal desktop browser. Substack rejects the default Python user agent
# and the JSON API from GitHub-hosted runner IPs.
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
ACCEPT_FEED = "application/rss+xml, application/xml, text/xml, */*;q=0.8"
ACCEPT_JSON = "application/json, text/plain, */*"
ACCEPT_IMAGE = "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
CONTENT_TAG = "{http://purl.org/rss/1.0/modules/content/}encoded"
# First try plus a couple of retries.
ATTEMPTS = 3
PHX = timezone(timedelta(hours=-7))
TITLE_RE = re.compile(r"Honest and Unpopular Reviews No\.?\s*(\d+)\b", re.I)
SCORE_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(?:/|out of)\s*5", re.I)
IMG_RE = re.compile(
    r"https://substack-post-media\.s3\.amazonaws\.com/public/images/"
    r"[A-Za-z0-9-]+_\d+x\d+\.\w+")

# What he writes in the parentheses -> the shelf console name.
ALIASES = {
    "nes": "NES",
    "snes": "SNES",
    "super nintendo": "SNES",
    "n64": "Nintendo 64",
    "nintendo 64": "Nintendo 64",
    "gamecube": "GameCube",
    "game cube": "GameCube",
    "game boy": "Game Boy",
    "game boy color": "Game Boy Color",
    "nintendo ds": "Nintendo DS",
    "nintendo 3ds": "Nintendo 3DS",
    "3ds": "Nintendo 3DS",
    "wii": "Wii",
    "switch": "Nintendo Switch",
    "nintendo switch": "Nintendo Switch",
    "switch 2": "Nintendo Switch 2",
    "nintendo switch 2": "Nintendo Switch 2",
    "playstation": "PlayStation 1",
    "ps1": "PlayStation 1",
    "playstation 1": "PlayStation 1",
    "ps2": "PlayStation 2",
    "playstation 2": "PlayStation 2",
    "ps3": "PlayStation 3",
    "playstation 3": "PlayStation 3",
    "ps4": "PlayStation 4",
    "playstation 4": "PlayStation 4",
    "psp": "PSP",
    "xbox": "Xbox",
    "xbox 360": "Xbox 360",
    "xbox one": "Xbox One",
    "xbox series x": "Xbox Series X/S",
    "xbox series s": "Xbox Series X/S",
    "xbox series x s": "Xbox Series X/S",
    "xbox series x/s": "Xbox Series X/S",
    "series x": "Xbox Series X/S",
    "dreamcast": "Sega Dreamcast",
    "sega dreamcast": "Sega Dreamcast",
    "genesis": "Sega Genesis",
    "sega genesis": "Sega Genesis",
    "sega saturn": "Sega Saturn",
    "saturn": "Sega Saturn",
    "pc": "PC",
}


class ParseError(Exception):
    pass


class SubstackBlocked(Exception):
    """Substack refused the client (403, or an HTML block page) after retries."""


def _is_substack(url):
    host = urllib.parse.urlparse(url).netloc.lower()
    return host == "nostalgiapro.substack.com" or (
        host.endswith(".substack.com") and "nostalgiapro" in host)


def _block_page(data):
    if not data:
        return False
    sample = data[:1500].lstrip().lower()
    if sample.startswith((b"<?xml", b"<rss", b"{", b"[", b"\xff\xd8", b"\x89png")):
        return False
    if sample.startswith((b"<!doctype html", b"<html")):
        return True
    return b"cloudflare" in sample or b"access denied" in sample or b"just a moment" in sample


def fetch(url, accept, timeout=40):
    """GET url. Browser User-Agent and Accept on every try; backoff between tries."""
    last = None
    substack = _is_substack(url)
    headers = {
        "User-Agent": UA,
        "Accept": accept,
        "Accept-Language": "en-US,en;q=0.9",
    }
    for attempt in range(ATTEMPTS):
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
            if substack and _block_page(data):
                last = SubstackBlocked(f"block page from {url}")
            else:
                return data
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            finally:
                e.close()
            retryable = e.code in (401, 403, 429, 500, 502, 503, 504) or _block_page(body)
            if substack and (e.code in (401, 403, 429) or _block_page(body)):
                if e.code == 403:
                    last = SubstackBlocked(f"HTTP 403 Forbidden from {url}")
                else:
                    last = SubstackBlocked(f"HTTP {e.code} from {url}")
            elif retryable:
                last = e
            else:
                raise
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last = e
        if attempt + 1 < ATTEMPTS:
            delay = 2 * (attempt + 1)
            print(f"warning: {last}; retrying in {delay}s", file=sys.stderr)
            time.sleep(delay)
    if isinstance(last, SubstackBlocked):
        raise last
    raise last


def get_json(url):
    return json.loads(fetch(url, ACCEPT_JSON, timeout=40).decode("utf-8"))


def get_bytes(url):
    return fetch(url, ACCEPT_IMAGE, timeout=60)


def _plain(s):
    s = htmllib.unescape(s or "")
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", s).strip()


def _rss_date(pub):
    if not pub:
        return None
    try:
        dt = parsedate_to_datetime(pub.strip())
    except (TypeError, ValueError, IndexError):
        return None
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S+00:00")


def parse_feed(raw):
    """Map RSS items onto the post dict build_record already reads."""
    root = ET.fromstring(raw)
    posts = []
    seen = set()
    for it in root.findall("./channel/item"):
        link = (it.findtext("link") or "").strip()
        guid = (it.findtext("guid") or link).strip()
        if guid in seen:
            continue
        seen.add(guid)
        slug = urllib.parse.unquote(urllib.parse.urlparse(link).path.rstrip("/").split("/")[-1])
        posts.append({
            "id": guid,
            "title": _plain(it.findtext("title") or ""),
            "subtitle": _plain(it.findtext("description") or ""),
            "slug": slug,
            "canonical_url": link,
            "post_date": _rss_date(it.findtext("pubDate") or ""),
            "body_html": it.findtext(CONTENT_TAG) or "",
        })
    return posts


def full_post(post):
    """Feed items already include the body. The post API fills anything missing."""
    if post.get("body_html") and post.get("post_date") and post.get("title"):
        return post
    slug = post.get("slug")
    if not slug:
        raise ParseError("numbered review has no slug")
    print(f"feed item {slug} has no body; using the archive API")
    return get_json(POST + urllib.parse.quote(slug))


def load_posts():
    """Recent posts from the public feed, then the archive API if the feed fails."""
    feed_err = None
    try:
        posts = parse_feed(fetch(FEED, ACCEPT_FEED, timeout=40))
        if posts:
            print(f"source: feed ({len(posts)} posts)")
            return posts
        feed_err = "feed had no posts"
    except SubstackBlocked as e:
        feed_err = str(e)
    except (ET.ParseError, urllib.error.URLError, urllib.error.HTTPError,
            TimeoutError, OSError, ValueError) as e:
        feed_err = str(e)
    print(f"warning: Substack feed was not usable ({feed_err}); trying the archive API",
          file=sys.stderr)
    try:
        posts = archive_posts()
    except SubstackBlocked as e:
        raise SubstackBlocked(f"{feed_err}; archive API also blocked ({e})") from e
    print(f"source: archive API ({len(posts)} posts)")
    return posts


def archive_posts():
    cursor = None
    seen = set()
    posts = []
    while True:
        url = ARCHIVE
        if cursor:
            url += "&cursor=" + urllib.parse.quote(str(cursor), safe="")
        data = get_json(url)
        batch = data.get("posts") or []
        if not batch:
            break
        for p in batch:
            if p.get("id") in seen:
                continue
            seen.add(p.get("id"))
            posts.append(p)
        cursor = data.get("nextCursor")
        if not cursor:
            break
    return posts


def to_phx(iso):
    iso = iso.strip()
    if "T" in iso:
        iso = re.sub(r"\.\d+", "", iso).replace("Z", "+00:00")
        dt = datetime.fromisoformat(iso)
    else:
        # "Thu Nov 19 21:57:23 +0000 2026"
        dt = datetime.strptime(iso, "%a %b %d %H:%M:%S %z %Y")
    return dt.astimezone(PHX).strftime("%Y-%m-%d"), dt.astimezone(PHX).strftime("%H:%M")


def norm_system(posted, systems):
    if not posted:
        return None
    key = re.sub(r"[^a-z0-9/]+", " ", posted.lower()).strip()
    key = key.replace("/", " ")
    key = re.sub(r"\s+", " ", key)
    if key in ALIASES:
        return ALIASES[key]
    for s in systems:
        sk = re.sub(r"[^a-z0-9]+", " ", s["name"].lower()).strip()
        if sk == key or s["name"].lower() == posted.lower():
            return s["name"]
    return None


def split_game(title, subtitle, n):
    rest = re.sub(
        r"^.*?Honest and Unpopular Reviews No\.?\s*" + str(n) + r"\s*[:\-\u2013\u2014]?\s*",
        "", title or "", count=1, flags=re.I).strip()
    if rest.lower().startswith("honest and unpopular"):
        rest = ""
    sub = (subtitle or "").strip()

    def gameish(s):
        if not s or len(s) > 140:
            return False
        if re.search(r"[.!?]\s*$", s) and "(" not in s:
            return False
        return True

    if gameish(rest):
        line = rest
    elif gameish(sub):
        line = sub
    else:
        raise ParseError(f"No. {n}: no game name in the title or subtitle")
    m = re.match(r"^(?P<name>.+?)\s*\((?P<sys>[^)]+)\)\s*$", line)
    if m:
        return m.group("name").strip(), m.group("sys").strip(), line
    return line.strip(), None, line.strip()


def paragraphs(body):
    cut = re.search(r"<p\b[^>]*>\s*Thanks for reading", body or "", re.I)
    if cut:
        body = body[:cut.start()]
    out = []
    for raw in re.findall(r"<p\b[^>]*>([\s\S]*?)</p>", body or ""):
        t = re.sub(r"<br\s*/?>", "\n", raw, flags=re.I)
        t = re.sub(r"<[^>]+>", "", t)
        t = htmllib.unescape(t).replace("\xa0", " ")
        t = re.sub(r"[ \t]+\n", "\n", t)
        t = re.sub(r" *\n *", "\n", t).strip()
        if t:
            out.append(t)
    if not out:
        raise ParseError("review body is empty")
    return out


def content_images(body):
    cut = re.search(r"Thanks for reading", body or "", re.I)
    chunk = body[:cut.start()] if cut else (body or "")
    urls, seen = [], set()
    for u in IMG_RE.findall(chunk):
        if u in seen:
            continue
        seen.add(u)
        m = re.search(r"_(\d+)x(\d+)\.", u)
        if m and int(m.group(1)) / max(1, int(m.group(2))) > 2.2:
            continue
        urls.append(u)
    return urls


def trim_after_rating(text):
    matches = list(SCORE_RE.finditer(text))
    if not matches:
        raise ParseError("no rating")
    m = matches[-1]
    end = m.end()
    if text[end:end + 1] == ".":
        end += 1
    elif re.match(r"\s*\.", text[end:]):
        end += re.match(r"\s*\.", text[end:]).end()
    kept = text[:end].rstrip()
    # A question after the rating is not part of the review.
    if not kept:
        raise ParseError("rating line was empty")
    try:
        score = float(m.group(1))
    except ValueError as e:
        raise ParseError("rating is not a number") from e
    if score < 0 or score > 5:
        raise ParseError(f"rating {score} is outside 0-5")
    return kept, score


def file_review(name, posted, systems, games):
    canon = norm_system(posted, systems)
    key = sd.nkey(name)
    by_sys = {sd.nkey(s["name"]): s["name"] for s in systems}
    if key in by_sys:
        return {"kind": "console", "title": name, "posted_system": posted,
                "systems": [by_sys[key]], "shelf": []}
    hits = [g for g in games if g["nkey"] == key]
    if canon:
        narrowed = [g for g in hits if g["system"] == canon]
        if len(narrowed) > 1:
            raise ParseError(f"more than one shelf copy of {name} on {canon}")
        if len(narrowed) == 1:
            g = narrowed[0]
            return {"kind": "game", "title": g["title"], "posted_system": posted,
                    "systems": [g["system"]],
                    "shelf": [{"title": g["title"], "system": g["system"], "slug": g["slug"]}]}
        return {"kind": "game", "title": name, "posted_system": posted,
                "systems": [canon], "shelf": []}
    if len(hits) == 1:
        g = hits[0]
        return {"kind": "game", "title": g["title"], "posted_system": posted,
                "systems": [g["system"]],
                "shelf": [{"title": g["title"], "system": g["system"], "slug": g["slug"]}]}
    if len(hits) > 1:
        raise ParseError(f"{name} is on more than one console and the post does not say which")
    raise ParseError(f"no console for {name}")


def to_webp(blob):
    try:
        from PIL import Image
    except ImportError as e:
        raise ParseError("Pillow is not installed (pip install pillow)") from e
    im = Image.open(io.BytesIO(blob))
    im = im.convert("RGB")
    w, h = im.size
    if w != 600:
        nh = max(1, round(h * (600 / w)))
        resample = getattr(getattr(Image, "Resampling", Image), "LANCZOS")
        im = im.resize((600, nh), resample)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=80, method=6)
    return buf.getvalue(), im.size[0], im.size[1]


def image_src(n, title):
    page = os.path.basename(sd.review_page_path(n, title))
    slug = page[len(f"no-{n}-"):-len(".html")]
    return f"images/reviews/{n:02d}-{slug}.webp"


def load_overrides():
    p = os.path.join(sd.DATA, "x_review_posts.json")
    if not os.path.exists(p):
        return {}
    with open(p, encoding="utf-8") as f:
        rows = json.load(f)
    return {int(r["n"]): r for r in rows}


def build_record(post, systems, games, overrides):
    title = post.get("title") or ""
    m = TITLE_RE.search(title)
    if not m:
        raise ParseError("not a numbered review")
    n = int(m.group(1))
    name, posted, line = split_game(title, post.get("subtitle") or "", n)
    filed = file_review(name, posted, systems, games)
    body = post.get("body_html") or ""
    paras = paragraphs(body)
    # A Substack subtitle that is not the "Game (console)" line is his dek.
    # It is part of the post, so it stays, between the header and the review.
    dek = (post.get("subtitle") or "").strip()
    if dek == line or (dek and dek in line):
        dek = ""
    body_text = "\n\n".join(paras)
    if dek:
        body_text = dek + "\n\n" + body_text
    text = f"Honest and Unpopular Reviews No. {n}\n\n{line}\n\n" + body_text
    text, score = trim_after_rating(text)
    if "Thanks for reading" in text:
        raise ParseError(f"No. {n}: footer was left in the review")
    images = content_images(body)
    if not images:
        raise ParseError(f"No. {n}: no game photo")
    date, time = to_phx(post["post_date"])
    rec = {
        "n": n,
        "title": filed["title"],
        "posted_system": filed["posted_system"],
        "systems": filed["systems"],
        "kind": filed["kind"],
        "score": score,
        "date": date,
        "time": time,
        "id": None,
        "url": None,
        "substack_url": post.get("canonical_url"),
        "shelf": filed["shelf"],
        "image": None,
        "text": text,
    }
    ov = overrides.get(n)
    if ov:
        xtext = (ov.get("text") or "").strip()
        xtext = re.sub(r"\s*https://t\.co/\w+\s*$", "", xtext).strip()
        xtext, xscore = trim_after_rating(xtext)
        if xtext != text:
            print(f"No. {n}: X wording differs from Substack; using the X post")
        rec["text"] = xtext
        rec["score"] = xscore
        rec["id"] = str(ov["id"])
        rec["url"] = ov["url"]
        rec["date"], rec["time"] = to_phx(ov["created_at"])
    photo = get_bytes(images[0])
    webp, w, h = to_webp(photo)
    rec["image"] = {"src": image_src(n, rec["title"]), "w": w, "h": h, "photos_in_post": len(images)}
    return rec, webp


def existing_numbers():
    p = os.path.join(sd.DATA, "reviews.json")
    with open(p, encoding="utf-8") as f:
        revs = json.load(f)
    return revs, {r["n"] for r in revs}


def bump_cache():
    p = os.path.join(sd.ROOT, "sw.js")
    with open(p, encoding="utf-8") as f:
        src = f.read()
    m = re.search(r'const CACHE = "nostalgiapro-v(\d+)";', src)
    if not m:
        raise ParseError("sw.js has no cache version")
    nxt = int(m.group(1)) + 1
    src = src[:m.start()] + f'const CACHE = "nostalgiapro-v{nxt}";' + src[m.end():]
    with open(p, "w", encoding="utf-8") as f:
        f.write(src)
    print(f"cache nostalgiapro-v{nxt}")


def write_all(revs, new_records, blobs):
    src = os.path.join(sd.DATA, "reviews.json")
    with open(src, encoding="utf-8") as f:
        original = f.read()
    written = []
    try:
        have = {r["n"] for r in revs}
        for rec, blob in zip(new_records, blobs):
            if rec["n"] in have:
                continue
            path = os.path.join(sd.ROOT, rec["image"]["src"])
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "wb") as f:
                f.write(blob)
            written.append(path)
            revs.append(rec)
            have.add(rec["n"])
        revs.sort(key=lambda r: r["n"])
        with open(src, "w", encoding="utf-8") as f:
            f.write(json.dumps(revs, indent=1, ensure_ascii=False) + "\n")
        import build_reviews
        build_reviews.build()
        if any(r["shelf"] for r in new_records):
            import build_game_pages
            build_game_pages.main()
        bump_cache()
    except Exception:
        with open(src, "w", encoding="utf-8") as f:
            f.write(original)
        for path in written:
            if os.path.exists(path):
                os.remove(path)
        raise


def main():
    dry = "--dry-run" in sys.argv
    posts = load_posts()
    numbered = []
    for p in posts:
        m = TITLE_RE.search(p.get("title") or "")
        if m:
            numbered.append(int(m.group(1)))
    numbered = sorted(set(numbered))
    print("substack review numbers: " + (", ".join(map(str, numbered)) or "(none)"))
    revs, have = existing_numbers()
    missing = [n for n in numbered if n not in have]
    if not missing:
        print("no new reviews")
        pages = os.path.join(sd.ROOT, "reviews")
        absent = [r["n"] for r in revs
                  if not os.path.exists(os.path.join(sd.ROOT, sd.review_page_path(r["n"], r["title"]).lstrip("/")))]
        if absent and not dry:
            print("rebuilding review pages for " + ", ".join(map(str, absent)))
            import build_reviews
            build_reviews.build()
        return 0
    print("adding " + ", ".join(f"No. {n}" for n in missing))
    systems, games = sd.load_shelf()
    overrides = load_overrides()
    by_n = {}
    for p in posts:
        m = TITLE_RE.search(p.get("title") or "")
        if m and int(m.group(1)) in missing:
            by_n[int(m.group(1))] = p
    prepared = []
    # Parse every new review before writing any of them.
    for n in missing:
        post = by_n.get(n)
        if not post:
            raise ParseError(f"No. {n} disappeared from the Substack listing")
        full = full_post(post)
        try:
            rec, blob = build_record(full, systems, games, overrides)
        except ParseError as e:
            raise ParseError(f"No. {n}: {e}") from e
        prepared.append((rec, blob))
        shelf = rec["shelf"][0]["slug"] if rec["shelf"] else "(not on the shelf)"
        print(f"parsed No. {rec['n']} {rec['title']} {rec['score']}/5 "
              f"{rec['systems'][0]} {rec['date']} {shelf}")
    if dry:
        print("dry run: nothing written")
        return 0
    records = [r for r, _ in prepared]
    blobs = [b for _, b in prepared]
    write_all(revs, records, blobs)
    print("added " + ", ".join(f"No. {r['n']}" for r in records))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SubstackBlocked as e:
        print(f"error: Substack blocked the request ({e}). "
              "Leaving every file unchanged.", file=sys.stderr)
        sys.exit(1)
    except ParseError as e:
        print(f"error: {e}", file=sys.stderr)
        sys.exit(1)
