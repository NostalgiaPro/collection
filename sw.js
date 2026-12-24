/* Bump this string whenever you upload new files, or phones keep the old ones. */
const CACHE = "nostalgiapro-v245";

const PAGES = [
  "/", "/index.html", "/anniversaries.html", "/consoles.html", "/reviews.html",
  "/lists.html", "/stats.html", "/gaps.html", "/rank.html", "/movies.html", "/tv.html",
  "/music.html", "/boardgames.html", "/comics.html", "/books.html", "/cards.html", "/card/t002-t011.html", "/card/t049-t050.html", "/card/t111-t112.html", "/card/t121-t122.html", "/card/t124-t125.html", "/card/t127-t128.html", "/card/t130-t132.html", "/card/t136-t137.html", "/card/t139-t141.html", "/card/t143-t144.html", "/card/t150-t167.html", "/book/c017-c018.html", "/shelf.html", "/media.html", "/credits.html",
  "/overrated.html", "/rankings.html", "/best/", "/best/nes-games.html", "/best/snes-games.html", "/best/sega-genesis-games.html", "/best/n64-games.html", "/best/ps1-games.html", "/best/gamecube-games.html", "/best/original-xbox-games.html", "/best/xbox-360-games.html", "/onthisday.html", "/digital.html", "/data/on-this-day/shelf.json",
  "/match.html", "/first.html", "/data/shelf-games.json", "/data/search-index.json",
  "/css/site-header.css", "/js/site-header.js",
  "/timeline.html", "/data/timeline-top3.json",
  "/css/magazine.css", "/js/magazine-home.js",
  "/css/timeline.css", "/js/timeline.js",
  "/css/challenge-card.css", "/js/challenge-card.js",
  "/css/console-hub.css", "/js/console-hub.js",
  "/css/game-magazine.css", "/best/n64.html",
  "/streaks.html", "/spines.html", "/tonight.html", "/np-progress.js", "/theme.js", "/themes.css", "/data/themes.json",
  "/console/game-boy-color.html", "/console/game-boy.html", "/console/gamecube.html", "/console/nes.html", "/console/nintendo-3ds.html", "/console/nintendo-64.html", "/console/nintendo-ds.html", "/console/nintendo-switch.html", "/console/pc.html", "/console/playstation-1.html", "/console/playstation-2.html", "/console/playstation-3.html", "/console/playstation-4.html", "/console/psp.html", "/console/sega-dreamcast.html", "/console/sega-genesis.html", "/console/sega-saturn.html", "/console/snes.html", "/console/wii.html", "/console/xbox-360.html", "/console/xbox-one.html", "/console/xbox-series-x-s.html", "/console/xbox.html",
  "/fonts/site.css", "/fonts/Righteous-400-normal-latin.woff2", "/fonts/Graduate-400-normal-latin.woff2", "/fonts/TitilliumWeb-400-normal-latin.woff2", "/fonts/TitilliumWeb-600-normal-latin.woff2", "/fonts/TitilliumWeb-700-normal-latin.woff2", "/count.js", "/favicon.ico", "/merch.css", "/shop-layout.css", "/site-chrome.js",
  "/retro.css", "/eras.css", "/eras.js", "/data/music-albums.json", "/growth.js", "/growth.css", "/home.css", "/home.js", "/latest-videos.css", "/latest-videos.js", "/type.css", "/images/google-play-badge-en.png", "/icon-192.png", "/icon-512.png",
  "/images/merch-fw-script-dad-hat-under-armour-a.webp", "/images/merch-fw-script-structured-cap-a.webp", "/images/merch-fw-usa-flag-dad-hat-a.webp", "/images/merch-fw-arizona-flag-dad-hat-a.webp",
  "/images/merch-fw-nostalgia-pro-jersey-navy.webp", "/images/merch-fw-nostalgia-pro-jersey-navy-back.webp", "/images/merch-fw-nostalgia-pro-jersey-cream.webp", "/images/merch-fw-nostalgia-pro-jersey-cream-back.webp", "/images/merch-fw-icebox-56-jersey-navy.webp", "/images/merch-fw-icebox-56-jersey-navy-back.webp", "/images/merch-fw-icebox-56-jersey-cream.webp", "/images/merch-fw-icebox-56-jersey-cream-back.webp", "/images/merch-fw-nostalgia-army-00-jersey-navy.webp", "/images/merch-fw-nostalgia-army-00-jersey-navy-back.webp", "/images/merch-fw-nostalgia-army-00-jersey-cream.webp", "/images/merch-fw-nostalgia-army-00-jersey-cream-back.webp", "/images/merch-fw-coffee-7-jersey-navy.webp", "/images/merch-fw-coffee-7-jersey-navy-back.webp", "/images/merch-fw-coffee-7-jersey-cream.webp", "/images/merch-fw-coffee-7-jersey-cream-back.webp", "/images/merch-fw-mox-4-jersey-navy.webp", "/images/merch-fw-mox-4-jersey-navy-back.webp", "/images/merch-fw-mox-4-jersey-cream.webp", "/images/merch-fw-mox-4-jersey-cream-back.webp", "/images/merch-fw-all-the-way-5-jersey-navy.webp", "/images/merch-fw-all-the-way-5-jersey-navy-back.webp", "/images/merch-fw-all-the-way-5-jersey-cream.webp", "/images/merch-fw-all-the-way-5-jersey-cream-back.webp", "/images/merch-fw-wild-thing-99-jersey-navy.webp", "/images/merch-fw-wild-thing-99-jersey-navy-back.webp", "/images/merch-fw-wild-thing-99-jersey-cream.webp", "/images/merch-fw-wild-thing-99-jersey-cream-back.webp", "/images/merch-fw-crash-8-jersey-navy.webp", "/images/merch-fw-crash-8-jersey-navy-back.webp", "/images/merch-fw-crash-8-jersey-cream.webp", "/images/merch-fw-crash-8-jersey-cream-back.webp", "/images/merch-fw-nuke-37-jersey-navy.webp", "/images/merch-fw-nuke-37-jersey-navy-back.webp", "/images/merch-fw-nuke-37-jersey-cream.webp", "/images/merch-fw-nuke-37-jersey-cream-back.webp", "/images/merch-fw-steamin-13-jersey-navy.webp", "/images/merch-fw-steamin-13-jersey-navy-back.webp", "/images/merch-fw-steamin-13-jersey-cream.webp", "/images/merch-fw-steamin-13-jersey-cream-back.webp", "/images/merch-fw-wrecking-22-jersey-navy.webp", "/images/merch-fw-wrecking-22-jersey-navy-back.webp", "/images/merch-fw-wrecking-22-jersey-cream.webp", "/images/merch-fw-wrecking-22-jersey-cream-back.webp", "/images/merch-fw-footsteps-16-jersey-navy.webp", "/images/merch-fw-footsteps-16-jersey-navy-back.webp", "/images/merch-fw-footsteps-16-jersey-cream.webp", "/images/merch-fw-footsteps-16-jersey-cream-back.webp",
  "/arcade/trophies/", "/arcade/trophies/shelf.css", "/arcade/trophies/shelf.js", "/arcade/trophies/game-list.js",
  "/arcade/shared/trophy-list.js", "/arcade/shared/trophies.js", "/arcade/shared/rewards.js", "/arcade/shared/extras.js", "/arcade/shared/hiscores.js",
  "/arcade/pawn-shop-pool/", "/arcade/pawn-shop-pool/game.js", "/arcade/rink-rat-shootout/", "/arcade/rink-rat-shootout/game.js",
  "/arcade/powder-day-haul/", "/arcade/powder-day-haul/game.js", "/arcade/table-rink-rumble/", "/arcade/table-rink-rumble/game.js", "/arcade/creature-feature-ko/", "/arcade/creature-feature-ko/game.js", "/arcade/battle-karts/", "/arcade/battle-karts/game.js", "/arcade/shift-racing/", "/arcade/shift-racing/game.js", "/arcade/marble-drop/", "/arcade/marble-drop/game.js", "/arcade/pinball-rings/", "/arcade/pinball-rings/game.js", "/arcade/circuit-box/", "/arcade/circuit-box/game.js", "/arcade/clutch-ball-4000/", "/arcade/clutch-ball-4000/game.js", "/arcade/flea-fortress-flyby/", "/arcade/flea-fortress-flyby/game.js", "/arcade/gem-shop/", "/arcade/gem-shop/game.js", "/arcade/mini-golf-classic/", "/arcade/mini-golf-classic/game.js", "/arcade/monster-truck-rally/", "/arcade/monster-truck-rally/game.js", "/arcade/paintball-blitz/", "/arcade/paintball-blitz/game.js", "/arcade/pool-hall-hustle/", "/arcade/pool-hall-hustle/game.js", "/arcade/vector-siege/", "/arcade/vector-siege/game.js", "/arcade/gravy-or-bust/", "/arcade/gravy-or-bust/game.js",
  "/arcade/mall-santa-dash/", "/arcade/mall-santa-dash/game.js", "/arcade/mall-santa-dash/figures.js", "/arcade/mall-santa-dash/pixels.js",
  "/arcade/before-the-ball/", "/arcade/before-the-ball/game-2d.js"
];

/* Grab the pages up front so the whole site works with no signal. */
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(PAGES.map(p => c.add(p))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first so you always get the newest version when you have signal,
   falling back to the cached copy when you don't. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  /* Homepage "New this week" must stay fresh. Network only, never written to cache. */
  if (new URL(req.url).pathname === "/data/new-this-week.json" || new URL(req.url).pathname === "/data/latest-videos.json") {
    e.respondWith(fetch(req));
    return;
  }
  e.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match("/index.html")))
  );
});
