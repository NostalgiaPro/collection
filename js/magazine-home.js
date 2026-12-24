/* Magazine homepage rails, spotlight, merch strip, and one-console shelf. */
(function () {
  "use strict";

  var BEST = [
    { href: "/best/nes-games.html", name: "Best NES Games", sys: "NES", img: "/images/thumbs/nintendo-entertainment-system-console.webp" },
    { href: "/best/snes-games.html", name: "Best SNES Games", sys: "SNES", img: "/images/thumbs/super-nintendo-console.webp" },
    { href: "/best/sega-genesis-games.html", name: "Best Genesis Games", sys: "Sega Genesis", img: "/images/thumbs/sega-genesis-console.webp" },
    { href: "/best/n64-games.html", name: "Best N64 Games", sys: "Nintendo 64", img: "/images/thumbs/nintendo-64-console.webp" },
    { href: "/best/ps1-games.html", name: "Best PS1 Games", sys: "PlayStation 1", img: "/images/thumbs/sony-playstation-console.webp" },
    { href: "/best/gamecube-games.html", name: "Best GameCube Games", sys: "GameCube", img: "/images/thumbs/nintendo-gamecube-console.webp" },
    { href: "/best/original-xbox-games.html", name: "Best Xbox Games", sys: "Xbox", img: "/images/thumbs/xbox-console.webp" },
    { href: "/best/xbox-360-games.html", name: "Best Xbox 360 Games", sys: "Xbox 360", img: "/images/thumbs/xbox-360-console.webp" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function thumb(src) {
    if (!src) return "";
    var path = String(src).replace(/^\//, "");
    var base = path.split("/").pop() || "";
    var stem = base.replace(/\.[^.]+$/, "");
    if (stem) return "/images/thumbs/" + stem + ".webp";
    return src.charAt(0) === "/" ? src : "/" + path;
  }
  function cover(g) {
    if (g && g.i) return thumb("/" + String(g.i).replace(/^\//, ""));
    if (g && g.k) return thumb("/images/" + g.k + ".webp");
    return "";
  }

  function card(opts) {
    var img = opts.img
      ? '<img src="' + esc(opts.img) + '" alt="" loading="lazy" decoding="async" width="240" height="320">'
      : '<span class="mag-ph"></span>';
    var score = opts.score ? '<span class="mag-score">' + esc(opts.score) + "</span>" : "";
    return (
      '<a class="mag-card' + (opts.cls ? " " + opts.cls : "") + '" href="' + esc(opts.href) + '"' +
        (opts.ext ? ' target="_blank" rel="noopener"' : "") + ">" +
        img +
        '<span class="mag-card-body"><b>' + esc(opts.title) + "</b>" +
        (opts.meta ? "<span>" + esc(opts.meta) + "</span>" : "") +
        (opts.excerpt ? "<em>" + esc(opts.excerpt) + "</em>" : "") +
        score +
        "</span></a>"
    );
  }

  function fillRail(id, html) {
    var el = $(id);
    if (el) el.innerHTML = html;
  }

  function excerpt(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (t.length > 110) t = t.slice(0, 107) + "...";
    return t;
  }

  Promise.all([
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/shelf-games.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/new-this-week.json").then(function (r) { return r.ok ? r.json() : null; })
  ]).then(function (pack) {
    var index = pack[0] || {};
    var shelf = pack[1] || { systems: [], games: [] };
    var news = pack[2];
    var games = index.games || [];
    var bySlug = {};
    games.forEach(function (g) { bySlug[g.k] = g; });

    var latest = (index.reviews || []).slice().sort(function (a, b) { return b.n - a.n; });
    var featured = latest[0];
    var featGame = featured && (
      games.filter(function (g) { return g.rv && g.rv === featured.h; })[0] ||
      games.filter(function (g) { return g.t === featured.t && g.s === featured.sys; })[0]
    );
    var spot = $("magSpotReview");
    if (spot && featured) {
      var img = featGame ? cover(featGame) : "";
      spot.innerHTML =
        (img ? '<img src="' + esc(img) + '" alt="" width="360" height="478" decoding="async">' : "") +
        '<div class="mag-spot-copy"><p class="mag-kicker">Honest &amp; Unpopular Review</p>' +
        "<h2>" + esc(featured.t) + "</h2>" +
        "<p>" + esc((featured.sys || "") + " · Honest and Unpopular Reviews No. " + featured.n) + "</p>" +
        '<span class="mag-badge">No. ' + featured.n +
        (featured.sc != null ? ' <span class="mag-score">' + featured.sc + "/5</span>" : "") +
        "</span></div>";
      spot.href = featured.ss || featured.h || "/reviews.html";
      if (featured.ss) {
        spot.target = "_blank";
        spot.rel = "noopener";
      }
    }

    fillRail("magBestRail", BEST.map(function (b) {
      var n = (shelf.games || []).filter(function (g) {
        return shelf.systems[g.s] && shelf.systems[g.s].n === b.sys;
      }).length;
      return card({ href: b.href, title: b.name, meta: n + " games on the shelf", img: b.img, cls: "console" });
    }).join(""));

    fillRail("magReviewRail", latest.slice(0, 12).map(function (r) {
      var g = games.filter(function (x) { return x.rv === r.h; })[0];
      return card({
        href: r.ss || r.h,
        ext: !!r.ss,
        title: r.t,
        meta: (r.sys || "") + " · No. " + r.n,
        img: g ? cover(g) : "",
        score: r.sc != null ? r.sc + "/5" : ""
      });
    }).join(""));

    var added = [];
    if (news && news.items) {
      news.items.forEach(function (it) {
        var href = it.url || "";
        if (!/^\/game\//.test(href)) return;
        var slug = href.replace(/^\/game\//, "").replace(/\.html$/, "");
        var g = bySlug[slug];
        added.push({
          href: href,
          title: (g && g.t) || it.title,
          meta: g ? (g.s + (g.y ? " · " + g.y : "")) : (it.date || ""),
          img: g ? cover(g) : ("/images/" + slug + ".webp")
        });
      });
    }
    if (!added.length) {
      added = (shelf.games || []).slice(-12).reverse().map(function (g) {
        return { href: "/game/" + g.k + ".html", title: g.d || g.t, meta: shelf.systems[g.s].n, img: cover(g) };
      });
    }
    fillRail("magAddedRail", added.slice(0, 12).map(function (row) { return card(row); }).join(""));

    var systems = shelf.systems || [];
    var tabs = $("magShelfTabs");
    var grid = $("magShelfGrid");
    var current = 0;
    for (var i = 0; i < systems.length; i++) {
      if (systems[i].n === "Nintendo 64") { current = i; break; }
    }
    function drawShelf(idx) {
      current = idx;
      if (tabs) {
        tabs.querySelectorAll("button").forEach(function (b, n) {
          b.setAttribute("aria-pressed", n === idx ? "true" : "false");
        });
      }
      if (!grid) return;
      var rows = (shelf.games || []).filter(function (g) { return g.s === idx; });
      grid.innerHTML = rows.map(function (g) {
        return '<a href="/game/' + esc(g.k) + '.html"><img src="' + esc(cover(g)) + '" alt="" loading="lazy" decoding="async" width="240" height="320"><span>' +
          esc(g.d || g.t) + "</span></a>";
      }).join("");
    }
    if (tabs) {
      tabs.innerHTML = systems.map(function (s, i) {
        var n = (shelf.games || []).filter(function (g) { return g.s === i; }).length;
        return '<button type="button" data-i="' + i + '">' + esc(s.n) + " · " + n + "</button>";
      }).join("");
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        drawShelf(+b.getAttribute("data-i"));
      });
    }
    drawShelf(current);
  }).catch(function () {});
})();
