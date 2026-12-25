/* Daily Mystery Cart: Wordle-style guessing from RC's photographed shelf.
   Same puzzle worldwide each Arizona calendar day. Not "Daily Shelf". */
(function (root) {
  "use strict";

  var SITE = "thenostalgiapro.com";
  var EPOCH = "2026-12-24";
  var DAY = 864e5;
  var AZ_OFF = 7 * 3600e3;
  var KEY = "np-mystery-cart-v1";
  var MAX = 5;
  var STAGES = [
    { zoom: 4.4, pixel: 18 },
    { zoom: 3.3, pixel: 13 },
    { zoom: 2.4, pixel: 9 },
    { zoom: 1.8, pixel: 6 },
    { zoom: 1.35, pixel: 3 },
    { zoom: 1, pixel: 1 }
  ];

  function $(sel, el) { return (el || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s*\[[^\]]*\]/g, "")
      .replace(/^the\s+/, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function azDay(ms) { return Math.floor((ms - AZ_OFF) / DAY); }
  function azStamp() {
    return new Date(Date.now() - AZ_OFF).toISOString().slice(0, 10);
  }
  function loadLive(cb) {
    if (root.NPLive) return cb(root.NPLive);
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=261";
    s.onload = function () { cb(root.NPLive || null); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function mysteryDay() { return azStamp(); }
  function globalHTML(stats, note) {
    stats = stats || {};
    var dist = stats.distribution || {};
    var plays = stats.total_plays || 0;
    var max = 1;
    ["1", "2", "3", "4", "5"].forEach(function (k) { if ((dist[k] || 0) > max) max = dist[k]; });
    return (
      '<div class="mc-global" data-mc-global>' +
        "<h3>Today's Global Solve Rate</h3>" +
        '<div class="mc-global-kpis">' +
          "<div><b>" + (stats.solve_rate != null ? stats.solve_rate : 0) + "%</b><span>Solve rate</span></div>" +
          "<div><b>" + plays + "</b><span>Plays</span></div>" +
          "<div><b>" + (stats.total_wins || 0) + "</b><span>Solves</span></div>" +
        "</div>" +
        '<div class="mc-dist">' + ["1", "2", "3", "4", "5"].map(function (k) {
          var n = dist[k] || 0;
          var w = Math.round(n * 100 / max);
          return '<div class="mc-dist-row"><span>' + k + "</span><i class=\"mc-dist-track\"><i class=\"mc-dist-fill\" style=\"width:" + w + '%"></i></i><span>' + n + "</span></div>";
        }).join("") + "</div>" +
        (note ? '<p class="mc-live-count">' + esc(note) + "</p>" : "") +
      "</div>"
    );
  }
  function epochDay() { return Math.round(Date.parse(EPOCH + "T00:00:00Z") / DAY); }
  function puzzleNo(day) { return (day == null ? azDay(Date.now()) : day) - epochDay() + 1; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function photoOf(g) {
    if (g && g.i) return "/" + String(g.i).replace(/^\//, "");
    if (g && g.k) return "/images/" + g.k + ".webp";
    return "";
  }
  function condLabel(c) {
    var x = String(c || "").toLowerCase();
    if (x === "cib" || x === "cib+" || x === "sealed") return x === "sealed" ? "Sealed" : "Complete in Box";
    if (x.indexOf("missing") === 0 || x === "partial" || x === "manual only") return "Missing a piece";
    return "Loose";
  }
  function decadeOf(y) {
    if (!y) return "Release year not on file";
    return y + " · " + (Math.floor(y / 10) * 10) + "s";
  }
  function lettersOf(title) {
    var parts = fold(title).split(" ").filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase() + "…";
    return parts.slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join(" ") + "…";
  }
  function loadJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }
  function readStore() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function writeStore(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function statsFrom(store) {
    var days = store.days || {};
    var keys = Object.keys(days).map(Number).sort(function (a, b) { return a - b; });
    var played = 0, wins = 0, best = 0, run = 0, cur = 0;
    keys.forEach(function (n) {
      var d = days[n];
      if (!d || !d.done) return;
      played += 1;
      if (d.won) {
        wins += 1;
        run += 1;
        if (run > best) best = run;
      } else run = 0;
    });
    var today = puzzleNo();
    var expect = today;
    cur = 0;
    while (days[expect] && days[expect].done && days[expect].won) {
      cur += 1;
      expect -= 1;
    }
    if (!(days[today] && days[today].done && days[today].won)) {
      expect = today - 1;
      cur = 0;
      while (days[expect] && days[expect].done && days[expect].won) {
        cur += 1;
        expect -= 1;
      }
    }
    return {
      played: played,
      wins: wins,
      winPct: played ? Math.round(100 * wins / played) : 0,
      best: best,
      current: cur
    };
  }

  function pickDaily(pool, n) {
    var rng = mulberry32((20261224 + n * 7919) >>> 0);
    return pool[Math.floor(rng() * pool.length)];
  }
  function pickPractice(pool, avoid) {
    var g, i = 0;
    do {
      g = pool[Math.floor(Math.random() * pool.length)];
      i += 1;
    } while (avoid && g && avoid.k === g.k && pool.length > 1 && i < 8);
    return g;
  }

  function drawPhoto(canvas, img, stage) {
    var spec = STAGES[Math.max(0, Math.min(STAGES.length - 1, stage))];
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#07080c";
    ctx.fillRect(0, 0, w, h);
    if (!img) return;
    var zw = Math.max(8, Math.round(w / spec.pixel));
    var zh = Math.max(6, Math.round(h / spec.pixel));
    var tiny = drawPhoto._tiny || (drawPhoto._tiny = document.createElement("canvas"));
    tiny.width = zw; tiny.height = zh;
    var t = tiny.getContext("2d");
    t.imageSmoothingEnabled = true;
    var ir = img.width / img.height, r = w / h;
    var dw = w, dh = h, dx = 0, dy = 0;
    if (ir > r) { dh = h; dw = h * ir; dx = (w - dw) / 2; }
    else { dw = w; dh = w / ir; dy = (h - dh) / 2; }
    var cx = dx + dw / 2, cy = dy + dh / 2;
    dw *= spec.zoom; dh *= spec.zoom;
    dx = cx - dw / 2; dy = cy - dh / 2;
    t.drawImage(img, dx * zw / w, dy * zh / h, dw * zw / w, dh * zh / h);
    ctx.imageSmoothingEnabled = spec.pixel <= 1;
    ctx.drawImage(tiny, 0, 0, zw, zh, 0, 0, w, h);
    canvas.setAttribute("data-stage", String(stage));
    canvas.setAttribute("data-zoom", String(spec.zoom));
    canvas.setAttribute("data-pixel", String(spec.pixel));
  }

  function shareText(n, guesses, won) {
    var marks = [];
    for (var i = 0; i < MAX; i++) {
      var g = guesses[i];
      if (!g) marks.push("⬜");
      else if (g.hit) marks.push("🟩");
      else if (g.skip) marks.push("🟨");
      else marks.push("🟥");
    }
    var score = won ? (guesses.length + "/5") : "X/5";
    return "🕹️ Nostalgia Pro · Mystery Cart #" + n + " — " + score + "\n" +
      marks.join("") + "\n" + SITE + "/mystery.html";
  }

  function drawShareCard(game, n, guesses, won, img) {
    var canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 675;
    var marks = [];
    for (var i = 0; i < MAX; i++) {
      var g = guesses[i];
      marks.push(!g ? "⬜" : g.hit ? "🟩" : g.skip ? "🟨" : "🟥");
    }
    var st = statsFrom(readStore());
    var payload = {
      title: "Mystery Cart #" + n,
      kicker: "Daily Mystery Cart · " + new Date().toISOString().slice(0, 10),
      game: game.d || game.t,
      result: won ? "Solved in " + guesses.length + "/5" : "Out of guesses",
      meta: (game.sys || "") + (game.y ? " · " + game.y : "") + " · " + condLabel(game.c),
      attempts: won ? guesses.length + "/5" : "X/5",
      streak: st.current,
      marks: marks.join(" "),
      photo: photoOf(game),
      image: img && img.naturalWidth ? img : null
    };
    if (window.NPCard && window.NPCard.drawMystery) {
      return window.NPCard.drawMystery(canvas, payload).then(function () { return canvas; });
    }
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0c0e14";
    ctx.fillRect(0, 0, 1200, 675);
    ctx.fillStyle = "#eceae2";
    ctx.font = "600 28px 'Titillium Web', sans-serif";
    ctx.fillText(payload.game, 56, 80);
    ctx.fillText("thenostalgiapro.com", 56, 640);
    return Promise.resolve(canvas);
  }

  function widgetHTML(compact) {
    return (
      '<div class="mc' + (compact ? " is-compact" : "") + '">' +
        '<div class="mc-top"><div><p class="mc-kicker">Daily Mystery Cart</p>' +
        '<h2 class="mc-title">Today\'s Mystery Cart</h2></div>' +
        '<p class="mc-day" data-mc-day></p></div>' +
        '<div class="mc-stats" data-mc-stats></div>' +
        '<p class="mc-live-count" data-mc-live>Checking today\'s global play count…</p>' +
        '<div class="mc-stage"><canvas data-mc-canvas width="640" height="480" aria-label="Zoomed photo of today\'s mystery cart"></canvas></div>' +
        '<div class="mc-guesses" data-mc-pips aria-hidden="true"></div>' +
        '<ul class="mc-clues" data-mc-clues></ul>' +
        '<div class="mc-play" data-mc-play>' +
          '<form class="mc-form" data-mc-form autocomplete="off">' +
            '<input data-mc-input type="text" placeholder="Guess a game from the 870-game photographed catalog" aria-label="Guess a game" spellcheck="false">' +
            '<button class="mc-skip" type="button" data-mc-skip>Skip / Zoom Out</button>' +
            '<ul class="mc-suggest" data-mc-suggest hidden></ul>' +
          "</form>" +
        "</div>" +
        '<p class="mc-status" data-mc-status role="status"></p>' +
        '<div class="mc-result" data-mc-result hidden></div>' +
        '<div class="mc-more">' +
          '<button type="button" class="mc-btn" data-mc-practice>Practice Mode (Unlimited Random)</button>' +
          (compact ? '<a class="mc-btn" href="/mystery.html">Open full Mystery Cart</a>' : "") +
        "</div>" +
      "</div>"
    );
  }

  function boot(mount, data) {
    var compact = mount.getAttribute("data-compact") === "true" || mount.getAttribute("data-compact") === "1";
    mount.innerHTML = widgetHTML(compact);
    var canvas = $("[data-mc-canvas]", mount);
    var input = $("[data-mc-input]", mount);
    var suggest = $("[data-mc-suggest]", mount);
    var form = $("[data-mc-form]", mount);
    var playBox = $("[data-mc-play]", mount);
    var resultBox = $("[data-mc-result]", mount);
    var statusEl = $("[data-mc-status]", mount);
    var cluesEl = $("[data-mc-clues]", mount);
    var pipsEl = $("[data-mc-pips]", mount);
    var dayEl = $("[data-mc-day]", mount);
    var statsEl = $("[data-mc-stats]", mount);
    var liveEl = $("[data-mc-live]", mount);
    var img = new Image();
    img.decoding = "async";

    var pool = data.pool;
    var systems = data.systems;
    var blurbs = data.blurbs;
    var store = readStore();
    store.days = store.days || {};
    var mode = "daily";
    var todayNo = Math.max(1, puzzleNo());
    var game = null;
    var guesses = [];
    var done = false;
    var won = false;
    var stage = 0;
    var active = -1;

    function sysName(g) {
      return (systems[g.s] && systems[g.s].n) || "";
    }
    function reviewHint(g) {
      var b = blurbs[g.k];
      if (!b) return "No review on file";
      var bit = String(b.blurb || "").replace(/^[^(]+?\([^)]+\)\s*/, "").slice(0, 72);
      return "Reviewed " + b.score + "/5 · " + bit + (bit.length >= 72 ? "…" : "");
    }
    function clueList() {
      var out = [];
      if (guesses.length >= 1 || done) out.push("<b>Decade / year:</b> " + esc(decadeOf(game.y)));
      if (guesses.length >= 2 || done) out.push("<b>Console:</b> " + esc(sysName(game)));
      if (guesses.length >= 3 || done) out.push("<b>Copy:</b> " + esc(condLabel(game.c)));
      if (guesses.length >= 4 || done) out.push("<b>Letters / review:</b> " + esc(lettersOf(game.t) + " · " + reviewHint(game)));
      return out;
    }
    function paintStats() {
      var st = statsFrom(store);
      statsEl.innerHTML =
        "<div><b>" + st.current + "</b><span>Current Streak</span></div>" +
        "<div><b>" + st.best + "</b><span>Best Streak</span></div>" +
        "<div><b>" + st.winPct + "%</b><span>Win %</span></div>";
    }
    function paintPips() {
      var html = "";
      for (var i = 0; i < MAX; i++) {
        var g = guesses[i];
        html += '<span class="mc-pip' + (g ? (g.hit ? " is-hit" : g.skip ? " is-skip" : " is-miss") : "") + '"></span>';
      }
      pipsEl.innerHTML = html;
    }
    function paintClues() {
      cluesEl.innerHTML = clueList().map(function (c) { return "<li>" + c + "</li>"; }).join("");
    }
    function paintCanvas() {
      drawPhoto(canvas, img.complete && img.naturalWidth ? img : null, done ? 5 : stage);
    }
    function persistDaily() {
      if (mode !== "daily") return;
      store.days[todayNo] = {
        done: done,
        won: won,
        guesses: guesses,
        k: game.k
      };
      writeStore(store);
    }
    function finish(didWin) {
      done = true;
      won = didWin;
      stage = 5;
      playBox.hidden = true;
      suggest.hidden = true;
      paintCanvas();
      paintPips();
      paintClues();
      persistDaily();
      paintStats();
      var href = "/game/" + game.k + ".html";
      resultBox.hidden = false;
      resultBox.innerHTML =
        "<h3>" + (didWin ? "You got it." : "The cart was " + esc(game.d || game.t) + ".") + "</h3>" +
        "<p><a href=\"" + href + "\">" + esc(game.d || game.t) + "</a> · " + esc(sysName(game)) +
        (game.y ? " · " + game.y : "") + " · " + esc(condLabel(game.c)) + "</p>" +
        '<div class="mc-share">' +
          '<button type="button" class="hot" data-mc-copy>Copy Result</button>' +
          '<button type="button" data-mc-png>Save Share Card (PNG)</button>' +
          '<button type="button" data-mc-x>Share on X</button>' +
          '<a href="' + href + '">Open game page</a>' +
        "</div>";
      statusEl.textContent = didWin
        ? "Solved in " + guesses.length + "/5."
        : "Five guesses used. Come back tomorrow for a new Mystery Cart.";
      if (mode === "daily") reportMystery(didWin, guesses.length);
      $("[data-mc-copy]", resultBox).addEventListener("click", function () {
        var text = shareText(mode === "daily" ? todayNo : "P", guesses, won);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            statusEl.textContent = "Result copied.";
          }).catch(function () { statusEl.textContent = text; });
        } else statusEl.textContent = text;
      });
      $("[data-mc-png]", resultBox).addEventListener("click", function () {
        Promise.resolve(drawShareCard({
          t: game.t, d: game.d, y: game.y, c: game.c, sys: sysName(game)
        }, mode === "daily" ? todayNo : "P", guesses, won, img.naturalWidth ? img : null)).then(function (card) {
          if (window.NPCard && window.NPCard.download) window.NPCard.download(card, "nostalgia-pro-mystery-cart.png");
          else {
            var a = document.createElement("a");
            a.download = "nostalgia-pro-mystery-cart.png";
            a.href = card.toDataURL("image/png");
            a.click();
          }
        }).catch(function () {
          statusEl.textContent = "Share card could not be exported.";
        });
      });
      $("[data-mc-x]", resultBox).addEventListener("click", function () {
        var text = shareText(mode === "daily" ? todayNo : "P", guesses, won);
        if (window.NPCard && window.NPCard.shareX) window.NPCard.shareX(text);
        else window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text), "_blank", "noopener");
      });
    }
    function applyGuess(raw, skip) {
      if (done || !game) return;
      var title = String(raw || "").trim();
      if (!skip && !title) return;
      var hit = !skip && (fold(title) === fold(game.t) || fold(title) === fold(game.d));
      guesses.push({ t: skip ? "" : title, skip: !!skip, hit: hit });
      stage = Math.min(5, guesses.length);
      input.value = "";
      suggest.hidden = true;
      paintCanvas();
      paintPips();
      paintClues();
      persistDaily();
      if (hit) finish(true);
      else if (guesses.length >= MAX) finish(false);
      else statusEl.textContent = skip ? "Zoomed out. A new clue is unlocked." : "Not that cart. Zooming out.";
    }
    function renderSuggest(q) {
      var f = fold(q);
      if (!f) { suggest.hidden = true; suggest.innerHTML = ""; return; }
      var hits = pool.map(function (g) {
        var t = fold(g.d || g.t);
        var n = t === f ? 100 : t.indexOf(f) === 0 ? 80 : t.indexOf(f) !== -1 ? 60 : 0;
        return { g: g, n: n };
      }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
      if (!hits.length) { suggest.hidden = true; return; }
      active = 0;
      suggest.hidden = false;
      suggest.innerHTML = hits.map(function (x, i) {
        return '<li><button type="button" data-title="' + esc(x.g.d || x.g.t) + '" aria-selected="' + (i === 0 ? "true" : "false") + '">' +
          esc(x.g.d || x.g.t) + " · " + esc(sysName(x.g)) + "</button></li>";
      }).join("");
    }
    function startRound(nextGame, nextMode) {
      mode = nextMode;
      game = nextGame;
      guesses = [];
      done = false;
      won = false;
      stage = 0;
      playBox.hidden = false;
      resultBox.hidden = true;
      resultBox.innerHTML = "";
      statusEl.textContent = "Heavily zoomed. Five guesses. Skip zooms out and unlocks a clue.";
      dayEl.textContent = mode === "daily" ? ("#" + todayNo) : "Practice";
      $(".mc-title", mount).textContent = mode === "daily" ? "Today's Mystery Cart" : "Practice Mystery Cart";
      img.onload = paintCanvas;
      img.onerror = function () { statusEl.textContent = "Photo failed to load."; };
      img.src = photoOf(game);
      if (mode === "daily" && store.days[todayNo] && store.days[todayNo].k === game.k) {
        guesses = store.days[todayNo].guesses || [];
        stage = Math.min(5, guesses.length);
        if (store.days[todayNo].done) {
          paintCanvas(); paintPips(); paintClues();
          finish(!!store.days[todayNo].won);
          paintStats();
          return;
        }
      }
      paintCanvas();
      paintPips();
      paintClues();
      paintStats();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var pick = $("button[aria-selected='true']", suggest);
      applyGuess(pick ? pick.getAttribute("data-title") : input.value, false);
    });
    input.addEventListener("input", function () { renderSuggest(input.value); });
    input.addEventListener("keydown", function (e) {
      var buttons = suggest.querySelectorAll("button");
      if (e.key === "ArrowDown" && buttons.length) {
        e.preventDefault();
        active = Math.min(buttons.length - 1, active + 1);
      } else if (e.key === "ArrowUp" && buttons.length) {
        e.preventDefault();
        active = Math.max(0, active - 1);
      } else return;
      buttons.forEach(function (b, i) { b.setAttribute("aria-selected", i === active ? "true" : "false"); });
    });
    suggest.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      applyGuess(b.getAttribute("data-title"), false);
    });
    $("[data-mc-skip]", mount).addEventListener("click", function () { applyGuess("", true); });
    $("[data-mc-practice]", mount).addEventListener("click", function () {
      startRound(pickPractice(pool, game), "practice");
    });

    function paintLive(stats, note) {
      var liveText = stats && stats.ok !== false
        ? (stats.total_plays || 0) + " plays today · " + (stats.solve_rate || 0) + "% global solve rate"
        : (note || "Global Mystery Cart stats are offline. Local streaks still work.");
      if (liveEl) liveEl.textContent = liveText;
      var aside = document.getElementById("mysteryLiveCount");
      if (aside) aside.textContent = liveText;
      var box = $("[data-mc-global]", resultBox);
      if (box && stats) box.outerHTML = globalHTML(stats, note);
    }
    function reportMystery(didWin, guessCount) {
      loadLive(function (L) {
        var day = mysteryDay();
        var mountGlobal = function (stats, note) {
          if (!$("[data-mc-global]", resultBox)) {
            resultBox.insertAdjacentHTML("beforeend", globalHTML(stats, note));
          } else paintLive(stats, note);
          paintLive(stats, note);
        };
        if (!L) {
          mountGlobal({}, "Global stats are offline. Your result is saved on this device.");
          return;
        }
        var after = function (stats) {
          mountGlobal(stats && stats.ok ? stats : {}, stats && stats.ok ? "" : "Global stats are offline. Your result is saved on this device.");
        };
        if (L.mysteryPosted(day)) {
          L.mysteryGet(day).then(after);
          return;
        }
        var payload = { day: day, won: !!didWin };
        if (didWin) payload.guesses = Math.max(1, Math.min(5, guessCount || 1));
        L.mysteryPost(payload).then(function (res) {
          if (res && res.ok) L.markMysteryPosted(day);
          after(res);
        });
      });
    }
    loadLive(function (L) {
      if (!L) {
        if (liveEl) liveEl.textContent = "Global Mystery Cart stats are offline. Local streaks still work.";
        return;
      }
      L.mysteryGet(mysteryDay()).then(function (res) {
        paintLive(res && res.ok ? res : null);
      });
    });

    var daily = pickDaily(pool, todayNo);
    startRound(daily, "daily");

    if (!compact) {
      var archive = document.getElementById("mysteryArchive");
      if (archive) {
        var items = [];
        for (var n = todayNo - 1; n >= 1 && n >= todayNo - 14; n--) {
          var g = pickDaily(pool, n);
          var rec = store.days[n];
          items.push(
            "<li><span>Mystery Cart #" + n + (rec && rec.done ? (rec.won ? " · solved" : " · missed") : "") +
            '</span><a href="/game/' + esc(g.k) + '.html">' + esc(g.d || g.t) + "</a></li>"
          );
        }
        archive.innerHTML = items.length
          ? "<h2>Recent carts</h2><ol>" + items.join("") + "</ol>"
          : "<h2>Recent carts</h2><p>Puzzle #1 is live today. Past carts will land here after the first day.</p>";
      }
    }

    root.NPMysteryCart = {
      stage: function () { return Number(canvas.getAttribute("data-stage") || 0); },
      zoom: function () { return Number(canvas.getAttribute("data-zoom") || 0); },
      pixel: function () { return Number(canvas.getAttribute("data-pixel") || 0); },
      clues: function () { return cluesEl.children.length; },
      skip: function () { applyGuess("", true); },
      gameKey: function () { return game && game.k; }
    };
  }

  function init() {
    var mounts = document.querySelectorAll("[data-mystery-cart]");
    if (!mounts.length) return;
    Promise.all([
      loadJSON("/data/shelf-games.json"),
      loadJSON("/data/review-blurbs.json").catch(function () { return { games: {} }; })
    ]).then(function (pack) {
      var shelf = pack[0] || { systems: [], games: [] };
      var pool = (shelf.games || []).filter(function (g) { return g && g.ph && g.i && g.k; });
      if (!pool.length) pool = shelf.games || [];
      var data = { pool: pool, systems: shelf.systems || [], blurbs: (pack[1] && pack[1].games) || {} };
      mounts.forEach(function (m) { boot(m, data); });
    }).catch(function () {
      mounts.forEach(function (m) {
        m.innerHTML = '<p class="mc-status">Mystery Cart could not load the shelf.</p>';
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
