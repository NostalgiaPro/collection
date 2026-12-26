#!/usr/bin/env python3
"""Turn the homepage into the magazine layout. Safe to re-run.

Keeps the sticky header, hero search, Clint Eastwood tribute, RAW shelf
data, latest-videos IDs, and the live data script. Replaces the long
vertical dump with spotlight cards, rails, a merch strip, and one-console
shelf tabs.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "index.html")

MAGAZINE = r'''
    <section class="mag-spot" aria-label="Editorial spotlight">
      <a class="mag-spot-main" id="magSpotReview" href="/reviews.html">
        <img src="/images/star-fox-nintendo-switch-2.webp" alt="">
        <div class="mag-spot-copy">
          <p class="mag-kicker">Honest &amp; Unpopular Review</p>
          <h2>Latest review</h2>
          <p>RC's newest Honest and Unpopular Review, with the score and the copy on the shelf.</p>
        </div>
      </a>
      <div class="mag-spot-side">
        <a class="mag-spot-card" href="/timeline.html">
          <img src="/images/metal-gear-solid-greatest-hits-playstation-1.webp" alt="">
          <div class="mag-spot-copy">
            <p class="mag-kicker">1985–2026</p>
            <h3>Gaming Timeline</h3>
            <p>RC's Top 3 games per year. 1998 opens on Metal Gear Solid at #1.</p>
          </div>
        </a>
        <a class="mag-spot-card" href="/best/n64-games.html">
          <img src="/images/wave-race-64-nintendo-64.webp" alt="">
          <div class="mag-spot-copy">
            <p class="mag-kicker">Best Games</p>
            <h3>Best N64 Games</h3>
            <p>Wave Race 64 leads the Nintendo 64 list, in the order RC ranked them.</p>
          </div>
        </a>
      </div>
    </section>

    <section class="mag-rail-wrap" aria-labelledby="magBestH">
      <div class="mag-head">
        <h2 id="magBestH">Best Games</h2>
        <a class="mag-more" href="/best/">See all -&gt;</a>
      </div>
      <div class="mag-rail" id="magBestRail"></div>
    </section>

    <section class="mag-rail-wrap" aria-labelledby="magRevH">
      <div class="mag-head">
        <h2 id="magRevH">Latest Honest &amp; Unpopular Reviews</h2>
        <a class="mag-more" href="/reviews.html">See all -&gt;</a>
      </div>
      <div class="mag-rail" id="magReviewRail"></div>
    </section>

    <section class="mag-rail-wrap" aria-labelledby="magAddH">
      <div class="mag-head">
        <h2 id="magAddH">Recently Added</h2>
        <a class="mag-more" href="#recently-added">See all -&gt;</a>
      </div>
      <div class="mag-rail" id="magAddedRail"></div>
    </section>
'''

AFTER_VIDEOS = r'''
    <section class="mag-arcade" aria-labelledby="magArcadeH">
      <img src="/arcade/og-hub.jpg" alt="" width="1200" height="630">
      <div>
        <p class="mag-kicker">Free to play</p>
        <h2 id="magArcadeH">Free 3D Browser Arcade</h2>
        <p>Original Nostalgia Pro arcade games. No ads, no login, no download.</p>
        <a class="mag-btn" href="/arcade/">Play the arcade</a>
        <a class="mag-btn ghost" href="/play/" style="margin-left:8px">Try the free demo</a>
      </div>
    </section>

    <section class="mag-merch" aria-labelledby="merchH">
      <div class="mag-head">
        <h2 id="merchH">Merch</h2>
        <a class="mag-more" href="https://shop.thenostalgiapro.com/" target="_blank" rel="noopener">Shop All Merch -&gt;</a>
      </div>
      <div class="mag-merch-rail">
        <a href="https://shop.thenostalgiapro.com/products/nostalgia-pro-jersey-navy" target="_blank" rel="noopener"><img src="/images/merch-fw-nostalgia-pro-jersey-navy.webp" alt="Nostalgia Pro Jersey"><b>Nostalgia Pro Jersey</b></a>
        <a href="https://shop.thenostalgiapro.com/products/usa-flag-dad-hat" target="_blank" rel="noopener"><img src="/images/merch-fw-usa-flag-dad-hat-a.webp" alt="USA Flag Dad Hat"><b>USA Flag Dad Hat</b></a>
        <a href="https://shop.thenostalgiapro.com/products/script-structured-cap" target="_blank" rel="noopener"><img src="/images/merch-fw-script-structured-cap-a.webp" alt="Script Structured Cap"><b>Script Structured Cap</b></a>
        <a href="https://shop.thenostalgiapro.com/products/physical-media-forever-tee" target="_blank" rel="noopener"><img src="/images/merch-fw-physical-media-forever-tee-a.webp" alt="Physical Media Forever Tee"><b>Physical Media Forever Tee</b></a>
        <a href="https://shop.thenostalgiapro.com/products/on-the-shelf-tee" target="_blank" rel="noopener"><img src="/images/merch-fw-on-the-shelf-tee-a.webp" alt="On The Shelf Tee"><b>On The Shelf Tee</b></a>
        <a href="https://shop.thenostalgiapro.com/products/collector-varsity-hoodie" target="_blank" rel="noopener"><img src="/images/merch-fw-collector-varsity-hoodie-a.webp" alt="Collector Varsity Hoodie"><b>Collector Varsity Hoodie</b></a>
      </div>
      <p style="margin:14px 0 0"><a class="mag-btn" href="https://shop.thenostalgiapro.com/" target="_blank" rel="noopener">Shop All Merch -&gt;</a></p>
    </section>

    <section class="mag-shelf" aria-labelledby="theshelf">
      <div class="mag-head">
        <h2 id="theshelf">The shelf, one console at a time</h2>
        <a class="mag-more" href="/games.html">Browse the 870-game photographed catalog -&gt;</a>
      </div>
      <div class="mag-tabs" id="magShelfTabs" role="tablist" aria-label="Consoles"></div>
      <div class="mag-shelf-grid" id="magShelfGrid"></div>
    </section>
'''

STUBS = r'''
  <div class="np-legacy" hidden aria-hidden="true">
    <div class="scores" id="scores"></div>
    <div class="filters" id="filters"></div>
    <div class="toggle" id="viewtoggle"><button type="button" data-view="system" aria-pressed="true">By system</button></div>
    <ul id="rail"></ul>
    <main id="results"></main>
    <div id="consoleChips"></div>
    <div class="hp-band hp-dates" id="hpDates">
      <h2 class="hp-dates-when" id="hpDatesWhen"></h2>
      <section class="todaybar" id="todaybar"></section>
      <section class="todaybar otdbar" id="otdbar"></section>
    </div>
    <div class="savebar" id="savebar">
      <p id="savemsg">Unsaved changes</p>
      <button type="button" id="saveBtn">Save to site</button>
      <button type="button" class="ghost" id="undoBtn">Undo</button>
    </div>
    <div class="lightbox" id="lightbox" role="dialog" aria-label="Photo"><img alt="" hidden><p>Click anywhere to close</p></div>
    <span data-media="film">245</span>
  </div>
'''


def main():
    src = open(PATH, encoding="utf-8").read()
    if 'href="/css/magazine.css"' not in src:
        src = src.replace(
            '<link rel="stylesheet" href="/css/site-header.css">',
            '<link rel="stylesheet" href="/css/site-header.css">\n<link rel="stylesheet" href="/css/magazine.css">',
            1,
        )
    src = src.replace("<body>", '<body class="np-magazine">', 1)
    src = src.replace('<body class="np-magazine" class="np-magazine">', '<body class="np-magazine">')

    # Keep hero + memoriam + headlines. Drop the long middle until latest videos.
    m = re.search(
        r'(<!-- /latest headlines -->)([\s\S]*?)(<!-- LATEST VIDEOS:)',
        src,
    )
    if not m:
        raise SystemExit("could not find homepage middle to replace")
    src = src[: m.start(2)] + "\n" + MAGAZINE + "\n    " + m.group(3) + src[m.end(3) :]

    # After latest videos, replace the old shelf dump through merch with magazine close.
    m = re.search(
        r'(<script src="/latest-videos.js" defer></script>)([\s\S]*?)(<footer>)',
        src,
    )
    if not m:
        raise SystemExit("could not find homepage shelf/merch block")
    src = src[: m.start(2)] + "\n" + AFTER_VIDEOS + "\n" + STUBS + "\n  " + m.group(3) + src[m.end(3) :]

    src = src.replace(
        'All gaming news <span aria-hidden="true">&#8599;</span>',
        "All gaming news -&gt;",
    )
    src = src.replace("All Headlines -&gt;", "All gaming news -&gt;")

    if 'src="/js/magazine-home.js"' not in src:
        src = src.replace(
            '<script src="/home.js"></script>',
            '<script src="/js/magazine-home.js"></script>\n<script src="/home.js"></script>',
            1,
        )

    if 'document.body.classList.contains("np-magazine")' not in src:
        src = src.replace(
            "function render() {\n  const s = ensureSelected();",
            "function render() {\n  if (document.body.classList.contains(\"np-magazine\")) { if (results) results.innerHTML = \"\"; return; }\n  const s = ensureSelected();",
            1,
        )

    open(PATH, "w", encoding="utf-8").write(src)
    print("apply_magazine_home: homepage updated")


if __name__ == "__main__":
    main()
