#!/usr/bin/env python3
"""Build reviews.html: my Honest and Unpopular Reviews from X, each with the
full post text, the photo I posted with it and a "Read on X" link.

    python3 tools/build_reviews.py

Reads tools/data/reviews.json, one entry per numbered review:
  n, title            the review number and the title as I posted it
  posted_system       what I wrote in the brackets, or null for a console review
  systems             the shelf system name(s) it's filed under
  kind                "game" or "console"
  score               the score out of 5 I gave in the post (null if none)
  date, time          when it was posted, America/Phoenix (time null if unknown)
  id, url             the X post (both null for a review that isn't on X)
  shelf               the shelf entries it's about: title, system, slug (game page)
  image               the photo from the post: a 600px .webp in images/reviews/
                      (null if there's no photo)
  text                the post exactly as written (only X's trailing photo link
                      is dropped)
The data is pulled from X once; nothing is fetched here. Safe to re-run.
It also keeps the copies of the review numbers and scores that other pages
use in step: REVIEWED in index.html and REVIEWS in lists.html. Game pages
read reviews.json through sitedata.load_reviews(), so re-run
build_game_pages.py after adding a review."""
import json, os, re, sys
from urllib.parse import quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitedata as sd
from pagekit import wordmark, head, nav, FOOT_JS, BODY_JS
from build_overrated import add_to_sitemap
from postmatch import Matcher

esc = sd.esc
SRC = os.path.join(sd.DATA, "reviews.json")
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

CSS = """  .scores{display:flex;flex-wrap:wrap;margin:24px 0 0;border:2px solid var(--line);border-radius:2px;overflow:hidden}
  .score{flex:1 1 130px;padding:13px 15px;background:var(--bg2);border-right:1px solid var(--line)}
  .score:last-child{border-right:none}
  .score b{display:block;font-family:"Righteous",sans-serif;font-size:18px;line-height:1}
  .score span{display:block;margin-top:8px;font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.09em;color:var(--dim)}
  .chips{display:flex;flex-wrap:wrap;gap:7px}
  .chip{background:transparent;border:1px solid var(--line);color:var(--dim);font-family:"Titillium Web",sans-serif;
    font-size:13px;font-weight:500;padding:6px 12px;border-radius:2px;cursor:pointer}
  .chip:hover{border-color:#4a5064;color:var(--text)}
  .chip[aria-pressed="true"]{background:var(--text);border-color:var(--text);color:var(--bg)}
  .chip em{font-style:normal;font-family:"Righteous",sans-serif;font-size:10px;opacity:.7;margin-left:6px}
  .tools{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:26px 0 0;flex-wrap:wrap}
  .tools p{margin:0;font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.08em;color:var(--dim)}
  ol.reviews{list-style:none;margin:10px 0 0;padding:0}
  ol.reviews>li{border-bottom:1px solid var(--line);border-left:4px solid var(--c,var(--line));background:var(--bg2)}
  ol.reviews>li:first-child{border-top:1px solid var(--line)}
  ol.reviews>li[hidden]{display:none}
  .rv>summary{display:flex;align-items:center;gap:14px;padding:12px 12px;cursor:pointer;list-style:none}
  .rv>summary::-webkit-details-marker{display:none}
  .rv>summary:hover{background:var(--panel)}
  .rv>summary:focus-visible{outline:2px solid var(--c);outline-offset:-2px}
  .num{flex:none;width:44px;font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim)}
  .who{flex:1;min-width:0}
  .who b{display:block;font-weight:600;font-size:16px;line-height:1.3}
  .who span{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.06em;color:var(--c,var(--dim))}
  .who span time{color:var(--dim)}
  .rating{flex:none;font-family:"Righteous",sans-serif;font-size:13px;white-space:nowrap}
  .r5{color:#3fbf6a}.r4{color:#c9c34a}.r3{color:#e0913a}.r2{color:#e0663a}.r1{color:var(--hot)}
  .rnone{color:var(--dim);font-size:10px;font-family:"Righteous",sans-serif}
  .arrow{flex:none;width:10px;height:10px;border:solid var(--dim);border-width:0 2px 2px 0;transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .15s}
  .rv[open] .arrow{transform:rotate(225deg);margin-top:4px}
  .body{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:22px;padding:4px 18px 18px 70px}
  .body blockquote{margin:0;white-space:pre-line;font-size:15.5px;line-height:1.6;overflow-wrap:anywhere}
  .body figure{margin:0}
  .body figure img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:2px;background:#0a0c11}
  .rmeta{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .rmeta a{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.06em;color:var(--dim);text-decoration:none;
    border:1px solid var(--line);border-radius:2px;padding:5px 9px}
  .rmeta a:hover,.rmeta a:focus-visible{border-color:var(--hot);color:var(--hot);outline:none}
  .rmeta a.onx{border-color:var(--text);color:var(--text)}
  .rmeta a.onx:hover{border-color:var(--hot);color:var(--hot)}
  .rmeta .offx{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.06em;color:var(--dim);padding:5px 9px 5px 0}
  .empty{color:var(--dim);padding:26px 0}
  body.y1996 ol.reviews>li{background:#000;border:2px ridge #808080;border-left:6px solid var(--c,#808080);margin:0 0 6px}
  body.y1996 .rv>summary:hover{background:#000040}
  body.y1996 .num{font-family:"Courier New",monospace;font-size:14px;color:#ffff00}
  body.y1996 .who b{font-family:"Times New Roman",Times,serif;color:#00ffff;text-decoration:underline;font-weight:700}
  body.y1996 .who span{font-family:"Courier New",monospace;font-size:12px}
  body.y1996 .rating{font-family:"Courier New",monospace;font-size:16px;font-weight:700}
  body.y1996 .arrow{display:none}
  body.y1996 .rv>summary::after{content:"[+]";font-family:"Courier New",monospace;color:#c0c0c0}
  body.y1996 .rv[open]>summary::after{content:"[-]"}
  body.y1996 .body blockquote{font-family:"Times New Roman",Times,serif;color:#fff;font-size:16px}
  body.y1996 .body figure img{border:2px inset #808080;border-radius:0}
  body.y1996 .rmeta a{font-family:"Times New Roman",Times,serif;font-size:14px;letter-spacing:0;color:#00ffff;border:none;padding:0 6px 0 0;text-decoration:underline}
  body.y1996 .rmeta a:visited{color:#ee82ee}
  body.y1996 .rmeta .offx{font-family:"Times New Roman",Times,serif;font-size:14px;letter-spacing:0;color:#c0c0c0;padding:0 6px 0 0}
  body.y1996 .tools p{font-family:"Courier New",monospace;color:#c0c0c0}
  @media (max-width:640px){
    .rv>summary{gap:10px;padding:11px 10px}
    .num{width:34px;font-size:10px}
    .who b{font-size:15px}
    .rating{font-size:11px}
    .body{grid-template-columns:1fr;padding:2px 14px 16px 14px;gap:14px}
    .body figure{order:-1;max-width:220px}
  }
  /* "Shop the merch" strip at the bottom of the page body. */
  .shopstrip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 18px;
    margin:36px 0 0;padding:18px 20px;background:var(--bg2);border:1px solid var(--line);border-left:6px solid var(--hot);border-radius:2px}
  .shopstrip p{margin:0;font-family:"Righteous",sans-serif;font-size:18px;letter-spacing:.04em;line-height:1.3}
  .shopstrip small{display:block;margin-top:4px;font-family:"Titillium Web",system-ui,sans-serif;font-weight:400;
    font-size:14px;letter-spacing:0;color:var(--dim)}
  .shopstrip a{display:inline-block;font-family:"Righteous",sans-serif;font-size:14px;letter-spacing:.06em;
    color:#F6E1C6;background:var(--hot);border:2px solid var(--hot);border-radius:2px;padding:10px 18px;text-decoration:none}
  .shopstrip a:hover,.shopstrip a:focus-visible{filter:brightness(1.15);outline:2px solid var(--text);outline-offset:2px}
"""

