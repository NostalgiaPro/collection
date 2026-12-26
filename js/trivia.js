/* Daily photo trivia: 10 questions seeded by the Arizona calendar day.
   Practice mode stays endless. Photos are RC's real physical copies. */
(function () {
  "use strict";

  var BEST_KEY = "np-trivia-best";
  var STREAK_KEY = "np-trivia-streak";
  var DAY_KEY = "np-trivia-day";
  var DAILY_DONE = "np-trivia-daily-done.";
  var OWNED = {
    "NES": "NES", "Famicom": "Famicom", "SNES": "SNES", "Nintendo 64": "Nintendo 64",
    "GameCube": "GameCube", "Game Boy Color": "Game Boy Color", "Nintendo DS": "Nintendo DS",
    "Nintendo 3DS": "Nintendo 3DS", "Wii": "Wii", "Nintendo Switch": "Nintendo Switch",
    "Nintendo Switch 2": "Nintendo Switch 2", "PlayStation 1": "PlayStation",
    "PlayStation 2": "PlayStation 2", "PlayStation 3": "PlayStation 3", "PlayStation 4": "PlayStation 4",
    "Xbox": "Xbox", "Xbox 360": "Xbox 360", "Xbox One": "Xbox One", "Xbox Series X/S": "Xbox Series X|S",
    "Sega Genesis": "Sega Genesis", "Sega Dreamcast": "Sega Dreamcast", "Sega Saturn": "Sega Saturn",
    "Atari 7800+": "Atari 7800+", "PC": "PC"
  };
  var OWNED_NAMES = Object.keys(OWNED);
  var SCORE_POOL = [1, 3, 3.5, 4, 4.5, 5];

  var els = {
    hudRound: document.getElementById("hudRound"),
    hudScore: document.getElementById("hudScore"),
    hudBest: document.getElementById("hudBest"),
    hudStreak: document.getElementById("hudStreak"),
    hudTime: document.getElementById("hudTime"),
    stage: document.getElementById("triviaStage"),
    start: document.getElementById("startTrivia"),
    practice: document.getElementById("practiceTrivia"),
    canvas: document.getElementById("xCard"),
    preview: document.getElementById("xPreview"),
    download: document.getElementById("downloadCard"),
    cardStage: document.getElementById("cardStage"),
    board: document.getElementById("triviaBoard"),
    tag: document.getElementById("triviaTag"),
    submit: document.getElementById("triviaSubmit")
  };

  var state = {
    shelf: null, reviews: [], games: [], round: 0, score: 0, questions: [],
    thumbs: [], locked: false, best: 0, streak: 0, mode: "daily",
    startedAt: 0, timer: null, elapsed: 0, day: ""
  };

  function azDay() {
    if (window.NPLive && NPLive.azStamp) return NPLive.azStamp();
    return new Date(Date.now() - 7 * 3600e3).toISOString().slice(0, 10);
  }
  function hashSeed(str) {
    var h = 2166136261;
    String(str).split("").forEach(function (ch) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619);
    });
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var arr = list.slice();
    var r = rand || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function pick(list, rand) {
    return list[Math.floor((rand || Math.random)() * list.length)];
  }
  function condCls(c) {
    c = String(c || "").toLowerCase();
    if (c === "cib" || c === "cib+") return "cib";
    if (c === "loose") return "loose";
    return "";
  }
  function condLabel(cls) { return cls === "cib" ? "Complete in Box" : "Loose"; }
  function photo(game) { return "/" + String(game.i || "").replace(/^\//, ""); }
  function thumb(game) { return "/images/thumbs/" + game.k + ".webp"; }

  function nearbyYears(year, rand) {
    var pool = [];
    [-3, -2, -1, 1, 2, 3, 4, -4].forEach(function (d) {
      var y = year + d;
      if (y >= 1977 && y <= 2026 && pool.indexOf(y) === -1) pool.push(y);
    });
    return shuffle(pool, rand).slice(0, 3).concat([year]);
  }
  function yearQuestion(game, rand) {
    return {
      type: "year", kicker: "Release Year",
      prompt: "What year did this copy hit shelves?",
      clue: game.t + " · " + game.sys, photo: photo(game),
      alt: game.t + ", my physical copy",
      choices: shuffle(nearbyYears(game.y, rand), rand).map(String),
      answer: String(game.y),
      explain: game.t + " released in " + game.y + ".",
      thumb: thumb(game)
    };
  }
  function consoleQuestion(game, rand) {
    var correct = OWNED[game.sys];
    var others = shuffle(OWNED_NAMES.filter(function (n) { return n !== game.sys; }), rand).slice(0, 3).map(function (n) { return OWNED[n]; });
    return {
      type: "console", kicker: "Which Console?",
      prompt: "Which of my owned consoles is this copy on?",
      clue: game.t, photo: photo(game), alt: game.t + ", my physical copy",
      choices: shuffle(others.concat([correct]), rand),
      answer: correct,
      explain: "My copy of " + game.t + " is on " + game.sys + ".",
      thumb: thumb(game)
    };
  }
  function shelfQuestion(game) {
    var cls = condCls(game.c);
    return {
      type: "shelf", kicker: "Shelf Check",
      prompt: "Does RC own this Complete in Box or Loose?",
      clue: game.t + " · " + game.sys, photo: photo(game),
      alt: game.t + ", my physical copy",
      choices: ["Complete in Box", "Loose"],
      answer: condLabel(cls),
      explain: "My copy of " + game.t + " is " + condLabel(cls).toLowerCase() + ".",
      thumb: thumb(game)
    };
  }
  function verdictQuestion(review, game, rand) {
    var score = Number(review.score);
    var distractors = shuffle(SCORE_POOL.filter(function (n) { return n !== score; }), rand).slice(0, 3);
    var img = review.image || (game ? photo(game) : "");
    return {
      type: "verdict", kicker: "RC's Verdict",
      prompt: "What score did I give this out of 5?",
      clue: review.title + " · Honest and Unpopular Review #" + review.n,
      photo: img, alt: review.title + " review photo",
      choices: shuffle(distractors.concat([score]), rand).map(function (n) { return n + " / 5"; }),
      answer: score + " / 5",
      explain: "I scored " + review.title + " " + score + " out of 5.",
      thumb: game ? thumb(game) : (review.image || "")
    };
  }
  function matchReviewGame(review) {
    var title = String(review.title || "").toLowerCase();
    var sys = (review.systems && review.systems[0]) || "";
    var hits = state.games.filter(function (g) {
      return String(g.t).toLowerCase() === title && (!sys || g.sys === sys);
    });
    return hits[0] || state.games.filter(function (g) { return String(g.t).toLowerCase() === title; })[0] || null;
  }

  function buildRound(rand) {
    var yearPool = state.games.filter(function (g) { return g.y && g.i; });
    var consolePool = state.games.filter(function (g) { return OWNED[g.sys] && g.i; });
    var shelfPool = state.games.filter(function (g) { return condCls(g.c) && g.i; });
    var reviewPool = state.reviews.filter(function (r) { return r && r.score != null && r.image; });
    var used = {};
    function take(pool) {
      var open = pool.filter(function (g) { return !used[g.k || g.n]; });
      var item = pick(open.length ? open : pool, rand);
      used[item.k || item.n] = true;
      return item;
    }
    var qs = [];
    qs.push(yearQuestion(take(yearPool), rand));
    qs.push(yearQuestion(take(yearPool), rand));
    qs.push(yearQuestion(take(yearPool), rand));
    qs.push(consoleQuestion(take(consolePool), rand));
    qs.push(consoleQuestion(take(consolePool), rand));
    qs.push(consoleQuestion(take(consolePool), rand));
    qs.push(shelfQuestion(take(shelfPool)));
    qs.push(shelfQuestion(take(shelfPool)));
    var r1 = take(reviewPool);
    var r2 = take(reviewPool);
    qs.push(verdictQuestion(r1, matchReviewGame(r1), rand));
    qs.push(verdictQuestion(r2, matchReviewGame(r2), rand));
    return shuffle(qs, rand);
  }

  function rankFor(score) {
    if (score >= 10) return "Shelf Legend";
    if (score >= 8) return "CIB Collector";
    if (score >= 6) return "Loose Cart Regular";
    if (score >= 4) return "Bargain Bin Scout";
    return "Just Getting Started";
  }
  function fmtTime(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    s = s % 60;
    return m + ":" + String(s).padStart(2, "0");
  }
  function paintHud() {
    if (els.hudRound) els.hudRound.textContent = state.round ? state.round + " / 10" : "Ready";
    if (els.hudScore) els.hudScore.textContent = String(state.score);
    if (els.hudBest) els.hudBest.textContent = state.best + " / 10";
    if (els.hudStreak) els.hudStreak.textContent = String(state.streak || 0);
    if (els.hudTime) els.hudTime.textContent = fmtTime(state.elapsed);
  }
  function tick() {
    state.elapsed = Date.now() - state.startedAt;
    paintHud();
  }
  function loadStore() {
    state.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    state.streak = Number(localStorage.getItem(STREAK_KEY) || 0) || 0;
    paintHud();
  }
  function saveRun(score) {
    if (score > state.best) {
      state.best = score;
      localStorage.setItem(BEST_KEY, String(score));
    }
    var today = azDay();
    var last = localStorage.getItem(DAY_KEY);
    var y = new Date(Date.now() - 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);
    if (last !== today) {
      state.streak = last === y ? (state.streak || 0) + 1 : 1;
      localStorage.setItem(STREAK_KEY, String(state.streak));
      localStorage.setItem(DAY_KEY, today);
    } else if (!state.streak) {
      state.streak = 1;
      localStorage.setItem(STREAK_KEY, "1");
    }
  }

  function renderQuestion() {
    var q = state.questions[state.round];
    state.locked = false;
    els.stage.innerHTML =
      '<p class="np-kicker">' + q.kicker + "</p>" +
      '<h2 class="np-trivia-q">' + q.prompt + "</h2>" +
      '<p class="np-trivia-clue">' + q.clue + "</p>" +
      (q.photo ? '<img class="np-trivia-photo" src="' + q.photo + '" alt="' + q.alt.replace(/"/g, "") + '" width="360" height="480">' : "") +
      '<div class="np-trivia-answers" id="triviaAnswers"></div>' +
      '<p class="np-trivia-feedback" id="triviaFeedback" role="status"></p>';
    var box = document.getElementById("triviaAnswers");
    q.choices.forEach(function (choice) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = choice;
      btn.addEventListener("click", function () { answer(choice, btn); });
      box.appendChild(btn);
    });
    paintHud();
  }

  function answer(choice, btn) {
    if (state.locked) return;
    state.locked = true;
    var q = state.questions[state.round];
    var right = String(choice) === String(q.answer);
    if (right) state.score += 1;
    state.thumbs.push(q.thumb);
    els.stage.querySelectorAll(".np-trivia-answers button").forEach(function (b) {
      b.disabled = true;
      if (b.textContent === q.answer) b.classList.add("is-right");
    });
    if (!right) btn.classList.add("is-wrong");
    document.getElementById("triviaFeedback").textContent = (right ? "Correct. " : "Not this time. ") + q.explain;
    paintHud();
    setTimeout(function () {
      state.round += 1;
      if (state.round >= 10) finish();
      else renderQuestion();
    }, 900);
  }

  function finish() {
    if (state.timer) clearInterval(state.timer);
    state.elapsed = Date.now() - state.startedAt;
    saveRun(state.score);
    if (state.mode === "daily") localStorage.setItem(DAILY_DONE + state.day, "1");
    paintHud();
    var rank = rankFor(state.score);
    els.stage.innerHTML =
      '<div class="np-trivia-result">' +
        '<p class="np-kicker">' + (state.mode === "daily" ? "Daily challenge complete" : "Practice run complete") + "</p>" +
        "<h2>" + state.score + " / 10</h2>" +
        "<p class=\"np-standfirst\">" + rank + ". Time " + fmtTime(state.elapsed) + ". Personal best " + state.best + "/10.</p>" +
        '<div class="np-play-links">' +
          '<button type="button" class="np-play-btn hot" id="playAgain">Play practice 10</button>' +
          '<a href="/arcade.html">Back to the arcade</a>' +
        "</div>" +
      "</div>";
    document.getElementById("playAgain").addEventListener("click", function () { start("practice"); });
    if (els.cardStage) els.cardStage.hidden = false;
    if (window.NPCard && els.canvas) {
      NPCard.drawTrivia(els.canvas, {
        title: "Shelf Photo Trivia",
        kicker: (state.mode === "daily" ? "Daily · " + state.day : "Practice") + " · real shelf photos",
        score: state.score, best: state.best, streak: state.streak, rank: rank, thumbs: state.thumbs
      }).then(function () {
        NPCard.preview(els.canvas, els.preview);
        els.canvas.setAttribute("data-score", String(state.score));
      });
    }
    submitScore();
    loadBoard();
  }

  function start(mode) {
    state.mode = mode || "daily";
    state.day = azDay();
    state.round = 0;
    state.score = 0;
    state.thumbs = [];
    state.elapsed = 0;
    state.startedAt = Date.now();
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(tick, 250);
    var rand = state.mode === "daily" ? rng(hashSeed("trivia-" + state.day)) : Math.random;
    state.questions = buildRound(rand);
    if (els.cardStage) els.cardStage.hidden = true;
    renderQuestion();
  }

  function loadJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }

  function boardHTML(title, entries) {
    entries = entries || [];
    if (!entries.length) return "<h3>" + title + "</h3><p class=\"np-lb-empty\">No scores posted yet. Finish a run and claim a tag.</p>";
    return "<h3>" + title + "</h3><table><thead><tr><th>#</th><th>Tag</th><th>Score</th><th>Time</th></tr></thead><tbody>" +
      entries.slice(0, 10).map(function (e, i) {
        return "<tr><td class=\"np-lb-rank\">" + (i + 1) + "</td><td>" + String(e.tag || "").replace(/[<>]/g, "") +
          "</td><td>" + (e.score || 0) + " / " + (e.total || 10) + "</td><td>" + fmtTime(e.time_ms || 0) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  function loadBoard() {
    if (!els.board) return;
    var L = window.NPLive;
    if (!L) {
      els.board.innerHTML = "<p class=\"np-lb-empty\">Leaderboard loads when the live board is reachable.</p>";
      return;
    }
    Promise.all([
      L.triviaLeaderboard("daily", azDay(), 10),
      L.triviaLeaderboard("alltime", azDay(), 10)
    ]).then(function (pack) {
      var daily = pack[0] && pack[0].ok ? pack[0].entries : [];
      var all = pack[1] && pack[1].ok ? pack[1].entries : [];
      els.board.innerHTML = boardHTML("Daily Top 10 · " + azDay(), daily) + boardHTML("All-Time Top 10", all);
    });
  }

  function submitScore() {
    var L = window.NPLive;
    if (!L || !els.tag) return;
    var tag = L.setTag(els.tag.value || L.getTag());
    if (!tag) return;
    L.triviaSubmit({
      day: state.day || azDay(),
      tag: tag,
      score: state.score,
      total: 10,
      time_ms: Math.round(state.elapsed)
    }).then(function () { loadBoard(); });
  }

  function boot() {
    loadStore();
    state.day = azDay();
    if (els.tag && window.NPLive) els.tag.value = NPLive.getTag();
    Promise.all([
      loadJSON("/data/shelf-games.json"),
      loadJSON("/data/reviews-index.json")
    ]).then(function (pack) {
      state.shelf = pack[0];
      var names = (pack[0].systems || []).map(function (s) { return s.n; });
      state.games = (pack[0].games || []).map(function (g) {
        return { t: g.d || g.t, k: g.k, i: g.i, y: g.y, c: g.c, g: g.g, sys: names[g.s] || "" };
      });
      state.reviews = pack[1] || [];
      if (els.start) els.start.addEventListener("click", function () { start("daily"); });
      if (els.practice) els.practice.addEventListener("click", function () { start("practice"); });
      if (els.download) {
        els.download.addEventListener("click", function () {
          if (window.NPCard && els.canvas && els.canvas.getAttribute("data-ready") === "1") {
            NPCard.download(els.canvas, "nostalgia-pro-shelf-trivia.png");
          }
        });
      }
      if (els.submit) els.submit.addEventListener("click", submitScore);
      loadBoard();
      if (location.search.indexOf("autostart=1") !== -1) start("daily");
    }).catch(function () {
      els.stage.innerHTML = '<p class="np-note">The shelf data did not load. Refresh and try again.</p>';
    });
  }

  window.NPTrivia = {
    start: start,
    state: state,
    finishNow: function () {
      if (!state.questions.length) start("practice");
      state.round = 10;
      finish();
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
