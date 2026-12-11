"""The bits every generated page shares: <head> with share tags, the nav
row, the Time Machine include (BODY_JS, right after <body>), and the footer
scripts (service worker, back to top, growth.js: Google Play badge for web
visitors).
Copied from the hand-made pages so generated pages look the same."""
import re

from sitedata import esc
import site_config as cfg
import site_head

NAV = [("/", "The shelf"), ("/digital.html", "Digital"), ("/reviews.html", "Reviews"), ("/lists.html", "Lists"),
       ("/rankings.html", "Rankings"), ("/best/", "Best games"), ("/overrated.html", "Overrated"),
       ("/rank.html", "Rank games"), ("/match.html", "Shelf vs. Mine"), ("/first.html", "Which Came First?"),
       ("/streaks.html", "Streaks &amp; badges"), ("/spines.html", "Spine shelf"), ("/tonight.html", "Play tonight"),
       ("/anniversaries.html", "Anniversaries"),
       ("/onthisday.html", "On this day"),
       ("/consoles.html", "Consoles"), ("/gaps.html", "The gaps"), ("/stats.html", "The numbers")]

BASE_CSS = """  :root{
    --bg:#101219; --bg2:#171a23; --panel:#1d2029;
    --text:#eceae2; --dim:#8e93a2; --line:#2c3040; --hot:#ff4b3e;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    background:var(--bg);color:var(--text);
    font-family:"Titillium Web",system-ui,sans-serif;font-size:16px;line-height:1.5;
    -webkit-font-smoothing:antialiased;
  }
  body::before{
    content:"";position:fixed;inset:0;pointer-events:none;z-index:0;
    background:
      radial-gradient(circle at 50% 0%, rgba(90,110,180,.14), transparent 62%),
      repeating-linear-gradient(to bottom, rgba(255,255,255,.018) 0 1px, transparent 1px 3px);
  }
  .wrap{position:relative;z-index:1;max-width:WIDTH;margin:0 auto;padding:0 22px 90px}
  header{padding:44px 0 0}
  .wordmark{margin:0 0 18px;line-height:0}
  .wordmark a{display:inline-block;line-height:0;color:inherit;text-decoration:none}
  .wordmark img{display:block;width:min(240px,72vw);height:auto}
  h1{font-family:"Righteous",sans-serif;font-size:clamp(22px,3.6vw,34px);line-height:1.2;letter-spacing:.02em;margin:0;overflow-wrap:break-word}
  .standfirst{color:var(--dim);font-size:15px;margin:14px 0 0;max-width:62ch}
  .navrow{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0 0}
  .navbtn{
    display:inline-flex;align-items:center;text-decoration:none;
    border:2px solid var(--line);color:var(--dim);
    font-family:"Righteous",sans-serif;font-size:11px;letter-spacing:.05em;
    padding:9px 14px;border-radius:2px;
  }
  .navbtn:hover{border-color:var(--hot);color:var(--hot)}
  .navbtn.here{border-color:var(--hot);background:var(--hot);color:#12070a}
  .barlabel{font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.1em;color:var(--dim);margin:34px 0 10px}
  .note{font-size:13px;color:var(--dim);margin-top:34px;max-width:64ch}
  .xpost{
    margin:0 0 14px;background:var(--bg2);border:1px solid var(--line);
    border-left:4px solid var(--c,var(--hot));border-radius:2px;padding:14px 18px;
  }
  .xpost blockquote{margin:0;white-space:pre-line;font-size:15px}
  .xpost .meta{
    display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:12px 0 0;
    font-family:"Righteous",sans-serif;font-size:10px;letter-spacing:.06em;color:var(--dim);
  }
  .xpost .meta a{color:var(--dim);text-decoration:none;border:1px solid var(--line);border-radius:2px;padding:4px 8px}
  .xpost .meta a:hover{border-color:var(--hot);color:var(--hot)}
"""


