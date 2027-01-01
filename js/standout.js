/* Standout collector features built from RC's real shelf photos and verified lists. */
(function () {
  "use strict";

  var TIERS = {
    S: [
      { name: "Dreamcast", slug: "sega-dreamcast", photo: "/images/sega-dreamcast-console.webp" },
      { name: "PlayStation 2", slug: "playstation-2", photo: "/images/playstation-2-console.webp" },
      { name: "SNES", slug: "snes", photo: "/images/super-nintendo-console.webp" },
      { name: "Xbox 360", slug: "xbox-360", photo: "/images/xbox-360-console.webp" }
    ],
    A: [
      { name: "NES", slug: "nes", photo: "/images/nintendo-entertainment-system-console.webp" },
      { name: "Original Xbox", slug: "xbox", photo: "/images/xbox-console.webp" },
      { name: "Nintendo Switch", slug: "nintendo-switch", photo: "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp" },
      { name: "Nintendo Switch 2", slug: "nintendo-switch-2", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp" },
      { name: "PlayStation 3", slug: "playstation-3", photo: "/images/playstation-3-console.webp" },
      { name: "PlayStation", slug: "playstation-1", photo: "/images/sony-playstation-console.webp" },
      { name: "Sega Genesis", slug: "sega-genesis", photo: "/images/sega-genesis-console.webp" },
      { name: "Game Boy Color", slug: "game-boy-color", photo: "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp" },
      { name: "Nintendo 3DS", slug: "nintendo-3ds", photo: "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp" },
      { name: "Xbox One X", slug: "xbox-one", photo: "/images/xbox-one-x-console.webp" },
      { name: "Xbox Series X", slug: "xbox-series-x-s", photo: "/images/xbox-series-x-console.webp" },
      { name: "AV Famicom", slug: "famicom", photo: "/images/famicom-console.webp" }
    ],
    B: [
      { name: "GameCube", slug: "gamecube", photo: "/images/nintendo-gamecube-console.webp" },
      { name: "Wii", slug: "wii", photo: "/images/nintendo-wii-console.webp" },
      { name: "Nintendo 64", slug: "nintendo-64", photo: "/images/nintendo-64-console.webp" },
      { name: "Sega Saturn", slug: "sega-saturn", photo: "/images/sega-saturn-console.webp" },
      { name: "Nintendo DS", slug: "nintendo-ds", photo: "/images/nintendo-ds-console.webp" },
      { name: "Xbox Series S", slug: "xbox-series-x-s", photo: "/images/xbox-series-s-console.webp" }
    ],
    C: [
      { name: "Xbox One", slug: "xbox-one", photo: "/images/xbox-one-x-console.webp" },
      { name: "PlayStation 4", slug: "playstation-4", photo: "/images/playstation-4-console.webp" },
      { name: "Atari 7800+", slug: "atari-7800-", photo: "/images/atari-7800-console.webp" }
    ]
  };

  var N64 = [
    { rank: 1, title: "Wave Race 64", slug: "wave-race-64-nintendo-64" },
    { rank: 2, title: "Perfect Dark", slug: "perfect-dark-nintendo-64" },
    { rank: 3, title: "1080° Snowboarding", slug: "1080-snowboarding-nintendo-64" },
    { rank: 4, title: "GoldenEye 007", slug: "goldeneye-007-nintendo-64" },
    { rank: 5, title: "Pilotwings 64", slug: "pilotwings-64-nintendo-64" },
    { rank: 6, title: "Killer Instinct Gold", slug: "killer-instinct-gold-nintendo-64" },
    { rank: 7, title: "Duke Nukem: Zero Hour", slug: "duke-nukem-zero-hour-nintendo-64" },
    { rank: 8, title: "Turok: Rage Wars", slug: "turok-rage-wars-nintendo-64" },
    { rank: 9, title: "Super Mario 64", slug: "super-mario-64-nintendo-64" },
    { rank: 10, title: "The Legend of Zelda: Majora's Mask", slug: "legend-of-zelda-majora-s-mask-collector-s-edition-nintendo-64" },
    { rank: 11, title: "The Legend of Zelda: Ocarina of Time", slug: "legend-of-zelda-ocarina-of-time-nintendo-64" }
  ];

  var VIDEOS = [
    { id: "JmTZEbmclXQ", title: "Review No. 74 Mario Kart 64 Gameplay (Brawler64 Pro)", photo: "/images/mario-kart-64-nintendo-64.webp" },
    { id: "lZILQFmj8fI", title: "Star Wars Galactic Racer Full Gameplay Xbox Series X", photo: "/images/star-wars-galactic-racer-xbox-series-x-s.webp" },
    { id: "TxPiCkHxG1o", title: "Super Mario World 2: Yoshi's Island (SNES)", photo: "/images/super-mario-world-2-yoshi-s-island-snes.webp" },
    { id: "IbdyxPghLAw", title: "Captain America and the Avengers (Sega Genesis)", photo: "/images/captain-america-and-the-avengers-sega-genesis.webp" },
    { id: "W9fntIp7X2g", title: "Bram Stoker's Dracula (Sega Genesis)", photo: "/images/bram-stoker-s-dracula-sega-genesis.webp" },
    { id: "Pb9_OfUizPY", title: "NBA Jam (SNES) Unboxing", photo: "/images/nba-jam-snes.webp" }
  ];

  var items = [];
  var imageIndex = {};
  var blurbs = {};
  var reviews = [];
  var current = null;
  var photoSide = "front";
  var pullSys = "all";
  var pullDecade = "all";
  var pullReviewed = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function condCls(c) {
    c = String(c || "unknown").toLowerCase();
    if (c === "cib" || c === "cib+" || c === "sealed") return "cib";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "part";
    return "loose";
  }
  function condLabel(cls) {
    if (cls === "cib") return "Complete";
    if (cls === "part") return "Missing Piece";
    return "Loose";
  }
  function decadeOf(y) {
    y = +y || 0;
    if (!y) return "unknown";
    return String(Math.floor(y / 10) * 10);
  }
  function photoOf(g) {
    var src = g.i ? "/" + String(g.i).replace(/^\//, "") : "/images/" + g.k + ".webp";
    if (src.indexOf("/placeholders/") !== -1) src = "/images/" + g.k + ".webp";
    return src;
  }
  function backOf(g) {
    var candidates = ["images/" + g.k + "-back.webp", "images/" + g.k + "-back.jpg"];
    for (var i = 0; i < candidates.length; i++) {
      if (imageIndex[candidates[i]]) return "/" + candidates[i];
    }
    return "";
  }
  function itemBySlug(slug) {
    for (var i = 0; i < items.length; i++) if (items[i].k === slug) return items[i];
    return null;
  }
  function excerpt(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (t.length > 180) t = t.slice(0, 177) + "...";
    return t;
  }

  function fillPullFilters(systems) {
    var sel = document.getElementById("npPullSys");
    if (!sel) return;
    var owned = {
      "NES": 1, "Famicom": 1, "SNES": 1, "Nintendo 64": 1, "GameCube": 1,
      "Game Boy Color": 1, "Nintendo DS": 1, "Nintendo 3DS": 1, "Wii": 1,
      "Nintendo Switch": 1, "Nintendo Switch 2": 1, "PlayStation 1": 1,
      "PlayStation 2": 1, "PlayStation 3": 1, "PlayStation 4": 1, "Xbox": 1,
      "Xbox 360": 1, "Xbox One": 1, "Xbox Series X/S": 1, "Sega Genesis": 1,
      "Sega Dreamcast": 1, "Sega Saturn": 1, "Atari 2600": 1, "Atari 7800+": 1, "PC": 1,
      "Game Boy": 1, "PSP": 1, "Sega Master System": 1, "Intellivision": 1,
      "Game & Watch": 1, "Arcade1Up": 1
    };
    sel.innerHTML = '<option value="all">All systems</option>' + systems.map(function (s) {
      if (!owned[s.n]) return "";
      return '<option value="' + esc(s.n) + '">' + esc(s.n) + "</option>";
    }).join("");
  }

  function pool() {
    return items.filter(function (g) {
      if (pullSys !== "all" && g.sys !== pullSys) return false;
      if (pullDecade !== "all" && g.decade !== pullDecade) return false;
      if (pullReviewed && !g.rv) return false;
      return true;
    });
  }

  function renderPull(g) {
    current = g;
    photoSide = "front";
    var card = document.getElementById("npPullCard");
    var copy = document.getElementById("npPullCopy");
    var flip = document.getElementById("npPullFlip");
    if (!card || !copy || !g) return;
    var back = backOf(g);
    card.innerHTML = '<img id="npPullPhoto" src="' + esc(photoOf(g)) + '" alt="' + esc(g.t) + ', photographed from the shelf" width="360" height="480">';
    if (flip) flip.hidden = !back;
    var blurb = blurbs[g.k];
    var score = blurb && blurb.score != null ? blurb.score : g.sc;
    copy.innerHTML =
      '<p class="np-kicker">Pulled from the shelf</p>' +
      "<h3>" + esc(g.t) + "</h3>" +
      '<div class="np-pull-meta">' +
        '<span class="np-chip">' + esc(g.sys) + "</span>" +
        '<span class="np-chip ' + g.cls + '">' + condLabel(g.cls) + "</span>" +
        (g.y ? '<span class="np-chip">' + esc(String(g.y)) + "</span>" : "") +
        (score != null ? '<span class="np-chip score">' + esc(String(score)) + " / 5</span>" : "") +
      "</div>" +
      (blurb ? "<p>" + esc(excerpt(blurb.blurb)) + "</p>" : "<p>A real photographed copy from the 880-game photographed shelf catalog.</p>") +
      '<div class="np-pull-actions">' +
        '<button type="button" class="hot" id="npPullDossier">Open Collector Dossier</button>' +
        '<button type="button" id="npPullAgain">Pull another game</button>' +
      "</div>";
    var dossierBtn = document.getElementById("npPullDossier");
    var againBtn = document.getElementById("npPullAgain");
    if (dossierBtn) dossierBtn.addEventListener("click", function () { openGame(g.k); });
    if (againBtn) againBtn.addEventListener("click", pullRandom);
  }

  function pullRandom() {
    var rows = pool();
    if (!rows.length) {
      var copy = document.getElementById("npPullCopy");
      if (copy) copy.innerHTML = "<p>No photographed games match those filters. Try another system or decade.</p>";
      return;
    }
    var next = rows[Math.floor(Math.random() * rows.length)];
    if (current && rows.length > 1) {
      var guard = 0;
      while (next.k === current.k && guard < 8) {
        next = rows[Math.floor(Math.random() * rows.length)];
        guard++;
      }
    }
    renderPull(next);
  }

  function bindTilt() {
    var stage = document.getElementById("npPullTilt");
    if (!stage) return;
    stage.addEventListener("mousemove", function (e) {
      var card = document.getElementById("npPullCard");
      if (!card) return;
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "rotateY(" + (x * 16) + "deg) rotateX(" + (-y * 12) + "deg)";
    });
    stage.addEventListener("mouseleave", function () {
      var card = document.getElementById("npPullCard");
      if (card) card.style.transform = "";
    });
  }

  function bindPull() {
    if (!document.getElementById("npPull")) return;
    var sys = document.getElementById("npPullSys");
    var decade = document.getElementById("npPullDecade");
    var reviewed = document.getElementById("npPullReviewed");
    var pullBtn = document.getElementById("npPullBtn");
    var flip = document.getElementById("npPullFlip");
    if (sys) sys.addEventListener("change", function () { pullSys = sys.value; });
    if (decade) decade.addEventListener("change", function () { pullDecade = decade.value; });
    if (reviewed) reviewed.addEventListener("click", function () {
      pullReviewed = !pullReviewed;
      reviewed.setAttribute("aria-pressed", pullReviewed ? "true" : "false");
    });
    if (pullBtn) pullBtn.addEventListener("click", pullRandom);
    if (flip) flip.addEventListener("click", function () {
      if (!current) return;
      var back = backOf(current);
      if (!back) return;
      photoSide = photoSide === "front" ? "back" : "front";
      var img = document.getElementById("npPullPhoto");
      if (img) {
        img.src = photoSide === "back" ? back : photoOf(current);
        img.alt = current.t + (photoSide === "back" ? ", back" : "");
      }
      flip.textContent = photoSide === "back" ? "Show front" : "Flip to back";
    });
    bindTilt();
    pullRandom();
  }

  function renderTiers() {
    var root = document.getElementById("npTierBoard");
    if (!root) return;
    root.innerHTML = ["S", "A", "B", "C"].map(function (tier) {
      return '<div class="np-tierrow ' + tier.toLowerCase() + '">' +
        '<div class="np-tierlabel">' + tier + "</div>" +
        '<div class="np-tiercards">' +
          TIERS[tier].map(function (c) {
            return '<button type="button" class="np-tiercard" data-console="' + esc(c.slug) + '">' +
              '<img src="' + esc(c.photo) + '" alt="' + esc(c.name) + ', photographed hardware" width="216" height="156" loading="lazy" decoding="async">' +
              "<span>" + esc(c.name) + "</span></button>";
          }).join("") +
        "</div></div>";
    }).join("");
    root.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-console]");
      if (!btn) return;
      openConsole(btn.getAttribute("data-console"));
    });
  }

  function renderN64() {
    var root = document.getElementById("npN64Rail");
    if (!root) return;
    root.innerHTML = N64.map(function (row) {
      var g = itemBySlug(row.slug);
      var src = g ? photoOf(g) : "/images/" + row.slug + ".webp";
      var num = (row.rank < 10 ? "0" : "") + row.rank;
      return '<button type="button" class="np-n64card" data-game="' + esc(row.slug) + '">' +
        "<b>" + num + "</b>" +
        '<img src="' + esc(src) + '" alt="' + esc(row.title) + ', photographed copy" width="216" height="264" loading="lazy" decoding="async">' +
        "<span>" + esc(row.title) + "</span></button>";
    }).join("");
    root.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-game]");
      if (!btn) return;
      openGame(btn.getAttribute("data-game"));
    });
  }

  function renderTheater() {
    var screen = document.getElementById("npTheaterScreen");
    var list = document.getElementById("npTheaterList");
    if (!screen || !list) return;
    var active = VIDEOS[0];
    function paint(play) {
      if (play) {
        screen.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(active.id) + '?autoplay=1" title="' + esc(active.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      } else {
        screen.innerHTML =
          '<img class="np-theater-poster" src="https://i.ytimg.com/vi/' + esc(active.id) + '/hqdefault.jpg" alt="' + esc(active.title) + '" width="720" height="405" onerror="this.onerror=null;this.src=\'' + esc(active.photo) + '\'">' +
          '<button type="button" class="np-theater-play hot" id="npTheaterPlay">Play video</button>';
        var playBtn = document.getElementById("npTheaterPlay");
        if (playBtn) playBtn.addEventListener("click", function () { paint(true); });
      }
      list.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-id") === active.id ? "true" : "false");
      });
    }
    list.innerHTML = VIDEOS.map(function (v) {
      return '<button type="button" data-id="' + esc(v.id) + '" aria-pressed="false">' +
        '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="" width="64" height="52" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + esc(v.photo) + '\'">' +
        "<span>" + esc(v.title) + "</span></button>";
    }).join("");
    list.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-id]");
      if (!btn) return;
      active = VIDEOS.filter(function (v) { return v.id === btn.getAttribute("data-id"); })[0] || VIDEOS[0];
      paint(false);
    });
    paint(false);
    if (location.hash === "#theater-74" || /[?&]v=JmTZEbmclXQ/.test(location.search)) {
      active = VIDEOS[0];
      paint(true);
      var theater = document.getElementById("npTheater");
      if (theater) theater.scrollIntoView();
    }
  }

  function openConsole(slug) {
    if (document.getElementById("grid") && window.NPOpenConsole) {
      window.NPOpenConsole(slug);
      return;
    }
    location.href = "/consoles.html#item=" + encodeURIComponent(slug);
  }

  function fillGameModal(g) {
    var modal = document.getElementById("npGameModal");
    if (!modal || !g) return;
    var blurb = blurbs[g.k];
    document.getElementById("npGameTitle").textContent = g.t;
    document.getElementById("npGamePhoto").src = photoOf(g);
    document.getElementById("npGamePhoto").alt = g.t;
    document.getElementById("npGamePhoto").hidden = false;
    document.getElementById("npGameMeta").innerHTML =
      '<div class="np-pull-meta">' +
        '<span class="np-chip">' + esc(g.sys) + "</span>" +
        '<span class="np-chip ' + g.cls + '">' + condLabel(g.cls) + "</span>" +
        (g.y ? '<span class="np-chip">' + esc(String(g.y)) + "</span>" : "") +
        (blurb && blurb.score != null ? '<span class="np-chip score">' + esc(String(blurb.score)) + " / 5</span>" : "") +
      "</div>";
    var review = document.getElementById("npGameReview");
    if (blurb) {
      review.hidden = false;
      review.innerHTML = "<p>" + esc(excerpt(blurb.blurb)) + '</p><p><a href="' + esc(blurb.href) + '">Read the full review</a></p>';
    } else {
      review.hidden = true;
      review.innerHTML = "";
    }
    var page = document.getElementById("npGamePage");
    if (page) {
      page.href = g.p ? "/game/" + g.k + ".html" : "/games.html#item=" + encodeURIComponent(g.k);
      page.textContent = g.p ? "Open game page" : "Open on the shelf";
    }
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeGameModal() {
    var modal = document.getElementById("npGameModal");
    if (!modal) return;
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openGame(slug) {
    var existing = document.getElementById("itemModal");
    if (existing && document.getElementById("gameGrid")) {
      location.hash = "#item=" + encodeURIComponent(slug);
      return;
    }
    var g = itemBySlug(slug);
    if (g && document.getElementById("npGameModal")) {
      fillGameModal(g);
      return;
    }
    location.href = "/games.html#item=" + encodeURIComponent(slug);
  }

  function bindGameModal() {
    var modal = document.getElementById("npGameModal");
    if (!modal) return;
    modal.addEventListener("click", function (e) { if (e.target === modal) closeGameModal(); });
    var closeBtn = document.getElementById("npGameClose");
    if (closeBtn) closeBtn.addEventListener("click", closeGameModal);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("on")) closeGameModal();
    });
  }

  function boot(pack) {
    var data = pack[0] || { systems: [], games: [] };
    (pack[1] || []).forEach(function (p) { imageIndex[p] = 1; });
    blurbs = ((pack[2] && pack[2].games) || {});
    reviews = pack[3] || [];
    var search = {};
    ((pack[4] && pack[4].games) || []).forEach(function (g) { search[g.k] = g; });
    items = (data.games || []).map(function (g) {
      var sysName = (data.systems[g.s] && data.systems[g.s].n) || "";
      var extra = search[g.k] || {};
      return {
        t: g.d || g.t,
        k: g.k,
        i: g.i,
        y: g.y || "",
        c: g.c,
        cls: condCls(g.c),
        sys: sysName,
        decade: decadeOf(g.y),
        rv: g.rv,
        p: g.p,
        sc: extra.sc
      };
    });
    fillPullFilters(data.systems || []);
    bindPull();
    renderTiers();
    renderN64();
    renderTheater();
    bindGameModal();
  }

  if (!document.getElementById("npPull") && !document.getElementById("npTierBoard") &&
      !document.getElementById("npN64Rail") && !document.getElementById("npTheater")) {
    return;
  }

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/image-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch("/data/review-blurbs.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(boot).catch(function () {});
})();
