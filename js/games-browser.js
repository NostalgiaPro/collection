/* Premier games collection browser: filters, sort, view toggle, detail modal. */
(function () {
  "use strict";
  var grid = document.getElementById("gameGrid");
  if (!grid) return;

  var SYS_SHORT = {};
  var items = [];
  var imageIndex = {};
  var reviewsByN = {};
  var q = "";
  var sys = "all";
  var cond = "all";
  var decade = "all";
  var reviewed = "all";
  var sort = "az";
  var view = "grid";
  var active = null;
  var lastFocus = null;

  var find = document.getElementById("find");
  var countEl = document.getElementById("shownCount");
  var empty = document.getElementById("empty");
  var modal = document.getElementById("itemModal");
  var modalPhoto = document.getElementById("modalPhoto");
  var modalTitle = document.getElementById("modalTitle");
  var modalMeta = document.getElementById("modalMeta");
  var modalActions = document.getElementById("modalActions");
  var sideToggle = document.getElementById("sideToggle");
  var copyBtn = document.getElementById("copyLink");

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
    var src = side === "back" && back ? back : photoOf(g);
    modalPhoto.src = src;
    modalPhoto.alt = g.t + (side === "back" ? ", back" : "");
    if (sideToggle) {
      sideToggle.hidden = !back;
      sideToggle.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-side") === side ? "true" : "false");
      });
    }
  }

  function openItem(slug, push) {
    var g = itemBySlug(slug);
    if (!g || !modal) return;
    active = g;
    lastFocus = document.activeElement;
    modalTitle.textContent = g.t;
    modalMeta.innerHTML =
      '<div class="np-meta"><span class="np-plat">' + esc(g.sys) + "</span>" +
      '<span class="np-cond ' + g.cls + '">' + condLabel(g.cls) + "</span>" +
      (g.y ? '<span class="np-badge">' + g.y + "</span>" : "") +
      "</div>";
    var actions = [];
    if (g.p) actions.push('<a href="/game/' + esc(g.k) + '.html">Open game page</a>');
    var rh = reviewHref(g);
    if (rh) actions.push('<a href="' + rh + '">Read RC\'s review</a>');
    modalActions.innerHTML = actions.join("");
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

  function closeItem() {
    if (!modal) return;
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
    var html = '<button type="button" data-sys="all" aria-pressed="true">All</button>';
    systems.forEach(function (s) {
      html += '<button type="button" data-sys="' + esc(s.n) + '" aria-pressed="false">' + esc(s.n) + "</button>";
    });
    root.innerHTML = html;
  }

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/image-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
  ]).then(function (pack) {
    var data = pack[0];
    (pack[1] || []).forEach(function (p) { imageIndex[p] = 1; });
    (pack[2] || []).forEach(function (r) { reviewsByN[r.n] = r; });
    fillSystems(data.systems || []);
    items = (data.games || []).map(function (g) {
      var sysName = (data.systems[g.s] && data.systems[g.s].n) || "";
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
        p: g.p
      };
    });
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
  document.addEventListener("keydown", function (e) {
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
