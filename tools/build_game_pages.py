#!/usr/bin/env python3
"""Build one page per game: /game/<slug>.html, plus sitemap.xml.

    python3 tools/build_game_pages.py

Reads everything from the site itself (the shelf, beaten and no-ending
lists in index.html, tools/data/reviews.json, tools/data/lists.json) and RC's X posts in
tools/data/x_posts.json. Publisher, developer, players, co-op and region come
from tools/data/game_facts.json, and release dates missing from index.html
come from tools/data/released_fills.json (both joined in sitedata.py). Safe
to run again any time: it rewrites every page, deletes pages for games no
longer on the shelf, and refreshes the console, A-to-Z, and indexable game
section of sitemap.xml. A /game/ page is indexable when RC's take, review,
or other editorial text is at least 75 words; thinner pages stay
noindex, follow and stay out of the sitemap. Run it after changing the
shelf, ticking games beaten, adding a list, or adding posts."""
import csv, json, os, re, sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd
import site_config as cfg
from pagekit import wordmark, head, nav, FOOT_JS, BODY_JS, post_block, MONTHS, NAV_CSS, FOOT_CSS, elsewhere
from postmatch import Matcher

OUT = os.path.join(sd.ROOT, "game")
esc = sd.esc

# GameEye added a second shelf line for a game that was already on the shelf.
# The extra line is gone. The old url stays as a redirect to the copy we kept,
# so the builder does not delete the page.
REDIRECTS = {
    "hellraiser-revival-xbox-series-x-s": "clive-barker-s-hellraiser-revival-xbox-series-x-s",
    "super-mario-galaxy-1-2-nintendo-switch": "super-mario-galaxy-super-mario-galaxy-2-nintendo-switch",
}

COND = {"cib": "Complete in box", "cib+": "Complete in box", "loose": "Loose", "sealed": "Sealed"}

CSS = """  .crumb{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.08em;margin:30px 0 0}
  .crumb a{color:var(--dim);text-decoration:none}
  .crumb a:hover{color:var(--hot)}
  .game{display:grid;grid-template-columns:minmax(0,300px) 1fr;gap:28px;margin:18px 0 0;align-items:start}
  .photo{width:100%;border:2px solid var(--line);border-radius:2px;background:#0a0c11;display:block;cursor:zoom-in}
  .nophoto{
    aspect-ratio:3/4;border:2px dashed var(--line);border-radius:2px;display:flex;align-items:center;
    justify-content:center;font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim);text-align:center;padding:14px;
  }
  .sysname{display:inline-block;font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.06em;
    color:var(--ink);background:var(--c);padding:5px 10px;border-radius:2px;margin:0 0 16px;text-decoration:none}
  .facts{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  .facts li{display:flex;gap:14px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px}
  .facts b{flex:0 0 120px;font-family:"Righteous",sans-serif;font-weight:400;font-size:12px;
    letter-spacing:.08em;color:var(--dim);padding-top:4px}
  .facts .yes{color:#3fbf6a}
  .hundo{display:inline-block;vertical-align:2px;margin-left:8px;font-style:normal;
    font-family:"Righteous",sans-serif;font-size:12px;line-height:1;letter-spacing:.03em;
    padding:3px 4px 2px;border:1px solid #f2c94c;border-radius:2px;background:#f2c94c;color:#14110a}
  .links{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}
  .links a{font-family:"Righteous",sans-serif;font-size:14px;letter-spacing:.05em;border:1px solid var(--line);
    border-radius:2px;padding:6px 10px;color:var(--dim);text-decoration:none}
  .links a:hover{border-color:var(--hot);color:var(--hot)}
  .mentions{margin:0;padding:0;list-style:none}
  .mentions li{padding:9px 12px;background:var(--bg2);border:1px solid var(--line);border-left:4px solid var(--hot);
    border-radius:2px;margin:0 0 7px;font-size:15px}
  .mentions a{color:inherit;text-decoration:none}
  .mentions a:hover{color:var(--hot)}
  .mentions em{font-style:normal;font-family:"Righteous",sans-serif;font-size:12px;color:var(--hot);margin-right:10px}
  .ranks{margin:0;padding:0;list-style:none}
  .ranks li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:9px 12px;background:var(--bg2);
    border:1px solid var(--line);border-left:4px solid var(--hot);border-radius:2px;margin:0 0 7px;font-size:15px}
  .ranks em{font-style:normal;font-family:"Righteous",sans-serif;font-size:12px;color:var(--hot)}
  .ranks .rt{flex:1 1 220px;color:inherit;text-decoration:none}
  .ranks .rt:hover{color:var(--hot)}
  .ranks .rx{font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.06em;color:var(--dim);text-decoration:none;
    border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .ranks .rx:hover{border-color:var(--hot);color:var(--hot)}
  .short{max-width:360px}
  .short .frame,.watch .frame{position:relative;width:100%;background:#0a0c11;border:2px solid var(--line);border-radius:2px;overflow:hidden}
  .short .frame{aspect-ratio:9/16}
  .watch{max-width:640px}
  .watch .frame{aspect-ratio:16/9}
  .short iframe,.watch iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .short p,.watch p{margin:8px 0 0;font-family:"Righteous",sans-serif;font-size:14px;letter-spacing:.05em}
  .short p a,.watch p a{color:var(--dim)}
  .short p a:hover,.watch p a:hover{color:var(--hot)}
  h2.barlabel{font-weight:400}
  h2.barlabel.tight{margin-top:18px}
  blockquote.take{margin:0 0 8px;padding:12px 14px;background:var(--bg2);border:1px solid var(--line);
    border-left:4px solid var(--hot);border-radius:2px;white-space:pre-line;font-size:15.5px}
  .take-meta{margin:0 0 16px;font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.05em;color:var(--dim)}
  .take-meta a{color:var(--dim);text-decoration:none;border-bottom:1px solid var(--line)}
  .take-meta a:hover{color:var(--hot);border-color:var(--hot)}
  .lightbox{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(6,7,11,.92)}
  .lightbox.on{display:flex}
  .lightbox img{max-width:100%;max-height:86vh;border:2px solid var(--line);border-radius:2px}
  .lightbox.on img{display:block!important}
  footer{margin:56px 0 0;padding:22px 0 30px;border-top:1px solid var(--line);color:var(--dim);font-size:14px}
  footer a{color:#d5d8e2}
  .photo{height:auto}
  @media (max-width:640px){ .game{grid-template-columns:1fr} .photo,.nophoto{max-width:300px} }
"""

# Only on pages that read as a review, so the other game pages stay as they are.
# On a phone the "Played on original hardware" line sits under the game name.
REVIEW_CSS = """  @media (max-width:640px){
    h1 .played{display:block;margin-top:6px;font-size:14px;letter-spacing:.04em;line-height:1.35}
  }
"""

# Click-to-load player. The iframe (and YouTube's scripts) stay off the page
# until the thumbnail is pressed. The play mark is a plain triangle, not a logo.
FACADE_CSS = """  .yt-facade{position:absolute;inset:0;display:block;width:100%;height:100%;margin:0;padding:0;border:0;
    background:#0a0c11;color:var(--text);cursor:pointer}
  .yt-facade img{width:100%;height:100%;object-fit:cover;display:block}
  .yt-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:68px;height:48px;
    background:rgba(16,18,25,.88);border:2px solid var(--text);border-radius:6px}
  .yt-play::after{content:"";position:absolute;left:27px;top:14px;border-style:solid;
    border-width:10px 0 10px 16px;border-color:transparent transparent transparent var(--text)}
  .yt-facade:hover .yt-play,.yt-facade:focus-visible .yt-play{border-color:var(--hot)}
  .yt-facade:hover .yt-play::after,.yt-facade:focus-visible .yt-play::after{border-left-color:var(--hot)}
  .yt-facade:focus-visible{outline:2px solid var(--hot);outline-offset:-4px}
"""

YT_JS = """<script>
/* The YouTube player loads on a tap, so the page itself does not pull it in. */
(function(){
  document.querySelectorAll(".yt-facade").forEach(function(btn){
    btn.addEventListener("click", function(){
      var f = document.createElement("iframe");
      var src = btn.getAttribute("data-src");
      f.src = src + (src.indexOf("?") === -1 ? "?" : "&") + "autoplay=1";
      f.title = btn.getAttribute("data-title") || "Video";
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.allowFullscreen = true;
      btn.replaceWith(f);
    });
  });
})();
</script>
"""

# Preview and test trees. A robots meta of exactly "noindex", and never a sitemap URL.
TEST_DIR = re.compile(r"(?:^|/)(?:[^/]*-test|preview)(?:/|$)")
ROBOTS_META = '<meta name="robots" content="noindex">'
# Thin shelf copies stay live and linked, but they are not indexed.
# Pages with at least INDEX_WORD_MIN words of RC take/review/editorial text
# are indexable and listed in sitemap.xml.
GAME_ROBOTS = '<meta name="robots" content="noindex, follow">'
GAME_ROBOTS_INDEX = '<meta name="robots" content="index, follow">'
INDEX_WORD_MIN = 75
WORD_RE = re.compile(r"[A-Za-z0-9']+")


VIDEO_DATES = os.path.join(sd.DATA, "video_dates.json")