JS = """<script>
/* Sort, filter by console, and open the review a link points at. */
(function(){
  var list = document.getElementById("list"), items = [].slice.call(list.children);
  var sys = "all", sort = "new";
  var empty = document.getElementById("empty");
  function draw(){
    var rows = items.slice();
    var k = function(li, a){ return li.dataset[a]; };
    if (sort === "new")  rows.sort(function(a,b){ return k(b,"t").localeCompare(k(a,"t")); });
    if (sort === "num")  rows.sort(function(a,b){ return a.dataset.n - b.dataset.n; });
    if (sort === "high") rows.sort(function(a,b){ return (b.dataset.v||-1) - (a.dataset.v||-1) || b.dataset.n - a.dataset.n; });
    if (sort === "low")  rows.sort(function(a,b){ return (a.dataset.v||99) - (b.dataset.v||99) || b.dataset.n - a.dataset.n; });
    if (sort === "az")   rows.sort(function(a,b){ return k(a,"k").localeCompare(k(b,"k")); });
    var shown = 0;
    rows.forEach(function(li){
      var on = sys === "all" || li.dataset.sys.split("|").indexOf(sys) > -1;
      li.hidden = !on; if (on) shown++;
      list.appendChild(li);
    });
    empty.hidden = shown > 0;
  }
  function chips(id, key, set){
    document.getElementById(id).addEventListener("click", function(e){
      var b = e.target.closest(".chip"); if (!b) return;
      set(b.dataset[key]);
      [].forEach.call(this.querySelectorAll(".chip"), function(c){ c.setAttribute("aria-pressed", c === b); });
      draw();
    });
  }
  chips("sysChips", "sys", function(v){ sys = v; });
  chips("sortChips", "sort", function(v){ sort = v; });
  var all = document.getElementById("openall");
  all.addEventListener("click", function(){
    var open = all.getAttribute("aria-pressed") !== "true";
    all.setAttribute("aria-pressed", open);
    all.textContent = open ? "Close all" : "Open all";
    items.forEach(function(li){ li.querySelector("details").open = open; });
  });
  function hash(){
    var m = location.hash.match(/^#r-(\\d+)$/); if (!m) return;
    var li = document.getElementById("r-" + m[1]); if (!li) return;
    if (li.hidden) { document.querySelector('#sysChips [data-sys="all"]').click(); }
    li.querySelector("details").open = true;
    li.scrollIntoView();
  }
  addEventListener("hashchange", hash);
  hash();
})();
</script>
"""


