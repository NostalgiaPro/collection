/* Homepage showroom: hardware stage, rankings, review desk, theater, arcade. */
(function () {
  "use strict";
  var P = window.NPPremier;
  if (!P) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function gameWord(n) { return n === 1 ? "1 game" : n + " games"; }
  function photoOf(g) {
    var src = g.i ? "/" + String(g.i).replace(/^\//, "") : "/images/" + g.k + ".webp";
    if (src.indexOf("/placeholders/") !== -1) src = "/images/" + g.k + ".webp";
    return src;
  }

  function bindHomeSearch() {
    var form = document.getElementById("prHomeSearch");
    var input = document.getElementById("npHeroSearch");
    if (!form || !input) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (q) input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  var shelfData = null;
  var counts = {};
  var gamesByShelf = {};

  function paintFilm() {
    var film = document.getElementById("prFilm");
    if (!film) return;
    film.innerHTML = P.CONSOLES.map(function (hw, i) {
      return '<button type="button" data-slug="' + esc(hw.slug) + '" aria-current="' + (i === 0 ? "true" : "false") + '">' +
        '<img src="' + esc(hw.photo) + '" alt="" width="148" height="78" loading="lazy" decoding="async">' +
        "<span>" + esc(hw.short) + "</span></button>";
    }).join("");
    film.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-slug]");
      if (!btn) return;
      film.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-current", b === btn ? "true" : "false");
      });
      paintStage(btn.getAttribute("data-slug"));
    });
  }

  function paintStage(slug) {
    var main = document.getElementById("prStageMain");
    var hw = P.CONSOLES.filter(function (c) { return c.slug === slug; })[0] || P.CONSOLES[0];
    if (!main || !hw) return;
    var n = counts[hw.shelf] || 0;
    var games = gamesByShelf[hw.shelf] || [];
    var cib = games.filter(function (g) { return P.condCls(g.c) === "cib"; }).length;
    var pct = n ? Math.round(cib / n * 100) : 0;
    var tier = hw.tier ? '<span class="sz-tier ' + hw.tier.toLowerCase() + '">TIER ' + hw.tier + "</span>" : "";
    var mini = games.slice(0, 6).map(function (g) {
      return '<a href="/game/' + esc(g.k) + '.html"><img src="' + esc(photoOf(g)) + '" alt="' + esc(g.d || g.t) + '" width="80" height="106" loading="lazy" decoding="async"></a>';
    }).join("");
    main.innerHTML =
      '<div class="sz-stage-photo"><img src="' + esc(hw.photo) + '" alt="' + esc(hw.name) + ', photographed hardware" width="640" height="800" decoding="async"></div>' +
      '<div class="sz-stage-copy">' +
        '<p class="sz-kicker">' + esc(hw.maker) + " · " + (hw.year || "Owned") + "</p>" +
        "<h3>" + esc(hw.name) + "</h3>" +
        "<div>" + tier + "</div>" +
        "<p class=\"sz-lead\">" + gameWord(n) + " owned · " + cib + " complete</p>" +
        '<div class="sz-meter" aria-label="' + pct + ' percent complete"><i style="width:' + pct + '%"></i></div>' +
        '<p class="sz-kicker">' + pct + "% CIB</p>" +
        '<p style="margin:14px 0"><a class="sz-btn" href="/consoles.html#item=' + encodeURIComponent(hw.slug) + '">Open system view</a></p>' +
        '<div class="sz-mini">' + mini + "</div>" +
      "</div>";
  }

  function paintTiers() {
    var board = document.getElementById("prTierBoard");
    if (!board) return;
    board.innerHTML = ["S", "A", "B", "C"].map(function (tier) {
      var photos = (P.TIER_LIST[tier] || []).map(function (name) {
        var hw = P.consoleByShort(name);
        if (!hw) return "";
        return '<a href="/consoles.html#item=' + encodeURIComponent(hw.slug) + '">' +
          '<img src="' + esc(hw.photo) + '" alt="' + esc(hw.name || name) + '" width="78" height="78" loading="lazy" decoding="async">' +
          "<span>" + esc(name) + "</span></a>";
      }).join("");
      return '<section class="sz-tier-block ' + tier.toLowerCase() + '"><header>TIER ' + tier + "</header><div class=\"sz-tier-photos\">" + photos + "</div></section>";
    }).join("");
  }

  function paintN64() {
    var list = document.getElementById("prN64List");
    if (!list) return;
    list.innerHTML = P.N64_TOP.map(function (g) {
      return '<a href="/game/' + esc(g.slug) + '.html"><b>' + String(g.rank).padStart(2, "0") + "</b>" +
        '<img src="' + esc(g.photo) + '" alt="' + esc(g.title) + '" width="54" height="72" loading="lazy" decoding="async">' +
        "<span>" + esc(g.title) + "</span></a>";
    }).join("");
  }

  function quoteFor(n, blurbs) {
    var hit = null;
    Object.keys(blurbs || {}).forEach(function (k) {
      if (blurbs[k] && blurbs[k].n === n) hit = blurbs[k];
    });
    var text = hit && hit.blurb ? String(hit.blurb).replace(/\s+/g, " ") : "";
    if (text.length > 160) text = text.slice(0, 157) + "...";
    return text;
  }

  function paintSpread(reviews, blurbs) {
    var lead = reviews.filter(function (r) { return r.n !== 74; })[0];
    var side = reviews.filter(function (r) { return r.n !== 74 && (!lead || r.n !== lead.n); }).slice(0, 5);
    var leadEl = document.getElementById("prSpreadLead");
    var sideEl = document.getElementById("prSpreadSide");
    if (leadEl && lead) {
      leadEl.href = lead.href;
      leadEl.innerHTML = '<img src="' + esc(lead.image) + '" alt="' + esc(lead.title) + '" width="480" height="640" decoding="async">' +
        '<div class="sz-seal">' + lead.score + "<small>/ 5</small></div>" +
        "<div><p class=\"sz-kicker\">NO. " + String(lead.n).padStart(3, "0") + "</p><h3>" + esc(lead.title) + "</h3>" +
        "<p>" + esc(quoteFor(lead.n, blurbs) || ((lead.systems || []).join(", "))) + "</p></div>";
    }
    if (sideEl) {
      sideEl.innerHTML = side.map(function (r) {
        return '<a href="' + esc(r.href) + '"><img src="' + esc(r.image) + '" alt="' + esc(r.title) + '" width="72" height="96" loading="lazy" decoding="async">' +
          "<div><b>" + esc(r.title) + "</b><div>NO. " + String(r.n).padStart(3, "0") + "</div></div>" +
          '<span class="sz-seal">' + r.score + "</span></a>";
      }).join("");
    }
  }

  function bindTheater() {
    var stage = document.getElementById("prStage");
    var list = document.getElementById("prPlaylist");
    if (!stage || !list) return;
    var current = P.VIDEOS[0];
    function showPoster(video) {
      current = video;
      stage.innerHTML = '<img src="' + esc(video.poster) + '" alt="' + esc(video.title) + '" width="960" height="540" decoding="async">' +
        '<button type="button" class="pr-play" aria-label="Play ' + esc(video.title) + '"><span>Play</span></button>';
      list.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-current", b.getAttribute("data-id") === video.id ? "true" : "false");
      });
    }
    function play(video) {
      current = video;
      stage.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(video.id) + '?autoplay=1" title="' + esc(video.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
    }
    list.innerHTML = P.VIDEOS.map(function (v) {
      return '<button type="button" data-id="' + esc(v.id) + '"><img src="' + esc(v.poster) + '" alt="" width="96" height="60" loading="lazy" decoding="async"><span>' + esc(v.title) + "</span></button>";
    }).join("");
    list.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-id]");
      if (!btn) return;
      var video = P.VIDEOS.filter(function (v) { return v.id === btn.getAttribute("data-id"); })[0];
      if (video) showPoster(video);
    });
    stage.addEventListener("click", function (e) {
      if (e.target.closest(".pr-play")) play(current);
    });
    showPoster(current);
  }

  function paintArcade(idx) {
    var strip = document.getElementById("prArcadeStrip");
    if (!strip) return;
    var rows = ((idx && idx.arcade) || []).slice(0, 6);
    strip.innerHTML = rows.map(function (g) {
      var img = g.i ? "/" + String(g.i).replace(/^\//, "") : "";
      return '<a href="' + esc(g.h) + '"><img src="' + esc(img) + '" alt="' + esc(g.t) + ' cabinet" width="180" height="240" loading="lazy" decoding="async"><span>' + esc(g.t) + "</span></a>";
    }).join("");
  }

  bindHomeSearch();
  paintFilm();
  paintTiers();
  paintN64();
  bindTheater();

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/reviews-index.json").then(function (r) { return r.json(); }),
    fetch("/data/review-blurbs.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
  ]).then(function (pack) {
    shelfData = pack[0];
    (shelfData.systems || []).forEach(function (s) {
      counts[s.n] = 0;
      gamesByShelf[s.n] = [];
    });
    (shelfData.games || []).forEach(function (g) {
      var name = shelfData.systems[g.s] && shelfData.systems[g.s].n;
      if (!name) return;
      counts[name] += 1;
      gamesByShelf[name].push(g);
    });
    paintStage(P.CONSOLES[0].slug);
    paintSpread(pack[1] || [], (pack[2] && pack[2].games) || {});
    paintArcade(pack[3]);
  }).catch(function () {
    paintStage(P.CONSOLES[0].slug);
  });
})();