def head(title, desc, path, image=None, width="900px", css="", image_alt=None):
    url = cfg.SITE_URL + path
    img = cfg.SITE_URL + (image or cfg.OG_FALLBACK)
    t, d = esc(title), esc(desc)
    size = ('<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            if not image else "")
    return site_head.patch(f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#15161B">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Nostalgia Pro">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="description" content="{d}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Nostalgia Pro">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{esc(img)}">
{size}<meta property="og:image:alt" content="{esc(image_alt or title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@{cfg.X_HANDLE}">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{esc(img)}">
<link rel="canonical" href="{esc(url)}">
<title>{t}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Righteous&family=Titillium+Web:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/retro.css">
<link rel="stylesheet" href="/themes.css">
<link rel="stylesheet" href="/eras.css">
<link rel="stylesheet" href="/growth.css">
<link rel="stylesheet" href="/type.css">
<script src="/theme.js"></script>
<style>
{BASE_CSS.replace("WIDTH", width)}{css}</style>
<link rel="stylesheet" href="/merch.css">
<link rel="stylesheet" href="/shop-layout.css">
<script src="/site-chrome.js" defer></script>
</head>
""", path.lstrip("/"))


NAV_CSS = """  .navtoggle{display:none;align-items:center;gap:8px;margin:18px 0 0;background:none;cursor:pointer;
    border:2px solid var(--line);color:var(--text);font-family:"Righteous",sans-serif;font-size:12px;letter-spacing:.05em;
    padding:10px 16px;border-radius:2px;min-height:44px}
  .navtoggle:hover,.navtoggle[aria-expanded="true"]{border-color:var(--hot);color:var(--hot)}
  @media (max-width:700px){
    .navtoggle{display:inline-flex}
    .navmenu:not(.open) .navrow{display:none}
    .navmenu .navbtn{min-height:40px}
  }
"""


def nav(here=None, collapse=False):
    """The row of page links. collapse=True folds it behind a Menu button on
    phones, so the page's own content is on the first screen."""
    out = []
    for href, label in NAV:
        cls = "navbtn here" if href == here else "navbtn"
        out.append(f'    <a class="{cls}" href="{href}">{label}</a>')
    row = '  <div class="navrow" id="siteNav">\n' + "\n".join(out) + "\n  </div>\n"
    if not collapse:
        return row.replace(' id="siteNav"', "")
    return ('  <nav class="navmenu" aria-label="Site">\n'
            '  <button type="button" class="navtoggle" aria-expanded="false" aria-controls="siteNav">&#9776; Menu</button>\n'
            + row +
            '  </nav>\n'
            '  <script>(function(){var m=document.currentScript.previousElementSibling,b=m.querySelector(".navtoggle");'
            'b.addEventListener("click",function(){var o=m.classList.toggle("open");b.setAttribute("aria-expanded",String(o));});})();</script>\n'
            '  <noscript><style>.navmenu .navrow{display:flex!important}.navtoggle{display:none!important}</style></noscript>\n')


FOOT_CSS = """  .elsewhere{margin:44px 0 0;padding:18px 18px 20px;background:var(--bg2);border:1px solid var(--line);border-radius:2px}
  .elsewhere h2{font-family:"Righteous",sans-serif;font-size:13px;letter-spacing:.08em;margin:0 0 4px}
  .elsewhere p{margin:0 0 12px;color:var(--dim);font-size:14px}
  .elsewhere ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
  .elsewhere a{display:flex;flex-direction:column;gap:2px;min-height:44px;padding:9px 12px;border:1px solid var(--line);
    border-left:4px solid var(--a,var(--hot));border-radius:2px;color:var(--text);text-decoration:none;font-size:14px;line-height:1.3}
  .elsewhere a small{color:var(--dim);font-size:12px}
  .elsewhere a:hover,.elsewhere a:focus-visible{border-color:var(--a,var(--hot))}
"""


def elsewhere(lead="Watch the ASMR shorts, get the weekly roundup, or play the free arcade."):
    """The "More from The Nostalgia Pro" box: every channel in one place."""
    ext = ' target="_blank" rel="me noopener"'
    items = [
        (cfg.YOUTUBE_URL, "YouTube", "ASMR shorts on real hardware", "#ff3b30", ext),
        (cfg.TIKTOK_URL, "TikTok", "The same shorts, every day", "#25f4ee", ext),
        (cfg.INSTAGRAM_URL, "Instagram", "The same shorts, as Reels", "#e1306c", ext),
        (cfg.CLUB_URL, "Club", "On Club", "#6d7cff", ext),
        (cfg.SUBSTACK_URL, "Substack", "Free weekly roundup", "#ff6719", ext),
        (cfg.MERCH_URL, "Merch", "Tees, hats and desk stuff", "#ffd166", ext),
        ("/arcade/", "Arcade", "Free games, no ads, no login", "#3fbf6a", ""),
        (f"https://x.com/{cfg.X_HANDLE}", "X", f"@{cfg.X_HANDLE}", "#eceae2", ext),
    ]
    lis = "".join(f'<li><a href="{h}" style="--a:{c}"{e}>{t}<small>{d}</small></a></li>' for h, t, d, c, e in items)
    return (f'<section class="elsewhere" aria-labelledby="elsewhereH">\n  <h2 id="elsewhereH">More from The Nostalgia Pro</h2>\n'
            f'  <p>{esc(lead)}</p>\n  <ul>{lis}</ul>\n</section>\n')


# Time Machine (eras.js + eras.css): first thing inside <body>, so the era's
# class is on before the page paints. Replaces the old inline 1996 switch.
BODY_JS = '<script src="/eras.js"></script>\n'


FOOT_JS = """<script>
/* Installable, and the whole collection works offline once you've opened it. */
if ("serviceWorker" in navigator)
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(()=>{}));
</script>
<script>
/* Back to top. Appears once you've scrolled far enough to want it. */
(function(){
  var b = document.createElement("button");
  b.id = "totop";
  b.type = "button";
  b.setAttribute("aria-label", "Back to top");
  b.innerHTML = "&#9650;";
  b.addEventListener("click", function(){
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(b);

  function check(){ b.classList.toggle("on", window.scrollY > 600); }
  addEventListener("scroll", check, { passive: true });
  check();
})();
</script>
<script src="/growth.js"></script>
</body>
</html>
"""


# Official script wordmark. variant is the section plate (games, movies, tv, music,
# board-games, arcade, the-game, merch) or "plain" for the homepage / utility pages.
SCRIPT_SRC = {
    "plain": "/images/np-script.webp",
    "games": "/images/np-script-games.webp",
    "movies": "/images/np-script-movies.webp",
    "tv": "/images/np-script-tv.webp",
    "music": "/images/np-script-music.webp",
    "board-games": "/images/np-script-board-games.webp",
    "arcade": "/images/np-script-arcade.webp",
    "the-game": "/images/np-script-the-game.webp",
    "merch": "/images/np-script-merch.webp",
}

def wordmark(href="/", variant="games", alt="The Nostalgia Pro"):
    src = SCRIPT_SRC[variant]
    img = f'<img src="{src}" width="1200" height="498" alt="{alt}">'
    if href:
        return f'<p class="wordmark"><a href="{href}" aria-label="The Nostalgia Pro home">{img}</a></p>'
    return f'<p class="wordmark">{img}</p>'


MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]


def post_date(iso):
    """X timestamps are UTC; show the date in Arizona time, where RC posts from."""
    from datetime import datetime, timedelta
    d = datetime.strptime(iso[:19], "%Y-%m-%dT%H:%M:%S") - timedelta(hours=7)
    return f"{MONTHS[d.month-1]} {d.day}, {d.year}"


# Whole-collection lines. A per-console count ("114 games on the shelf") is not one of these.
_COLLECTION_OF = re.compile(r"\b(collection of )\d[\d,]*( games)\b", re.I)
_TOTAL_OWNED = re.compile(r"\b(total physical owned game count to )\d[\d,]*\b", re.I)
_shelf_n = None


def shelf_game_count():
    """How many games are on the shelf. Same RAW block the homepage counts."""
    global _shelf_n
    if _shelf_n is None:
        import sitedata as sd
        _shelf_n = len(sd.load_shelf()[1])
    return _shelf_n


def refresh_collection_counts(text, n=None):
    """Standing lines that state the size of the whole collection follow the shelf.
    The tweet archive keeps the number from the day it was posted; published
    pages and the homepage feed do not."""
    if n is None:
        if not _COLLECTION_OF.search(text) and not _TOTAL_OWNED.search(text):
            return text
        n = shelf_game_count()
    text = _COLLECTION_OF.sub(rf"\g<1>{n}\g<2>", text)
    text = _TOTAL_OWNED.sub(rf"\g<1>{n}", text)
    return text


def clean_post_text(text):
    text = re.sub(r"\s*https://t\.co/\w+", "", text)
    return refresh_collection_counts(text.strip())


def post_block(p, color=None):
    style = f' style="--c:{color}"' if color else ""
    return (f'<article class="xpost"{style}><blockquote>{esc(clean_post_text(p["text"]))}</blockquote>'
            f'<div class="meta"><span>{post_date(p["created_at"])}</span>'
            f'<a href="https://x.com/{cfg.X_HANDLE}/status/{p["id"]}" target="_blank" rel="noopener">View on X</a></div></article>')