def load():
    return json.load(open(SRC, encoding="utf-8"))


def band(v):
    return "r5" if v >= 4.5 else "r4" if v >= 4 else "r3" if v >= 3 else "r2" if v >= 2 else "r1"


def fmt_score(v):
    if v is None:
        return None
    return str(int(v)) if v == int(v) else str(v)


def nice_date(d):
    y, m, dd = d.split("-")
    return f"{MONTHS[int(m) - 1]} {int(dd)}, {y}"


def list_counts(revs, games):
    """review number -> how many posted lists it turns up on (lists.html)."""
    from build_game_pages import list_mentions
    mentions = list_mentions(sd.load_lists(), Matcher(games))
    out = {}
    for r in revs:
        names = set()
        for s in r["shelf"]:
            names |= {t for t, _, _ in mentions.get(s["slug"], [])}
        if r["kind"] == "console":   # a console on a list of consoles
            for L in sd.load_lists():
                if any(p and p[0] and sd.nkey(p[0]) == sd.nkey(r["title"]) for p in L["picks"]):
                    names.add(L["title"])
        if names:
            out[r["n"]] = len(names)
    return out


def item(r, colors, onlists):
    sysl = " / ".join(r["systems"])
    color = colors.get(r["systems"][0], "#7b8294")
    v = r["score"]
    rating = (f'<span class="rating {band(v)}">{fmt_score(v)}/5</span>' if v is not None
              else '<span class="rating rnone">no score</span>')
    url = r.get("url")
    links = [f'<a href="{esc(sd.review_page_path(r["n"], r["title"]))}">Review page</a>']
    if url:
        links.append(f'<a class="onx" href="{esc(url)}" target="_blank" rel="noopener">Read on X &#x2197;</a>')
    sub = r.get("substack_url")
    if sub:
        links.append(f'<a href="{esc(sub)}" target="_blank" rel="noopener">Read on Substack &#x2197;</a>')
    if not url and not sub:
        links.append('<span class="offx">Not on X</span>')
    many = len(r["shelf"]) > 1
    for s in r["shelf"]:
        label = f'Game page: {s["title"]} ({s["system"]})' if many else "Game page"
        links.append(f'<a href="/game/{esc(s["slug"])}.html">{esc(label)}</a>')
    if r["kind"] == "console":
        links.append(f'<a href="/console/{sd.sys_id(r["systems"][0])}.html">{esc(r["systems"][0])} on the shelf</a>')
    if onlists.get(r["n"]):
        c = onlists[r["n"]]
        links.append(f'<a href="/lists.html#game={esc(quote(r["shelf"][0]["title"] if r["shelf"] else r["title"]))}">On {c} list{"s" if c > 1 else ""}</a>')
    pic = ""
    if r.get("image"):
        im = r["image"]
        pic = (f'<figure><img loading="lazy" src="/{esc(im["src"])}" width="{im["w"]}" height="{im["h"]}" '
               f'alt="{esc(r["title"])}, the photo from the post"></figure>')
    when = r["date"] + (f'T{r["time"]}' if r.get("time") else "")
    cite = f' cite="{esc(url)}"' if url else ""
    return (f'<li id="r-{r["n"]}" data-n="{r["n"]}" data-t="{when}" data-v="{"" if v is None else v}" '
            f'data-k="{esc(sd.nkey(r["title"]))}" data-sys="{esc("|".join(r["systems"]))}" style="--c:{color}">\n'
            f'<details class="rv"><summary>'
            f'<span class="num">{r["n"]}</span>'
            f'<span class="who"><b>{esc(r["title"])}</b><span>{esc(sysl)} &middot; <time datetime="{r["date"]}">{nice_date(r["date"])}</time></span></span>'
            f'{rating}<i class="arrow" aria-hidden="true"></i></summary>\n'
            f'<div class="body"><blockquote{cite}>{esc(r["text"])}</blockquote>{pic}\n'
            f'<p class="rmeta">{"".join(links)}</p></div>\n'
            f'</details></li>\n')


