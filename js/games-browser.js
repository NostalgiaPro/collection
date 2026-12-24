/* Premier games collection browser: filters, sort, view toggle, collector dossier. */
(function () {
  "use strict";
  var grid = document.getElementById("gameGrid");
  if (!grid) return;

  var DISC = {
    "PlayStation 1": 1, "PlayStation 2": 1, "PlayStation 3": 1, "PlayStation 4": 1,
    "PSP": 1, "Xbox": 1, "Xbox 360": 1, "Xbox One": 1, "Xbox Series X/S": 1,
    "GameCube": 1, "Wii": 1, "Sega Dreamcast": 1, "Sega Saturn": 1, "PC": 1
  };

  var items = [];
  var imageIndex = {};
  var reviewsByN = {};
  var blurbsBySlug = {};
  var rankBySlug = {};
  var top3BySlug = {};
  var q = "";
  var sys = "all";
  var cond = "all";
  var decade = "all";
  var reviewed = "all";
  var sort = "az";
  var view = "grid";
  var active = null;
  var lastFocus = null;
  var photoSide = "front";

  var find = document.getElementById("find");
  var countEl = document.getElementById("shownCount");
  var empty = document.getElementById("empty");
  var modal = document.getElementById("itemModal");
  var modalPhoto = document.getElementById("modalPhoto");
  var modalTitle = document.getElementById("modalTitle");
  var modalMeta = document.getElementById("modalMeta");
  var modalRank = document.getElementById("modalRank");
  var modalPieces = document.getElementById("modalPieces");
  var modalReview = document.getElementById("modalReview");
  var modalRelated = document.getElementById("modalRelated");
  var openGamePage = document.getElementById("openGamePage");
  var sideToggle = document.getElementById("sideToggle");
  var copyBtn = document.getElementById("copyLink");
  var photoZoom = document.getElementById("photoZoom");
  var lightbox = document.getElementById("photoLightbox");
  var lightboxPhoto = document.getElementById("lightboxPhoto");

  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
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
    var candidates = [
      "images/" + g.k + "-back.webp",
      "images/" + g.k + "-back.jpg"
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (imageIndex[candidates[i]]) return "/" + candidates[i];
    }
    return "";
  }
  function reviewHref(g) {
    if (!g.rv) return "";
    var row = reviewsByN[g.rv];
    return (row && (row.href || row.h)) || ("/reviews.html#r-" + g.rv);
  }
  function mediaWord(sysName) {
    return DISC[sysName] ? "Disc" : "Cart";
  }
  function piecesOf(g) {
    var raw = String(g.c || "").toLowerCase();
    var media = mediaWord(g.sys);
    var box = false, manual = false, cart = false;
    if (raw === "cib" || raw === "cib+" || raw === "sealed") {
      box = manual = cart = true;
    } else if (raw === "missing manual") {
      box = cart = true;
    } else if (raw === "missing box") {
      manual = cart = true;
    } else if (raw === "missing game") {
      box = manual = true;
    } else if (raw === "manual only") {
      manual = true;
    } else if (raw === "owned") {
      cart = true;
    } else {
      cart = true;
    }
    return [
      { key: "Box", on: box },
      { key: "Manual", on: manual },
      { key: media, on: cart }
    ];
  }
  function excerptText(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    t = t.replace(/^[^(]+?\([^)]+\)\s*/, "");
    if (t.length > 220) t = t.slice(0, 217) + "...";
    return t;
  }

  function matches(g) {
    if (sys !== "all" && g.sys !== sys) return false;
    if (cond !== "all" && g.cls !== cond) return false;
    if (decade !== "all" && g.decade !== decade) return false;
    if (reviewed === "yes" && !g.rv) return false;
    if (reviewed === "no" && g.rv) return false;
    if (q && fold(g.t + " " + g.sys + " " + g.k).indexOf(q) === -1) return false;
    return true;
  }

  function sorted(rows) {
    rows = rows.slice();
    if (sort === "az") rows.sort(function (a, b) { return a.t.localeCompare(b.t) || a.sys.localeCompare(b.sys); });
    if (sort === "year") rows.sort(function (a, b) { return (b.y || 0) - (a.y || 0) || a.t.localeCompare(b.t); });
    if (sort === "system") rows.sort(function (a, b) { return a.sys.localeCompare(b.sys) || a.t.localeCompare(b.t); });
    return rows;
  }

  function cardHTML(g) {
    var href = g.p ? "/game/" + g.k + ".html" : "#item=" + encodeURIComponent(g.k);
    return (
      '<article class="np-card" data-slug="' + esc(g.k) + '">' +
        '<button type="button" class="np-inspect" data-slug="' + esc(g.k) + '" aria-haspopup="dialog">' +
          '<img src="' + esc(photoOf(g)) + '" alt="' + esc(g.t) + '" width="240" height="320" loading="lazy" decoding="async">' +
        "</button>" +
        '<div class="np-card-body">' +
          '<div class="np-meta"><span class="np-plat">' + esc(g.sys) + "</span>" +
          '<span class="np-cond ' + g.cls + '">' + condLabel(g.cls) + "</span>" +
          (g.y ? '<span class="np-badge">' + g.y + "</span>" : "") +
          (g.rv ? '<span class="np-score">Reviewed</span>' : "") +
          "</div>" +
          '<h2 class="np-title"><a href="' + href + '" style="color:inherit;text-decoration:none">' + esc(g.t) + "</a></h2>" +
          '<div class="np-card-actions"><button type="button" class="np-inspect" data-slug="' + esc(g.k) + '">Inspect</button></div>' +
        "</div>" +
      "</article>"
    );
  }

  function draw() {
    var rows = sorted(items.filter(matches));
    grid.classList.toggle("is-list", view === "list");
    grid.innerHTML = rows.map(cardHTML).join("");
    if (countEl) countEl.textContent = rows.length + " of " + items.length + " games";
    if (empty) empty.hidden = rows.length > 0;
  }

  function itemBySlug(slug) {
    for (var i = 0; i < items.length; i++) if (items[i].k === slug) return items[i];
    return null;
  }

  function setPhoto(g, side) {
    var back = backOf(g);
    photoSide = side === "back" && back ? "back" : "front";
    var src = photoSide === "back" ? back : photoOf(g);
    modalPhoto.src = src;
    modalPhoto.alt = g.t + (photoSide === "back" ? ", back" : "");
    if (sideToggle) {
      sideToggle.hidden = !back;
      sideToggle.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-side") === photoSide ? "true" : "false");
      });
    }
  }

  function relatedOf(g) {
    return items.filter(function (row) {
      return row.sys === g.sys && row.k !== g.k;
    }).slice(0, 4);
  }

  function fillDossier(g) {
    modalTitle.textContent = g.t;
    modalMeta.innerHTML =
      '<div class="np-meta"><span class="np-plat">' + esc(g.sys) + "</span>" +
      '<span class="np-cond ' + g.cls + '">' + condLabel(g.cls) + "</span>" +
      (g.y ? '<span class="np-badge">' + g.y + "</span>" : "") +
      (g.b ? '<span class="np-badge">Beaten</span>' : "") +
      "</div>";

    var rankBits = [];
    if (g.sc != null && g.sc !== "") rankBits.push('<span class="np-score">' + esc(String(g.sc)) + " / 5</span>");
    if (g.rk) rankBits.push('<span class="np-badge">' + esc(g.rk) + "</span>");
    var top = top3BySlug[g.k];
    if (top) rankBits.push('<span class="np-badge">Top 3 of ' + esc(String(top.year)) + " · #" + top.rank + "</span>");
    if (modalRank) {
      modalRank.innerHTML = rankBits.length
        ? '<p class="np-barlabel">RC rating and ranking</p><div class="np-meta">' + rankBits.join("") + "</div>"
        : "";
    }

    if (modalPieces) {
      modalPieces.innerHTML = '<p class="np-barlabel">Condition</p><div class="np-piece-list">' +
        piecesOf(g).map(function (p) {
          return '<span class="np-piece' + (p.on ? " is-on" : "") + '"><i></i>' + esc(p.key) + (p.on ? " present" : " missing") + "</span>";
        }).join("") + "</div>";
    }

    var rh = reviewHref(g);
    var blurb = blurbsBySlug[g.k];
    if (modalReview) {
      if (rh) {
        var score = (blurb && blurb.score != null) ? blurb.score : g.sc;
        var text = excerptText((blurb && blurb.blurb) || "");
        modalReview.hidden = false;
        modalReview.innerHTML =
          '<p class="np-barlabel">Review excerpt</p>' +
          (score != null ? '<p class="np-review-score">' + esc(String(score)) + " / 5</p>" : "") +
          (text ? "<p>" + esc(text) + "</p>" : "<p>RC reviewed this copy. Open the full review for the complete write-up.</p>") +
          '<a class="np-review-link" href="' + esc(rh) + '">Read the full review</a>';
      } else {
        modalReview.hidden = true;
        modalReview.innerHTML = "";
      }
    }

    if (modalRelated) {
      var related = relatedOf(g);
      modalRelated.innerHTML = related.length
        ? '<p class="np-barlabel">More from this system</p><div class="np-related-strip">' +
          related.map(function (row) {
            return '<button type="button" class="np-related-card" data-slug="' + esc(row.k) + '">' +
              '<img src="' + esc(photoOf(row)) + '" alt="' + esc(row.t) + '" width="96" height="128" loading="lazy" decoding="async">' +
              "<span>" + esc(row.t) + "</span></button>";
          }).join("") + "</div>"
        : "";
    }

    if (openGamePage) {
      if (g.p) {
        openGamePage.hidden = false;
        openGamePage.href = "/game/" + g.k + ".html";
        openGamePage.textContent = "Open game page";
      } else {
        openGamePage.hidden = true;
      }
    }
  }

  function openItem(slug, push) {
    var g = itemBySlug(slug);
    if (!g || !modal) return;
    active = g;
    lastFocus = document.activeElement;
    fillDossier(g);
    setPhoto(g, "front");
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = document.getElementById("modalClose");
    if (closeBtn) closeBtn.focus();
    if (push !== false) {
      var next = "#item=" + encodeURIComponent(g.k);
      if (location.hash !== next) history.replaceState(null, "", next);
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightbox.classList.remove("on");
    document.body.style.overflow = modal && modal.classList.contains("on") ? "hidden" : "";
  }
  function openLightbox() {
    if (!lightbox || !modalPhoto || !modalPhoto.src) return;
    lightboxPhoto.src = modalPhoto.src;
    lightboxPhoto.alt = modalPhoto.alt;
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

  function copyLink() {
    if (!active) return;
    var url = location.origin + location.pathname + "#item=" + encodeURIComponent(active.k);
    function done() {
      if (copyBtn) copyBtn.textContent = "Link copied";
      setTimeout(function () { if (copyBtn) copyBtn.textContent = "Copy Link"; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () { window.prompt("Copy this link", url); });
    } else {
      window.prompt("Copy this link", url);
    }
  }

  function bindPills(id, attr, set) {
    var root = document.getElementById(id);
    if (!root) return;
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      set(b.getAttribute(attr));
      root.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      draw();
    });
  }

  function hashOpen() {
    var m = location.hash.match(/^#item=([^&]+)/);
    if (m) openItem(decodeURIComponent(m[1]), false);
  }

  function fillSystems(systems) {
    var root = document.getElementById("sysChips");
    if (!root) return;
    var tally = {};
    items.forEach(function (g) { tally[g.sys] = (tally[g.sys] || 0) + 1; });
    var html = '<button type="button" data-sys="all" aria-pressed="true">All · ' + items.length + "</button>";
    systems.forEach(function (s) {
      html += '<button type="button" data-sys="' + esc(s.n) + '" aria-pressed="false">' + esc(s.n) + " · " + (tally[s.n] || 0) + "</button>";
    });
    root.innerHTML = html;
  }

  function applyQuery() {
    var params = new URLSearchParams(location.search);
    var wanted = params.get("system");
    var findQ = params.get("q");
    if (findQ && find) {
      find.value = findQ;
      q = fold(findQ);
    }
    if (!wanted) return;
    sys = wanted;
    var root = document.getElementById("sysChips");
    if (!root) return;
    root.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-sys") === wanted ? "true" : "false");
    });
  }

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/image-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    fetch("/data/review-blurbs.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    fetch("/data/timeline-top3.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (pack) {
    var data = pack[0];
    (pack[1] || []).forEach(function (p) { imageIndex[p] = 1; });
    (pack[2] || []).forEach(function (r) { reviewsByN[r.n] = r; });
    var searchGames = (pack[3] && pack[3].games) || [];
    searchGames.forEach(function (g) { rankBySlug[g.k] = g; });
    var blurbs = (pack[4] && pack[4].games) || {};
    Object.keys(blurbs).forEach(function (k) { blurbsBySlug[k] = blurbs[k]; });
    var years = (pack[5] && pack[5].years) || {};
    Object.keys(years).forEach(function (year) {
      (years[year] || []).forEach(function (row) {
        if (row && row.slug) top3BySlug[row.slug] = { year: year, rank: row.rank };
      });
    });
    items = (data.games || []).map(function (g) {
      var sysName = (data.systems[g.s] && data.systems[g.s].n) || "";
      var extra = rankBySlug[g.k] || {};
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
        b: g.b,
        sc: extra.sc,
        rk: extra.rk
      };
    });
    fillSystems(data.systems || []);
    applyQuery();
    draw();
    hashOpen();
  }).catch(function () {
    grid.innerHTML = '<p class="np-note">The collection browser needs JavaScript and <a href="/data/shelf-games.json">the shelf data</a>.</p>';
  });

  if (find) find.addEventListener("input", function () { q = fold(find.value); draw(); });
  bindPills("sysChips", "data-sys", function (v) { sys = v; });
  bindPills("condChips", "data-cond", function (v) { cond = v; });
  bindPills("decadeChips", "data-decade", function (v) { decade = v; });
  bindPills("reviewChips", "data-reviewed", function (v) { reviewed = v; });
  var sortEl = document.getElementById("sortGames");
  if (sortEl) sortEl.addEventListener("change", function () { sort = sortEl.value; draw(); });
  var viewRoot = document.getElementById("viewToggle");
  if (viewRoot) {
    viewRoot.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      view = b.getAttribute("data-view");
      viewRoot.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      draw();
    });
  }
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".np-inspect");
    if (!btn) return;
    e.preventDefault();
    openItem(btn.getAttribute("data-slug"));
  });
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeItem();
      var rel = e.target.closest(".np-related-card");
      if (rel) {
        e.preventDefault();
        openItem(rel.getAttribute("data-slug"));
      }
    });
  }
  var closeBtn = document.getElementById("modalClose");
  if (closeBtn) closeBtn.addEventListener("click", closeItem);
  if (copyBtn) copyBtn.addEventListener("click", copyLink);
  if (sideToggle) {
    sideToggle.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !active) return;
      setPhoto(active, b.getAttribute("data-side"));
    });
  }
  if (photoZoom) photoZoom.addEventListener("click", openLightbox);
  if (lightbox) lightbox.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    if (lightbox && !lightbox.hidden && e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }
    if (!modal || !modal.classList.contains("on")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeItem();
    }
    if (e.key === "Tab") {
      var focusable = modal.querySelectorAll("button, a[href]");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  addEventListener("hashchange", hashOpen);
})();
