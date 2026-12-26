/* Free Arcade lobby: filters, Daily Arcade Challenge, personal bests.
   Every cabinet keeps its original /arcade/<slug>/ launch URL. */
(function () {
  "use strict";
  var pills = document.getElementById("arcadePills");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".np-cab"));
  var count = document.getElementById("arcadeCount");
  var AZ_OFF = 7 * 3600e3;
  var DAY = 864e5;
  var FMT = {
    "shelf-links": "golf",
    "bargain-bin-buckets": "pts",
    "bleacher-carts": "ft",
    "tape-pin-lanes": "num",
    "ticket-roll-alley": "pts",
    "pawn-shop-pool": "time",
    "rink-rat-shootout": "pts",
    "fourth-and-collect": "yds",
    "powder-day-haul": "pts",
    "table-rink-rumble": "streak",
    "creature-feature-ko": "pts",
    "battle-karts": "pts",
    "shift-racing": "pts",
    "marble-drop": "pts",
    "pinball-rings": "pts",
    "circuit-box": "pts",
    "clutch-ball-4000": "pts",
    "flea-fortress-flyby": "pts",
    "gem-shop": "pts",
    "mini-golf-classic": "num",
    "monster-truck-rally": "pts",
    "paintball-blitz": "pts",
    "pool-hall-hustle": "pts",
    "vector-siege": "pts",
    "gravy-or-bust": "pts",
    "mall-santa-dash": "pts",
    "before-the-ball": "pts"
  };
  var CHALLENGE = {
    "shelf-links": "Finish nine holes at even par or better.",
    "bargain-bin-buckets": "Score 80 points before the clock hits zero.",
    "bleacher-carts": "Send a cart past 300 feet.",
    "tape-pin-lanes": "Bowl a 150 or better.",
    "ticket-roll-alley": "Drop a ball in the 100-point cup.",
    "pawn-shop-pool": "Clear the rack in under four minutes.",
    "rink-rat-shootout": "Score on 8 of the shootout chances.",
    "fourth-and-collect": "Hit a 40-yard field goal.",
    "powder-day-haul": "Grab 12 loose discs on the way down.",
    "table-rink-rumble": "Beat the CPU without giving up a dirty goal.",
    "creature-feature-ko": "Clear three bosses in one run.",
    "battle-karts": "Finish a race in the top two.",
    "shift-racing": "Win a circuit without missing a shift window.",
    "marble-drop": "Chain a 4-match before the drain.",
    "pinball-rings": "Light Ring Rush multiball.",
    "circuit-box": "Light every gadget on the first board.",
    "clutch-ball-4000": "Score 60 points before the horn.",
    "flea-fortress-flyby": "Clear the fortress with fuel to spare.",
    "gem-shop": "Bank 500 coins in one shop day.",
    "mini-golf-classic": "Play the front nine under par.",
    "monster-truck-rally": "Crush 10 cars before the clock runs out.",
    "paintball-blitz": "Take the flag without getting tagged twice.",
    "pool-hall-hustle": "Beat Velvet Rhett in a full rack.",
    "vector-siege": "Hold the master tape through wave 10.",
    "gravy-or-bust": "Get all three pies home before the gravy.",
    "mall-santa-dash": "Reach the toy store before the gates come down.",
    "before-the-ball": "Finish the party jobs before the ball drops."
  };

  function azDay() {
    return Math.floor((Date.now() - AZ_OFF) / DAY);
  }
  function slugOf(card) {
    var href = card.getAttribute("href") || "";
    var m = href.match(/\/arcade\/([^/]+)\//);
    return m ? m[1] : "";
  }
  function fmtScore(slug, n) {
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
    var keys = [
      "npArcade." + slug + ".best",
      "npArcade." + slug + ".hiscores"
    ];
    var best = null;
    try {
      var raw = localStorage.getItem(keys[0]);
      if (raw !== null && raw !== "" && isFinite(Number(raw))) best = Number(raw);
    } catch (e) {}
    if (best == null) {
      try {
        var board = JSON.parse(localStorage.getItem(keys[1]) || "null");
        if (Array.isArray(board) && board.length) {
          var lower = slug === "shelf-links" || slug === "pawn-shop-pool" || slug === "mini-golf-classic";
          board.forEach(function (row) {
            var s = Number(row && (row.s != null ? row.s : row));
            if (!isFinite(s)) return;
            if (best == null || (lower ? s < best : s > best)) best = s;
          });
        }
      } catch (e) {}
    }
    return best;
  }

  function paintBests() {
    cards.forEach(function (card) {
      var slug = slugOf(card);
      card.setAttribute("data-slug", slug);
      var body = card.querySelector(".np-cab-body");
      if (!body) return;
      var old = body.querySelector(".np-cab-best");
      if (old) old.remove();
      var best = readBest(slug);
      if (best == null) return;
      var badge = document.createElement("span");
      badge.className = "np-cab-best";
      badge.textContent = "Personal Best · " + fmtScore(slug, best);
      body.appendChild(badge);
    });
  }

  function paintDaily() {
    var spot = document.getElementById("arcadeDaily");
    if (!spot || !cards.length) return;
    var i = azDay() % cards.length;
    var card = cards[i];
    var slug = slugOf(card);
    var title = (card.querySelector("h2") || {}).textContent || slug;
    var kind = (card.querySelector(".np-kicker") || {}).textContent || "Arcade";
    var img = card.querySelector("img");
    var src = img ? img.getAttribute("src") : "/arcade/og-hub.jpg";
    var date = new Date(Date.now() - AZ_OFF);
    var stamp = date.toISOString().slice(0, 10);
    spot.setAttribute("href", card.getAttribute("href"));
    spot.innerHTML =
      '<img src="' + src + '" alt="" width="360" height="480" decoding="async">' +
      '<div class="np-spot-cab-copy">' +
        '<p class="np-kicker">Daily Arcade Challenge · ' + stamp + "</p>" +
        "<h2>" + title + "</h2>" +
        "<p>" + kind + ". " + (CHALLENGE[slug] || "Beat your personal best on this cabinet.") + "</p>" +
        '<div class="np-play-links"><span class="np-play-btn hot">Play ' + title + "</span></div>" +
      "</div>";
  }

  function apply(tag) {
    var shown = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
      var on = tag === "all" || tags.indexOf(tag) !== -1;
      card.hidden = !on;
      if (on) shown += 1;
    });
    if (count) count.textContent = shown + " cabinet" + (shown === 1 ? "" : "s") + " ready to play";
  }

  if (pills) {
    pills.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      pills.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      apply(btn.getAttribute("data-filter"));
    });
  }

  paintDaily();
  paintBests();
  apply("all");
})();