PAGE_CSS = """  .dek{color:var(--dim);font-family:"Righteous",sans-serif;font-size:13px;letter-spacing:.04em;margin:12px 0 0}
  .review{margin:22px 0 0;max-width:68ch}
  .review p{margin:0 0 1em;font-size:17px;line-height:1.65}
  .shot{margin:22px 0 0;max-width:360px}
  .shot img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:2px;background:#0a0c11}
  .links{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0}
  .links a{font-family:"Righteous",sans-serif;font-size:11px;letter-spacing:.06em;color:var(--dim);text-decoration:none;
    border:1px solid var(--line);border-radius:2px;padding:6px 10px}
  .links a:hover,.links a:focus-visible{border-color:var(--hot);color:var(--hot);outline:none}
  /* "Shop the merch" strip at the bottom of the page body. */
  .shopstrip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 18px;
    margin:36px 0 0;padding:18px 20px;background:var(--bg2);border:1px solid var(--line);border-left:6px solid var(--hot);border-radius:2px}
  .shopstrip p{margin:0;font-family:"Righteous",sans-serif;font-size:18px;letter-spacing:.04em;line-height:1.3}
  .shopstrip small{display:block;margin-top:4px;font-family:"Titillium Web",system-ui,sans-serif;font-weight:400;
    font-size:14px;letter-spacing:0;color:var(--dim)}
  .shopstrip a{display:inline-block;font-family:"Righteous",sans-serif;font-size:14px;letter-spacing:.06em;
    color:#F6E1C6;background:var(--hot);border:2px solid var(--hot);border-radius:2px;padding:10px 18px;text-decoration:none}
  .shopstrip a:hover,.shopstrip a:focus-visible{filter:brightness(1.15);outline:2px solid var(--text);outline-offset:2px}
"""

SITEMAP_START = "  <!-- review pages: written by tools/build_reviews.py -->\n"
SITEMAP_END = "  <!-- /review pages -->\n"


def xml(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def page_heading(r):
    """Visible title, without the site name. Score is 4/5, not 4.0/5."""
    plat = " / ".join(r["systems"])
    bit = f"{r['title']} ({plat})" if plat else r["title"]
    score = fmt_score(r["score"])
    if score is not None:
        return f"{bit} Review - {score}/5"
    return f"{bit} Review"


def html_title(r):
    return page_heading(r) + " | The Nostalgia Pro"


_ABBREV = re.compile(r"\b(?:No|Bros|St|Mr|Mrs|Ms|Dr|Jr|Sr|vs|Vol|Pt|Ch|Fig|Inc|Ltd|Co)\.$", re.I)


def _split_sentences(blob):
    """Split text into sentences without breaking on abbreviations like No. or Bros."""
    parts = re.split(r"(?<=[.!?])\s+", blob.strip())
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


def meta_desc(text, max_len=155):
    """Opening sentences of the review itself for the meta description, up to max_len."""
    lines = []
    for ln in text.splitlines():
        ln = ln.strip()
        if not ln or ln.lower().startswith("honest and unpopular reviews"):
            continue
        lines.append(ln)
    if lines and "." not in lines[0] and len(lines[0]) < 90:
        lines = lines[1:]
    blob = " ".join(lines)
    sents = _split_sentences(blob)
    if not sents:
        return ""
    out = ""
    for s in sents:
        cand = (out + " " + s).strip() if out else s
        if len(cand) <= max_len:
            out = cand
            if len(out) >= max(max_len - 35, 60):
                break
        else:
            if not out:
                out = cand[:max(max_len - 1, 1)].rsplit(" ", 1)[0].rstrip(",;:-") + "\u2026"
            elif len(out) < max(max_len - 50, 45) and max_len - len(out) >= 30:
                rem = max_len - len(out) - 2
                frag = s[:rem].rsplit(" ", 1)[0].rstrip(",;:-")
                if len(frag) >= 20:
                    out = out + " " + frag + "\u2026"
            break
    return out


def review_meta_desc(r):
    """"<Game> (<console>) review, 4.5/5." then opening review text, cleanly under 160 characters."""
    plat = " / ".join(r["systems"])
    score = fmt_score(r["score"])
    lead = f"{r['title']}" + (f" ({plat})" if plat else "") + " review"
    lead += f", {score}/5." if score is not None else "."
    room = 158 - len(lead) - 1
    if room < 20:
        return lead
    sent = meta_desc(r["text"], max_len=room)
    return (lead + " " + sent).strip()


def review_paragraphs(text):
    parts = []
    for chunk in re.split(r"\n\s*\n", text.strip()):
        lines = [ln.strip() for ln in chunk.split("\n") if ln.strip()]
        if not lines:
            continue
        parts.append("<p>" + "<br>\n".join(esc(ln) for ln in lines) + "</p>\n")
    return "".join(parts)


def review_jsonld(r):
    url = sd.cfg.SITE_URL + sd.review_page_path(r["n"], r["title"])
    plat = r["systems"][0] if r["systems"] else r["title"]
    image = None
    if r.get("image"):
        image = sd.cfg.SITE_URL + "/" + r["image"]["src"].lstrip("/")
    item = {"@type": "VideoGame", "name": r["title"], "gamePlatform": plat}
    if image:
        item["image"] = image
    rev = {
        "@type": "Review",
        "url": url,
        "mainEntityOfPage": url,
        "name": page_heading(r),
        "datePublished": r["date"],
        "author": {"@type": "Person", "name": "RC"},
        "publisher": {"@type": "Organization", "name": "The Nostalgia Pro", "url": sd.cfg.SITE_URL + "/"},
        "itemReviewed": item,
        "reviewBody": r["text"],
    }
    if r.get("score") is not None:
        rev["reviewRating"] = {"@type": "Rating", "ratingValue": r["score"],
                               "bestRating": 5, "worstRating": 1}
    if image:
        rev["image"] = image
    crumbs = {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": sd.cfg.SITE_URL + "/"},
            {"@type": "ListItem", "position": 2, "name": "Reviews", "item": sd.cfg.SITE_URL + "/reviews.html"},
            {"@type": "ListItem", "position": 3, "name": page_heading(r), "item": url},
        ],
    }
    graph = {"@context": "https://schema.org", "@graph": [rev, crumbs]}
    raw = json.dumps(graph, ensure_ascii=False, indent=2).replace("<", "\u003c")
    return f'<script type="application/ld+json">\n{raw}\n</script>\n'