def image_size(path):
    """(width, height) of a .webp or .jpg on disk, read from its header
    (standard library only), or None."""
    p = os.path.join(sd.ROOT, path.lstrip("/"))
    try:
        b = open(p, "rb").read(65536)
    except OSError:
        return None
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        kind = b[12:16]
        if kind == b"VP8X":
            return (1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little"))
        if kind == b"VP8 ":
            return (int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF)
        if kind == b"VP8L":
            v = int.from_bytes(b[21:25], "little")
            return ((v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1)
        return None
    if b[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(b):
            if b[i] != 0xFF:
                i += 1; continue
            marker, size = b[i + 1], int.from_bytes(b[i + 2:i + 4], "big")
            if marker in (0xC0, 0xC1, 0xC2):
                return (int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big"))
            i += 2 + size
    return None


def iso_date(r):
    """[month, day, year] as an ISO date (or year-month, or year) for structured data."""
    if not r or not r[-1]:
        return None
    m, d, y = r
    if not m:
        return str(y)
    return f"{y}-{m:02d}-{d:02d}" if d else f"{y}-{m:02d}"


# Cartridge consoles. Disc and cabinet copies are not called cartridges.
CARTRIDGES = {
    "NES", "SNES", "Nintendo 64", "Game Boy", "Game Boy Color", "Nintendo DS", "Nintendo 3DS",
    "Nintendo Switch", "Nintendo Switch 2", "Game & Watch", "Famicom", "Sega Genesis",
    "Sega Master System", "Atari 7800+", "Intellivision",
}

SEO_GAMES = os.path.join(sd.DATA, "seo_games.csv")
SEO_TAKES = os.path.join(sd.DATA, "takes_all_sourced.json")


def norm_date(value):
    """YYYYMMDD or YYYY-MM-DD (or year / year-month) as a sitemap date, or None."""
    if not value:
        return None
    s = str(value).strip()
    if re.fullmatch(r"\d{8}", s):
        return f"{s[:4]}-{s[4:6]}-{s[6:]}"
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s) or re.fullmatch(r"\d{4}-\d{2}", s) or re.fullmatch(r"\d{4}", s):
        return s
    return None


def pretty_date(value):
    s = norm_date(value)
    if not s:
        return ""
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m:
        return f"{MONTHS[int(m.group(2)) - 1]} {int(m.group(3))}, {m.group(1)}"
    m = re.fullmatch(r"(\d{4})-(\d{2})", s)
    if m:
        return f"{MONTHS[int(m.group(2)) - 1]} {m.group(1)}"
    return s


def format_score(value):
    v = float(value)
    if v == int(v):
        return str(int(v))
    return f"{v:.1f}"


def _same_words(a, b):
    return re.sub(r"\s+", " ", a or "").strip() == re.sub(r"\s+", " ", b or "").strip()


_ABBREV = re.compile(r"\b(?:No|Bros|St|Mr|Mrs|Ms|Dr|Jr|Sr|vs|Vol|Pt|Ch|Fig|Inc|Ltd|Co)\.$", re.I)


def split_sentences(text):
    """Split into sentences without cutting on No., Mr., Dr., vs., and similar."""
    flat = re.sub(r"\s+", " ", text or "").strip()
    if not flat:
        return []
    parts = re.split(r"(?<=[.!?])\s+", flat)
    out = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if out and _ABBREV.search(out[-1]):
            out[-1] = out[-1] + " " + p
        else:
            out.append(p)
    return out


def first_sentence(text):
    """The first sentence, for the meta description. Whitespace is flattened.
    The words are his. Abbreviations like No. do not end the sentence."""
    sents = split_sentences(text)
    return sents[0] if sents else re.sub(r"\s+", " ", text or "").strip()


def review_pull_quote(text, max_sents=2):
    """One or two real sentences from the review body.
    Drops the series header, the game-title line, and the closing score line."""
    lines = []
    for ln in (text or "").splitlines():
        ln = ln.strip()
        if not ln:
            continue
        low = ln.lower()
        if low.startswith("honest and unpopular reviews"):
            continue
        if re.match(r"^i rate\b", low) and ("/5" in low or "out of 5" in low):
            continue
        lines.append(ln)
    if lines and not re.search(r"[.!?]", lines[0]) and len(lines[0]) < 90:
        lines = lines[1:]
    blob = " ".join(lines)
    sents = split_sentences(blob)
    if not sents:
        return blob
    return " ".join(sents[:max_sents])


def take_description(text):
    """The first sentence or two of his take, for the meta description.
    Nothing is added around it."""
    parts = split_sentences(text)
    if not parts:
        return re.sub(r"\s+", " ", text or "").strip()
    return " ".join(parts[:2])


def condition_clause(g):
    """Title clause for a copy that has no video and no verbatim take.
    Complete in box only when the shelf says CIB or CIB+."""
    c = (g.get("cond") or "").strip().lower()
    if c in ("cib", "cib+"):
        return "My Complete-in-Box Copy"
    if c == "loose":
        return "My Loose Cartridge" if g["system"] in CARTRIDGES else "My Loose Copy"
    if c == "sealed":
        return "My Sealed Copy"
    if c == "owned":
        return "My Copy"
    return " ".join(w.capitalize() for w in c.split()) or "My Copy"


def photo_alt(g):
    """Alt text names the game, the console, and the real condition."""
    c = (g.get("cond") or "").strip().lower()
    title, system = g["title"], g["system"]
    if c in ("cib", "cib+"):
        return f"{title}, my complete-in-box {system} copy"
    if c == "loose" and system in CARTRIDGES:
        return f"{title}, my loose {system} cartridge"
    if c == "loose":
        return f"{title}, my loose {system} copy"
    if c == "sealed":
        return f"{title}, my sealed {system} copy"
    if c == "missing manual":
        return f"{title}, my {system} copy, missing the manual"
    if c == "missing box":
        return f"{title}, my {system} copy, missing the box"
    if c == "manual only":
        return f"{title}, my {system} manual only"
    if c == "missing game":
        return f"{title}, my {system} copy, missing the game"
    if c == "owned" or not c:
        return f"{title}, my {system} copy"
    return f"{title}, my {system} copy, {g['cond']}"


def clock(sec):
    sec = int(sec)
    m, s = divmod(sec, 60)
    h, m = divmod(m, 60)
    if h:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def load_seo():
    """Matched videos and sourced takes. tools/ is not in the Pages artifact."""
    if not os.path.exists(SEO_GAMES) or not os.path.exists(SEO_TAKES):
        sys.exit("missing tools/data/seo_games.csv or tools/data/takes_all_sourced.json")
    rows = {}
    with open(SEO_GAMES, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            rows[r["slug"]] = r
    takes = {}
    for t in json.load(open(SEO_TAKES, encoding="utf-8")):
        takes.setdefault(t["slug"], []).append(t)
    return rows, takes


def load_review_records():
    """slug -> the reviews.json record, only when that copy is in the review's shelf."""
    out = {}
    p = os.path.join(sd.DATA, "reviews.json")
    for r in json.load(open(p, encoding="utf-8")):
        if r.get("kind") != "game":
            continue
        for s in r.get("shelf") or []:
            out[s["slug"]] = r
    return out


def video_for(g, row):
    """The matched public video when confidence is high and it is not a fuzzy match.
    Long videos win; a start time is a chapter inside a compilation. Short-only
    games get the Short. Fuzzy rows are left out until RC says otherwise."""
    if not row:
        return None
    if (row.get("match_confidence") or "").strip() != "high":
        return None
    if (row.get("fuzzy_flag") or "").strip():
        return None
    vid = (row.get("youtube_id") or "").strip()
    if not vid:
        return None
    kind = (row.get("youtube_kind") or "").strip() or "long"
    start = None
    raw_start = (row.get("youtube_start_sec") or "").strip()
    if kind == "long" and raw_start:
        start = int(raw_start)
    yt_title = (row.get("youtube_video_title") or "").strip() or f"{g['title']} for the {g['system']}"
    if kind == "short":
        desc = f"No-voice ASMR short of {g['title']} for the {g['system']}, on real hardware."
        watch = f"https://www.youtube.com/shorts/{vid}"
    else:
        desc = f"{yt_title}. {g['title']} for the {g['system']}."
        watch = f"https://www.youtube.com/watch?v={vid}"
        if start is not None:
            watch += f"&t={start}s"
    embed = f"https://www.youtube-nocookie.com/embed/{vid}"
    if start is not None:
        embed += f"?start={start}"
    upload = norm_date(row.get("youtube_upload_date")) or norm_date(VIDEO_DATES_MAP.get(vid))
    return {"id": vid, "kind": kind, "start": start, "title": yt_title, "description": desc,
            "watch": watch, "embed": embed, "upload": upload,
            "thumb": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"}


# Length in seconds of each compilation video that game pages mark up with
# key-moment Clips (YouTube lengthSeconds, read Dec 13, 2026). Used for the
# endOffset of the last Clip of each video.
VIDEO_DURATIONS = {
    "As5GouoF3CU": 809,
    "gGejiFcIVaw": 790,
    "f7tmq-iNQOE": 407,
    "x6L18BGJajM": 645,
    "VCVykUCtr_4": 767,
    "fN9ABI9UkUY": 548,
    "KCXawcfvSmQ": 607,
    "mrshPGXdmTo": 613,
    "XS3kNIIfGmw": 692,
    "J3WmPS7lbhs": 1137,
}


CLIP_ENDS = {}  # (youtube id, startOffset) -> endOffset, filled by set_clip_ends


def set_clip_ends(videos):
    """Give every chapter Clip an endOffset (seconds). A Clip ends where the
    next Clip of the same video starts (any chapter start on that video, from
    any game page). The last Clip ends at the video's duration. With no known
    duration, the last Clip gets the video's longest gap between chapter
    starts, or 60 seconds when it is the only Clip, never less than
    startOffset + 1."""
    by_video = {}
    for v in videos:
        if v and v.get("start") is not None:
            by_video.setdefault(v["id"], set()).add(v["start"])
    for v in videos:
        if not v or v.get("start") is None:
            continue
        starts = sorted(by_video[v["id"]])
        later = [s for s in starts if s > v["start"]]
        if later:
            end = later[0]
        else:
            end = VIDEO_DURATIONS.get(v["id"])
            if end is None or end <= v["start"]:
                gaps = [b - a for a, b in zip(starts, starts[1:])]
                end = v["start"] + (max(gaps) if gaps else 60)
        CLIP_ENDS[(v["id"], v["start"])] = max(int(end), v["start"] + 1)


def quotes_for(g, row, takes, review_rec):
    """His exact published words. Nothing is written or paraphrased.
    A hold_note game stays factual. A paraphrase stays off the page.
    Ranking-thread blurbs are added when they are his published words and
    they are not the same text as the take already shown."""
    if row and (row.get("hold_note") or "").strip():
        return []
    out = []
    if row and (row.get("take_is_verbatim") or "").strip().lower() == "yes" and (row.get("take") or "").strip():
        out.append({"text": row["take"].strip(), "url": (row.get("take_source") or "").strip(),
                    "label": (row.get("take_source_label") or "").strip() or "Source",
                    "date": (row.get("take_date") or "").strip()})
    for t in takes or []:
        if t.get("kind") != "ranking_reason" or t.get("multi"):
            continue
        text = (t.get("text") or "").strip()
        if not text or any(_same_words(text, q["text"]) for q in out):
            continue
        out.append({"text": text, "url": (t.get("source_url") or "").strip(),
                    "label": (t.get("source") or "").strip() or "Source",
                    "date": (t.get("date") or "").strip()})
    line = (row.get("rating_line") or "").strip() if row else ""
    if line and review_rec and line in (review_rec.get("text") or ""):
        if not any(line in q["text"] for q in out):
            out.append({"text": line, "url": (review_rec.get("url") or "").strip(),
                        "label": "Honest and Unpopular Reviews",
                        "date": (review_rec.get("date") or "").strip()})
    return out


def editorial_words(quotes, review_rec, hold=False):
    """Word count of RC's take, review, and ranking-reason text."""
    if hold:
        return 0
    texts = []
    seen = set()

    def add(text):
        text = (text or "").strip()
        key = re.sub(r"\s+", " ", text.lower())
        if text and key not in seen:
            seen.add(key)
            texts.append(text)

    for q in quotes or []:
        add(q.get("text"))
    if review_rec:
        add(review_rec.get("text"))
    return len(WORD_RE.findall(" ".join(texts)))


def game_is_indexable(quotes, review_rec, hold=False):
    return editorial_words(quotes, review_rec, hold) >= INDEX_WORD_MIN


def game_robots(quotes, review_rec, hold=False):
    return GAME_ROBOTS_INDEX if game_is_indexable(quotes, review_rec, hold) else GAME_ROBOTS


def page_title(g, year, video, quotes, score, reviewish=False):
    brand = " | The Nostalgia Pro"
    name = f"{g['title']} ({g['system']})"
    # A take or a matched video is a review of the copy on original hardware.
    # A hold-note page stays on the older factual title: his opinion is not published.
    if reviewish:
        return f"{name} Review: Played on Original Hardware{brand}"
    if video or quotes:
        return f"{name} Review, Gameplay & My Copy{brand}"
    if score:
        return f"{name} Review ({format_score(score)}/5){brand}"
    clause = condition_clause(g)
    if year:
        return f"{g['title']} ({g['system']}, {year}), {clause}{brand}"
    return f"{name}, {clause}{brand}"


def content_dates(video, quotes, review_rec, score):
    dates = []
    if video and video.get("upload"):
        dates.append(video["upload"])
    for q in quotes:
        d = norm_date(q.get("date"))
        if d:
            dates.append(d)
    if score and review_rec and review_rec.get("date"):
        d = norm_date(review_rec["date"])
        if d:
            dates.append(d)
    return dates


def structured_data(g, path, photo, desc, video, quotes, score, review_rec):
    """schema.org JSON-LD: VideoGame, BreadcrumbList, a VideoObject for a
    matched video, and a Review when this copy has his take or his score
    and is not on hold. reviewRating is only present when the score is.
    No Product, no aggregateRating."""
    url = cfg.SITE_URL + path
    game = {"@type": "VideoGame", "@id": url + "#game", "name": g["title"], "url": url,
            "gamePlatform": g["system"], "description": desc}
    if photo:
        game["image"] = cfg.SITE_URL + photo
    if g.get("genre"):
        game["genre"] = g["genre"]
    if _has(g.get("publisher")):
        game["publisher"] = {"@type": "Organization", "name": g["publisher"]}
    if _has(g.get("developer")):
        game["author"] = {"@type": "Organization", "name": g["developer"]}
    d = iso_date(g.get("released"))
    if d:
        game["datePublished"] = d
    if isinstance(g.get("players"), int):
        game["numberOfPlayers"] = {"@type": "QuantitativeValue", "maxValue": g["players"]}
    graph = [game]
    # Game pages use a click-to-play facade (not a video watch page), so omit
    # VideoObject JSON-LD to avoid GSC video-indexing errors.
    if score:
        rev = {"@type": "Review", "author": {"@type": "Person", "name": "RC"},
               "publisher": {"@type": "Organization", "name": "The Nostalgia Pro"},
               "itemReviewed": {"@id": url + "#game"},
               "reviewRating": {"@type": "Rating", "ratingValue": float(score),
                                "bestRating": 5, "worstRating": 1}}
        body = (review_rec.get("text") or "").strip() if review_rec else ""
        if not body and quotes:
            body = quotes[0]["text"]
        if body:
            rev["reviewBody"] = body
        if review_rec and review_rec.get("url"):
            rev["url"] = review_rec["url"]
        if review_rec and review_rec.get("date"):
            rev["datePublished"] = review_rec["date"]
        graph.append(rev)
    elif quotes:
        # His published words, and no rating: a score is only added when one exists.
        q = quotes[0]
        rev = {"@type": "Review",
               "author": {"@type": "Organization", "name": "The Nostalgia Pro"},
               "publisher": {"@type": "Organization", "name": "The Nostalgia Pro"},
               "itemReviewed": {"@id": url + "#game"}, "reviewBody": q["text"]}
        if (q.get("url") or "").startswith("http"):
            rev["url"] = q["url"]
        d = norm_date(q.get("date"))
        if d:
            rev["datePublished"] = d
        graph.append(rev)
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "The Nostalgia Pro", "item": cfg.SITE_URL + "/"},
        {"@type": "ListItem", "position": 2, "name": g["system"],
         "item": cfg.SITE_URL + "/console/" + g["system_id"] + ".html"},
        {"@type": "ListItem", "position": 3, "name": g["title"], "item": url}]}
    graph.append(crumbs)
    data = {"@context": "https://schema.org", "@graph": graph}
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/ld+json">{js}</script>\n'


def released_text(r):
    """[month, day, year] as text. Day 0 is month and year only ("April 1993"),
    month 0 is the year only ("1998")."""
    if not r:
        return None
    m, d, y = r
    if not m:
        return str(y) if y else None
    return f"{MONTHS[m-1]} {d}, {y}" if d else f"{MONTHS[m-1]} {y}"


def release_year(r):
    """The year out of a [month, day, year] release value, or None."""
    return r[-1] if r and r[-1] else None


def _has(v):
    """True when a fact has a value. Blank facts are "" (or missing)."""
    return v is not None and v != ""


def describe(g, cond, status, total, score, quote_sentence):
    """The meta description: the game, its year, publisher and developer when
    known, then the condition of my copy. His first sentence is quoted only
    when it is a real verbatim take. Any part with no value is left out."""
    year = release_year(g.get("released"))
    pub, dev = g.get("publisher"), g.get("developer")
    lead = f"{g['title']} for the {g['system']}"
    if year:
        lead += f", released in {year}"
        if _has(pub):
            lead += f" by {pub}"
    elif _has(pub):
        lead += f", published by {pub}"
    if _has(dev):
        lead += f", developed by {dev}"
    if not lead.endswith("."):   # names like "Mindscape, Inc." already end the sentence
        lead += "."
    desc = f"{lead} {cond}. {status}{' (100%)' if g.get('completed') else ''}. 1 of {total} photographed games in the shelf catalog."
    if quote_sentence:
        desc += f' "{quote_sentence}"'
    if score:
        desc += f" Reviewed {format_score(score)}/5."
    return desc


def fact_rows(g):
    """The Gameye rows for the facts list. A row is only written when its value is there."""
    out = []
    if _has(g.get("publisher")):
        out.append(f'      <li><b>PUBLISHER</b><span>{esc(g["publisher"])}</span></li>\n')
    if _has(g.get("developer")):
        out.append(f'      <li><b>DEVELOPER</b><span>{esc(g["developer"])}</span></li>\n')
    if _has(g.get("players")):
        players = str(g["players"])
        if g.get("players_possibly_online") is True:
            players += " (possibly online)"
        out.append(f'      <li><b>PLAYERS</b><span>{esc(players)}</span></li>\n')
    if isinstance(g.get("co_op"), bool):
        out.append(f'      <li><b>CO-OP</b><span>{"Yes" if g["co_op"] else "No"}</span></li>\n')
    region = g.get("region")
    us = g.get("region_abbr") == "USA" or region == "United States of America"
    if _has(region) and not us:
        out.append(f'      <li><b>REGION</b><span>{esc(region)}</span></li>\n')
    return "".join(out)


def list_mentions(lists, matcher):
    """slug -> [(list title, position, label)]"""
    out = {}
    for L in lists:
        if L.get("solo"):
            continue
        for i, pick in enumerate(L["picks"]):
            t, c = pick[0], pick[1] if len(pick) > 1 else None
            if not t:
                continue
            systems = c if isinstance(c, list) else [c]
            label = pick[2] if len(pick) > 2 and pick[2] else str(i + 1)
            for s in systems:
                if not s:
                    continue
                for g in matcher.match_piece(f"{t} ({s})") or matcher.match_piece(t):
                    if g["system"] != s:
                        continue
                    out.setdefault(g["slug"], [])
                    if (L["title"], label) not in [(a, c_) for a, _, c_ in out[g["slug"]]]:
                        out[g["slug"]].append((L["title"], i + 1, label))
    return out


def review_for(reviews, matcher):
    out = {}
    for n, t, s, v, slugs, url in reviews:
        for sl in slugs:
            out[sl] = (n, v, url, t)
    return out


def posts_for(posts, matcher):
    by_id = {p["id"]: p for p in posts}
    out = {}
    for p in posts:
        root = p
        seen = 0
        while root.get("reply_to") and root["reply_to"] in by_id and seen < 50:
            root = by_id[root["reply_to"]]; seen += 1
        ctx = root["text"] if root is not p else ""
        for g in matcher.games_in(p["text"], ctx, p.get("created_at") or ""):
            out.setdefault(g["slug"], []).append(p)
    for k in out:
        out[k].sort(key=lambda p: p["created_at"], reverse=True)
    return out


def youtube_id(url):
    """The video id from a youtu.be, /shorts/, /embed/ or watch?v= link, or None."""
    m = re.search(r"(?:youtu\.be/|/shorts/|/embed/|[?&]v=)([A-Za-z0-9_-]{11})", url or "")
    return m.group(1) if m else None


def rank_rows(rows):
    out = []
    for r in rows:
        x = (f'<a class="rx" href="{esc(r["x"])}" target="_blank" rel="noopener">View on X</a>' if r.get("x") else "")
        out.append(f'  <li><em>{esc(r["place"])}</em><a class="rt" href="{esc(r["href"])}">{esc(r["title"])}</a>{x}</li>\n')
    return "".join(out)


def year_of(g):
    r = g.get("released")
    return r[-1] if r and r[-1] else None


def related_games(g, games):
    """Previous and next on this console (by year, then name), then about
    eight more: same genre first, then the nearest release years."""
    same = [x for x in games if x["system"] == g["system"] and x["slug"] != g["slug"]]
    gy = year_of(g)

    def dist(x):
        y = year_of(x)
        if gy and y:
            return abs(y - gy)
        return 500 if (y or gy) else 1000

    genre = g.get("genre")
    same_genre = [x for x in same if genre and x.get("genre") == genre]
    rest = [x for x in same if x not in same_genre]
    same_genre.sort(key=lambda x: (dist(x), x["nkey"]))
    rest.sort(key=lambda x: (dist(x), x["nkey"]))
    ordered = sorted(same + [g], key=lambda x: (year_of(x) or 9999, x["nkey"]))
    i = next(n for n, x in enumerate(ordered) if x["slug"] == g["slug"])
    prev = ordered[i - 1] if i else None
    nxt = ordered[i + 1] if i + 1 < len(ordered) else None
    skip = {g["slug"]}
    if prev:
        skip.add(prev["slug"])
    if nxt:
        skip.add(nxt["slug"])
    more = [x for x in same_genre + rest if x["slug"] not in skip][:8]
    return prev, nxt, more


def quote_html(q):
    bits = ['<blockquote class="take">&ldquo;' + esc(q["text"]) + '&rdquo;</blockquote>\n']
    meta = []
    # Only a public URL is linked. An internal note (no http source) stays off the page.
    url = q.get("url") or ""
    if url.startswith("http"):
        meta.append(f'<a href="{esc(url)}" target="_blank" rel="noopener">{esc(q["label"])}</a>')
    shown = pretty_date(q.get("date"))
    if shown:
        meta.append(esc(shown))
    if meta:
        bits.append('<p class="take-meta">' + " &middot; ".join(meta) + "</p>\n")
    return "".join(bits)


def player_html(g, video):
    """A thumbnail that loads the youtube-nocookie iframe on a click.
    Long videos are 16:9 and open at the chapter when youtube_start_sec is
    set. Shorts stay 9:16. The embed URL is on the button, not an iframe src,
    so YouTube's player does not download with the page."""
    cls = "short" if video["kind"] == "short" else "watch"
    label = "Watch on YouTube"
    if video.get("start") is not None:
        label = f"Watch on YouTube, starts at {clock(video['start'])}"
    play = "Play video"
    if video.get("start") is not None:
        play = f"Play video, starts at {clock(video['start'])}"
    return (f'<h2 class="barlabel">WATCH IT</h2>\n<div class="{cls}">\n'
            f'  <div class="frame"><button type="button" class="yt-facade" data-src="{esc(video["embed"])}" '
            f'data-title="{esc(video["title"])}" aria-label="{esc(play)}">'
            f'<img src="{esc(video["thumb"])}" alt="" width="480" height="360" loading="lazy" decoding="async">'
            f'<span class="yt-play" aria-hidden="true"></span></button></div>\n'
            f'  <p><a href="{esc(video["watch"])}" target="_blank" rel="noopener">{esc(label)}</a></p>\n</div>\n')


def more_games_html(g, games, prev, nxt, more, reviewish=False):
    """One list, same rows as "On my lists". Previous and next sit in that
    list, and the console link is the last row, so nothing renders as a
    loose pill or a default blue link.

    A review page instead links 4 to 6 other games on the same system
    (every other game, when the system has fewer than four)."""
    if reviewish:
        picked = []
        seen = {g["slug"]}
        for x in ([prev] if prev else []) + ([nxt] if nxt else []) + list(more):
            if not x or x["slug"] in seen:
                continue
            seen.add(x["slug"])
            picked.append(x)
            if len(picked) == 6:
                break
        n = sum(1 for x in games if x["system"] == g["system"])
        word = "game" if n == 1 else "games"
        h = [f'\n<h2 class="barlabel">MORE {esc(g["system"].upper())} GAMES IN THE COLLECTION</h2>\n',
             '<ul class="mentions">\n']
        for x in picked:
            h.append(f'  <li><a href="/game/{esc(x["slug"])}.html">{esc(x["title"])}</a></li>\n')
        h.append(f'  <li><a href="/console/{esc(g["system_id"])}.html"><em>All</em>'
                 f'{esc(f"{n} {g["system"]} {word} on the shelf")}</a></li>\n')
        h.append('</ul>\n')
        return "".join(h)
    n = sum(1 for x in games if x["system"] == g["system"])
    h = [f'\n<h2 class="barlabel">MORE {esc(g["system"].upper())} GAMES FROM MY SHELF</h2>\n']
    rows = []
    if prev:
        rows.append(("Previous", prev["title"], f'/game/{prev["slug"]}.html'))
    if nxt:
        rows.append(("Next", nxt["title"], f'/game/{nxt["slug"]}.html'))
    for x in more:
        rows.append(("", x["title"], f'/game/{x["slug"]}.html'))
    word = "game" if n == 1 else "games"
    rows.append(("All", f"{n} {g['system']} {word} on the shelf", f'/console/{g["system_id"]}.html'))
    h.append('<ul class="mentions">\n')
    for label, title, href in rows:
        em = f'<em>{esc(label)}</em>' if label else ""
        h.append(f'  <li><a href="{esc(href)}">{em}{esc(title)}</a></li>\n')
    h.append('</ul>\n')
    return "".join(h)


def page(g, total, photo, review, mentions, posts, pack, related, ranks=(), overrated=()):
    cond = COND.get(g["cond"].lower(), g["cond"])
    status = ("Beaten" if g["beaten"] else "No ending" if g["endless"] else "Not beaten yet")
    path = f"/game/{g['slug']}.html"
    year = release_year(g.get("released"))
    video, quotes, score = pack["video"], pack["quotes"], pack["score"]
    # A hold_note copy stays factual: no score line, no review schema, no posts.
    if pack["hold"]:
        score = None
        review_rec = None
        posts = []
    else:
        review_rec = pack["review_rec"]
    # Hold-note copies stay factual. Everything else with a take or a matched
    # video is a review page: title, H1, his words in the description.
    reviewish = bool(video or quotes) and not pack["hold"]
    title = page_title(g, year, video, quotes, score, reviewish)
    if reviewish and quotes:
        desc = take_description(quotes[0]["text"])
    else:
        sentence = first_sentence(quotes[0]["text"]) if quotes else ""
        desc = describe(g, cond, status, total, score, sentence)
    alt = photo_alt(g)
    ink = "#0b0d12"
    css = CSS + NAV_CSS + FOOT_CSS
    if reviewish:
        css += REVIEW_CSS
    if video:
        css += FACADE_CSS
    h = [head(title, desc, path, photo, "980px", css, image_alt=alt)]
    h[0] = h[0].replace("</head>",
                        '<link rel="stylesheet" href="/css/game-magazine.css?v=255">\n'
                        '<link rel="stylesheet" href="/css/challenge-card.css?v=255">\n</head>', 1)
    # No <base> tag. Game pages use root-absolute URLs, so local servers and
    # GitHub Pages load this checkout's CSS/JS instead of the live site.
    if score:
        h[0] = h[0].replace('property="og:type" content="website"', 'property="og:type" content="article"', 1)
    robots = game_robots(quotes, review_rec, pack["hold"])
    if 'name="robots"' not in h[0]:
        h[0] = h[0].replace("<head>\n", "<head>\n" + robots + "\n", 1)
    else:
        h[0] = re.sub(r'<meta name="robots" content="[^"]*">', robots, h[0], count=1)
    h[0] = h[0].replace("</head>\n", structured_data(g, path, photo, desc, video, quotes, score, review_rec) + "</head>\n", 1)
    h.append(f'<body>\n' + BODY_JS + '<div class="wrap">\n\n<header>\n  ' + wordmark() + '\n')
    h.append(nav(collapse=True))
    h.append(f'  <p class="crumb"><a href="/">The shelf</a> &middot; '
             f'<a href="/console/{esc(g["system_id"])}.html">{esc(g["system"])}</a></p>\n</header>\n\n')

    best_rank = None
    for item in ranks or []:
        place = item.get("place") if isinstance(item, dict) else None
        title_l = (item.get("title") or "").lower() if isinstance(item, dict) else ""
        digits = re.sub(r"[^0-9]", "", str(place or ""))
        sys_l = g["system"].lower()
        aliases = {sys_l, sys_l.replace("nintendo ", ""), sys_l.replace("sega ", ""),
                   "n64" if "64" in sys_l else "", "nes" if sys_l == "nes" else "",
                   "snes" if sys_l == "snes" else "", "ps1" if "playstation 1" in sys_l else ""}
        console_list = any(a and a in title_l for a in aliases if a)
        if digits and console_list:
            n = int(digits)
            if best_rank is None or n < best_rank:
                best_rank = n
    if best_rank is None:
        for lt, pos in (g.get("ranks") or []):
            if isinstance(pos, int) and ("best" in str(lt).lower() or "top" in str(lt).lower()):
                if best_rank is None or pos < best_rank:
                    best_rank = pos

    h.append(f'<div class="gm-top" style="--c:{g["color"]};--ink:{ink}">\n')
    h.append('  <div class="gm-kicker">\n')
    h.append(f'    <a href="/console/{esc(g["system_id"])}.html">{esc(g["system"])}</a>\n')
    if year:
        h.append(f'    <span class="gm-badge">{esc(str(year))}</span>\n')
    h.append(f'    <span class="gm-badge">{esc(cond)}</span>\n')
    if score:
        h.append(f'    <span class="gm-badge hot">{format_score(score)}/5</span>\n')
    if best_rank:
        h.append(f'    <span class="gm-badge rank">Best rank #{best_rank}</span>\n')
    h.append('  </div>\n')
    if reviewish:
        h.append(f'  <h1>{esc(g["title"])}</h1>\n')
        h.append('  <p class="standfirst">Played on original hardware.</p>\n')
    else:
        h.append(f'  <h1>{esc(g["title"])}</h1>\n')
    h.append('</div>\n')

    h.append('<div class="gm-hero">')
    if photo:
        wh = image_size(photo)
        dims = f' width="{wh[0]}" height="{wh[1]}"' if wh else ""
        h.append(f'<img class="photo" src="{esc(photo)}"{dims} alt="{esc(alt)}" fetchpriority="high" decoding="async">')
    else:
        h.append('<div class="nophoto">No photo yet</div>')
    h.append('</div>\n')

    h.append('<section class="gm-review">\n  <h2>RC\'s Score &amp; Honest Take</h2>\n')
    if score:
        h.append(f'  <p class="standfirst">I rate it a {format_score(score)} out of 5.</p>\n')
    if quotes:
        h.append(quote_html(quotes[0]))
    elif review_rec and review_rec.get("text"):
        first = review_pull_quote(review_rec.get("text") or "")
        if first:
            h.append(f'<blockquote class="take">&ldquo;{esc(first)}&rdquo;</blockquote>\n')
    h.append('  <div class="gm-pills">\n')
    if score and review:
        href = sd.review_page_path(review[0], review[3])
        h.append(f'    <a class="gm-pill-hot" href="{esc(href)}">Read Full Review</a>\n')
        h.append(f'    <a href="{esc(href)}">Substack Review</a>\n')
        if review[2]:
            h.append(f'    <a href="{esc(review[2])}" target="_blank" rel="noopener">X Thread</a>\n')
    if video:
        h.append(f'    <a href="{esc(video["watch"])}" target="_blank" rel="noopener">YouTube</a>\n')
    if best_rank:
        h.append('    <button type="button" class="np-challenge-launch" id="gmChallenge">Challenge My List</button>\n')
    h.append(f'    <a href="/compare.html?a={esc(g["slug"])}">Compare this game</a>\n')
    h.append('    <a href="/wars.html">Console Wars</a>\n')
    h.append('  </div>\n</section>\n')

    if quotes:
        h.append('\n<h2 class="barlabel">WHAT I THINK</h2>\n')
        for q in quotes:
            h.append(quote_html(q))
    if video:
        h.append("\n" + player_html(g, video))

    h.append('<section class="gm-collect">\n  <h2>Collector Details</h2>\n  <ul class="gm-facts facts">\n')
    h.append(f'      <li><b>CONDITION</b><span>{esc(cond)}</span></li>\n')
    cls = ' class="yes"' if g["beaten"] else ""
    badge = ' <i class="hundo" title="100% complete">100%</i>' if g.get("completed") else ""
    h.append(f'      <li><b>BEATEN</b><span{cls}>{status}{badge}</span></li>\n')
    if g.get("genre"):
        h.append(f'      <li><b>GENRE</b><span>{esc(g["genre"])}</span></li>\n')
    rel = released_text(g.get("released"))
    if rel:
        h.append(f'      <li><b>RELEASED</b><span>{rel}</span></li>\n')
    elif year:
        h.append(f'      <li><b>YEAR</b><span>{esc(str(year))}</span></li>\n')
    edition = ""
    m_ed = re.search(r"\[([^\]]+)\]", g["title"])
    if m_ed:
        edition = m_ed.group(1)
        h.append(f'      <li><b>EDITION</b><span>{esc(edition)}</span></li>\n')
    h.append(f'      <li><b>CONSOLE</b><span><a href="/console/{esc(g["system_id"])}.html" style="color:inherit">{esc(g["system"])} hub</a></span></li>\n')
    h.append(fact_rows(g))
    h.append('  </ul>\n</section>\n')
    if ranks or overrated:
        h.append('\n<h2 class="barlabel" id="rankings">IN MY RANKINGS</h2>\n<ul class="ranks">\n')
        h.append(rank_rows(ranks))
        h.append(rank_rows(overrated))
        h.append('</ul>\n')
    if mentions:
        h.append('\n<h2 class="barlabel">ON MY LISTS</h2>\n<ul class="mentions">\n')
        for lt, pos, label in mentions:
            lab = (f"No. {label}" if label.isdigit() else f"{label} tier" if len(label) == 1 else label)
            h.append(f'  <li><a href="/rankings.html#game={_q(g["title"])}"><em>{esc(lab)}</em>{esc(lt)}</a></li>\n')
        h.append('</ul>\n')
    if posts:
        h.append('\n<h2 class="barlabel">WHAT I\'VE POSTED ABOUT IT ON X</h2>\n')
        for p in posts:
            h.append(post_block(p, g["color"]) + "\n")
    prev, nxt, more = related
    picked, seen = [], {g["slug"]}
    for x in ([prev] if prev else []) + ([nxt] if nxt else []) + list(more):
        if not x or x["slug"] in seen:
            continue
        seen.add(x["slug"])
        picked.append(x)
        if len(picked) == 6:
            break
    if len(picked) < 3:
        year_peers = [x for x in pack["all_games"]
                      if x["slug"] not in seen and release_year(x.get("released")) == year]
        for x in year_peers:
            picked.append(x)
            seen.add(x["slug"])
            if len(picked) == 6:
                break
    h.append('<section class="gm-related">\n  <h2>Related Games</h2>\n  <div class="gm-related-rail">\n')
    for x in picked[:6]:
        ph = sd.thumb_for(sd.photo_for(x["slug"]))
        img = (f'<img src="{esc(ph)}" alt="" loading="lazy" decoding="async" width="240" height="320">' if ph
               else '<div class="nopic">No photo yet</div>')
        h.append(f'    <a href="/game/{esc(x["slug"])}.html">{img}<span>{esc(x["title"])}</span></a>\n')
    h.append('  </div>\n</section>\n')
    h.append(more_games_html(g, pack["all_games"], prev, nxt, more, reviewish))
    h.append('\n<div class="lightbox" id="lightbox" role="dialog" aria-label="Photo"><img alt="" hidden></div>\n')
    if best_rank:
        h.append(
            "<script src=\"/js/challenge-card.js\"></script>\n"
            "<script>document.getElementById('gmChallenge')&&document.getElementById('gmChallenge')"
            ".addEventListener('click',function(){if(!window.npChallenge)return;"
            "window.npChallenge.open({kind:'console',title:'Best " + g["system"].replace("'", "\\'") + " Games',"
            "shareText:'The Nostalgia Pro — thenostalgiapro.com/game/" + g["slug"] + ".html',"
            "picks:[{rank:" + str(best_rank) + ",title:" + json.dumps(g["title"]) +
            ",cover:" + json.dumps(photo or "") + ",slug:" + json.dumps(g["slug"]) + "}],"
            "pool:[{rank:" + str(best_rank) + ",title:" + json.dumps(g["title"]) +
            ",cover:" + json.dumps(photo or "") + ",slug:" + json.dumps(g["slug"]) + "}],count:1});});</script>\n"
        )
    else:
        h.append('<script src="/js/challenge-card.js"></script>\n')
    h.append('<script src="/js/live-api.js?v=262"></script>\n')
    h.append('<script src="/js/my-shelf.js?v=262"></script>\n')
    h.append("\n" + elsewhere("Watch my ASMR shorts, get the free weekly roundup, grab a shirt, or play the free arcade."))
    h.append('\n<footer>\n  <p>The Nostalgia Pro. <a href="/">The shelf</a> &middot; <a href="/games/">All '
             + str(total) + ' photographed games, A to Z</a> &middot; <a href="https://x.com/' + cfg.X_HANDLE +
             '" target="_blank" rel="noopener">@' + cfg.X_HANDLE + ' on X</a></p>\n</footer>\n\n</div>\n')
    h.append("""<script>
/* Tap the photo for a bigger look. */
(function(){
  var lb = document.getElementById("lightbox"), ph = document.querySelector(".photo");
  if (ph) ph.addEventListener("click", function(){ lb.querySelector("img").src = ph.src; lb.classList.add("on"); });
  lb.addEventListener("click", function(){ lb.classList.remove("on"); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") lb.classList.remove("on"); });
})();
</script>
""")
    if video:
        h.append(YT_JS)
    h.append(FOOT_JS)
    return "".join(h)


def _q(s):
    from urllib.parse import quote
    return quote(s, safe="")


SITEMAP_START = "  <!-- game pages: written by tools/build_game_pages.py -->"
SITEMAP_END = "  <!-- end game pages -->"


def redirect_page(new_slug):
    """A kept url for a shelf line that was the same game under another name."""
    dest = f"/game/{new_slug}.html"
    url = cfg.SITE_URL + dest
    return (
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n" + GAME_ROBOTS + "\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        f"<title>Redirect | The Nostalgia Pro</title>\n"
        f"<link rel=\"canonical\" href=\"{url}\">\n"
        f"<meta http-equiv=\"refresh\" content=\"0; url={dest}\">\n"
        f"<script>location.replace({json.dumps(dest)});</script>\n"
        "</head>\n<body>\n"
        f"<p><a href=\"{dest}\">This game is on the shelf here.</a></p>\n"
        "</body>\n</html>\n"
    )


def xml(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def existing_lastmods():
    p = os.path.join(sd.ROOT, "sitemap.xml")
    src = open(p, encoding="utf-8").read()
    out = {}
    for m in re.finditer(r"<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>", src):
        path = m.group(1).replace(cfg.SITE_URL, "") or "/"
        out[path] = m.group(2)
    return out


def write_sitemap(entries):
    """Rewrite the console, A-to-Z, and indexable game section between the
    game-pages markers. Thin /game/ pages stay out. lastmod is a real content
    date when the caller has one, otherwise the date already in the sitemap.
    changefreq and priority are left off. The urlset declares the image and
    video namespaces (review pages use them). Test and preview URLs are
    dropped even if a caller passes one."""
    entries = [e for e in entries if not TEST_DIR.search(e["path"].lstrip("/"))]
    p = os.path.join(sd.ROOT, "sitemap.xml")
    src = open(p, encoding="utf-8").read()
    src = re.sub(r"\n?" + re.escape(SITEMAP_START) + r"[\s\S]*?" + re.escape(SITEMAP_END) + r"\n?", "\n", src)
    ns = ('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" '
          'xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">')
    src = re.sub(r'<urlset\b[^>]*>', ns, src, count=1)
    rows = [SITEMAP_START]
    for e in entries:
        lines = [f"  <url>", f"    <loc>{cfg.SITE_URL}{e['path']}</loc>"]
        if e.get("lastmod"):
            lines.append(f"    <lastmod>{e['lastmod']}</lastmod>")
        if e.get("image"):
            lines.append("    <image:image>")
            lines.append(f"      <image:loc>{xml(cfg.SITE_URL + e['image'])}</image:loc>")
            if e.get("image_title"):
                lines.append(f"      <image:title>{xml(e['image_title'])}</image:title>")
            lines.append("    </image:image>")
        v = e.get("video")
        if v:
            lines.append("    <video:video>")
            lines.append(f"      <video:thumbnail_loc>{xml(v['thumb'])}</video:thumbnail_loc>")
            lines.append(f"      <video:title>{xml(v['title'])}</video:title>")
            lines.append(f"      <video:description>{xml(v['description'])}</video:description>")
            lines.append(f"      <video:player_loc>{xml(v['embed'])}</video:player_loc>")
            if v.get("upload"):
                lines.append(f"      <video:publication_date>{xml(v['upload'])}</video:publication_date>")
            lines.append("    </video:video>")
        lines.append("  </url>")
        rows.append("\n".join(lines))
    rows.append(SITEMAP_END)
    src = src.replace("</urlset>", "\n".join(rows) + "\n</urlset>")
    src = re.sub(r"\n{3,}", "\n\n", src)
    open(p, "w", encoding="utf-8").write(src)


def write_games_index(games):
    """A crawlable A-to-Z of every game page. The home shelf is built in
    JavaScript, so this list is how a crawler reaches each page in one hop."""
    os.makedirs(os.path.join(sd.ROOT, "games"), exist_ok=True)
    letters = {}
    for g in games:
        ch = g["title"][:1].upper()
        if not ch.isalpha():
            ch = "#"
        letters.setdefault(ch, []).append(g)
    css = """  .az{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 8px}
  .az a{font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim);text-decoration:none;
    border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .az a:hover{border-color:var(--hot);color:var(--hot)}
  .letter{font-family:"Righteous",sans-serif;font-size:13px;letter-spacing:.08em;color:var(--hot);margin:28px 0 8px}
  .glist{margin:0;padding:0;list-style:none;columns:2;column-gap:28px}
  .glist li{break-inside:avoid;padding:4px 0;font-size:15px}
  .glist a{color:inherit;text-decoration:none}
  .glist a:hover{color:var(--hot)}
  @media (max-width:640px){ .glist{columns:1} }
"""
    path = "/games/"
    desc = f"The {len(games)} photographed games in the shelf catalog, A to Z. Each one links to the page for my copy."
    h = [head(f"All Games, A to Z | The Nostalgia Pro", desc, path, None, "980px", css + NAV_CSS + FOOT_CSS)]
    h.append('<body>\n' + BODY_JS + '<div class="wrap">\n\n<header>\n  ' + wordmark() + '\n')
    h.append(nav(collapse=True))
    h.append('  <p class="crumb"><a href="/">&larr; The shelf</a></p>\n')
    h.append(f'  <h1>All games, A to Z</h1>\n  <p class="standfirst">{len(games)} photographed games in the shelf catalog. '
             f'<a href="/consoles.html" style="color:inherit">Browse by console</a>.</p>\n</header>\n')
    order = ["#"] + [chr(c) for c in range(ord("A"), ord("Z") + 1)]
    h.append('<nav class="az" aria-label="Letters">\n')
    for ch in order:
        if letters.get(ch):
            anchor = "num" if ch == "#" else ch
            h.append(f'  <a href="#{esc(anchor)}">{esc(ch)}</a>\n')
    h.append('</nav>\n')
    for ch in order:
        rows = letters.get(ch)
        if not rows:
            continue
        rows = sorted(rows, key=lambda g: g["nkey"])
        anchor = "num" if ch == "#" else ch
        h.append(f'<h2 class="letter" id="{esc(anchor)}">{esc(ch)}</h2>\n<ul class="glist">\n')
        for g in rows:
            h.append(f'  <li><a href="/game/{g["slug"]}.html">{esc(g["title"])} '
                     f'<span style="color:var(--dim)">({esc(g["system"])})</span></a></li>\n')
        h.append('</ul>\n')
    h.append("\n" + elsewhere())
    h.append('\n<footer>\n  <p>The Nostalgia Pro. <a href="/">The shelf</a> &middot; '
             f'<a href="https://x.com/{cfg.X_HANDLE}" target="_blank" rel="noopener">@{cfg.X_HANDLE} on X</a></p>\n'
             '</footer>\n\n</div>\n')
    h.append(FOOT_JS)
    open(os.path.join(sd.ROOT, "games", "index.html"), "w", encoding="utf-8").write("".join(h))


def patch_home(systems):
    """Static console links in the home page HTML, so a crawler does not
    depend on the script that fills #consoleChips. Every chip is a real
    /console/ URL. The A-to-Z page is linked beside them."""
    p = os.path.join(sd.ROOT, "index.html")
    src = open(p, encoding="utf-8").read()
    # The magazine homepage no longer carries the old console-chip shelf.
    if 'class="hp-cons-row" id="consoleChips"' not in src:
        return
    chips = []
    ids = {}
    for s in systems:
        n = len(s["games"])
        if not n:
            continue
        ids[s["id"]] = s["id"]
        chips.append(f'<a href="/console/{esc(s["id"])}.html" style="--c:{esc(s["color"])}">'
                     f'<span>{esc(s["name"])}</span><em>{n}</em></a>')
    src, n = re.subn(
        r'<div class="hp-cons-row" id="consoleChips">[\s\S]*?</div>',
        '<div class="hp-cons-row" id="consoleChips">' + "".join(chips) + '</div>',
        src, count=1)
    if n != 1:
        sys.exit("home page console chip block not found")
    blob = json.dumps(ids, ensure_ascii=False, separators=(",", ":"))
    src, n = re.subn(
        r'const CONSOLE_PAGES = new Map\(Object\.entries\(\{.*?\}\)\);',
        'const CONSOLE_PAGES = new Map(Object.entries(' + blob + '));',
        src, count=1)
    if n != 1:
        sys.exit("CONSOLE_PAGES map not found")
    # The A-to-Z link sits outside the disclosure. On a desktop the chips stay
    # visible while <details> is closed; a link inside it would stay hidden.
    src = re.sub(r'\n?[ \t]*<p class="hp-az">[\s\S]*?</p>', '', src, count=1)
    src, n = re.subn(
        r'</div>\s*</details>\s*</nav>',
        '</div></details>\n  <p class="hp-az"><a href="/games/">Browse all games, A to Z</a></p>\n</nav>',
        src, count=1)
    if n != 1:
        sys.exit("home console nav end not found")
    if ".hp-az{" not in src:
        src = src.replace(
            ".hp-cons{margin:48px 0 0}\n",
            ".hp-cons{margin:48px 0 0}\n"
            '.hp-az{margin:16px 0 0;font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.04em}\n'
            ".hp-az a{color:var(--text);text-decoration:none;border-bottom:1px solid var(--line)}\n"
            ".hp-az a:hover,.hp-az a:focus-visible{color:var(--hot);border-color:var(--hot)}\n",
            1)
    open(p, "w", encoding="utf-8").write(src)


def pick_lastmod(dates, prior):
    """The newest real content date. Pages with no take, video, or review
    keep the lastmod already published, so a rebuild does not stamp one
    date on every URL."""
    real = [d for d in dates if d]
    if real:
        return max(real)
    return prior


def ensure_test_noindex():
    """Every HTML page under a *-test folder or /preview/ gets exactly
    <meta name="robots" content="noindex">. Returns how many files changed."""
    exact = re.compile(r'<meta\s+name="robots"\s+content="noindex"\s*/?\s*>', re.I)
    loose = re.compile(r'<meta\s+name="robots"\s+content="noindex\s*,\s*nofollow"\s*/?\s*>', re.I)
    missing = []
    changed = 0
    for dp, dn, fn in os.walk(sd.ROOT):
        rel = os.path.relpath(dp, sd.ROOT).replace(os.sep, "/")
        if rel.startswith(".git"):
            dn[:] = []
            continue
        if rel == "." or not TEST_DIR.search(rel + "/"):
            continue
        for f in fn:
            if not f.endswith(".html"):
                continue
            p = os.path.join(dp, f)
            src = open(p, encoding="utf-8").read()
            if exact.search(src):
                continue
            new, n = loose.subn(ROBOTS_META, src, count=1)
            if not n:
                m = re.search(r"<head[^>]*>\s*", src, re.I)
                if not m:
                    missing.append(rel + "/" + f)
                    continue
                new = src[:m.end()] + ROBOTS_META + "\n" + src[m.end():]
            open(p, "w", encoding="utf-8").write(new)
            if not exact.search(new):
                missing.append(rel + "/" + f)
                continue
            changed += 1
    if missing:
        sys.exit("test or preview pages missing a noindex meta:\n" + "\n".join(missing[:30]))
    return changed


REQUIRED_SITEMAP = [
    "/", "/index.html", "/timeline.html", "/shelf.html", "/time-machine.html",
    "/consoles.html", "/rankings.html", "/reviews.html", "/stats.html",
    "/movies.html", "/tv.html", "/music.html", "/comics.html",
]


def page_is_noindex(path):
    rel = path.lstrip("/")
    if path in ("/", ""):
        rel = "index.html"
    disk = os.path.join(sd.ROOT, rel)
    if not os.path.isfile(disk):
        return False
    html = open(disk, encoding="utf-8").read()
    return bool(re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', html, re.I))


def ensure_core_sitemap():
    """Keep the required hub URLs in sitemap.xml and drop redirected lists.html."""
    p = os.path.join(sd.ROOT, "sitemap.xml")
    src = open(p, encoding="utf-8").read()
    src = re.sub(
        r"\s*<url>\s*<loc>https://thenostalgiapro.com/lists\.html</loc>[\s\S]*?</url>",
        "",
        src,
        count=1,
    )
    today = date.today().isoformat()
    for path in REQUIRED_SITEMAP:
        loc = cfg.SITE_URL + (path if path != "/" else "/")
        if f"<loc>{loc}</loc>" in src:
            continue
        block = (
            "  <url>\n"
            f"    <loc>{loc}</loc>\n"
            f"    <lastmod>{today}</lastmod>\n"
            "    <changefreq>weekly</changefreq>\n"
            "    <priority>0.7</priority>\n"
            "  </url>\n"
        )
        src = src.replace("</urlset>", block + "</urlset>", 1)
    src = re.sub(r"\n{3,}", "\n\n", src)
    open(p, "w", encoding="utf-8").write(src)


def assert_sitemap(games, packs=None):
    """Indexable /game/ pages stay in. Thin and redirected pages stay out.
    Test and preview URLs stay out. Console pages and /games/ stay in.
    `games` is the shelf the pages were built from."""
    src = open(os.path.join(sd.ROOT, "sitemap.xml"), encoding="utf-8").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", src)
    bad = []
    game_locs = []
    noindex_locs = []
    for u in locs:
        path = u.replace(cfg.SITE_URL, "", 1)
        if not path.startswith("/"):
            path = "/" + path
        if TEST_DIR.search(path.lstrip("/")):
            bad.append(u)
        if path.startswith("/game/"):
            game_locs.append(path)
            html_path = os.path.join(sd.ROOT, path.lstrip("/"))
            if os.path.isfile(html_path):
                html = open(html_path, encoding="utf-8").read()
                if "noindex" in html.split("</head>", 1)[0]:
                    noindex_locs.append(u)
        elif page_is_noindex(path if path != "/" else "/index.html"):
            noindex_locs.append(u)
    if bad:
        sys.exit("test or preview URL in sitemap.xml:\n" + "\n".join(bad[:20]))
    if noindex_locs:
        sys.exit("noindex URL in sitemap.xml:\n" + "\n".join(noindex_locs[:20]))
    if cfg.SITE_URL + "/games/" not in locs:
        sys.exit("/games/ missing from sitemap.xml")
    if cfg.SITE_URL + "/lists.html" in locs:
        sys.exit("redirected lists.html is still in sitemap.xml")
    missing = []
    for path in REQUIRED_SITEMAP:
        loc = cfg.SITE_URL + (path if path != "/" else "/")
        if loc not in locs:
            missing.append(path)
    if missing:
        sys.exit("required URL missing from sitemap.xml: " + ", ".join(missing))
    if packs:
        want = []
        for g in games:
            pack = packs[g["slug"]]
            if game_is_indexable(pack["quotes"], pack["review_rec"], pack["hold"]):
                want.append("/game/" + g["slug"] + ".html")
        missing_games = [p for p in want if p not in game_locs]
        extra_games = [p for p in game_locs if p not in want]
        if missing_games:
            sys.exit("indexable game missing from sitemap.xml, e.g. " + ", ".join(missing_games[:5]))
        if extra_games:
            sys.exit("thin or redirected game still in sitemap.xml, e.g. " + ", ".join(extra_games[:5]))
    if not games:
        sys.exit("sitemap check ran with no shelf games")


def check_pages(games, packs):
    """Fail the build if a loose (or otherwise not CIB) page claims a
    complete-in-box copy in the title, the photo alt, or the condition line."""
    bad = []
    for g in games:
        html = open(os.path.join(OUT, g["slug"] + ".html"), encoding="utf-8").read()
        pack = packs[g["slug"]]
        want_robots = game_robots(pack["quotes"], pack["review_rec"], pack["hold"])
        if want_robots not in html:
            bad.append(f"{g['slug']} missing {want_robots}")
        c = (g.get("cond") or "").strip().lower()
        title = re.search(r"<title>(.*?)</title>", html).group(1)
        alt = re.search(r'class="photo"[^>]*alt="([^"]*)"', html)
        alt = alt.group(1) if alt else ""
        cond_line = re.search(r"<b>CONDITION</b><span>(.*?)</span>", html).group(1)
        if c not in ("cib", "cib+"):
            for label, text in (("title", title), ("alt", alt), ("condition", cond_line)):
                if re.search(r"complete[\s-]in[\s-]box|\bCIB\b", text, re.I):
                    bad.append(f"{g['slug']} {label}: {text}")
        if re.search(r'href="/#' + re.escape(g["system_id"]) + r'"', html):
            bad.append(f"{g['slug']} still links to /#{g['system_id']}")
        reviewish = bool(pack["video"] or pack["quotes"]) and not pack["hold"]
        h1 = re.search(r"<h1>(.*?)</h1>", html, re.S)
        h1 = re.sub(r"<[^>]+>", "", h1.group(1)) if h1 else ""
        h1 = h1.replace("&amp;", "&").replace("&quot;", '"')
        if reviewish:
            if "Review: Played on Original Hardware" not in title:
                bad.append(f"{g['slug']} title is not a review title: {title}")
            if g["title"] not in h1 and "Review: Played on Original Hardware" not in h1:
                bad.append(f"{g['slug']} h1 is not a review heading: {h1}")
            if "Played on original hardware" not in html and "Played on Original Hardware" not in html:
                bad.append(f"{g['slug']} missing original-hardware line")
            if f"MORE {g['system'].upper()} GAMES IN THE COLLECTION" not in html:
                bad.append(f"{g['slug']} missing collection links")
            block = re.search(r"GAMES IN THE COLLECTION</h2>\s*<ul class=\"mentions\">(.*?)</ul>", html, re.S)
            links = re.findall(r'href="(/game/[^"]+\.html)"', block.group(1)) if block else []
            others = sum(1 for x in games if x["system"] == g["system"] and x["slug"] != g["slug"])
            want = min(6, others)
            low = min(4, others)
            if not (low <= len(links) <= want) or any(g["slug"] + ".html" in href for href in links):
                bad.append(f"{g['slug']} collection links {len(links)} (wanted {low}-{want})")
        else:
            if "GAMES IN THE COLLECTION" in html:
                bad.append(f"{g['slug']} collection block on a non-review page")
        if pack["video"]:
            if "<iframe" in html:
                bad.append(f"{g['slug']} loads a YouTube iframe before a click")
            if pack["video"]["embed"] not in html or "yt-facade" not in html:
                bad.append(f"{g['slug']} missing click-to-load video")
        else:
            if "youtube-nocookie.com/embed/" in html or "yt-facade" in html:
                bad.append(f"{g['slug']} embedded a video that should have been skipped")
        if pack["hold"]:
            if "WHAT I THINK" in html or '"@type":"Review"' in html:
                bad.append(f"{g['slug']} hold_note page has an opinion")
        if pack["quotes"] and "WHAT I THINK" not in html:
            bad.append(f"{g['slug']} missing take")
        if pack["quotes"] and '"reviewBody"' not in html:
            bad.append(f"{g['slug']} missing reviewBody")
        if pack["quotes"] and reviewish:
            want_desc = esc(take_description(pack["quotes"][0]["text"]))
            if f'<meta name="description" content="{want_desc}">' not in html:
                bad.append(f"{g['slug']} meta description is not his take")
        if pack["score"] and not pack["hold"] and '"reviewRating"' not in html:
            bad.append(f"{g['slug']} missing Review rating")
        if '"reviewRating"' in html and not pack["score"]:
            bad.append(f"{g['slug']} rating without a score")
        if '"@type":"Review"' in html and not (pack["score"] or pack["quotes"]):
            bad.append(f"{g['slug']} Review markup without a take or a score")
        if (pack["score"] or pack["quotes"]) and not pack["hold"] and '"@type":"Review"' not in html:
            bad.append(f"{g['slug']} missing Review markup")
    if bad:
        sys.exit("SEO check failed:\n" + "\n".join(bad[:30]))


VIDEO_DATES_MAP = {}


def main():
    VIDEO_DATES_MAP.update(json.load(open(VIDEO_DATES)) if os.path.exists(VIDEO_DATES) else {})
    systems, games = sd.load_shelf()
    matcher = Matcher(games)
    lists = sd.load_lists()
    reviews = review_for(sd.load_reviews(), matcher)
    review_recs = load_review_records()
    seo_rows, seo_takes = load_seo()
    mentions = list_mentions(lists, matcher)
    posts = posts_for(sd.load_posts(), matcher)
    import build_rankings, build_overrated
    linker = build_rankings.Linker()
    ranks, missed = build_rankings.game_rankings(linker)
    overrated = build_overrated.game_overrated(linker)
    prior = existing_lastmods()
    os.makedirs(OUT, exist_ok=True)
    keep = set()
    packs = {}
    set_clip_ends([video_for(g, seo_rows.get(g["slug"])) for g in games])
    game_lastmods = []
    stats = {"video": 0, "video_new": 0, "video_same": 0, "video_swapped": 0, "video_removed": 0,
             "takes": 0, "reviews": 0}
    skipped = {"fuzzy": [], "paraphrase": [], "hold": []}
    by_system_dates = {}
    entries = []
    missing_seo = [g["slug"] for g in games if g["slug"] not in seo_rows]
    if missing_seo:
        sys.exit(f"{len(missing_seo)} shelf games missing from seo_games.csv, e.g. {missing_seo[:5]}")
    for g in games:
        row = seo_rows.get(g["slug"])
        if row and (row.get("fuzzy_flag") or "").strip() and (row.get("youtube_id") or "").strip():
            skipped["fuzzy"].append(f"{g['slug']} ({row.get('youtube_kind')}, {row.get('youtube_id')}, {row.get('youtube_video_title')})")
        if row and (row.get("take") or "").strip() and (row.get("take_is_verbatim") or "").strip().lower() != "yes":
            skipped["paraphrase"].append(f"{g['slug']}: {row.get('take_is_verbatim')}")
        if row and (row.get("hold_note") or "").strip():
            skipped["hold"].append(g["slug"])
        rec = review_recs.get(g["slug"])
        video = video_for(g, row)
        quotes = quotes_for(g, row, seo_takes.get(g["slug"]), rec)
        score = (row.get("review_score") or "").strip() if row else ""
        if score and row and (row.get("hold_note") or "").strip():
            score = ""
        # The numbered review is the score. The sheet can be empty or stale
        # (the Switch 2 Ocarina row still said 4 after No. 64 gave it a 5).
        held = bool(row and (row.get("hold_note") or "").strip())
        if rec and rec.get("score") is not None and not held:
            score = rec["score"]
        pack = {"video": video, "quotes": quotes, "score": score or None, "review_rec": rec,
                "hold": bool(row and (row.get("hold_note") or "").strip()), "all_games": games}
        packs[g["slug"]] = pack
        old_vid = youtube_id(g.get("video"))
        if video:
            stats["video"] += 1
            if not old_vid:
                stats["video_new"] += 1
            elif old_vid == video["id"]:
                stats["video_same"] += 1
            else:
                stats["video_swapped"] += 1
        elif old_vid:
            stats["video_removed"] += 1
        if quotes:
            stats["takes"] += 1
        if pack["score"]:
            stats["reviews"] += 1
        name = g["slug"] + ".html"
        keep.add(name)
        html = page(g, len(games), sd.photo_for(g["slug"]), reviews.get(g["slug"]),
                    mentions.get(g["slug"], []), posts.get(g["slug"], []), pack,
                    related_games(g, games), ranks.get(g["slug"], []), overrated.get(g["slug"], []))
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(html)
        path = f"/game/{name}"
        dates = content_dates(video, quotes, rec if pack["score"] else None, pack["score"])
        lastmod = pick_lastmod(dates, prior.get(path))
        by_system_dates.setdefault(g["system_id"], []).append(lastmod)
        if game_is_indexable(pack["quotes"], pack["review_rec"], pack["hold"]):
            entries.append({"path": path, "lastmod": lastmod})
        game_lastmods.append(lastmod)
    for old, new in REDIRECTS.items():
        name = old + ".html"
        keep.add(name)
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(redirect_page(new))
    for f in os.listdir(OUT):
        if f.endswith(".html") and f not in keep:
            os.remove(os.path.join(OUT, f))
    write_games_index(games)
    patch_home(systems)
    # Redirect stubs stay on disk (written above, and kept so they are not
    # deleted) so old links still work. They are not listed in the sitemap:
    # a sitemap URL that meta-refreshes is a Search Console "Page with redirect".
    if os.path.exists(os.path.join(sd.ROOT, "console")):
        for fn in sorted(f for f in os.listdir(os.path.join(sd.ROOT, "console")) if f.endswith(".html")):
            sid = fn[:-5]
            path = "/console/" + fn
            dates = [d for d in by_system_dates.get(sid, []) if d]
            entries.append({"path": path, "lastmod": max(dates) if dates else prior.get(path)})
    game_dates = [d for d in game_lastmods if d]
    entries.append({"path": "/games/", "lastmod": max(game_dates) if game_dates else prior.get("/games/")})
    entries.sort(key=lambda e: e["path"])
    write_sitemap(entries)
    ensure_core_sitemap()
    check_pages(games, packs)
    noindex_n = ensure_test_noindex()
    assert_sitemap(games, packs)
    reviewish_n = sum(1 for g in games if (packs[g["slug"]]["video"] or packs[g["slug"]]["quotes"]) and not packs[g["slug"]]["hold"])
    print(f"{reviewish_n} review-style pages (a verbatim take and/or a matched video)")
    print(f"{noindex_n} test or preview pages set to noindex")
    indexable_n = sum(1 for g in games if game_is_indexable(packs[g["slug"]]["quotes"], packs[g["slug"]]["review_rec"], packs[g["slug"]]["hold"]))
    print(f"{indexable_n} game pages are indexable (>= {INDEX_WORD_MIN} words of RC editorial text)")
    print(f"{len(games) - indexable_n} thin game pages stay noindex, follow and omitted from the sitemap")
    print(f"{len(games)} game pages, {sum(1 for g in games if posts.get(g['slug']) and not packs[g['slug']]['hold'])} with X posts, "
          f"{sum(1 for g in games if mentions.get(g['slug']))} on lists, {stats['reviews']} with Review markup, "
          f"{sum(1 for g in games if sd.photo_for(g['slug']))} with photos, "
          f"{sum(1 for g in games if ranks.get(g['slug']) or overrated.get(g['slug']))} with rankings, "
          f"{stats['video']} with an embedded video "
          f"({stats['video_new']} new, {stats['video_swapped']} swapped from a different video, "
          f"{stats['video_same']} unchanged id, {stats['video_removed']} removed)")
    print(f"{stats['takes']} pages with a verbatim take")
    print("Fuzzy matches skipped:")
    for line in skipped["fuzzy"]:
        print("  " + line)
    print("Paraphrases skipped:")
    for line in skipped["paraphrase"]:
        print("  " + line)
    print("Hold-note games kept factual:")
    for line in skipped["hold"]:
        print("  " + line)
    print(f"{sum(1 for g in games if released_text(g.get('released')))} with a release date, "
          f"{sum(1 for g in games if _has(g.get('publisher')))} with a publisher, "
          f"{sum(1 for g in games if _has(g.get('developer')))} with a developer, "
          f"{sum(1 for g in games if _has(g.get('players')))} with players, "
          f"{sum(1 for g in games if _has(g.get('region')) and g.get('region_abbr') != 'USA' and g.get('region') != 'United States of America')} non-US copies")
    if missed:
        print(f"{len(missed)} ranked names with no game page (not on the shelf, or more than one console fits)")
    # the "From my shelf" box on onthisday.html follows the same shelf
    import build_otd_shelf
    build_otd_shelf.main()
    # and so does the game list on anniversaries.html
    import build_anniversaries
    build_anniversaries.main()
    # and the game counts in the hand-made pages' titles and share tags
    import sync_counts
    sync_counts.main()


if __name__ == "__main__":
    main()
