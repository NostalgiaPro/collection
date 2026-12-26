/* Free Arcade global Top 10 leaderboard + personal-best submit. */
(function () {
  "use strict";
  var L = window.NPLive;
  if (!L) return;
  var mount = document.getElementById("arcadeLive");
  if (!mount) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll(".np-cab"));
  var LOWER = { "shelf-links": true, "pawn-shop-pool": true, "mini-golf-classic": true };
  var FMT = {
    "shelf-links": "golf", "bargain-bin-buckets": "pts", "bleacher-carts": "ft",
    "tape-pin-lanes": "num", "ticket-roll-alley": "pts", "pawn-shop-pool": "time",
    "rink-rat-shootout": "pts", "fourth-and-collect": "yds", "powder-day-haul": "pts",
    "table-rink-rumble": "streak", "creature-feature-ko": "pts", "battle-karts": "pts",
    "shift-racing": "pts", "marble-drop": "pts", "pinball-rings": "pts",
    "circuit-box": "pts", "clutch-ball-4000": "pts", "flea-fortress-flyby": "pts",
    "gem-shop": "pts", "mini-golf-classic": "num", "monster-truck-rally": "pts",
    "paintball-blitz": "pts", "pool-hall-hustle": "pts", "vector-siege": "pts",
    "gravy-or-bust": "pts", "mall-santa-dash": "pts", "before-the-ball": "pts"
  };

  var cabinets = cards.map(function (card) {
    var href = card.getAttribute("href") || "";
    var m = href.match(/\/arcade\/([^/]+)\//);
    return {
      slug: m ? m[1] : "",
      title: ((card.querySelector("h2") || {}).textContent || "").trim()
    };
  }).filter(function (c) { return c.slug; });

  function dailySlug() {
    var spot = document.getElementById("arcadeDaily");
    var href = spot ? spot.getAttribute("href") || "" : "";
    var m = href.match(/\/arcade\/([^/]+)\//);
    if (m) return m[1];
    var AZ_OFF = 7 * 3600e3, DAY = 864e5;
    var i = Math.floor((Date.now() - AZ_OFF) / DAY) % Math.max(cabinets.length, 1);
    return cabinets[i] ? cabinets[i].slug : "shelf-links";
  }

  var state = {
    mode: "daily",
    slug: dailySlug(),
    scores: [],
    status: "Loading the global board…"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function titleOf(slug) {
    var hit = cabinets.filter(function (c) { return c.slug === slug; })[0];
    return hit ? hit.title : slug;
  }
  function fmtScore(slug, n) {
    if (n == null || !isFinite(n)) return "—";
    var kind = FMT[slug] || "num";
    if (kind === "golf") return n === 0 ? "E" : n > 0 ? "+" + n : String(n);
    if (kind === "pts") return Number(n).toLocaleString("en-US") + " PTS";
    if (kind === "ft") return Number(n).toLocaleString("en-US") + " FT";
    if (kind === "yds") return n + " YDS";
    if (kind === "time") return Math.floor(n / 60) + ":" + ("0" + (n % 60)).slice(-2);
    if (kind === "streak") {
      var w = Math.floor(n / 10), m = n % 10;
      return w + "W" + (m ? " +" + m : "");
    }
    return String(n);
  }
  function readBest(slug) {
    var best = null;
    try {
      var raw = localStorage.getItem("npArcade." + slug + ".best");
      if (raw !== null && raw !== "" && isFinite(Number(raw))) best = Number(raw);
    } catch (e) {}
    if (best == null) {
      try {
        var board = JSON.parse(localStorage.getItem("npArcade." + slug + ".hiscores") || "null");
        if (Array.isArray(board) && board.length) {
          board.forEach(function (row) {
            var s = Number(row && (row.s != null ? row.s : row));
            if (!isFinite(s)) return;
            if (best == null || (LOWER[slug] ? s < best : s > best)) best = s;
          });
        }
      } catch (e) {}
    }
    return best;
  }

  function render() {
    var day = L.azStamp();
    var best = readBest(state.slug);
    var tag = L.getTag();
    var rows = (state.scores || []).slice(0, 10);
    mount.innerHTML =
      '<p class="np-lb-kicker">Live global board</p>' +
      '<div class="np-lb-head"><h2>Global Top 10 Leaderboard</h2>' +
        '<p class="np-lb-note">' + esc(titleOf(state.slug)) + " · " +
        (state.mode === "daily" ? "Daily Arcade Challenge · " + day : "All-Time") + "</p></div>" +
      '<div class="np-lb-modes" role="tablist" aria-label="Leaderboard mode">' +
        '<button type="button" data-mode="daily" aria-pressed="' + (state.mode === "daily") + '">Daily Arcade Challenge</button>' +
        '<button type="button" data-mode="alltime" aria-pressed="' + (state.mode === "alltime") + '">All-Time</button>' +
      "</div>" +
      '<div class="np-lb-grid">' +
        "<div>" +
          '<label class="np-barlabel" for="lbGame">Cabinet</label>' +
          '<select id="lbGame">' + cabinets.map(function (c) {
            return '<option value="' + esc(c.slug) + '"' + (c.slug === state.slug ? " selected" : "") + ">" + esc(c.title) + "</option>";
          }).join("") + "</select>" +
          (rows.length
            ? '<table><thead><tr><th>#</th><th>Tag</th><th>Score</th></tr></thead><tbody>' +
              rows.map(function (r, i) {
                var shown = L.decodeScore(state.slug, r.score);
                return "<tr><td class=\"np-lb-rank\">" + (i + 1) + "</td><td>" + esc(r.player_tag) +
                  "</td><td>" + esc(fmtScore(state.slug, shown)) + "</td></tr>";
              }).join("") + "</tbody></table>"
            : '<p class="np-lb-empty">' + esc(state.status) + "</p>") +
        "</div>" +
        '<form class="np-lb-submit" id="lbSubmit">' +
          "<h2>Submit Your Personal Best</h2>" +
          '<p class="np-lb-pb">' + (best == null
            ? "Play " + esc(titleOf(state.slug)) + " to save a personal best on this device."
            : "Personal best on this device: <b>" + esc(fmtScore(state.slug, best)) + "</b>") + "</p>" +
          '<label for="lbTag">Arcade tag (2–12 characters)</label>' +
          '<input id="lbTag" name="tag" maxlength="12" autocomplete="nickname" spellcheck="false" value="' + esc(tag) + '" placeholder="ACE_64">' +
          '<button type="submit"' + (best == null ? " disabled" : "") + ">Post personal best</button>" +
          '<p class="np-lb-note" id="lbMsg" role="status"></p>' +
        "</form>" +
      "</div>";
  }

  function loadBoard() {
    state.status = "Loading the global board…";
    render();
    var day = state.mode === "daily" ? L.azStamp() : null;
    L.leaderboard(state.slug, state.mode, day, 10).then(function (res) {
      if (res && res.ok) {
        state.scores = res.scores || [];
        state.status = state.scores.length ? "" : "No global scores yet. Be the first to post.";
      } else {
        state.scores = [];
        state.status = "Global board is offline. Local personal bests still work.";
      }
      render();
    });
  }

  mount.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-mode]");
    if (!btn) return;
    state.mode = btn.getAttribute("data-mode") === "alltime" ? "alltime" : "daily";
    if (state.mode === "daily") state.slug = dailySlug();
    loadBoard();
  });
  mount.addEventListener("change", function (e) {
    if (e.target && e.target.id === "lbGame") {
      state.slug = e.target.value;
      loadBoard();
    }
  });
  mount.addEventListener("submit", function (e) {
    if (!e.target || e.target.id !== "lbSubmit") return;
    e.preventDefault();
    var msg = document.getElementById("lbMsg");
    var tagInput = document.getElementById("lbTag");
    var tag = L.setTag(tagInput ? tagInput.value : "");
    var best = readBest(state.slug);
    if (!tag) {
      if (msg) msg.textContent = "Enter a 2–12 character tag using A–Z, 0–9, _ or -.";
      return;
    }
    if (best == null) {
      if (msg) msg.textContent = "Play this cabinet first so a personal best is saved.";
      return;
    }
    var boardScore = L.encodeScore(state.slug, best);
    if (boardScore == null) {
      if (msg) msg.textContent = "That personal best cannot be posted.";
      return;
    }
    var day = state.mode === "daily" ? L.azStamp() : null;
    var prev = L.scorePosted(state.slug, state.mode, day);
    if (prev != null && prev >= boardScore) {
      if (msg) msg.textContent = "This personal best is already on the board from this device.";
      return;
    }
    if (msg) msg.textContent = "Posting…";
    L.submitScore({
      game: state.slug,
      player_tag: tag,
      score: boardScore,
      mode: state.mode,
      day: day || undefined
    }).then(function (res) {
      if (res && res.ok) {
        L.markScorePosted(state.slug, state.mode, day, boardScore);
        state.scores = res.scores || [];
        render();
        var again = document.getElementById("lbMsg");
        if (again) again.textContent = "Posted. Global rank #" + res.rank + " of " + res.total_entries + ".";
      } else if (msg) {
        msg.textContent = (res && res.error && res.error !== "offline")
          ? res.error
          : "Could not reach the global board. Your local best is still saved.";
      }
    });
  });

  loadBoard();
})();