def shop_strip():
    """A visible merch strip for the bottom of the page body."""
    return ('<aside class="shopstrip" aria-label="Merch">\n'
            '  <p>Shop the merch<small>Tees, hats, caps and desk stuff.</small></p>\n'
            f'  <a href="{esc(sd.cfg.MERCH_URL)}" target="_blank" rel="noopener">Shop the merch &rarr;</a>\n'
            '</aside>\n')


_BEST_BY_SYSTEM = {
    "NES": ("nes-games", "Best NES Games"),
    "SNES": ("snes-games", "Best SNES Games"),
    "Sega Genesis": ("sega-genesis-games", "Best Sega Genesis Games"),
    "Nintendo 64": ("n64-games", "Best N64 Games"),
    "PlayStation 1": ("ps1-games", "Best PS1 Games"),
    "GameCube": ("gamecube-games", "Best GameCube Games"),
    "Xbox": ("original-xbox-games", "Best Original Xbox Games"),
    "Xbox 360": ("xbox-360-games", "Best Xbox 360 Games"),
}


def review_page(r, prev_r=None, next_r=None):
    path = sd.review_page_path(r["n"], r["title"])
    image = None
    if r.get("image"):
        image = "/" + r["image"]["src"].lstrip("/")
    doc = head(html_title(r), review_meta_desc(r), path, image, "760px", PAGE_CSS,
               f"{r['title']}, the photo from the post")
    doc = doc.replace("</head>\n", review_jsonld(r) + "</head>\n", 1)
    h = [doc, "<body>\n", BODY_JS, '<div class="wrap">\n\n<header>\n  ', wordmark(), "\n"]
    h.append(f"  <h1>{esc(page_heading(r))}</h1>\n")
    plat = " / ".join(r["systems"])
    when = f'<time datetime="{r["date"]}">{nice_date(r["date"])}</time>'
    bits = [esc(x) for x in (plat,) if x]
    bits.append(when)
    h.append(f'  <p class="dek">{" &middot; ".join(bits)}</p>\n')
    h.append(nav("/reviews.html"))
    h.append("</header>\n\n")
    if image:
        im = r["image"]
        h.append(f'<figure class="shot"><img src="{esc(image)}" width="{im["w"]}" height="{im["h"]}" '
                 f'alt="{esc(r["title"])}, the photo from the post"></figure>\n')
    h.append('<div class="review">\n')
    h.append(review_paragraphs(r["text"]))
    h.append("</div>\n")
    links = [f'<a href="/reviews.html#r-{r["n"]}">All reviews</a>']
    if r.get("url"):
        links.append(f'<a href="{esc(r["url"])}" target="_blank" rel="noopener">Read on X</a>')
    if r.get("substack_url"):
        links.append(f'<a href="{esc(r["substack_url"])}" target="_blank" rel="noopener">Read on Substack</a>')
    for s in r["shelf"]:
        links.append(f'<a href="/game/{esc(s["slug"])}.html">{esc(s["title"])} on the shelf</a>')
    if r["systems"]:
        sys_name = r["systems"][0]
        cid = sd.sys_id(sys_name)
        if os.path.exists(os.path.join(sd.ROOT, "console", cid + ".html")):
            links.append(f'<a href="/console/{cid}.html">{esc(sys_name)} collection</a>')
        if sys_name in _BEST_BY_SYSTEM:
            bslug, blabel = _BEST_BY_SYSTEM[sys_name]
            links.append(f'<a href="/best/{bslug}.html">{esc(blabel)}</a>')
    if prev_r:
        ppath = sd.review_page_path(prev_r["n"], prev_r["title"])
        links.append(f'<a href="{esc(ppath)}">&larr; No. {prev_r["n"]}: {esc(prev_r["title"])}</a>')
    if next_r:
        npath = sd.review_page_path(next_r["n"], next_r["title"])
        links.append(f'<a href="{esc(npath)}">No. {next_r["n"]}: {esc(next_r["title"])} &rarr;</a>')
    h.append('<p class="links">' + "".join(links) + "</p>\n")
    h.append(shop_strip())
    h.append('\n</div>\n')
    h.append(FOOT_JS)
    return "".join(h)


