/* Nostalgia Pro Player Passport. Zero login. Local device only. */
(function (root) {
  "use strict";

  var KEY = "npPassport.v1";
  var HANDLE_RE = /^[A-Z0-9_-]{3,14}$/;
  var TROPHIES = [
    { id: "first-debate", label: "First Debate" },
    { id: "agree-streak", label: "RC Agree Streak" },
    { id: "arcade", label: "Arcade Challenger" },
    { id: "reader", label: "Review Reader" },
    { id: "hardware", label: "Hardware Buff" }
  ];

  function blank() {
    return {
      handle: "",
      votes: 0,
      agree: 0,
      decided: 0,
      streak: 0,
      bestStreak: 0,
      reviews: {},
      arcade: {},
      hardware: false,
      trophies: {},
      clientId: "",
      ratings: 0
    };
  }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        var base = blank();
        Object.keys(base).forEach(function (k) {
          if (raw[k] != null) base[k] = raw[k];
        });
        base.reviews = base.reviews || {};
        base.arcade = base.arcade || {};
        base.trophies = base.trophies || {};
        return base;
      }
    } catch (e) {}
    return blank();
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  var data = load();

  function cleanHandle(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 14);
  }
  function reviewCount() {
    return Object.keys(data.reviews || {}).length;
  }
  function arcadeCount() {
    return Object.keys(data.arcade || {}).length;
  }
  function agreePct() {
    if (!data.decided) return 0;
    return Math.round((data.agree * 1000) / data.decided) / 10;
  }
  function trophyCount() {
    return TROPHIES.filter(function (t) { return data.trophies[t.id]; }).length;
  }
  function rankOf() {
    var n = trophyCount();
    var activity = (data.votes || 0) + reviewCount() + arcadeCount();
    if (n >= 5 || (activity >= 16 && agreePct() >= 60)) return "Nostalgia Pro";
    if (n >= 4 || activity >= 10) return "Veteran";
    if (arcadeCount() >= 2 || n >= 3 || activity >= 6) return "Arcade Rat";
    if (activity >= 2 || data.handle) return "Regular";
    return "Rookie";
  }

  function unlock() {
    if (data.votes >= 1) data.trophies["first-debate"] = true;
    if ((data.bestStreak || 0) >= 3) data.trophies["agree-streak"] = true;
    if (arcadeCount() >= 1) data.trophies.arcade = true;
    if (reviewCount() >= 3) data.trophies.reader = true;
    if (data.hardware) data.trophies.hardware = true;
    save(data);
  }

  function trackShowdown(info) {
    info = info || {};
    data.votes = Math.max(data.votes || 0, Number(info.votes) || (data.votes + 1));
    if (info.decided) {
      data.decided = (data.decided || 0) + 1;
      if (info.agreed) data.agree = (data.agree || 0) + 1;
    }
    data.streak = Number(info.streak) || 0;
    if (data.streak > (data.bestStreak || 0)) data.bestStreak = data.streak;
    unlock();
    paint();
  }
  function trackReview(href) {
    href = String(href || location.pathname || "");
    if (!/\/reviews\/no-\d+/i.test(href)) return;
    data.reviews[href] = true;
    unlock();
    paint();
  }
  function trackArcade(slug) {
    slug = String(slug || "").trim();
    if (!slug) return;
    data.arcade[slug] = true;
    unlock();
    paint();
  }
  function trackHardware() {
    data.hardware = true;
    unlock();
    paint();
  }
  function rememberClientId(id) {
    id = String(id || "").trim();
    if (!id) return data.clientId || "";
    data.clientId = id;
    save(data);
    return data.clientId;
  }
  function trackRating() {
    data.ratings = (data.ratings || 0) + 1;
    unlock();
    paint();
  }
  function setHandle(raw) {
    var h = cleanHandle(raw);
    if (!HANDLE_RE.test(h)) return "";
    data.handle = h;
    unlock();
    paint();
    return h;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function overlay() {
    return document.getElementById("npPassOverlay");
  }

  function ensureUI() {
    if (document.getElementById("npPassOverlay")) return;
    var wrap = document.createElement("div");
    wrap.id = "npPassOverlay";
    wrap.className = "np-pass-overlay";
    wrap.innerHTML =
      '<aside class="np-pass-drawer" role="dialog" aria-modal="true" aria-labelledby="npPassTitle">' +
        '<button type="button" class="np-pass-close np-passport-btn" id="npPassClose">Close</button>' +
        '<p class="np-kicker">Player Passport</p>' +
        '<h2 id="npPassTitle">Nostalgia Pro Player Passport</h2>' +
        "<p>Set a gamer handle. Votes, reviews, and arcade launches stay on this device. No login.</p>" +
        '<form class="np-pass-form" id="npPassForm">' +
          '<input id="npPassHandle" maxlength="14" autocomplete="nickname" spellcheck="false" placeholder="RETROKING" aria-label="Gamer handle, 3 to 14 characters">' +
          '<button type="submit" class="np-pass-save">Save handle</button>' +
        "</form>" +
        '<p id="npPassMsg" role="status"></p>' +
        '<div class="np-pass-stats" id="npPassStats"></div>' +
        '<div class="np-pass-trophies" id="npPassTrophies"></div>' +
        '<canvas class="np-pass-preview" id="npPassPreview" width="1200" height="675" aria-label="Gamer Card preview"></canvas>' +
        '<div class="np-flagship-actions"><button type="button" class="np-pass-dl" id="npPassDl">Download Gamer Card (PNG)</button></div>' +
      "</aside>";
    document.body.appendChild(wrap);
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) close();
    });
    document.getElementById("npPassClose").addEventListener("click", close);
    document.getElementById("npPassForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("npPassHandle");
      var msg = document.getElementById("npPassMsg");
      var saved = setHandle(input ? input.value : "");
      if (msg) msg.textContent = saved ? "Handle saved: " + saved : "Use 3 to 14 characters: A-Z, 0-9, _ or -.";
    });
    document.getElementById("npPassDl").addEventListener("click", function () {
      drawCard(document.getElementById("npPassPreview"), true);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  function paint() {
    var stats = document.getElementById("npPassStats");
    var trophies = document.getElementById("npPassTrophies");
    var input = document.getElementById("npPassHandle");
    if (input && data.handle && !input.value) input.value = data.handle;
    if (stats) {
      stats.innerHTML =
        "<div><b>" + esc(data.handle || "NO HANDLE") + "</b><span>Gamer handle</span></div>" +
        "<div><b>" + esc(rankOf()) + "</b><span>Player rank</span></div>" +
        "<div><b>" + (data.votes || 0) + "</b><span>Showdown votes</span></div>" +
        "<div><b>" + agreePct() + "%</b><span>Agree With RC</span></div>" +
        "<div><b>" + reviewCount() + "</b><span>Reviews read</span></div>" +
        "<div><b>" + arcadeCount() + "</b><span>Arcade cabinets launched</span></div>" +
        "<div><b>" + (data.ratings || 0) + "</b><span>Community ratings cast</span></div>";
    }
    if (trophies) {
      trophies.innerHTML = TROPHIES.map(function (t) {
        var on = !!data.trophies[t.id];
        return '<span class="np-trophy ' + (on ? "is-on" : "is-off") + '">' + esc(t.label) + (on ? " unlocked" : "") + "</span>";
      }).join("");
    }
    var canvas = document.getElementById("npPassPreview");
    if (canvas) drawCard(canvas, false);
  }

  function drawCard(canvas, download) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#101219";
    ctx.fillRect(0, 0, 1200, 675);
    ctx.fillStyle = "#ff4b3e";
    ctx.fillRect(0, 0, 1200, 10);
    ctx.fillStyle = "#eceae2";
    ctx.font = "700 28px Righteous, sans-serif";
    ctx.fillText("NOSTALGIA PRO PLAYER CARD", 48, 70);
    ctx.fillStyle = "#8e93a2";
    ctx.font = "22px Titillium Web, sans-serif";
    ctx.fillText("thenostalgiapro.com", 48, 104);
    ctx.fillStyle = "#eceae2";
    ctx.font = "700 64px Righteous, sans-serif";
    ctx.fillText(data.handle || "ROOKIE", 48, 190);
    ctx.font = "28px Titillium Web, sans-serif";
    ctx.fillText("Rank: " + rankOf(), 48, 240);
    ctx.fillText("Agree With RC: " + agreePct() + "%", 48, 282);
    ctx.fillText("Showdown votes: " + (data.votes || 0), 48, 324);
    ctx.fillText("Reviews read: " + reviewCount(), 48, 366);
    ctx.fillText("Arcade launches: " + arcadeCount(), 48, 408);
    ctx.fillStyle = "#8e93a2";
    ctx.font = "20px Titillium Web, sans-serif";
    ctx.fillText("Trophies", 48, 468);
    var x = 48;
    TROPHIES.forEach(function (t) {
      var on = !!data.trophies[t.id];
      ctx.fillStyle = on ? "#ff4b3e" : "#2c3040";
      ctx.fillRect(x, 488, 210, 44);
      ctx.fillStyle = on ? "#12070a" : "#8e93a2";
      ctx.font = "16px Titillium Web, sans-serif";
      ctx.fillText(t.label, x + 12, 516);
      x += 222;
    });
    ctx.fillStyle = "#eceae2";
    ctx.font = "18px Titillium Web, sans-serif";
    ctx.fillText("Free Arcade · Honest and Unpopular Reviews · thenostalgiapro.com", 48, 640);
    if (!download) return;
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "nostalgia-pro-gamer-card.png";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
    }, "image/png");
  }

  function open() {
    ensureUI();
    var el = overlay();
    if (!el) return;
    el.classList.add("is-open");
    paint();
    var input = document.getElementById("npPassHandle");
    if (input) {
      input.value = data.handle || "";
      setTimeout(function () { input.focus(); }, 0);
    }
  }
  function close() {
    var el = overlay();
    if (el) el.classList.remove("is-open");
  }

  function bindHeader() {
    document.querySelectorAll(".np-passport-btn[data-passport]").forEach(function (btn) {
      if (btn.getAttribute("data-bound") === "1") return;
      btn.setAttribute("data-bound", "1");
      btn.addEventListener("click", open);
    });
  }

  function boot() {
    ensureUI();
    bindHeader();
    if (/\/reviews\/no-\d+/i.test(location.pathname)) trackReview(location.pathname);
    if (/\/consoles\.html$/i.test(location.pathname)) trackHardware();
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href*='/reviews/no-']");
      if (a) trackReview(a.getAttribute("href"));
      var cab = e.target.closest && e.target.closest("a[href*='/arcade/']");
      if (cab) {
        var m = String(cab.getAttribute("href") || "").match(/\/arcade\/([^/]+)\//);
        if (m) trackArcade(m[1]);
      }
    });
    unlock();
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-passport]");
    if (!btn) return;
    e.preventDefault();
    open();
  });

  root.NPPassport = {
    open: open,
    close: close,
    setHandle: setHandle,
    trackShowdown: trackShowdown,
    trackReview: trackReview,
    trackArcade: trackArcade,
    trackHardware: trackHardware,
    trackRating: trackRating,
    rememberClientId: rememberClientId,
    clientId: function () { return data.clientId || ""; },
    rank: rankOf,
    data: function () { return data; }
  };

  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot);
})(window);
