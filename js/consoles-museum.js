/* Owned hardware museum. Counts come from data/shelf-games.json. */
(function () {
  "use strict";
  var FALLBACK_GAMES = 870;
  var COLORS = {
    "NES": "#d3d0c8", "Famicom": "#d1553f", "SNES": "#8f6fd6", "Nintendo 64": "#3fa65b",
    "GameCube": "#6f68c9", "Game Boy Color": "#3fb8b0", "Nintendo DS": "#5aa2e0",
    "Nintendo 3DS": "#e0466f", "Wii": "#7fd4f5", "Nintendo Switch": "#f0413f",
    "Nintendo Switch 2": "#ff3c5f", "PlayStation 1": "#a9b0c4", "PlayStation 2": "#3b6fd4",
    "PlayStation 3": "#c9a94a", "PlayStation 4": "#2b8ce0", "Xbox": "#8ec63f",
    "Xbox 360": "#5fbf3a", "Xbox One": "#3aa832", "Xbox Series X/S": "#2ed15a",
    "Sega Genesis": "#e04a3c", "Sega Dreamcast": "#f2793f", "Sega Saturn": "#4a63c9",
    "Atari 7800+": "#e07a35", "PC": "#9aa3b5"
  };
  /* Owned hardware only. Game Boy, PSP, Master System, Intellivision,
     Game & Watch and Arcade1Up stay off this list.
     Photos are RC's real /images/*-console.webp shots. Stock thumbs stay unused. */
  var OWNED = [
    { name: "Nintendo Entertainment System", shelf: "NES", photo: "/images/nintendo-entertainment-system-console.webp", gen: "8-bit", year: 1985, slug: "nes", best: "/best/nes-games.html", tier: "A" },
    { name: "AV Famicom", shelf: "Famicom", photo: "/images/famicom-console.webp", gen: "8-bit", year: 1983, slug: "famicom", tier: "A" },
    { name: "Super Nintendo", shelf: "SNES", photo: "/images/super-nintendo-console.webp", gen: "16-bit", year: 1991, slug: "snes", best: "/best/snes-games.html", tier: "S" },
    { name: "Nintendo 64", shelf: "Nintendo 64", photo: "/images/nintendo-64-console.webp", gen: "32-64", year: 1996, slug: "nintendo-64", best: "/best/n64-games.html", tier: "B" },
    { name: "Nintendo GameCube", shelf: "GameCube", photo: "/images/nintendo-gamecube-console.webp", gen: "6th", year: 2001, slug: "gamecube", best: "/best/gamecube-games.html", tier: "B" },
    { name: "Game Boy Color", shelf: "Game Boy Color", photo: "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp", gen: "handheld", year: 1998, slug: "game-boy-color", tier: "A" },
    { name: "Nintendo DS", shelf: "Nintendo DS", photo: "/images/nintendo-ds-console.webp", gen: "handheld", year: 2004, slug: "nintendo-ds", tier: "B" },
    { name: "Nintendo 3DS", shelf: "Nintendo 3DS", photo: "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp", gen: "handheld", year: 2011, slug: "nintendo-3ds", tier: "A" },
    { name: "Nintendo Wii", shelf: "Wii", photo: "/images/nintendo-wii-console.webp", gen: "7th", year: 2006, slug: "wii", tier: "B" },
    { name: "Nintendo Switch", shelf: "Nintendo Switch", photo: "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp", gen: "modern", year: 2017, slug: "nintendo-switch", tier: "A" },
    { name: "Nintendo Switch 2", shelf: "Nintendo Switch 2", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp", gen: "modern", year: 2025, slug: "nintendo-switch-2", tier: "A" },
    { name: "Sony PlayStation", shelf: "PlayStation 1", photo: "/images/sony-playstation-console.webp", gen: "32-64", year: 1995, slug: "playstation-1", best: "/best/ps1-games.html", tier: "A" },
    { name: "PlayStation 2", shelf: "PlayStation 2", photo: "/images/playstation-2-console.webp", gen: "6th", year: 2000, slug: "playstation-2", tier: "S" },
    { name: "PlayStation 3", shelf: "PlayStation 3", photo: "/images/playstation-3-console.webp", gen: "7th", year: 2006, slug: "playstation-3", tier: "A" },
    { name: "PlayStation 4", shelf: "PlayStation 4", photo: "/images/playstation-4-console.webp", gen: "modern", year: 2013, slug: "playstation-4", tier: "C" },
    { name: "Xbox", shelf: "Xbox", photo: "/images/xbox-console.webp", gen: "6th", year: 2001, slug: "xbox", best: "/best/original-xbox-games.html", tier: "A" },
    { name: "Xbox 360", shelf: "Xbox 360", photo: "/images/xbox-360-console.webp", gen: "7th", year: 2005, slug: "xbox-360", best: "/best/xbox-360-games.html", tier: "S" },
    { name: "Xbox One X", shelf: "Xbox One", photo: "/images/xbox-one-x-console.webp", gen: "modern", year: 2013, slug: "xbox-one", note: "Xbox One X hardware", tier: "A", tierLabel: "A · One X" },
    { name: "Xbox Series X|S", shelf: "Xbox Series X/S", photo: "/images/xbox-series-x-console.webp", gen: "modern", year: 2020, slug: "xbox-series-x-s", note: "Series X is A tier. Series S is B tier.", tier: "A", tierLabel: "X: A · S: B" },
    { name: "Sega Genesis", shelf: "Sega Genesis", photo: "/images/sega-genesis-console.webp", gen: "16-bit", year: 1989, slug: "sega-genesis", best: "/best/sega-genesis-games.html", tier: "A" },
    { name: "Sega Dreamcast", shelf: "Sega Dreamcast", photo: "/images/sega-dreamcast-console.webp", gen: "6th", year: 1999, slug: "sega-dreamcast", tier: "S" },
    { name: "Sega Saturn", shelf: "Sega Saturn", photo: "/images/sega-saturn-console.webp", gen: "32-64", year: 1995, slug: "sega-saturn", tier: "B" },
    { name: "Atari 7800+", shelf: "Atari 7800+", photo: "/images/atari-7800-console.webp", gen: "8-bit", year: 2024, slug: "atari-7800-", tier: "C" },
    { name: "PC", shelf: "PC", photo: "/images/battlefield-2-pc.webp", gen: "modern", year: 0, slug: "pc" }
  ];
  var TIER_RANK = { S: 0, A: 1, B: 2, C: 3 };
  var TINT = { cib: "#3fbf6a", part: "#c9c34a", loose: "#6b7185" };
  var GEN_LABEL = { "8-bit": "8-Bit", "16-bit": "16-Bit", "32-64": "32/64-Bit", "6th": "6th Gen", "7th": "7th Gen", modern: "Modern", handheld: "Handhelds" };

  var grid = document.getElementById("grid");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var cards = [];
  var reviews = [];
  var gen = "all";
  var tier = "all";
  var sort = "az";
  var view = "grid";
  var pageView = "gallery";
  var query = "";
  var active = null;
  var lastFocus = null;
  var modal = document.getElementById("itemModal");

  function gameWord(n) {
    return n + " game" + (n === 1 ? "" : "s");
  }

  function condCls(c) {
    c = String(c || "unknown").toLowerCase();
    if (c === "cib" || c === "cib+" || c === "sealed") return "cib";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "part";
    return "loose";
  }

  function apply() {
    var rows = cards.slice();
    if (sort === "games") rows.sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); });
    if (sort === "tier") rows.sort(function (a, b) {
      var ta = a.tier ? TIER_RANK[a.tier] : 9;
      var tb = b.tier ? TIER_RANK[b.tier] : 9;
      return ta - tb || b.n - a.n;
    });
    if (sort === "year") rows.sort(function (a, b) { return (a.year || 9999) - (b.year || 9999) || a.name.localeCompare(b.name); });
    if (sort === "az" || sort === "system") rows.sort(function (a, b) { return a.name.localeCompare(b.name); });
    grid.classList.toggle("is-list", view === "list");
    var shown = 0;
    var q = query.toLowerCase();
    rows.forEach(function (card) {
      var on = gen === "all" || card.gen === gen;
      if (on && tier !== "all") on = card.tier === tier;
      if (on && q) on = (card.name + " " + card.shelf).toLowerCase().indexOf(q) > -1;
      card.el.hidden = !on;
      if (on) shown++;
      grid.appendChild(card.el);
    });
    if (empty) empty.hidden = shown > 0;
    if (countEl) countEl.textContent = shown + " console" + (shown === 1 ? "" : "s");
  }

  function render(data) {
    var byShelf = {};
    data.systems.forEach(function (s) { byShelf[s.n] = { name: s.n, color: s.c, games: [] }; });
    data.games.forEach(function (g) {
      var sys = data.systems[g.s];
      if (!sys) return;
      byShelf[sys.n].games.push({
        cls: condCls(g.c),
        t: g.d || g.t,
        k: g.k,
        i: g.i
      });
    });
    cards = OWNED.map(function (hw) {
      var s = byShelf[hw.shelf] || { games: [], color: COLORS[hw.shelf] || "#7b8294" };
      var n = s.games.length;
      var cib = s.games.filter(function (g) { return g.cls === "cib"; }).length;
      var loose = s.games.filter(function (g) { return g.cls === "loose"; }).length;
      var color = s.color || COLORS[hw.shelf] || "#7b8294";
      var href = "/console/" + hw.slug + ".html";
      var seg = n ? ["cib", "part", "loose"].map(function (k) {
        var c = s.games.filter(function (g) { return g.cls === k; }).length;
        return c ? '<i style="width:' + (c / n * 100) + '%;background:' + TINT[k] + '"></i>' : "";
      }).join("") : "";
      var shot = hw.photo
        ? '<img class="np-focus-' + hw.slug + '" src="' + hw.photo + '" alt="' + hw.name + '" width="753" height="1000" loading="lazy" decoding="async">'
        : '<div class="np-hw-missing" aria-hidden="true">' + hw.name + "</div>";
      var tier = hw.tier
        ? '<span class="np-tier ' + hw.tier.toLowerCase() + '">' + (hw.tierLabel || ("Tier " + hw.tier)) + "</span>"
        : "";
      var best = hw.best ? '<a href="' + hw.best + '">Best list</a>' : "";
      var el = document.createElement("article");
      el.className = "np-card console np-focus-" + hw.slug;
      el.style.setProperty("--c", color);
      el.dataset.slug = hw.slug;
      el.innerHTML =
        '<button type="button" class="np-inspect" data-slug="' + hw.slug + '" aria-haspopup="dialog">' + shot + "</button>" +
        '<div class="np-card-body">' +
          '<div class="np-meta">' + tier + '<span class="np-plat">' + (GEN_LABEL[hw.gen] || hw.gen) + "</span></div>" +
          '<h2 class="np-title">' + hw.name + "</h2>" +
          (hw.note ? '<p>' + hw.note + "</p>" : "") +
          '<div class="np-bar">' + seg + "</div>" +
          '<div class="np-nums">' +
            "<div><b>" + n + "</b><span>" + (n === 1 ? "game" : "games") + "</span></div>" +
            "<div><b>" + cib + "</b><span>complete</span></div>" +
            "<div><b>" + loose + "</b><span>loose</span></div>" +
          "</div>" +
          '<div class="np-console-actions"><button type="button" class="np-inspect" data-slug="' + hw.slug + '">Inspect</button><a href="' + href + '">Console hub</a>' + best + "</div>" +
        "</div>";
      return {
        el: el, name: hw.name, shelf: hw.shelf, gen: hw.gen, year: hw.year, n: n,
        cib: cib, loose: loose, tier: hw.tier || "", photo: hw.photo, href: href,
        slug: hw.slug, best: hw.best || "", note: hw.note || "",
        games: s.games.slice(), part: s.games.filter(function (g) { return g.cls === "part"; }).length
      };
    });
    grid.innerHTML = "";
    cards.forEach(function (c) { grid.appendChild(c.el); });
    apply();
  }

  var pills = document.getElementById("genChips");
  if (pills) {
    pills.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      gen = b.getAttribute("data-gen");
      pills.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      apply();
    });
  }
  var tierPills = document.getElementById("tierChips");
  if (tierPills) {
    tierPills.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      tier = b.getAttribute("data-tier") || "all";
      tierPills.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      apply();
    });
  }
  var sortEl = document.getElementById("sortConsoles");
  if (sortEl) {
    sort = sortEl.value || "az";
    sortEl.addEventListener("change", function () { sort = sortEl.value; apply(); });
  }
  var findEl = document.getElementById("findConsole");
  if (findEl) findEl.addEventListener("input", function () { query = findEl.value.trim(); apply(); });
  var viewRoot = document.getElementById("consoleViewToggle");
  if (viewRoot) {
    viewRoot.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      view = b.getAttribute("data-view");
      viewRoot.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      apply();
    });
  }

  function cardBySlug(slug) {
    for (var i = 0; i < cards.length; i++) if (cards[i].slug === slug) return cards[i];
    return null;
  }
  function photoOf(g) {
    var src = g.i ? "/" + String(g.i).replace(/^\//, "") : "/images/" + g.k + ".webp";
    if (src.indexOf("/placeholders/") !== -1) src = "/images/" + g.k + ".webp";
    return src;
  }
  function openItem(slug, push) {
    var card = cardBySlug(slug);
    if (!card || !modal) return;
    active = card;
    lastFocus = document.activeElement;
    document.getElementById("modalTitle").textContent = card.name;
    document.getElementById("modalPhoto").src = card.photo;
    document.getElementById("modalPhoto").alt = card.name;
    document.getElementById("modalPhoto").hidden = false;
    document.getElementById("modalMeta").innerHTML =
      '<div class="np-meta"><span class="np-plat">' + (GEN_LABEL[card.gen] || card.gen) + "</span>" +
      (card.year ? '<span class="np-badge">' + card.year + "</span>" : "") +
      '<span class="np-badge">' + gameWord(card.n) + "</span>" +
      (card.tier ? '<span class="np-tier ' + card.tier.toLowerCase() + '">Tier ' + card.tier + "</span>" : "") +
      "</div>" +
      (card.note ? "<p>" + card.note + "</p>" : "");
    var rank = document.getElementById("modalRank");
    if (rank) {
      rank.innerHTML = '<p class="np-barlabel">Owned copies</p><div class="np-meta">' +
        '<span class="np-cond cib">' + card.cib + " complete</span>" +
        '<span class="np-cond part">' + (card.part || 0) + " missing a piece</span>" +
        '<span class="np-cond loose">' + card.loose + " loose</span></div>";
    }
    var pieces = document.getElementById("modalPieces");
    if (pieces) {
      var sysReviews = reviews.filter(function (r) {
        return (r.systems || []).indexOf(card.shelf) > -1 || (r.systems || []).indexOf(card.name) > -1;
      });
      pieces.innerHTML = sysReviews.length
        ? '<p class="np-barlabel">Reviews for this system</p><div class="np-spot-strip">' +
          sysReviews.map(function (r) {
            return '<a href="' + r.href + '"><img src="' + r.image + '" alt="' + r.title + '" width="84" height="112" loading="lazy" decoding="async"><span>' + r.title + " · " + r.score + "/5</span></a>";
          }).join("") + "</div>"
        : '<p class="np-barlabel">Reviews for this system</p><p class="np-note">No posted reviews for this system yet.</p>';
    }
    var related = document.getElementById("modalRelated");
    if (related) {
      var rows = (card.games || []).slice(0, 8);
      related.innerHTML = rows.length
        ? '<p class="np-barlabel">Photographed games on this system</p><div class="np-spot-strip">' +
          rows.map(function (g) {
            return '<a href="/games.html?sys=' + encodeURIComponent(card.shelf) + "#item=" + encodeURIComponent(g.k) + '">' +
              '<img src="' + photoOf(g) + '" alt="' + g.t + '" width="84" height="112" loading="lazy" decoding="async">' +
              "<span>" + g.t + "</span></a>";
          }).join("") + "</div>"
        : "";
    }
    var hub = document.getElementById("openGamePage");
    if (hub) {
      hub.href = "/games.html?sys=" + encodeURIComponent(card.shelf);
      hub.textContent = "Browse this system";
    }
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = document.getElementById("modalClose");
    if (closeBtn) closeBtn.focus();
    if (push !== false) {
      var next = "#item=" + encodeURIComponent(card.slug);
      if (location.hash !== next) history.replaceState(null, "", next);
    }
  }
  function closeLightbox() {
    var lightbox = document.getElementById("photoLightbox");
    if (!lightbox) return;
    lightbox.hidden = true;
    lightbox.classList.remove("on");
  }
  function openLightbox() {
    var lightbox = document.getElementById("photoLightbox");
    var photo = document.getElementById("modalPhoto");
    var shot = document.getElementById("lightboxPhoto");
    if (!lightbox || !photo || !shot) return;
    shot.src = photo.src;
    shot.alt = photo.alt;
    shot.hidden = false;
    lightbox.hidden = false;
    lightbox.classList.add("on");
  }
  function closeItem() {
    if (!modal) return;
    closeLightbox();
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    active = null;
    if (location.hash.indexOf("#item=") === 0) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function hashOpen() {
    var m = location.hash.match(/^#item=([^&]+)/);
    if (m) openItem(decodeURIComponent(m[1]), false);
  }
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".np-inspect");
    if (!btn) return;
    e.preventDefault();
    openItem(btn.getAttribute("data-slug"));
  });
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeItem(); });
  var closeBtn = document.getElementById("modalClose");
  if (closeBtn) closeBtn.addEventListener("click", closeItem);
  var copyBtn = document.getElementById("copyLink");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    if (!active) return;
    var url = location.origin + location.pathname + "#item=" + encodeURIComponent(active.slug);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
    copyBtn.textContent = "Link copied";
    setTimeout(function () { copyBtn.textContent = "Copy Link"; }, 1400);
  });
  var zoomBtn = document.getElementById("photoZoom");
  if (zoomBtn) zoomBtn.addEventListener("click", openLightbox);
  var lightbox = document.getElementById("photoLightbox");
  if (lightbox) lightbox.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    var box = document.getElementById("photoLightbox");
    if (box && !box.hidden && e.key === "Escape") { e.preventDefault(); closeLightbox(); return; }
    if (!modal || !modal.classList.contains("on")) return;
    if (e.key === "Escape") { e.preventDefault(); closeItem(); }
  });
  addEventListener("hashchange", hashOpen);

  function setPageView(next) {
    pageView = next === "tiers" ? "tiers" : "gallery";
    var gallery = document.getElementById("npConsoleGallery");
    var tiers = document.getElementById("npConsoleTiers");
    if (gallery) gallery.hidden = pageView !== "gallery";
    if (tiers) tiers.hidden = pageView !== "tiers";
    var toggle = document.getElementById("npConsolePageView");
    if (toggle) {
      toggle.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-pageview") === pageView ? "true" : "false");
      });
    }
  }

  var pageToggle = document.getElementById("npConsolePageView");
  if (pageToggle) {
    pageToggle.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      setPageView(b.getAttribute("data-pageview"));
    });
  }

  window.NPOpenConsole = function (slug) {
    setPageView("gallery");
    openItem(slug);
  };

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) {
      if (!r.ok) throw new Error("shelf-games.json " + r.status);
      return r.json();
    }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
  ]).then(function (pack) {
    reviews = pack[1] || [];
    render(pack[0]);
    setPageView(location.hash === "#tiers" ? "tiers" : "gallery");
    hashOpen();
  }).catch(function () {
    grid.innerHTML = '<p class="np-note">The console list needs JavaScript and <a href="/data/shelf-games.json">the shelf data</a>. The photographed shelf catalog is <b data-count="games">' + FALLBACK_GAMES + "</b> games.</p>";
  });
})();