def write_review_pages(revs):
    d = os.path.join(sd.ROOT, "reviews")
    os.makedirs(d, exist_ok=True)
    keep = set()
    ordered = sorted(revs, key=lambda x: x["n"])
    for idx, r in enumerate(ordered):
        prev_r = ordered[idx - 1] if idx > 0 else None
        next_r = ordered[idx + 1] if idx + 1 < len(ordered) else None
        name = os.path.basename(sd.review_page_path(r["n"], r["title"]))
        keep.add(name)
        with open(os.path.join(d, name), "w", encoding="utf-8") as f:
            f.write(review_page(r, prev_r=prev_r, next_r=next_r))
    for fn in os.listdir(d):
        if fn.startswith("no-") and fn.endswith(".html") and fn not in keep:
            os.remove(os.path.join(d, fn))


def sync_review_sitemap(revs):
    """One sitemap URL per review page, lastmod = the day it was posted."""
    p = os.path.join(sd.ROOT, "sitemap.xml")
    src = open(p, encoding="utf-8").read()
    newest = max(r["date"] for r in revs)
    src2, n = re.subn(
        r"(<loc>https://thenostalgiapro.com/reviews\.html</loc>\s*<lastmod>)[^<]+(</lastmod>)",
        rf"\g<1>{newest}\2", src, count=1)
    if n != 1:
        raise SystemExit("sitemap is missing the reviews.html lastmod")
    src = src2
    rows = [SITEMAP_START]
    for r in sorted(revs, key=lambda r: r["n"]):
        loc = sd.cfg.SITE_URL + sd.review_page_path(r["n"], r["title"])
        rows.append("  <url>\n")
        rows.append(f"    <loc>{xml(loc)}</loc>\n")
        rows.append(f"    <lastmod>{r['date']}</lastmod>\n")
        if r.get("image"):
            img = sd.cfg.SITE_URL + "/" + r["image"]["src"].lstrip("/")
            rows.append("    <image:image>\n")
            rows.append(f"      <image:loc>{xml(img)}</image:loc>\n")
            rows.append(f"      <image:title>{xml(r['title'])}</image:title>\n")
            rows.append("    </image:image>\n")
        rows.append("  </url>\n")
    rows.append(SITEMAP_END)
    block = "".join(rows)
    if SITEMAP_START in src:
        src = re.sub(re.escape(SITEMAP_START) + r"[\s\S]*?" + re.escape(SITEMAP_END),
                     lambda _m: block, src, count=1)
    else:
        marker = "  <!-- game pages: written by tools/build_game_pages.py -->"
        if marker not in src:
            raise SystemExit("sitemap is missing the game pages marker")
        src = src.replace(marker, block + marker, 1)
    with open(p, "w", encoding="utf-8") as f:
        f.write(src)


def sync_index(revs):
    """REVIEWED in index.html: shelf nkey -> [number, score], for the shelf rows.

    The same title on two consoles also gets "nkey|System" so each copy keeps
    its own review. The bare title key is written only when every copy agrees.
    """
    rv = {}
    by_title = {}
    for r in revs:
        if r["shelf"]:
            for s in r["shelf"]:
                k = sd.nkey(s["title"])
                rv[k + "|" + s["system"]] = [r["n"], r["score"]]
                by_title.setdefault(k, set()).add((r["n"], r["score"]))
        else:
            rv[sd.nkey(r["title"])] = [r["n"], r["score"]]
    for k, sigs in by_title.items():
        if len(sigs) == 1:
            n, sc = next(iter(sigs))
            rv[k] = [n, sc]
    p = os.path.join(sd.ROOT, "index.html")
    src = open(p, encoding="utf-8").read()
    new = "const REVIEWED = " + json.dumps(rv, separators=(",", ":"), ensure_ascii=False, sort_keys=True) + ";"
    src2 = re.sub(r"const REVIEWED = \{.*?\};", lambda m: new, src, count=1)
    if src2 != src:
        open(p, "w", encoding="utf-8").write(src2)


HOME_LR_START = "<!-- latest-reviews -->"
HOME_LR_END = "<!-- /latest-reviews -->"
HOME_LR_ANCHOR = "    <!-- TODAY / ON THIS DAY."

