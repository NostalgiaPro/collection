/* Box-art strip for the store-*.html prototypes.
   Game covers from the shelf data only. proto-1.html … proto-5.html do not use this file. */
(function () {
  "use strict";
  var strip = document.getElementById("np-strip");
  if (!strip) return;

  var css = document.createElement("style");
  css.textContent = "#np-strip{overflow:hidden;min-width:0;max-width:100%;width:100%}" +
    ".np-strip-track{display:flex;width:max-content;animation:npStrip 80s linear infinite}" +
    ".np-strip-track a{margin-right:8px;flex:0 0 auto}" +
    "@keyframes npStrip{to{transform:translateX(-50%)}}" +
    "@media (prefers-reduced-motion:reduce){.np-strip-track{animation:none}}" +
    "@media (hover:hover){#np-strip:hover .np-strip-track{animation-play-state:paused}}";
  document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var ph = new Date(Date.now() - 7 * 3600e3);
  var today = ph.getUTCFullYear() + "-" + ph.getUTCMonth() + "-" + ph.getUTCDate();

  fetch("/data/shelf-games.json").then(function (r) { return r.json(); }).then(function (data) {
    var games = (data.games || []).filter(function (g) { return g && g.k && g.i && g.i.indexOf("075733809") === -1; });
    var roll = rng(hash("strip|" + today));
    var picks = [];
    var guard = 0;
    while (picks.length < 12 && guard < 80) {
      var g = games[Math.floor(roll() * games.length)];
      guard++;
      if (!g || picks.some(function (x) { return x.k === g.k; })) continue;
      picks.push(g);
    }
    var html = picks.map(function (g) {
      var path = g.i.charAt(0) === "/" ? g.i : "/" + g.i;
      return '<a href="/game/' + encodeURIComponent(g.k) + '.html"><img src="' + esc(path) + '" alt="' + esc(g.d || g.t) + '" width="110" height="146" decoding="async"></a>';
    }).join("");
    strip.innerHTML = '<div class="np-strip-track">' + html + html + "</div>";
  }).catch(function () {});
})();
