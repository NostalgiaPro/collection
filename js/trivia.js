/* Shelf Trivia: 10 rounds from the real 870-game shelf and 71 Honest and Unpopular Reviews.
   No invented years, consoles, conditions, or scores. */
(function () {
  "use strict";

  var BEST_KEY = "np-trivia-best";
  var STREAK_KEY = "np-trivia-streak";
  var DAY_KEY = "np-trivia-day";
  var OWNED = {
    "NES": "NES",
    "Famicom": "Famicom",
    "SNES": "SNES",
    "Nintendo 64": "Nintendo 64",
    "GameCube": "GameCube",
    "Game Boy Color": "Game Boy Color",
    "Nintendo DS": "Nintendo DS",
    "Nintendo 3DS": "Nintendo 3DS",
    "Wii": "Wii",
    "Nintendo Switch": "Nintendo Switch",
    "Nintendo Switch 2": "Nintendo Switch 2",
    "PlayStation 1": "PlayStation",
    "PlayStation 2": "PlayStation 2",
    "PlayStation 3": "PlayStation 3",
    "PlayStation 4": "PlayStation 4",
    "Xbox": "Xbox",
    "Xbox 360": "Xbox 360",
    "Xbox One": "Xbox One",
    "Xbox Series X/S": "Xbox Series X|S",
    "Sega Genesis": "Sega Genesis",
    "Sega Dreamcast": "Sega Dreamcast",
    "Sega Saturn": "Sega Saturn",
    "Atari 7800+": "Atari 7800+",
    "PC": "PC"
  };
  var OWNED_NAMES = Object.keys(OWNED);
  var SCORE_POOL = [1, 3, 3.5, 4, 4.5, 5];

  var els = {
    hudRound: document.getElementById("hudRound"),
    hudScore: document.getElementById("hudScore"),
    hudBest: document.getElementById("hudBest"),
    hudStreak: document.getElementById("hudStreak"),
    stage: document.getElementById("triviaStage"),
    start: document.getElementById("startTrivia"),
    canvas: document.getElementById("xCard"),
    preview: document.getElementById("xPreview"),
    download: document.getElementById("downloadCard"),
    cardStage: document.getElementById("cardStage")
  };

  var state = {
    shelf: null,
    reviews: [],
    games: [],
    round: 0,
    score: 0,
    questions: [],
    thumbs: [],
    locked: false,
    best: 0,
    streak: 0
  };

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function yesterdayStamp() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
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
    var today = todayStamp();
    var last = localStorage.getItem(DAY_KEY);
    if (last !== today) {
      state.streak = last === yesterdayStamp() ? (state.streak || 0) + 1 : 1;
      localStorage.setItem(STREAK_KEY, String(state.streak));
      localStorage.setItem(DAY_KEY, today);
    } else if (!state.streak) {
      state.streak = 1;
      localStorage.setItem(STREAK_KEY, "1");
    }
  }

  function paintHud() {
    if (els.hudRound) els.hudRound.textContent = state.round ? state.round + " / 10" : "Ready";
    if (els.hudScore) els.hudScore.textContent = String(state.score);
    if (els.hudBest) els.hudBest.textContent = state.best + " / 10";
    if (els.hudStreak) els.hudStreak.textContent = String(state.streak || 0);
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function condCls(c) {
    c = String(c || "").toLowerCase();
    if (c === "cib" || c === "cib+") return "cib";
    if (c === "loose") return "loose";
    return "";
  }

  function condLabel(cls) {
    return cls === "cib" ? "Complete in Box" : "Loose";
  }

  function photo(game) {
    return "/" + String(game.i || "").replace(/^\//, "");
  }

  function thumb(game) {
    return "/images/thumbs/" + game.k + ".webp";
  }

  function nearbyYears(year) {
    var pool = [];
    [-3, -2, -1, 1, 2, 3, 4, -4].forEach(function (d) {
      var y = year + d;
      if (y >= 1977 && y <= 2026 && pool.indexOf(y) === -1) pool.push(y);
    });
    return shuffle(pool).slice(0, 3).concat([year]);
  }

  function yearQuestion(game) {
    var choices = shuffle(nearbyYears(game.y)).map(String);
    return {
      type: "year",
      kicker: "Release Year",
      prompt: "What year did this copy hit shelves?",
      clue: game.t + " · " + game.sys,
      photo: photo(game),
      alt: game.t + ", my physical copy",
      choices: choices,
      answer: String(game.y),
      explain: game.t + " released in " + game.y + ".",
      thumb: thumb(game)
    };
  }

  function consoleQuestion(game) {
    var correct = OWNED[game.sys];
    var others = shuffle(OWNED_NAMES.filter(function (n) { return n !== game.sys; })).slice(0, 3).map(function (n) { return OWNED[n]; });
    var clueBits = [];
    if (game.y) clueBits.push("Released in " + game.y);
    if (game.g) clueBits.push(game.g);
    if (condCls(game.c)) clueBits.push(condLabel(condCls(game.c)) + " on my shelf");
    return {
      type: "console",
      kicker: "Which Console?",
      prompt: "Which of my owned consoles is this copy on?",
      clue: game.t + (clueBits.length ? " · " + clueBits.join(" · ") : ""),
      photo: photo(game),
      alt: game.t + ", my physical copy",
      choices: shuffle(others.concat([correct])),
      answer: correct,
      explain: "My copy of " + game.t + " is on " + game.sys + ".",
      thumb: thumb(game)
    };
  }

  function shelfQuestion(game) {
    var cls = condCls(game.c);
    return {
      type: "shelf",
      kicker: "Shelf Check",
      prompt: "Does RC own this Complete in Box or Loose?",
      clue: game.t + " · " + game.sys + (game.y ? " · " + game.y : ""),
      photo: photo(game),
      alt: game.t + ", my physical copy",
      choices: ["Complete in Box", "Loose"],
      answer: condLabel(cls),
      explain: "My copy of " + game.t + " is " + condLabel(cls).toLowerCase() + ".",
      thumb: thumb(game)
    };
  }

  function verdictQuestion(review, game) {
    var score = Number(review.score);
    var distractors = shuffle(SCORE_POOL.filter(function (n) { return n !== score; })).slice(0, 3);
    var img = review.image || (game ? photo(game) : "");
    return {
      type: "verdict",
      kicker: "RC's Verdict",
      prompt: "What score did I give this out of 5?",
      clue: review.title + (review.systems && review.systems[0] ? " · " + review.systems[0] : "") + " · Honest and Unpopular Review #" + review.n,
      photo: img,
      alt: review.title + " review photo",
      choices: shuffle(distractors.concat([score])).map(function (n) { return n + " / 5"; }),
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
    if (hits.length) return hits[0];
    return state.games.filter(function (g) { return String(g.t).toLowerCase() === title; })[0] || null;
  }

  function buildRound() {
    var yearPool = state.games.filter(function (g) { return g.y && g.i; });
    var consolePool = state.games.filter(function (g) { return OWNED[g.sys] && g.i; });
    var shelfPool = state.games.filter(function (g) { return condCls(g.c) && g.i; });
    var reviewPool = state.reviews.filter(function (r) { return r && r.score != null && r.image; });
    var used = {};
    function take(pool) {
      var open = pool.filter(function (g) { return !used[g.k || g.n]; });
      var item = pick(open.length ? open : pool);
      used[item.k || item.n] = true;
      return item;
    }
    var qs = [];
    qs.push(yearQuestion(take(yearPool)));
    qs.push(yearQuestion(take(yearPool)));
    qs.push(yearQuestion(take(yearPool)));
    qs.push(consoleQuestion(take(consolePool)));
    qs.push(consoleQuestion(take(consolePool)));
    qs.push(consoleQuestion(take(consolePool)));
    qs.push(shelfQuestion(take(shelfPool)));
    qs.push(shelfQuestion(take(shelfPool)));
    var r1 = take(reviewPool);
    var r2 = take(reviewPool);
    qs.push(verdictQuestion(r1, matchReviewGame(r1)));
    qs.push(verdictQuestion(r2, matchReviewGame(r2)));
    return shuffle(qs);
  }

  function rankFor(score) {
    if (score >= 10) return "Shelf Legend";
    if (score >= 8) return "CIB Collector";
    if (score >= 6) return "Loose Cart Regular";
    if (score >= 4) return "Bargain Bin Scout";
    return "Just Getting Started";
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
    var buttons = els.stage.querySelectorAll(".np-trivia-answers button");
    buttons.forEach(function (b) {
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
    saveRun(state.score);
    paintHud();
    var rank = rankFor(state.score);
    els.stage.innerHTML =
      '<div class="np-trivia-result">' +
        '<p class="np-kicker">Run complete</p>' +
        "<h2>" + state.score + " / 10</h2>" +
        "<p class=\"np-standfirst\">" + rank + ". Personal best " + state.best + "/10. Daily streak " + state.streak + ".</p>" +
        '<div class="np-play-links">' +
          '<button type="button" class="np-play-btn hot" id="playAgain">Play another 10</button>' +
          '<a href="/arcade.html">Back to the arcade</a>' +
        "</div>" +
      "</div>";
    document.getElementById("playAgain").addEventListener("click", start);
    if (els.cardStage) els.cardStage.hidden = false;
    if (window.NPCard && els.canvas) {
      NPCard.drawTrivia(els.canvas, {
        title: "Shelf Trivia",
        kicker: "10 rounds from my real shelf and 71 reviews",
        score: state.score,
        best: state.best,
        streak: state.streak,
        rank: rank,
        thumbs: state.thumbs
      }).then(function () {
        NPCard.preview(els.canvas, els.preview);
        els.canvas.setAttribute("data-score", String(state.score));
      });
    }
  }

  function start() {
    state.round = 0;
    state.score = 0;
    state.thumbs = [];
    state.questions = buildRound();
    if (els.cardStage) els.cardStage.hidden = true;
    renderQuestion();
  }

  function loadJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }

  function boot() {
    loadStore();
    Promise.all([
      loadJSON("/data/shelf-games.json"),
      loadJSON("/data/reviews-index.json")
    ]).then(function (pack) {
      state.shelf = pack[0];
      var names = (pack[0].systems || []).map(function (s) { return s.n; });
      state.games = (pack[0].games || []).map(function (g) {
        return {
          t: g.d || g.t,
          k: g.k,
          i: g.i,
          y: g.y,
          c: g.c,
          g: g.g,
          sys: names[g.s] || ""
        };
      });
      state.reviews = pack[1] || [];
      if (els.start) els.start.addEventListener("click", start);
      if (els.download) {
        els.download.addEventListener("click", function () {
          if (window.NPCard && els.canvas && els.canvas.getAttribute("data-ready") === "1") {
            NPCard.download(els.canvas, "nostalgia-pro-shelf-trivia.png");
          }
        });
      }
      if (location.search.indexOf("autostart=1") !== -1) start();
    }).catch(function () {
      els.stage.innerHTML = '<p class="np-note">The shelf data did not load. Refresh and try again.</p>';
    });
  }

  window.NPTrivia = {
    start: start,
    state: state,
    finishNow: function () {
      if (!state.questions.length) start();
      state.round = 10;
      finish();
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
