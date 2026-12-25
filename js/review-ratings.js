/* Live RC vs. The World community ratings for Honest and Unpopular Reviews. */
(function () {
  "use strict";

  var STORE = "npReviewRatings.v1";
  var STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
  var DEBATED = [
    { n: 9, label: "Predator, RC 1/5" },
    { n: 15, label: "Final Fantasy VII, RC 3/5" },
    { n: 11, label: "Ocarina of Time, RC 4/5" },
    { n: 18, label: "Super Mario 64, RC 4/5" },
    { n: 17, label: "Wave Race 64, RC 5/5" }
  ];

  var board = document.getElementById("npRcWorldBoard");
  var grid = document.getElementById("reviewGrid");
  if (!board && !grid) return;

  var ratings = {};
  var mine = loadMine();
  var liveOk = null;
  var busy = {};

  function loadMine() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || "null");
      if (raw && typeof raw === "object") return raw;
    } catch (e) {}
    return {};
  }
  function saveMine() {
    try { localStorage.setItem(STORE, JSON.stringify(mine)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function scoreText(n) {
    var v = Number(n);
    if (!isFinite(v)) return "";
    return (Math.round(v * 10) / 10) + "/5";
  }
  function reviewIdOf(card) {
    if (!card) return "";
    if (card.getAttribute("data-n")) return String(card.getAttribute("data-n"));
    var a = card.querySelector('a[href*="/reviews/no-"]');
    var href = a ? a.getAttribute("href") || "" : "";
    var m = /\/reviews\/no-(\d+)/i.exec(href);
    return m ? m[1] : "";
  }
  function titleOf(card) {
    var t = card && (card.querySelector(".np-title") || card.querySelector("h2"));
    return t ? t.textContent.trim() : "Review";
  }
  function rcScoreOf(card) {
    if (card && card.getAttribute("data-v") != null) return Number(card.getAttribute("data-v"));
    var el = card && card.querySelector(".np-score");
    var m = el ? /([0-9.]+)/.exec(el.textContent || "") : null;
    return m ? Number(m[1]) : null;
  }
  function rowOf(id) {
    var row = ratings[id] || {};
    var avg = Number(row.avg);
    var count = Number(row.count) || 0;
    return {
      avg: isFinite(avg) ? avg : null,
      count: count
    };
  }
  function worldLabel(id) {
    var row = rowOf(id);
    if (liveOk === null) return { avg: "Loading live score", count: "Checking the community board" };
    if (!liveOk) return { avg: "Board offline", count: "Local play still works" };
    if (!row.count) return { avg: "No ratings yet", count: "Cast the first rating" };
    return {
      avg: scoreText(row.avg),
      count: row.count + (row.count === 1 ? " rating" : " ratings")
    };
  }

  function pickerHTML(id) {
    var picked = mine[id];
    return '<div class="np-rate-pills" role="group" aria-label="Rate this review from 0.5 to 5.0">' +
      STEPS.map(function (n) {
        var on = Number(picked) === n;
        return '<button type="button" data-rate="' + n + '" data-review="' + esc(id) + '"' +
          (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" + n + "</button>";
      }).join("") +
      "</div>";
  }

  function blockHTML(id, rc) {
    var world = worldLabel(id);
    var yours = mine[id] != null ? "Your rating: " + scoreText(mine[id]) : "Tap a score from 0.5 to 5.0";
    return (
      '<div class="np-rc-world" data-review-id="' + esc(id) + '">' +
        '<div class="np-rc-world-scores">' +
          "<div><span>RC's Score</span><b>" + esc(scoreText(rc) || "n/a") + "</b></div>" +
          '<div><span>The World\'s Live Score</span><b class="np-world-avg">' + esc(world.avg) +
            '</b><small class="np-world-count">' + esc(world.count) + "</small></div>" +
        "</div>" +
        pickerHTML(id) +
        '<p class="np-rate-note">' + esc(yours) + "</p>" +
      "</div>"
    );
  }

  function paintBlock(host, id, rc) {
    if (!host) return;
    var old = host.querySelector('.np-rc-world[data-review-id="' + id + '"]');
    var html = blockHTML(id, rc);
    if (old) old.outerHTML = html;
    else host.insertAdjacentHTML("beforeend", html);
  }

  function mountCards() {
    if (grid) {
      Array.prototype.forEach.call(grid.querySelectorAll(".np-card"), function (card) {
        var id = reviewIdOf(card);
        var body = card.querySelector(".np-card-body");
        if (!id || !body) return;
        paintBlock(body, id, rcScoreOf(card));
      });
    }
    var spot = document.querySelector(".np-spot-flagship");
    if (spot) {
      var copy = spot.querySelector(".np-spot-copy");
      var id = reviewIdOf(spot);
      if (copy && id) {
      var old = copy.querySelector('.np-rc-world[data-review-id="' + id + '"]');
      var html = blockHTML(id, rcScoreOf(spot) || 4.5);
      if (old) old.outerHTML = html;
      else {
        var meta = copy.querySelector(".np-meta");
        if (meta) meta.insertAdjacentHTML("afterend", html);
        else copy.insertAdjacentHTML("beforeend", html);
      }
    }
    }
  }

  function ratedRows() {
    var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll(".np-card")) : [];
    var rows = [];
    cards.forEach(function (card) {
      var id = reviewIdOf(card);
      var rc = rcScoreOf(card);
      var world = rowOf(id);
      if (!id || rc == null || !world.count || world.avg == null) return;
      rows.push({
        id: id,
        title: titleOf(card),
        rc: rc,
        avg: world.avg,
        count: world.count,
        gap: Math.abs(rc - world.avg)
      });
    });
    rows.sort(function (a, b) {
      return b.gap - a.gap || b.count - a.count || Number(b.id) - Number(a.id);
    });
    return rows;
  }

  function jumpBtn(n, label) {
    return '<a class="np-rate-jump" href="#r-' + esc(n) + '">' + esc(label) + "</a>";
  }

  function paintBoard() {
    if (!board) return;
    var rows = ratedRows();
    var few = rows.length < 3;
    var html =
      '<p class="np-kicker">Live community scoreboard</p>' +
      '<h2 id="npRcWorldH">RC VS. THE WORLD: BIGGEST DISAGREEMENTS</h2>' +
      '<p class="np-flagship-lead">Every Honest and Unpopular Review now shows RC\'s score next to The World\'s live average. This board ranks the widest gaps in real time.</p>';
    if (liveOk === null) {
      html += '<p class="np-rate-empty">Loading live community ratings.</p>';
    } else if (!liveOk) {
      html += '<p class="np-rate-empty">The live ratings board is offline right now. You can still read every review, and ratings will return when the board is reachable.</p>';
    } else if (few) {
      html +=
        '<div class="np-rate-empty">' +
          "<p>Cast the first Community Rating. Pick a debated review, then tap a score from 0.5 to 5.0.</p>" +
          '<div class="np-flagship-actions">' +
            DEBATED.map(function (d) { return jumpBtn(d.n, d.label); }).join("") +
          "</div>" +
        "</div>";
    }
    if (rows.length) {
      html += '<ol class="np-gap-list">' + rows.slice(0, 8).map(function (row, i) {
        return "<li>" +
          '<span class="np-gap-rank">' + (i + 1) + "</span>" +
          "<div><b>" + esc(row.title) + "</b>" +
            "<span>RC " + esc(scoreText(row.rc)) + " · World " + esc(scoreText(row.avg)) +
            " · Gap " + esc((Math.round(row.gap * 10) / 10).toFixed(1)) +
            " · " + row.count + (row.count === 1 ? " rating" : " ratings") + "</span></div>" +
          jumpBtn(row.id, "Jump to review") +
        "</li>";
      }).join("") + "</ol>";
    }
    board.innerHTML = html;
  }

  function refresh() {
    mountCards();
    paintBoard();
  }

  function applyLive(id, avg, count, userScore) {
    ratings[id] = { avg: avg, count: count };
    if (userScore != null) mine[id] = Number(userScore);
    saveMine();
    refresh();
  }

  function submit(id, score) {
    if (!id || busy[id]) return;
    score = Number(score);
    if (STEPS.indexOf(score) < 0) return;
    busy[id] = true;
    mine[id] = score;
    saveMine();
    refresh();
    var L = window.NPLive;
    var clientId = L && L.getClientId ? L.getClientId() : "";
    var req = L && L.reviewsRatingsPost
      ? L.reviewsRatingsPost({ reviewId: id, score: score, clientId: clientId })
      : Promise.resolve({ ok: false });
    req.then(function (res) {
      busy[id] = false;
      if (res && res.ok) {
        liveOk = true;
        applyLive(id, res.avg, res.count, res.userScore != null ? res.userScore : score);
        if (window.NPPassport && NPPassport.trackRating) NPPassport.trackRating();
      } else {
        liveOk = false;
        refresh();
      }
    }).catch(function () {
      busy[id] = false;
      liveOk = false;
      refresh();
    });
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-rate][data-review]");
    if (!btn) return;
    e.preventDefault();
    submit(btn.getAttribute("data-review"), btn.getAttribute("data-rate"));
  });

  function loadApi(cb) {
    if (window.NPLive) return cb();
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=272";
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }

  function boot() {
    refresh();
    loadApi(function () {
      var L = window.NPLive;
      if (L && L.getClientId) L.getClientId();
      var req = L && L.reviewsRatingsGet ? L.reviewsRatingsGet() : Promise.resolve({ ok: false });
      req.then(function (res) {
        if (res && res.ok && res.ratings && typeof res.ratings === "object") {
          ratings = res.ratings;
          liveOk = true;
        } else {
          ratings = {};
          liveOk = false;
        }
        refresh();
      }).catch(function () {
        ratings = {};
        liveOk = false;
        refresh();
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
