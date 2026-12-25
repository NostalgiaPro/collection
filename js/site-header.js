/* Unified sticky header, live visual search, and Random Game.
   Root path is taken from this script's URL so nested pages work on
   GitHub Pages and on a local HTTP server. theme.js and eras.js stay
   synchronous and are not loaded from here. */
(function () {
  "use strict";

  var SCRIPT = document.currentScript;
  var STORE = "https://shop.thenostalgiapro.com/";
  var INDEX = null;
  var SHELF = null;
  var ROOT = detectRoot();
  var HIT = [];
  var HIT_AT = -1;
  var OWNED_SYS = {
    "NES": 1, "Famicom": 1, "SNES": 1, "Nintendo 64": 1, "GameCube": 1,
    "Game Boy Color": 1, "Nintendo DS": 1, "Nintendo 3DS": 1, "Wii": 1,
    "Nintendo Switch": 1, "Nintendo Switch 2": 1, "PlayStation 1": 1,
    "PlayStation 2": 1, "PlayStation 3": 1, "PlayStation 4": 1, "Xbox": 1,
    "Xbox 360": 1, "Xbox One": 1, "Xbox Series X/S": 1, "Xbox Series X|S": 1,
    "Sega Genesis": 1, "Sega Dreamcast": 1, "Sega Saturn": 1, "Atari 7800+": 1, "PC": 1
  };

  function detectRoot() {
    try {
      if (SCRIPT && SCRIPT.src) {
        var u = new URL(SCRIPT.src, location.href);
        return u.href.replace(/js\/site-header\.js(?:\?.*)?$/i, "");
      }
    } catch (e) {}
    var parts = location.pathname.split("/").filter(Boolean);
    if (parts.length && /\.[a-z0-9]+$/i.test(parts[parts.length - 1])) parts.pop();
    if (!parts.length) return "./";
    return new Array(parts.length + 1).join("../");
  }

  function href(path) {
    if (!path) return ROOT;
    if (/^https?:/i.test(path)) return path;
    return ROOT + String(path).replace(/^\//, "");
  }

  function fold(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function $(sel, el) {
    return (el || document).querySelector(sel);
  }

  function injectCSS() {
    if (!document.getElementById("npFlagshipCSS")) {
      var link = document.createElement("link");
      link.id = "npFlagshipCSS";
      link.rel = "stylesheet";
      link.href = href("css/flagship.css?v=260");
      document.head.appendChild(link);
    }
    if (!document.getElementById("npShelfCSS") && !document.querySelector('link[href*="css/shelf.css"]')) {
      var shelf = document.createElement("link");
      shelf.id = "npShelfCSS";
      shelf.rel = "stylesheet";
      shelf.href = href("css/shelf.css?v=262");
      document.head.appendChild(shelf);
    }
    if (!document.getElementById("npFlagshipLiveCSS") && !document.querySelector('link[href*="css/flagship-live.css"]')) {
      var live = document.createElement("link");
      live.id = "npFlagshipLiveCSS";
      live.rel = "stylesheet";
      live.href = href("css/flagship-live.css?v=271");
      document.head.appendChild(live);
    }
  }

  function loadPassport() {
    if (window.NPPassport || document.getElementById("npPassportJS")) return;
    var s = document.createElement("script");
    s.id = "npPassportJS";
    s.src = href("js/passport.js?v=270");
    document.head.appendChild(s);
  }

  function loadShelfKit() {
    if (window.NPShelf || document.getElementById("npMyShelfJS")) return;
    var s = document.createElement("script");
    s.id = "npMyShelfJS";
    s.src = href("js/my-shelf.js?v=262");
    document.head.appendChild(s);
  }

  function loadJSON(url, key) {
    try {
      var cached = sessionStorage.getItem(key);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) {}
    return fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("bad " + url);
        return r.json();
      })
      .then(function (data) {
        try { sessionStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
        return data;
      });
  }

  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    return loadJSON(href("data/search-index.json"), "np-search-index-v3").then(function (d) {
      INDEX = d;
      return d;
    });
  }

  function loadShelf() {
    if (SHELF) return Promise.resolve(SHELF);
    return loadJSON(href("data/shelf-games.json"), "np-shelf-games-v1").then(function (d) {
      SHELF = d;
      return d;
    });
  }

  function headerHTML() {
    return (
      '<header class="np-sitehead" id="npSiteHead">' +
        '<div class="np-sitehead-bar">' +
          '<a class="np-brand" href="' + href("") + '">' +
            '<img src="' + href("images/np-script.webp") + '" width="400" height="166" alt="The Nostalgia Pro" decoding="async" fetchpriority="high">' +
          "</a>" +
          '<nav class="np-nav" aria-label="Primary">' +
            drop("Games", [
              ["Full Shelf", "index.html#results"],
              ["Collection Browser", "games.html"],
              ["Consoles", "consoles.html"],
              ["Best Games", "best/index.html"],
              ["Timeline", "timeline.html"],
              ["Rankings", "rankings.html"],
              ["Console Wars", "wars.html"],
              ["Compare Games", "compare.html"],
              ["Shelf Trivia", "trivia.html"],
              ["Stats", "stats.html"]
            ]) +
            '<a href="' + href("arcade.html") + '">Arcade</a>' +
            '<a href="' + href("reviews.html") + '">Reviews</a>' +
            drop("Media", [
              ["Movies", "movies.html"],
              ["TV", "tv.html"],
              ["Music", "music.html"],
              ["Comics", "comics.html"]
            ]) +
            '<a href="' + STORE + '" target="_blank" rel="noopener">Store</a>' +
          "</nav>" +
          '<div class="np-actions">' +
            '<div class="np-search-desk">' +
              '<input id="npSearchDesk" type="search" placeholder="Search  /" autocomplete="off" spellcheck="false" aria-label="Search the site" aria-autocomplete="list" aria-controls="npSearchPanel" aria-expanded="false">' +
              '<div class="np-search-drop" id="npSearchDrop" hidden>' +
                '<div class="np-results" id="npResultsDesk" role="listbox"></div>' +
              "</div>" +
            "</div>" +
            '<button type="button" class="np-search-launch" aria-label="Search">Search</button>' +
            '<button type="button" class="np-passport-btn" data-passport="1" aria-label="Player Passport">Passport</button>' +
            '<button type="button" class="np-random" aria-label="Random Game">' +
              '<span aria-hidden="true">⚄</span><span class="np-random-label">Random Game</span>' +
            "</button>" +
            '<button type="button" class="np-burger" aria-expanded="false" aria-controls="npDrawer" aria-label="Menu">Menu</button>' +
          "</div>" +
        "</div>" +
        '<div class="np-search-panel" id="npSearchPanel" hidden>' +
          '<div class="np-search-panel-inner"><div class="np-results" id="npResultsPanel"></div></div>' +
        "</div>" +
        '<div class="np-search-overlay" id="npSearchOverlay">' +
          '<div class="np-search-overlay-top">' +
            '<input id="npSearchMobile" type="search" placeholder="Search games, consoles, reviews, arcade" autocomplete="off" spellcheck="false" aria-label="Search the site">' +
            '<button type="button" class="np-search-close np-iconbtn" aria-label="Close search">Close</button>' +
          "</div>" +
          '<div class="np-results" id="npResultsMobile" role="listbox"></div>' +
        "</div>" +
        '<div class="np-drawer" id="npDrawer">' +
          "<h2>Games</h2>" +
          link("Full Shelf", "index.html#results") +
          link("Collection Browser", "games.html") +
          link("Consoles", "consoles.html") +
          link("Best Games", "best/index.html") +
          link("Timeline", "timeline.html") +
          link("Rankings", "rankings.html") +
          link("Console Wars", "wars.html") +
          link("Compare Games", "compare.html") +
          link("Shelf Trivia", "trivia.html") +
          link("Stats", "stats.html") +
          "<h2>Play</h2>" +
          link("Free Arcade", "arcade.html") +
          link("Shelf Trivia", "trivia.html") +
          "<h2>Reviews</h2>" +
          link("Honest and Unpopular Reviews", "reviews.html") +
          "<h2>Media</h2>" +
          link("Movies", "movies.html") +
          link("TV", "tv.html") +
          link("Music", "music.html") +
          link("Comics", "comics.html") +
          "<h2>Store</h2>" +
          '<a href="' + STORE + '" target="_blank" rel="noopener">Merch store</a>' +
          "<h2>More</h2>" +
          '<button type="button" class="np-passport-btn np-random-drawer" data-passport="1">Passport</button>' +
          '<button type="button" class="np-random-drawer">Random Game</button>' +
          link("Time Machine", "time-machine.html") +
        "</div>" +
      "</header>"
    );
  }

  function drop(label, items) {
    return (
      '<div class="np-drop">' +
        '<button type="button" aria-expanded="false">' + label + "</button>" +
        '<div class="np-drop-menu">' +
          items.map(function (it) {
            return '<a href="' + href(it[1]) + '">' + it[0] + "</a>";
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function link(label, path) {
    return '<a href="' + href(path) + '">' + label + "</a>";
  }

  function mount() {
    if (document.getElementById("npSiteHead")) return;
    injectCSS();
    document.body.classList.add("np-has-head");
    document.body.insertAdjacentHTML("afterbegin", headerHTML());
    bind();
    loadShelfKit();
    loadPassport();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectGameCompare);
    else injectGameCompare();
    function applyFind() {
      var q = new URLSearchParams(location.search).get("find");
      if (!q) return;
      var hero = heroField();
      if (hero) {
        hero.value = q;
        syncFields(q);
        runSearch(q);
        hero.focus();
      } else {
        openSearch(q);
      }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyFind);
    else applyFind();
  }

  function injectGameCompare() {
    var path = location.pathname || "";
    var m = path.match(/\/game\/([^/]+)\.html$/i);
    if (!m || document.getElementById("npGameCompare")) return;
    if (/Redirect/i.test(document.title || "")) return;
    var slug = m[1];
    var pills = document.querySelector(".gm-pills");
    if (pills && pills.querySelector('a[href*="compare.html"]')) return;
    var bar = document.createElement("p");
    bar.id = "npGameCompare";
    bar.className = "np-game-compare";
    bar.innerHTML = '<a href="' + href("compare.html?a=" + encodeURIComponent(slug)) + '">Compare this game</a>' +
      '<a href="' + href("wars.html") + '">Console Wars</a>';
    var host = pills || document.querySelector(".wrap header") || document.querySelector(".wrap");
    if (host) host.appendChild(bar);
  }

  function headEl() { return document.getElementById("npSiteHead"); }

  function bind() {
    var head = headEl();
    var desk = $("#npSearchDesk");
    var mobile = $("#npSearchMobile");
    $(".np-search-launch", head).addEventListener("click", function () { openSearch(desk.value || mobile.value); });
    $(".np-search-close", head).addEventListener("click", closeSearch);
    $(".np-burger", head).addEventListener("click", toggleMenu);
    $(".np-random", head).addEventListener("click", goRandom);
    $(".np-random-drawer", head).addEventListener("click", goRandom);
    desk.addEventListener("focus", function () { openSearch(desk.value, true); });
    desk.addEventListener("input", function () { syncFields(desk.value); runSearch(desk.value); });
    mobile.addEventListener("input", function () { syncFields(mobile.value); runSearch(mobile.value); });
    desk.addEventListener("keydown", onSearchKey);
    mobile.addEventListener("keydown", onSearchKey);
    document.addEventListener("focusin", function (e) {
      if (e.target && e.target.id === "npHeroSearch" && e.target.value.trim()) runSearch(e.target.value);
    });
    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "npHeroSearch") {
        syncFields(e.target.value);
        runSearch(e.target.value);
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.target && e.target.id === "npHeroSearch") onSearchKey(e);
    });

    head.querySelectorAll(".np-drop > button").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var wrap = btn.parentNode;
        var open = wrap.classList.contains("is-open");
        closeDrops();
        if (!open) {
          wrap.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });

    document.addEventListener("click", function (e) {
      var heroWrap = document.querySelector(".np-hero-search");
      var deskWrap = document.querySelector(".np-search-desk");
      if (!head.contains(e.target)) {
        closeDrops();
        if (window.matchMedia("(min-width:900px)").matches) closeSearch(true);
      }
      if (deskWrap && !deskWrap.contains(e.target) && window.matchMedia("(min-width:900px)").matches) {
        var dropEl = document.getElementById("npSearchDrop");
        if (dropEl && !desk.value) dropEl.hidden = true;
      }
      if (heroWrap && !heroWrap.contains(e.target) && !head.contains(e.target)) {
        hideHeroResults();
      }
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openSearch("");
        return;
      }
      if (e.key === "/" && !typing) {
        e.preventDefault();
        openSearch("");
        return;
      }
      if (e.key === "Escape") {
        closeSearch();
        closeMenu();
        closeDrops();
        hideHeroResults();
      }
    });
  }

  function closeDrops() {
    document.querySelectorAll(".np-drop.is-open").forEach(function (d) {
      d.classList.remove("is-open");
      var b = d.querySelector("button");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  function toggleMenu() {
    var head = headEl();
    var open = !head.classList.contains("is-menu");
    head.classList.toggle("is-menu", open);
    $(".np-burger", head).setAttribute("aria-expanded", String(open));
    if (open) closeSearch();
  }
  function closeMenu() {
    var head = headEl();
    head.classList.remove("is-menu");
    var b = $(".np-burger", head);
    if (b) b.setAttribute("aria-expanded", "false");
  }

  function heroField() { return document.getElementById("npHeroSearch"); }
  function heroBox() { return document.getElementById("npResultsHero"); }

  function syncFields(value) {
    var desk = $("#npSearchDesk");
    var mobile = $("#npSearchMobile");
    var hero = heroField();
    if (desk && desk.value !== value) desk.value = value;
    if (mobile && mobile.value !== value) mobile.value = value;
    if (hero && hero.value !== value) hero.value = value;
  }

  function hideHeroResults() {
    var box = heroBox();
    if (!box) return;
    box.hidden = true;
  }

  function openSearch(prefill, keepIfEmpty) {
    var head = headEl();
    closeMenu();
    head.classList.add("is-searching");
    var desk = $("#npSearchDesk");
    var mobile = $("#npSearchMobile");
    if (desk) desk.setAttribute("aria-expanded", "true");
    if (prefill != null && prefill !== "") {
      syncFields(prefill);
    }
    var mobileView = window.matchMedia("(max-width:899px)").matches;
    var field = mobileView ? mobile : desk;
    setTimeout(function () { field.focus(); field.select(); }, 0);
    var q = field.value.trim();
    if (q) runSearch(q);
    else if (!keepIfEmpty) {
      setResults('<p class="np-empty">Type a game, console, movie, review, or arcade cabinet.</p>');
    } else {
      showDrop(true);
    }
  }

  function closeSearch(soft) {
    var head = headEl();
    if (!head) return;
    var desk = $("#npSearchDesk");
    if (soft && desk && !desk.value) head.classList.remove("is-searching");
    else if (!soft) head.classList.remove("is-searching");
    if (desk) desk.setAttribute("aria-expanded", head.classList.contains("is-searching") ? "true" : "false");
    showDrop(false);
    HIT = [];
    HIT_AT = -1;
  }

  function showDrop(on) {
    var dropEl = document.getElementById("npSearchDrop");
    if (dropEl) dropEl.hidden = !on;
  }

  function setResults(html) {
    var deskBox = $("#npResultsDesk");
    var panelBox = $("#npResultsPanel");
    var mobBox = $("#npResultsMobile");
    var hero = heroBox();
    if (deskBox) deskBox.innerHTML = html;
    if (panelBox) panelBox.innerHTML = html;
    if (mobBox) mobBox.innerHTML = html;
    var heroActive = heroField() && (document.activeElement === heroField() || (hero && !hero.hidden && heroField().value.trim()));
    if (hero) {
      hero.innerHTML = html;
      hero.hidden = !html;
    }
    bindHits(deskBox);
    bindHits(panelBox);
    bindHits(mobBox);
    if (hero) bindHits(hero);
    collectHits();
    if (!heroActive) showDrop(true);
    else showDrop(false);
  }

  function runSearch(raw) {
    var q = fold(raw);
    var hero = heroBox();
    if (!q) {
      setResults("");
      if (hero) {
        hero.innerHTML = "";
        hero.hidden = true;
      }
      showDrop(false);
      return;
    }
    loadIndex().then(function (idx) {
      setResults(renderResults(idx, q));
    }).catch(function () {
      setResults('<p class="np-empty">Search is unavailable right now.</p>');
    });
  }

  function bindHits(box) {
    if (!box) return;
    box.querySelectorAll(".np-hit img").forEach(function (img) {
      img.addEventListener("error", function () {
        var fb = document.createElement("span");
        fb.className = "np-cover-fallback";
        fb.textContent = "NP";
        img.replaceWith(fb);
      });
    });
    box.querySelectorAll(".np-pills a").forEach(function (a) {
      a.addEventListener("click", function (e) { e.stopPropagation(); });
    });
    box.querySelectorAll(".np-hit-game").forEach(function (row) {
      row.addEventListener("click", function (e) {
        if (e.target.closest(".np-pills")) return;
        var main = row.querySelector(".np-hit-main");
        if (main && e.target.closest(".np-hit-main") !== main) location.href = main.href;
      });
    });
  }

  function collectHits() {
    var box = window.matchMedia("(max-width:899px)").matches
      ? $("#npResultsMobile")
      : ($("#npResultsDesk") || $("#npResultsPanel"));
    HIT = box ? Array.prototype.slice.call(box.querySelectorAll(".np-hit, .np-hit-main")) : [];
    HIT_AT = HIT.length ? 0 : -1;
    paintActive();
  }

  function paintActive() {
    document.querySelectorAll(".np-hit.is-active, .np-hit-main.is-active").forEach(function (el) {
      el.classList.remove("is-active");
    });
    if (HIT_AT < 0 || !HIT[HIT_AT]) return;
    var hrefNow = HIT[HIT_AT].getAttribute("href") || (HIT[HIT_AT].querySelector && HIT[HIT_AT].querySelector("[href]") && HIT[HIT_AT].querySelector("[href]").href);
    document.querySelectorAll(".np-hit, .np-hit-main").forEach(function (el) {
      var h = el.getAttribute("href") || (el.querySelector && el.querySelector(".np-hit-main") && el.querySelector(".np-hit-main").getAttribute("href"));
      if (h && hrefNow && (el.getAttribute("href") === HIT[HIT_AT].getAttribute("href") || h === hrefNow)) {
        el.classList.add("is-active");
      }
    });
    HIT[HIT_AT].classList.add("is-active");
    if (HIT[HIT_AT].scrollIntoView) HIT[HIT_AT].scrollIntoView({ block: "nearest" });
  }

  function onSearchKey(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!HIT.length) return;
      HIT_AT = Math.min(HIT.length - 1, HIT_AT + 1);
      paintActive();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!HIT.length) return;
      HIT_AT = Math.max(0, HIT_AT - 1);
      paintActive();
    } else if (e.key === "Enter" && HIT_AT >= 0 && HIT[HIT_AT]) {
      var go = HIT[HIT_AT].getAttribute("href") || (HIT[HIT_AT].querySelector(".np-hit-main") && HIT[HIT_AT].querySelector(".np-hit-main").href);
      if (go) {
        e.preventDefault();
        location.href = go;
      }
    }
  }

  function scoreMatch(text, q) {
    var t = fold(text);
    if (!t) return 0;
    if (t === q) return 100;
    if (t.indexOf(q) === 0) return 80;
    if (t.indexOf(q) !== -1) return 60;
    var parts = q.split(" ");
    if (parts.every(function (p) { return t.indexOf(p) !== -1; })) return 40;
    return 0;
  }

  function condBadge(cd) {
    var c = String(cd || "").toLowerCase();
    if (!c) return "";
    if (c === "cib" || c === "cib+" || c === "sealed") return c === "sealed" ? "Sealed" : "Complete";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "Missing Piece";
    return "Loose";
  }

  function renderResults(idx, q) {
    var games = (idx.games || []).map(function (g) {
      return { g: g, n: Math.max(scoreMatch(g.t, q), scoreMatch(g.s, q), scoreMatch(g.k, q), scoreMatch(g.ssys, q)) };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);

    var consoles = (idx.consoles || []).filter(function (c) {
      return c.owned || OWNED_SYS[c.t];
    }).map(function (c) {
      return { c: c, n: Math.max(scoreMatch(c.t, q), scoreMatch(c.short, q)) };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 4);

    var reviews = (idx.reviews || []).map(function (r) {
      return { r: r, n: Math.max(scoreMatch(r.t, q), scoreMatch("review " + r.n, q), scoreMatch(r.sys, q)) };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 4);

    var arcade = (idx.arcade || []).map(function (a) {
      return { a: a, n: Math.max(scoreMatch(a.t, q), scoreMatch(a.k, q), scoreMatch(a.kind, q)) };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 4);

    var movies = (idx.media || []).filter(function (m) { return m.k === "film"; }).map(function (m) {
      return { m: m, n: Math.max(scoreMatch(m.t, q), scoreMatch(m.f, q), scoreMatch("movie " + m.t, q)) };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 4);

    if (!games.length && !consoles.length && !reviews.length && !arcade.length && !movies.length) {
      return '<p class="np-empty">No matches for “' + esc(q) + '”.</p>';
    }

    var html = "";
    if (games.length) {
      html += '<p class="np-group">Games · 870 on the shelf</p>' + games.map(function (x) { return gameHit(x.g); }).join("");
    }
    if (consoles.length) {
      html += '<p class="np-group">Owned consoles</p>' + consoles.map(function (x) {
        var c = x.c;
        var cover = c.i
          ? '<img src="' + href(c.i) + '" alt="" width="48" height="64" loading="lazy">'
          : '<span class="np-cover-fallback">SYS</span>';
        return '<a class="np-hit" href="' + href(c.h) + '">' + cover + '<div><p class="np-hit-title">' +
          esc(c.t) + '</p><div class="np-hit-meta"><span class="np-badge">' + esc(c.n) + " games</span><span class=\"np-badge\">Owned</span></div></div></a>";
      }).join("");
    }
    if (reviews.length) {
      html += '<p class="np-group">Reviews</p>' + reviews.map(function (x) {
        var r = x.r;
        var cover = r.i
          ? '<img src="' + href(r.i) + '" alt="" width="48" height="64" loading="lazy">'
          : '<span class="np-cover-fallback">REV</span>';
        return '<a class="np-hit" href="' + href(r.h) + '">' + cover + '<div><p class="np-hit-title">' +
          esc(r.t) + '</p><div class="np-hit-meta">' +
          (r.sc != null ? '<span class="np-badge np-badge-score">' + esc(r.sc) + "/5</span>" : "") +
          (r.sys ? '<span class="np-badge">' + esc(r.sys) + "</span>" : "") +
          "</div></div></a>";
      }).join("");
    }
    if (movies.length) {
      html += '<p class="np-group">Movies</p>' + movies.map(function (x) {
        var m = x.m;
        var cover = m.i
          ? '<img src="' + href(m.i) + '" alt="" width="48" height="64" loading="lazy">'
          : '<span class="np-cover-fallback">MOV</span>';
        return '<a class="np-hit" href="' + href(m.h) + '">' + cover + '<div><p class="np-hit-title">' +
          esc(m.t) + '</p><div class="np-hit-meta"><span class="np-badge">Movie</span>' +
          (m.f ? '<span class="np-badge">' + esc(m.f) + "</span>" : "") +
          "</div></div></a>";
      }).join("");
    }
    if (arcade.length) {
      html += '<p class="np-group">Free Arcade</p>' + arcade.map(function (x) {
        var a = x.a;
        var cover = a.i
          ? '<img src="' + href(a.i) + '" alt="" width="48" height="64" loading="lazy">'
          : '<span class="np-cover-fallback">ARC</span>';
        return '<a class="np-hit" href="' + href(a.h) + '">' + cover + '<div><p class="np-hit-title">' +
          esc(a.t) + '</p><div class="np-hit-meta"><span class="np-badge">' + esc(a.kind || "Arcade") +
          '</span><span class="np-badge">Free</span></div></div></a>';
      }).join("");
    }
    return html;
  }

  function gameHit(g) {
    var cover = g.i
      ? '<img src="' + href(g.i) + '" alt="" width="48" height="64" loading="lazy">'
      : '<span class="np-cover-fallback">NP</span>';
    var pills = '<a href="' + href(g.h) + '">Game Page</a>';
    var reviewHref = g.sub || g.rv;
    if (reviewHref) pills += '<a href="' + href(reviewHref) + '"' + (g.sub ? ' target="_blank" rel="noopener"' : "") + ">Review</a>";
    if (g.x) pills += '<a href="' + esc(g.x) + '" target="_blank" rel="noopener">X Thread</a>';
    if (g.yt) pills += '<a href="' + esc(g.yt) + '" target="_blank" rel="noopener">YouTube</a>';
    var cond = condBadge(g.cd);
    return (
      '<div class="np-hit np-hit-game">' +
        '<a class="np-hit-main" href="' + href(g.h) + '">' + cover +
          "<div><p class=\"np-hit-title\">" + esc(g.t) + "</p>" +
          '<div class="np-hit-meta">' +
            (g.s ? '<span class="np-badge">' + esc(g.ssys || g.s) + "</span>" : "") +
            (g.y ? '<span class="np-badge">' + esc(g.y) + "</span>" : "") +
            (cond ? '<span class="np-badge">' + esc(cond) + "</span>" : "") +
            (g.sc != null ? '<span class="np-badge np-badge-score">' + esc(g.sc) + "/5</span>" : "") +
            (g.rk ? '<span class="np-badge np-badge-rank">' + esc(g.rk) + "</span>" : "") +
          "</div></div>" +
        "</a>" +
        '<div class="np-pills">' + pills + "</div>" +
      "</div>"
    );
  }

  function goRandom() {
    Promise.all([loadIndex(), loadShelf()]).then(function (pair) {
      var idx = pair[0];
      var pool = (idx.random || []).slice();
      if (!pool.length) {
        var games = (pair[1] && pair[1].games) || [];
        pool = games.map(function (g) { return g.k; }).filter(Boolean);
      }
      trySlug(pool, 10);
    }).catch(function () {
      loadShelf().then(function (shelf) {
        var pool = ((shelf && shelf.games) || []).map(function (g) { return g.k; }).filter(Boolean);
        trySlug(pool, 10);
      });
    });
  }

  function trySlug(pool, left) {
    if (!pool.length || left <= 0) return;
    var slug = pool[Math.floor(Math.random() * pool.length)];
    var url = href("game/" + slug + ".html");
    fetch(url, { method: "HEAD" }).then(function (r) {
      if (r.ok) location.href = url;
      else trySlug(pool.filter(function (s) { return s !== slug; }), left - 1);
    }).catch(function () {
      location.href = url;
    });
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
