/* Shared behavior for proto-1.html … proto-5.html.
   Real shelf data, Phoenix date, no invented names.
   The live homepage (index.html) does not use this file. */
(function () {
  "use strict";

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var ERAS = [
    ["now", "Now"],
    ["1984", "1984"],
    ["1996", "1996"],
    ["1999", "1999"],
    ["2004", "2004"],
    ["2007", "2007"],
    ["2011", "2011"]
  ];
  var GUESS_KEY = "np-shelf-guess-v1";

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function phoenix(now) { return new Date((now || Date.now()) - 7 * 3600e3); }
  function ymd(d) {
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function md(d) { return pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function addDays(d, n) {
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
  }
  function pretty(iso) {
    var p = String(iso).split("-");
    if (p.length < 3) return iso;
    return MONTHS[(+p[1] || 1) - 1] + " " + (+p[2]);
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function src(p) {
    if (!p) return "";
    p = String(p);
    if (/^javascript:/i.test(p)) return "";
    if (/^https?:\/\//i.test(p)) return p;
    if (p.charAt(0) === "/") return p;
    return "/" + p;
  }
  function gameHref(g) {
    if (g.href) return src(g.href);
    return "/game/" + encodeURIComponent(g.k) + ".html";
  }
  function byKey(list) {
    var m = {};
    list.forEach(function (g) { if (g.k) m[g.k] = g; });
    return m;
  }

  function readGuess() {
    try { return JSON.parse(localStorage.getItem(GUESS_KEY) || "null"); }
    catch (e) { return null; }
  }
  function writeGuess(o) {
    try { localStorage.setItem(GUESS_KEY, JSON.stringify(o)); } catch (e) {}
  }

  function nextMidnight(now) {
    var ph = phoenix(now);
    return Date.UTC(ph.getUTCFullYear(), ph.getUTCMonth(), ph.getUTCDate() + 1, 7, 0, 0);
  }
  function countdown(now) {
    var ms = Math.max(0, nextMidnight(now) - now);
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    return h + "h " + pad(m) + "m";
  }

  function hideBroken() {
    document.addEventListener("error", function (e) {
      var t = e.target;
      if (!t || t.tagName !== "IMG") return;
      var card = t.closest("[data-hide]");
      if (card) card.hidden = true;
    }, true);
  }

  function fillDates(ph) {
    var label = DAYS[ph.getUTCDay()] + ", " + MONTHS[ph.getUTCMonth()] + " " + ph.getUTCDate() + ", " + ph.getUTCFullYear();
    document.querySelectorAll("[data-np-date]").forEach(function (el) { el.textContent = label; });
  }

  function renderGotd(el, g, sys) {
    if (!el || !g) return;
    el.innerHTML =
      '<a class="np-gotd-link" href="' + esc(gameHref(g)) + '">' +
        '<img src="' + esc(src(g.i)) + '" alt="' + esc(g.d || g.t) + ' box art" width="300" height="400" decoding="async">' +
        '<span class="np-gotd-copy"><span class="np-k">Game of the Day</span>' +
        '<strong>' + esc(g.d || g.t) + '</strong>' +
        '<em>' + esc(sys) + (g.y ? " · " + esc(g.y) : "") + (g.g ? " · " + esc(g.g) : "") + '</em>' +
        '<span class="np-go">See it on the shelf</span></span></a>';
  }

  function renderOtd(el, rows, year) {
    if (!el) return;
    if (!rows.length) {
      el.innerHTML = '<p class="np-empty">Nothing on the shelf has a birthday today.</p>';
      return;
    }
    el.innerHTML = rows.map(function (row) {
      var age = year - row.y;
      var when = row.today
        ? (age <= 0 ? "out today" : "turns " + age + " today")
        : pretty("2000-" + row.md) + " · " + (age <= 0 ? "new" : "turns " + age);
      return '<li data-hide><a href="' + esc(src(row.href)) + '">' +
        '<img src="' + esc(src(row.img)) + '" alt="" width="90" height="120" loading="lazy" decoding="async">' +
        '<span><b>' + esc(row.title) + '</b><i>' + esc(row.system || "") + '</i>' +
        '<em>' + esc(when) + '</em></span></a></li>';
    }).join("");
  }

  function renderNew(el, items) {
    if (!el) return;
    el.innerHTML = items.map(function (it) {
      var kind = it.category || it.type || "";
      return '<li data-hide><a href="' + esc(it.url || "#") + '">' +
        (it.image ? '<img src="' + esc(src(it.image)) + '" alt="" width="140" height="180" loading="lazy" decoding="async">' : "") +
        '<span><b>' + esc(it.title) + '</b>' +
        '<em>' + esc(pretty(it.date || "")) + (kind ? " · " + esc(kind) : "") + '</em></span></a></li>';
    }).join("") || '<li class="np-empty">No new additions in the feed.</li>';
  }

  function renderAisle(el, games, systems) {
    if (!el) return;
    el.innerHTML = games.map(function (g) {
      var sys = systems[g.s] ? systems[g.s].n : "";
      return '<a class="np-box" data-hide href="' + esc(gameHref(g)) + '">' +
        '<img src="' + esc(src(g.i)) + '" alt="' + esc(g.d || g.t) + '" width="120" height="160" loading="lazy" decoding="async">' +
        '<span>' + esc(g.d || g.t) + '</span><i>' + esc(sys) + '</i></a>';
    }).join("");
  }

  function showHit(el, title, g, sys, href) {
    if (!el) return;
    el.hidden = false;
    el.innerHTML = '<p class="np-k">' + esc(title) + '</p>' +
      (g ? '<a class="np-hit" data-hide href="' + esc(href || gameHref(g)) + '">' +
        '<img src="' + esc(src(g.i || g.img)) + '" alt="" width="90" height="120">' +
        '<span><b>' + esc(g.d || g.t || g.title) + '</b><i>' + esc(sys || g.system || "") + '</i></span></a>'
        : '<p class="np-empty">Not on the shelf.</p>');
  }

  function wireSearch(games, systems) {
    var input = document.getElementById("np-q");
    var verdict = document.getElementById("np-verdict");
    var lucky = document.getElementById("np-lucky");
    var what = document.getElementById("np-what");
    if (!input || !verdict) return;

    function matches(q) {
      q = q.trim().toLowerCase();
      if (!q) return [];
      return games.filter(function (g) {
        var sys = systems[g.s] ? systems[g.s].n : "";
        return (g.d || g.t || "").toLowerCase().indexOf(q) !== -1 || sys.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 8);
    }
    function list(title, rows) {
      verdict.hidden = false;
      if (!rows.length) {
        verdict.innerHTML = '<p class="np-k">' + esc(title) + '</p><p class="np-empty">Not on the shelf.</p>';
        return;
      }
      verdict.innerHTML = '<p class="np-k">' + esc(title) + '</p><ul class="np-hits">' + rows.map(function (g) {
        var sys = systems[g.s] ? systems[g.s].n : "";
        return '<li data-hide><a href="' + esc(gameHref(g)) + '"><img src="' + esc(src(g.i)) + '" alt="" width="70" height="94">' +
          '<span><b>' + esc(g.d || g.t) + '</b><i>' + esc(sys) + (g.y ? " · " + esc(g.y) : "") + '</i></span></a></li>';
      }).join("") + "</ul>";
    }
    input.addEventListener("input", function () {
      var q = input.value;
      if (!q.trim()) { verdict.hidden = true; verdict.innerHTML = ""; return; }
      list("On the shelf", matches(q));
    });
    var form = document.getElementById("np-search");
    if (form) form.addEventListener("submit", function (e) { e.preventDefault(); });

    function pickOne(pred, title) {
      var pool = games.filter(pred);
      if (!pool.length) pool = games;
      var g = pool[Math.floor(Math.random() * pool.length)];
      var sys = systems[g.s] ? systems[g.s].n : "";
      showHit(verdict, title, g, sys);
    }
    if (lucky) lucky.addEventListener("click", function () { pickOne(function () { return true; }, "Random game"); });
    if (what) what.addEventListener("click", function () {
      pickOne(function (g) { return !g.b; }, "What should I play?");
    });
  }

  function wireGuess(root, answer, choices, today, saved) {
    if (!root) return;
    var cropPos = 38 + (hash("crop|" + today) % 24);
    var done = saved && saved.date === today;
    root.innerHTML =
      '<p class="np-k">Guess the Game</p>' +
      '<div class="np-crop' + (done ? " is-open" : "") + '"><img src="' + esc(src(answer.i)) + '" alt="" style="object-position:' + cropPos + '% ' + ((cropPos * 3) % 80) + '%"></div>' +
      '<div class="np-choices"></div>' +
      '<p class="np-guess-msg"></p>' +
      '<p class="np-count"></p>' +
      '<button type="button" class="np-copy" hidden>Copy result</button>';
    var box = root.querySelector(".np-choices");
    var msg = root.querySelector(".np-guess-msg");
    var count = root.querySelector(".np-count");
    var copy = root.querySelector(".np-copy");
    var crop = root.querySelector(".np-crop");
    var img = root.querySelector(".np-crop img");

    function tick() {
      count.textContent = "Come back tomorrow · " + countdown(Date.now());
    }
    tick();
    setInterval(tick, 30000);

    function shareText(ok, streak) {
      return "Guess the Game\n" + pretty(today) + "\n" + (ok ? "🟩" : "🟥") + "\nStreak " + streak + "\nthenostalgiapro.com";
    }
    function finish(ok, streak, picked) {
      crop.classList.add("is-open");
      img.alt = answer.d || answer.t;
      msg.textContent = ok ? "Yes. " + (answer.d || answer.t) + "." : "It was " + (answer.d || answer.t) + ".";
      box.querySelectorAll("button").forEach(function (b) {
        b.disabled = true;
        if (b.dataset.k === answer.k) b.classList.add("is-yes");
        else if (picked && b.dataset.k === picked) b.classList.add("is-no");
      });
      copy.hidden = false;
      copy.dataset.text = shareText(ok, streak);
    }
    choices.forEach(function (g) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.k = g.k;
      b.textContent = g.d || g.t;
      b.addEventListener("click", function () {
        if (readGuess() && readGuess().date === today) return;
        var ok = g.k === answer.k;
        var prev = readGuess();
        var yday = ymd(addDays(phoenix(Date.now()), -1));
        var streak = ok ? 1 : 0;
        if (prev && prev.date === yday && prev.ok && ok) streak = (prev.streak || 0) + 1;
        writeGuess({ date: today, ok: ok, streak: streak });
        finish(ok, streak, g.k);
      });
      box.appendChild(b);
    });
    if (done) finish(!!saved.ok, saved.streak || 0, null);
    copy.addEventListener("click", function () {
      var text = copy.dataset.text || "";
      function okCopy() { copy.textContent = "Copied"; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(okCopy, fallback);
      } else fallback();
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); okCopy(); } catch (e) {}
        ta.remove();
      }
    });
  }

  function wireTime() {
    var panel = document.getElementById("np-tm-panel");
    if (!panel) return;
    panel.innerHTML = ERAS.map(function (e) {
      return '<button type="button" data-era="' + e[0] + '">' + esc(e[1]) + '</button>';
    }).join("");
    function apply(id) {
      if (id === "now") document.documentElement.removeAttribute("data-era");
      else document.documentElement.setAttribute("data-era", id);
      try { localStorage.setItem("np-era", id); } catch (e) {}
      panel.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.era === id ? "true" : "false");
      });
      var name = document.getElementById("np-era-name");
      if (name) {
        name.hidden = id === "now";
        name.textContent = id === "now" ? "" : "Time Machine · " + id;
      }
    }
    var cur = "now";
    try { cur = localStorage.getItem("np-era") || "now"; } catch (e) {}
    if (!ERAS.some(function (e) { return e[0] === cur; })) cur = "now";
    if (/[?&]shot=1/.test(location.search)) cur = "now";
    apply(cur);
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-era]");
      if (!b) return;
      apply(b.dataset.era);
      panel.hidden = true;
      document.querySelectorAll(".js-tm").forEach(function (btn) { btn.setAttribute("aria-expanded", "false"); });
    });
    document.querySelectorAll(".js-tm").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (btn.tagName === "A") e.preventDefault();
        panel.hidden = !panel.hidden;
        var open = panel.hidden ? "false" : "true";
        document.querySelectorAll(".js-tm").forEach(function (b) { b.setAttribute("aria-expanded", open); });
      });
    });
  }

  function bootCrt() {
    var crt = document.getElementById("np-crt");
    if (!crt) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || /[?&]shot=1/.test(location.search)) { crt.remove(); return; }
    setTimeout(function () { crt.classList.add("is-off"); }, 1400);
    setTimeout(function () { crt.remove(); }, 2000);
  }

  var fix = document.createElement("style");
  fix.textContent = "[hidden]{display:none !important}.np-gotd-copy em{display:block}.np-gotd-copy .np-go{display:inline-block;margin-top:8px}";
  document.head.appendChild(fix);
  hideBroken();
  bootCrt();
  wireTime();

  var ph = phoenix(Date.now());
  var today = ymd(ph);
  fillDates(ph);

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/on-this-day/shelf.json").then(function (r) { return r.json(); }),
    fetch("/data/new-this-week.json").then(function (r) { return r.json(); })
  ]).then(function (all) {
    var shelf = all[0], ann = all[1], news = all[2];
    var systems = shelf.systems || [];
    var games = (shelf.games || []).filter(function (g) { return g && g.k && g.i; });
    var roll = rng(hash("gotd|" + today));
    var gotd = games[Math.floor(roll() * games.length)];
    var guessRoll = rng(hash("guess|" + today));
    var guess = games[Math.floor(guessRoll() * games.length)];
    if (guess && gotd && guess.k === gotd.k) guess = games[(games.indexOf(guess) + 1) % games.length];
    var aisleRoll = rng(hash("aisle|" + today));
    var aisle = [];
    var guard = 0;
    while (aisle.length < 8 && guard < 40) {
      var g = games[Math.floor(aisleRoll() * games.length)];
      guard++;
      if (!g || g.k === gotd.k || g.k === guess.k) continue;
      if (aisle.some(function (x) { return x.k === g.k; })) continue;
      aisle.push(g);
    }

    renderGotd(document.getElementById("np-gotd"), gotd, systems[gotd.s] ? systems[gotd.s].n : "");
    renderAisle(document.getElementById("np-aisle"), aisle, systems);

    var days = (ann && ann.days) || {};
    var rows = [];
    (days[md(ph)] || []).forEach(function (item) {
      rows.push({ today: true, md: md(ph), y: item.y, title: item.title, system: item.system, href: item.href, img: item.img });
    });
    for (var n = -3; n <= 3 && rows.length < 4; n++) {
      if (n === 0) continue;
      var d = addDays(ph, n);
      (days[md(d)] || []).forEach(function (item) {
        if (rows.length >= 4) return;
        rows.push({ today: false, md: md(d), y: item.y, title: item.title, system: item.system, href: item.href, img: item.img });
      });
    }
    var otdLabel = document.getElementById("np-otd-k");
    if (otdLabel) otdLabel.textContent = rows[0] && rows[0].today ? "On This Day" : "On This Day · this week";
    renderOtd(document.getElementById("np-otd"), rows, ph.getUTCFullYear());

    var skip = {};
    (news.excludeFromPurchases || []).forEach(function (e) { if (e.url) skip[e.url] = 1; });
    var fresh = (news.items || []).filter(function (it) {
      if (!it || it.type === "x") return false;
      if (it.url && skip[it.url]) return false;
      return it.type === "site" || it.type === "game" || it.type === "purchase";
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 6);
    renderNew(document.getElementById("np-new"), fresh);

    var wrong = games.filter(function (g) { return g.k !== guess.k; });
    var choices = [guess];
    var cr = rng(hash("choices|" + today));
    while (choices.length < 4 && wrong.length) {
      var i = Math.floor(cr() * wrong.length);
      choices.push(wrong.splice(i, 1)[0]);
    }
    for (var c = choices.length - 1; c > 0; c--) {
      var j = Math.floor(cr() * (c + 1));
      var tmp = choices[c]; choices[c] = choices[j]; choices[j] = tmp;
    }
    wireGuess(document.getElementById("np-guess"), guess, choices, today, readGuess());
    wireSearch(games, systems);
  }).catch(function () {
    var v = document.getElementById("np-verdict");
    if (v) { v.hidden = false; v.textContent = "The shelf data did not load."; }
  });
})();
