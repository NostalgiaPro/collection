/* Bump this string whenever you upload new files, or phones keep the old ones. */
const CACHE = "nostalgiapro-v276";

/* Core shell only. Pages and images fill in at runtime. */
const PRECACHE = [
  "/", "/index.html",
  "/consoles.html", "/games.html", "/rankings.html", "/reviews.html", "/timeline.html",
  "/shelf.html", "/stats.html", "/time-machine.html",
  "/wars.html", "/compare.html", "/arcade.html", "/trivia.html",
  "/css/flagship.css", "/css/flagship.css?v=260", "/css/site-header.css", "/css/site-header.css?v=266", "/js/site-header.js", "/js/site-header.js?v=266",
  "/css/magazine.css", "/css/magazine.css?v=266", "/js/magazine-home.js", "/js/magazine-home.js?v=266",
  "/css/inner-pages.css?v=266", "/css/play.css?v=260", "/css/home-pop.css?v=266",
  "/css/collection-browser.css?v=266", "/js/games-browser.js?v=267",
  "/js/reviews-hub.js?v=267", "/js/consoles-museum.js?v=267", "/js/home-flagship.js?v=266",
  "/css/standout.css?v=269", "/js/standout.js?v=269",
  "/css/flagship-live.css?v=272", "/js/arcade-stage.js?v=273", "/js/showdown.js?v=274",
  "/js/passport.js?v=272", "/js/review-ratings.js?v=273", "/data/reviews.json",
  "/css/premier.css?v=275", "/css/standout.css?v=275", "/js/standout.js?v=273", "/js/consoles-museum.js?v=273",
  "/js/stats-dashboard.js?v=263", "/js/media-shelf.js?v=263", "/js/collection-shelf.js?v=263",
  "/data/image-index.json",
  "/js/play-data.js?v=256", "/js/x-match-card.js?v=260", "/js/wars.js?v=261",
  "/js/compare.js?v=261", "/js/tier-maker.js?v=260",
  "/js/arcade-lobby.js?v=260", "/js/trivia.js?v=253", "/data/reviews-index.json",
  "/css/timeline.css", "/js/timeline.js?v=261", "/css/live.css?v=261",
  "/js/live-api.js?v=272", "/js/live-arcade.js?v=261", "/js/live-votes.js?v=261",
  "/js/my-shelf.js?v=262", "/js/home-pulse.js?v=265", "/js/page-votes.js?v=262",
  "/js/home-app.js?v=262", "/data/catalog-home.js?v=262", "/css/shelf.css?v=263",
  "/css/home-index.css?v=262", "/js/trivia.js?v=262", "/tonight.html",
  "/css/console-hub.css?v=260", "/js/console-hub.js", "/js/console-hub.js?v=260",
  "/css/game-magazine.css", "/css/game-magazine.css?v=255", "/css/challenge-card.css", "/css/challenge-card.css?v=255", "/js/challenge-card.js",
  "/retro.css", "/type.css", "/themes.css", "/eras.css", "/eras.js", "/theme.js",
  "/growth.css", "/growth.js", "/home.css", "/home.js",
  "/latest-videos.css", "/latest-videos.css?v=249", "/latest-videos.js", "/latest-videos.js?v=249",
  "/fonts/site.css",
  "/fonts/Righteous-400-normal-latin.woff2",
  "/fonts/Graduate-400-normal-latin.woff2",
  "/fonts/TitilliumWeb-400-normal-latin.woff2",
  "/fonts/TitilliumWeb-600-normal-latin.woff2",
  "/fonts/TitilliumWeb-700-normal-latin.woff2",
  "/count.js", "/favicon.ico", "/site-chrome.js",
  "/images/np-script.webp",
  "/data/shelf-games.json", "/data/search-index.json", "/data/timeline-top3.json", "/data/top3_1985_2026.json",
  "/data/themes.json", "/data/review-blurbs.json"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(PRECACHE.map(p => c.add(p))))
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

function staleWhileRevalidate(req) {
  return caches.open(CACHE).then(cache =>
    cache.match(req).then(hit => {
      const fresh = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  /* Homepage "New this week" stays fresh online, and still answers offline. */
  if (path === "/data/new-this-week.json" || path === "/data/latest-videos.json") {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req).then(hit => hit || new Response("{}", {
        headers: { "Content-Type": "application/json" }
      })))
    );
    return;
  }
  const dest = req.destination;
  const isPage = req.mode === "navigate" || dest === "document" || path.endsWith(".html") || path.endsWith("/");
  const isImage = dest === "image" || /\.(webp|png|jpe?g|gif|svg|ico)$/i.test(path);
  if (isPage || isImage) {
    e.respondWith(
      staleWhileRevalidate(req).then(res => res || caches.match("/index.html"))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match("/index.html")))
  );
});