HOME_LR_CSS = """<style>
  .hp-lr{margin:34px 0 0;display:grid;grid-template-columns:minmax(0,1fr);gap:26px}
  .hp-lr .hp-sign{margin:0 0 12px}
  .hp-lr-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
  .hp-lr-list li{border-bottom:1px solid var(--line)}
  .hp-lr-list a{display:flex;align-items:center;gap:12px;padding:10px 4px;color:var(--text);text-decoration:none;min-width:0}
  .hp-lr-list a:hover .hp-lr-t,.hp-lr-list a:focus-visible .hp-lr-t{color:var(--hot)}
  .hp-lr-list a:focus-visible{outline:2px solid var(--hot);outline-offset:-2px}
  .hp-lr-n{flex:none;width:30px;font-family:"Righteous",sans-serif;font-size:12px;color:var(--dim)}
  .hp-lr-who{flex:1 1 auto;min-width:0}
  .hp-lr-t{display:block;font-weight:600;font-size:16px;line-height:1.3}
  .hp-lr-s{display:block;margin-top:2px;font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.06em;color:var(--dim)}
  .hp-lr-sc{flex:none;font-family:"Righteous",sans-serif;font-size:14px;color:var(--hot)}
  .hp-lr-more{display:inline-block;margin:12px 0 0;font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.05em;color:var(--dim);text-decoration:none}
  .hp-lr-more:hover,.hp-lr-more:focus-visible{color:var(--hot)}
  .hp-lr-best{display:flex;flex-wrap:wrap;gap:8px}
  .hp-lr-best a{display:inline-flex;align-items:center;text-decoration:none;border:2px solid var(--line);color:var(--dim);
    font-family:"Righteous",sans-serif;font-size:11px;letter-spacing:.05em;padding:9px 14px;border-radius:2px}
  .hp-lr-best a:hover,.hp-lr-best a:focus-visible{border-color:var(--hot);color:var(--hot);outline:none}
  .hp-lr-best a.hp-lr-all{border-color:var(--hot);color:var(--text)}
  @media (min-width:801px){.hp-lr{grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:40px;align-items:start}}
</style>"""

# Console order matches tools/build_best.py CONSOLES.
HOME_BEST = [
    ("nes-games", "Best NES Games"),
    ("snes-games", "Best SNES Games"),
    ("sega-genesis-games", "Best Sega Genesis Games"),
    ("n64-games", "Best N64 Games"),
    ("ps1-games", "Best PS1 Games"),
    ("gamecube-games", "Best GameCube Games"),
    ("original-xbox-games", "Best Original Xbox Games"),
    ("xbox-360-games", "Best Xbox 360 Games"),
]


def home_strip(revs):
    """Homepage strip: the 5 newest reviews (by number) and links to every Best Games page."""
    newest = sorted(revs, key=lambda r: r["n"], reverse=True)[:5]
    h = [f"    {HOME_LR_START}\n", '    <section class="hp-lr" aria-label="Latest reviews and best games">\n',
         HOME_LR_CSS + "\n",
         '      <div class="hp-lr-col">\n',
         '        <div class="hp-sign"><h2 class="ht-sh" id="hpLatestReviewsH">Latest Reviews</h2></div>\n',
         '        <ol class="hp-lr-list" aria-labelledby="hpLatestReviewsH">\n']
    for r in newest:
        path = sd.review_page_path(r["n"], r["title"])
        plat = " / ".join(r["systems"])
        score = fmt_score(r["score"])
        sc = f'<span class="hp-lr-sc">{score}/5</span>' if score is not None else ""
        h.append(f'          <li><a href="{esc(path)}"><span class="hp-lr-n">{r["n"]}</span>'
                 f'<span class="hp-lr-who"><span class="hp-lr-t">{esc(r["title"])}</span>'
                 f'<span class="hp-lr-s">{esc(plat)}</span></span>{sc}</a></li>\n')
    h.append('        </ol>\n')
    h.append('        <a class="hp-lr-more" href="/reviews.html">All reviews &rarr;</a>\n')
    h.append('      </div>\n')
    h.append('      <div class="hp-lr-col">\n')
    h.append('        <div class="hp-sign"><h2 class="ht-sh" id="hpBestGamesH">Best Games by Console</h2></div>\n')
    h.append('        <div class="hp-lr-best" aria-labelledby="hpBestGamesH">\n')
    h.append('          <a class="hp-lr-all" href="/best/">All best games</a>\n')
    for slug, label in HOME_BEST:
        h.append(f'          <a href="/best/{slug}.html">{esc(label)}</a>\n')
    h.append('        </div>\n      </div>\n    </section>\n')
    h.append(f"    {HOME_LR_END}\n")
    return "".join(h)


def sync_home_strip(revs):
    """Replace the marked Latest Reviews / Best Games strip in index.html (insert it if missing)."""
    p = os.path.join(sd.ROOT, "index.html")
    src = open(p, encoding="utf-8").read()
    block = home_strip(revs)
    if HOME_LR_START in src:
        if src.count(HOME_LR_START) != 1 or src.count(HOME_LR_END) != 1:
            raise SystemExit("index.html latest-reviews markers must appear once each")
        i = src.index(HOME_LR_START)
        i = src.rfind("\n", 0, i) + 1
        j = src.index(HOME_LR_END) + len(HOME_LR_END)
        j = src.index("\n", j) + 1
        new = src[:i] + block + src[j:]
    else:
        if HOME_LR_ANCHOR not in src:
            raise SystemExit("index.html is missing the anchor for the latest-reviews strip")
        new = src.replace(HOME_LR_ANCHOR, block + "\n" + HOME_LR_ANCHOR, 1)
    if new != src:
        open(p, "w", encoding="utf-8").write(new)


