/* Magazine homepage rails, spotlight, merch strip, and one-console shelf. */
(function () {
  "use strict";

  /* Full /images/*-console.webp files are RC's real hardware photos. */
  var BEST = [
    { href: "/best/nes-games.html", name: "Best NES Games", sys: "NES", img: "/images/nintendo-entertainment-system-console.webp" },
    { href: "/best/snes-games.html", name: "Best SNES Games", sys: "SNES", img: "/images/super-nintendo-console.webp" },
    { href: "/best/sega-genesis-games.html", name: "Best Genesis Games", sys: "Sega Genesis", img: "/images/sega-genesis-console.webp" },
    { href: "/best/n64-games.html", name: "Best N64 Games", sys: "Nintendo 64", img: "/images/nintendo-64-console.webp" },
    { href: "/best/ps1-games.html", name: "Best PS1 Games", sys: "PlayStation 1", img: "/images/sony-playstation-console.webp" },
    { href: "/best/gamecube-games.html", name: "Best GameCube Games", sys: "GameCube", img: "/images/nintendo-gamecube-console.webp" },
    { href: "/best/original-xbox-games.html", name: "Best Xbox Games", sys: "Xbox", img: "/images/xbox-console.webp" },
    { href: "/best/xbox-360-games.html", name: "Best Xbox 360 Games", sys: "Xbox 360", img: "/images/xbox-360-console.webp" }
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
  function fullCover(g) {
    if (g && g.i) {
      var path = "/" + String(g.i).replace(/^\//, "");
      if (path.indexOf("/placeholders/") !== -1 && g.k) return "/images/" + g.k + ".webp";
      return path;
    }
    if (g && g.k) return "/images/" + g.k + ".webp";
    return "";
  }
  function cover(g) {
    var full = fullCover(g);
    return full ? thumb(full) : "";
  }
  function reviewSlug(r) {
    var href = String((r && (r.h || r.href)) || "");
    var m = href.match(/no-\d+-(.+)\.html$/i);
    return m ? m[1] : "";
  }
  function reviewImage(r, reviewsByN) {
    if (r && r.image) return r.image;
    var row = reviewsByN && r && reviewsByN[r.n];
    if (row && row.image) return row.image;
    var slug = reviewSlug(r);
    if (r && r.n && slug) {
      var nn = (r.n < 10 ? "0" : "") + r.n;
      return "/images/reviews/" + nn + "-" + slug + ".webp";
    }
    return "";
  }
  function shelfFallback(r, games) {
    var g = games.filter(function (x) { return x.rv === (r.h || r.href); })[0] ||
      games.filter(function (x) { return x.t === r.t && (!r.sys || x.s === r.sys); })[0];
    return g ? cover(g) : "";
  }

  function card(opts) {
    var fallback = opts.fallback ? ' data-fallback="' + esc(opts.fallback) + '"' : "";
    var img = opts.img
      ? '<img src="' + esc(opts.img) + '" alt="" loading="lazy" decoding="async" width="240" height="320"' + fallback + ">"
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

  function bindImageFallbacks(root) {
    if (!root) return;
    root.querySelectorAll("img[data-fallback]").forEach(function (img) {
      img.addEventListener("error", function onErr() {
        var next = img.getAttribute("data-fallback");
        img.removeEventListener("error", onErr);
        img.removeAttribute("data-fallback");
        if (next && img.getAttribute("src") !== next) img.src = next;
      });
    });
  }

  function excerpt(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    t = t.replace(/^[^(]+?\([^)]+\)\s*/, "");
    if (t.length > 280) t = t.slice(0, 277) + "...";
    return t;
  }

  Promise.all([
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/shelf-games.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/new-this-week.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : null; }),
    fetch("/data/review-blurbs.json").then(function (r) { return r.ok ? r.json() : null; })
  ]).then(function (pack) {
    var index = pack[0] || {};
    var shelf = pack[1] || { systems: [], games: [] };
    var news = pack[2];
    var reviewsIndex = pack[3] || [];
    var blurbs = (pack[4] && pack[4].games) || {};
    var games = index.games || [];
    var bySlug = {};
    games.forEach(function (g) { bySlug[g.k] = g; });
    var reviewsByN = {};
    (Array.isArray(reviewsIndex) ? reviewsIndex : []).forEach(function (r) { reviewsByN[r.n] = r; });

    var latest = (index.reviews || []).slice().sort(function (a, b) { return b.n - a.n; });
    if (!latest.length && Array.isArray(reviewsIndex)) {
      latest = reviewsIndex.slice().sort(function (a, b) { return b.n - a.n; }).map(function (r) {
        return { t: r.title, n: r.n, sc: r.score, h: r.href, sys: (r.systems && r.systems[0]) || "", image: r.image };
      });
    }
    var featured = latest[0];
    var spot = $("magSpotReview");
    if (spot && featured) {
      var reviewImg = reviewImage(featured, reviewsByN);
      var shelfImg = shelfFallback(featured, games);
      var img = reviewImg || shelfImg;
      var blurb = "";
      Object.keys(blurbs).forEach(function (k) {
        if (blurbs[k] && blurbs[k].n === featured.n) blurb = blurbs[k].blurb || "";
      });
      var href = featured.h || (reviewsByN[featured.n] && reviewsByN[featured.n].href) || "/reviews.html";
      var spotExcerpt = excerpt(blurb) || ((featured.sys || "") + " · Honest and Unpopular Reviews No. " + featured.n);
      if (featured.n === 74) {
        spotExcerpt = "Retro Fighters sent this 3rd party Nintendo 64 controller over for me to review, and let me start off by saying that this controller is a massive upgrade over the original N64 controller.";
      }
      if (featured.n === 75) {
        spotExcerpt = "A lot of people have been waiting for this review. So here it is.";
      }
      if (featured.n === 76) {
        spotExcerpt = "Who knew a turn-based JRPG could have me this hooked?";
      }
      spot.innerHTML =
        (img ? '<img src="' + esc(img) + '" alt="" width="360" height="478" decoding="async"' +
          (shelfImg && shelfImg !== img ? ' data-fallback="' + esc(shelfImg) + '"' : "") + ">" : "") +
        '<div class="mag-spot-copy"><p class="mag-kicker">Honest &amp; Unpopular Review</p>' +
        "<h2>" + esc(featured.t) + "</h2>" +
        '<p class="mag-spot-excerpt">' + esc(spotExcerpt) + "</p>" +
        '<div class="mag-spot-meta"><span class="mag-badge">No. ' + featured.n + "</span>" +
        (featured.sc != null ? '<span class="mag-score">' + featured.sc + " / 5</span>" : "") +
        "</div>" +
        '<a class="mag-spot-cta" href="' + esc(href) + '">Read Full Review →</a></div>';
      bindImageFallbacks(spot);
    }

    fillRail("magBestRail", BEST.map(function (b) {
      var n = (shelf.games || []).filter(function (g) {
        return shelf.systems[g.s] && shelf.systems[g.s].n === b.sys;
      }).length;
      return card({ href: b.href, title: b.name, meta: n + " games on the shelf", img: b.img, cls: "console" });
    }).join(""));

    fillRail("magReviewRail", latest.filter(function (r) { return !featured || r.n !== featured.n; }).slice(0, 12).map(function (r) {
      var primary = reviewImage(r, reviewsByN);
      var fallback = shelfFallback(r, games);
      return card({
        href: r.h || "/reviews.html",
        title: r.t,
        meta: (r.sys || "") + " · No. " + r.n,
        img: primary || fallback,
        fallback: primary && fallback && fallback !== primary ? fallback : "",
        score: r.sc != null ? r.sc + "/5" : ""
      });
    }).join(""));
    bindImageFallbacks($("magReviewRail"));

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
        var full = fullCover(g);
        return '<a href="/game/' + esc(g.k) + '.html"><img src="' + esc(cover(g)) + '" alt="" loading="lazy" decoding="async" width="240" height="320"' +
          (full ? ' data-fallback="' + esc(full) + '"' : "") + "><span>" +
          esc(g.d || g.t) + "</span></a>";
      }).join("");
      bindImageFallbacks(grid);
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