def sync_lists(revs):
    """REVIEWS in lists.html: [number, title, score], for the score badges on lists."""
    rows = [f'[{r["n"]},{json.dumps(r["title"], ensure_ascii=False)},{fmt_score(r["score"]) or "null"}]' for r in revs]
    lines, cur = [], []
    for x in rows:
        cur.append(x)
        if len(",".join(cur)) > 90:
            lines.append(" " + ",".join(cur)); cur = []
    if cur:
        lines.append(" " + ",".join(cur))
    new = "const REVIEWS = [\n" + ",\n".join(lines) + "\n];"
    p = os.path.join(sd.ROOT, "lists.html")
    src = open(p, encoding="utf-8").read()
    src2 = re.sub(r"const REVIEWS = \[\n[\s\S]*?\n\];", lambda m: new, src, count=1)
    if src2 != src:
        open(p, "w", encoding="utf-8").write(src2)


def build():
    revs = sorted(load(), key=lambda r: r["n"])
    systems, games = sd.load_shelf()
    colors = {s["name"]: s["color"] for s in systems}
    onlists = list_counts(revs, games)
    tally = {}
    for r in revs:
        for s in r["systems"]:
            tally[s] = tally.get(s, 0) + 1
    order = sorted(tally, key=lambda s: (-tally[s], s))
    scored = [r["score"] for r in revs if r["score"] is not None]
    avg = sum(scored) / len(scored)
    fives = sum(1 for v in scored if v == 5)
    nums = [r["n"] for r in revs]
    gaps = [n for n in range(1, max(nums) + 1) if n not in nums]
    desc = (f"My Honest and Unpopular Reviews, all {len(revs)} of them: the full review, "
            f"the score out of five, and a link to the post.")
    h = [head("The Nostalgia Pro | Honest and Unpopular Reviews", desc, "/reviews.html", None, "940px", CSS)]
    h.append('<body>\n' + BODY_JS + '<div class="wrap">\n\n<header>\n  ' + wordmark() + '\n')
    h.append("  <h1>Honest and Unpopular Reviews</h1>\n")
    h.append("  <p class=\"standfirst\">Every game I've reviewed, newest first. Open one to read the whole review, "
             "or go to the post. Filter by console, or sort by number, rating or title.</p>\n")
    h.append(nav("/reviews.html"))
    h.append('  <div class="scores">\n'
             f'    <div class="score"><b>{len(revs)}</b><span>reviews</span></div>\n'
             f'    <div class="score"><b>{len(order)}</b><span>consoles</span></div>\n'
             f'    <div class="score"><b>{avg:.1f}</b><span>average</span></div>\n'
             f'    <div class="score"><b>{fives}</b><span>perfect scores</span></div>\n  </div>\n')
    h.append('</header>\n\n')
    h.append('<p class="barlabel">Console</p>\n<div class="chips" id="sysChips">\n'
             f'  <button class="chip" data-sys="all" aria-pressed="true">All<em>{len(revs)}</em></button>\n')
    for s in order:
        h.append(f'  <button class="chip" data-sys="{esc(s)}" aria-pressed="false">{esc(s)}<em>{tally[s]}</em></button>\n')
    h.append('</div>\n\n<p class="barlabel">Sort</p>\n<div class="chips" id="sortChips">\n')
    for k, label, on in [("new", "Newest", True), ("num", "By number", False), ("high", "Highest rated", False),
                         ("low", "Lowest rated", False), ("az", "Title A\u2013Z", False)]:
        h.append(f'  <button class="chip" data-sort="{k}" aria-pressed="{"true" if on else "false"}">{label}</button>\n')
    h.append('</div>\n\n<div class="tools"><p>Tap a review to read it</p>'
             '<button class="chip" id="openall" type="button" aria-pressed="false">Open all</button></div>\n')
    h.append('<ol class="reviews" id="list">\n')
    for r in sorted(revs, key=lambda r: (r["date"], r.get("time") or ""), reverse=True):
        h.append(item(r, colors, onlists))
    h.append('</ol>\n<p class="empty" id="empty" hidden>Nothing reviewed on that one yet.</p>\n\n')
    h.append('<p class="note">Each review is copied word for word from my post. Scores are out of five.</p>\n\n')
    h.append(shop_strip())
    h.append('</div>\n')
    h.append(JS)
    h.append(FOOT_JS)
    with open(os.path.join(sd.ROOT, "reviews.html"), "w", encoding="utf-8") as f:
        f.write("".join(h))
    write_review_pages(revs)
    sync_review_sitemap(revs)
    sync_index(revs)
    sync_home_strip(revs)
    sync_lists(revs)
    add_to_sitemap("/reviews.html")
    print(f"reviews.html: {len(revs)} reviews (Nos. {min(nums)}-{max(nums)}"
          f"{', no ' + ', '.join(map(str, gaps)) if gaps else ''}), {len(order)} consoles, avg {avg:.2f}")


if __name__ == "__main__":
    build()
