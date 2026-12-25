/* Live Free Arcade Stage for the homepage.
   Cabinets, covers, and launch URLs match arcade.html.
   Live scores come from https://api.thenostalgiapro.com. */
(function () {
  "use strict";

  var FLAGSHIPS = [
    { slug: "paintball-blitz", title: "Paintball Blitz", kind: "Paintball", cover: "/arcade/covers/22-paintball-blitz.webp", href: "/arcade/paintball-blitz/" },
    { slug: "mini-golf-classic", title: "Mini Golf Classic", kind: "Mini golf", cover: "/arcade/covers/20-mini-golf-classic.webp", href: "/arcade/mini-golf-classic/" },
    { slug: "shelf-links", title: "Shelf Links", kind: "Mini golf", cover: "/arcade/covers/01-shelf-links.webp", href: "/arcade/shelf-links/" },
    { slug: "battle-karts", title: "Battle Karts", kind: "Kart racing", cover: "/arcade/covers/12-battle-karts.webp", href: "/arcade/battle-karts/" },
    { slug: "pinball-rings", title: "Pinball Rings", kind: "Pinball", cover: "/arcade/covers/15-pinball-rings.webp", href: "/arcade/pinball-rings/" },
    { slug: "mall-santa-dash", title: "Mall Santa Dash '94", kind: "Christmas mall runner", cover: "/arcade/covers/26-mall-santa-dash.webp", href: "/arcade/mall-santa-dash/" }
  ];

  var ALL = [
    { slug: "shelf-links", title: "Shelf Links" },
    { slug: "bargain-bin-buckets", title: "Bargain Bin Buckets" },
    { slug: "bleacher-carts", title: "Bleacher Carts" },
    { slug: "tape-pin-lanes", title: "Tape Pin Lanes" },
    { slug: "ticket-roll-alley", title: "Ticket Roll Alley" },
    { slug: "pawn-shop-pool", title: "Pawn Shop Pool" },
    { slug: "rink-rat-shootout", title: "Rink Rat Shootout" },
    { slug: "fourth-and-collect", title: "Fourth and Collect" },
    { slug: "powder-day-haul", title: "Powder Day Haul" },
    { slug: "table-rink-rumble", title: "Table Rink Rumble" },
    { slug: "creature-feature-ko", title: "Creature Feature KO" },
    { slug: "battle-karts", title: "Battle Karts" },
    { slug: "shift-racing", title: "Shift Racing" },
    { slug: "marble-drop", title: "Marble Drop" },
    { slug: "pinball-rings", title: "Pinball Rings" },
    { slug: "circuit-box", title: "Circuit Box" },
    { slug: "clutch-ball-4000", title: "Clutch Ball 4000" },
    { slug: "flea-fortress-flyby", title: "Flea Fortress Flyby" },
    { slug: "gem-shop", title: "Gem Shop" },
    { slug: "mini-golf-classic", title: "Mini Golf Classic" },
    { slug: "monster-truck-rally", title: "Monster Truck Rally" },
    { slug: "paintball-blitz", title: "Paintball Blitz" },
    { slug: "pool-hall-hustle", title: "Pool Hall Hustle" },
    { slug: "vector-siege", title: "Vector Siege" },
    { slug: "gravy-or-bust", title: "Gravy or Bust!" },
    { slug: "mall-santa-dash", title: "Mall Santa Dash '94" },
    { slug: "before-the-ball", title: "Before the Ball" }
  ];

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

  var host = document.getElementById("npArcadeStage");
  if (!host) return;

  var state = { at: 0, boards: {}, timer: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function decode(slug, board) {
    if (window.NPLive && NPLive.decodeScore) return NPLive.decodeScore(slug, board);
    var n = Math.round(Number(board));
    if (!isFinite(n)) return null;
    if (slug === "shelf-links" || slug === "pawn-shop-pool" || slug === "mini-golf-classic") return 1000000 - n;
    return n;
  }

  function fmtScore(slug, n) {
    if (n == null || !isFinite(n)) return "No score";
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

  function boardOf(slug) {
    return state.boards[slug] || { ok: false, scores: [] };
  }

  function topLine(cab) {
    var board = boardOf(cab.slug);
    var row = board.scores && board.scores[0];
    if (!board.ok) return { score: "Board offline", holder: "Local play still works. No ads, no login." };
    if (!row) return { score: "No global score yet", holder: "Be the first to post on this cabinet." };
    var shown = decode(cab.slug, row.score);
    return {
      score: fmtScore(cab.slug, shown),
      holder: (row.player_tag || "Player") + " holds the live #1"
    };
  }

  function render() {
    var cab = FLAGSHIPS[state.at];
    var line = topLine(cab);
    var art = document.getElementById("npStageArt");
    var title = document.getElementById("npStageTitle");
    var kind = document.getElementById("npStageKind");
    var score = document.getElementById("npStageScore");
    var holder = document.getElementById("npStageHolder");
    var play = document.getElementById("npStagePlay");
    if (art) {
      art.href = cab.href;
      art.innerHTML = '<img src="' + esc(cab.cover) + '" alt="' + esc(cab.title) + ' arcade cabinet" width="360" height="480" decoding="async">';
    }
    if (title) title.textContent = cab.title;
    if (kind) kind.textContent = cab.kind + " · free cabinet";
    if (score) score.textContent = line.score;
    if (holder) holder.textContent = line.holder;
    if (play) play.href = cab.href;
    host.querySelectorAll(".np-stage-picks button").forEach(function (btn, i) {
      btn.setAttribute("aria-pressed", String(i === state.at));
    });
  }

  function renderTicker() {
    var track = document.getElementById("npStageTicker");
    if (!track) return;
    var bits = ALL.map(function (cab) {
      var board = boardOf(cab.slug);
      var row = board.scores && board.scores[0];
      if (board.ok && row) {
        return "<span><b>" + esc(cab.title) + "</b> " + esc(row.player_tag || "Player") + " · " +
          esc(fmtScore(cab.slug, decode(cab.slug, row.score))) + "</span>";
      }
      if (!board.ok) return "<span><b>" + esc(cab.title) + "</b> board offline</span>";
      return "<span><b>" + esc(cab.title) + "</b> no global score yet</span>";
    });
    var html = bits.join("") + bits.join("");
    track.innerHTML = html;
  }

  function fetchBoard(slug) {
    if (window.NPLive && NPLive.leaderboard) {
      return NPLive.leaderboard(slug, "alltime", null, 1).then(function (res) {
        return res && res.ok ? { ok: true, scores: res.scores || [] } : { ok: false, scores: [] };
      });
    }
    var url = "https://api.thenostalgiapro.com/api/leaderboard?game=" + encodeURIComponent(slug) +
      "&mode=alltime&limit=1";
    return fetch(url, { cache: "no-store" }).then(function (res) {
      return res.json().catch(function () { return { ok: false }; }).then(function (data) {
        if (!res.ok || !data || data.ok === false) return { ok: false, scores: [] };
        return { ok: true, scores: data.scores || [] };
      });
    }).catch(function () {
      return { ok: false, scores: [] };
    });
  }

  function loadScores() {
    return Promise.all(ALL.map(function (cab) {
      return fetchBoard(cab.slug).then(function (board) {
        state.boards[cab.slug] = board;
      });
    })).then(function () {
      render();
      renderTicker();
    });
  }

  function go(i) {
    state.at = (i + FLAGSHIPS.length) % FLAGSHIPS.length;
    render();
  }

  function startRotate() {
    stopRotate();
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    state.timer = setInterval(function () { go(state.at + 1); }, 6500);
  }
  function stopRotate() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
  }

  host.innerHTML =
    '<p class="np-kicker">Live Free Arcade Stage</p>' +
    '<h2 id="npArcadeStageH">LIVE FREE ARCADE STAGE</h2>' +
    '<p class="np-flagship-lead">Twenty-seven original Nostalgia Pro cabinets. Real cabinet art, live global #1 scores, and a 1-click Play Now launch. No ads. No login.</p>' +
    '<div class="np-stage-spot">' +
      '<a class="np-stage-art" id="npStageArt" href="/arcade/paintball-blitz/"></a>' +
      '<div class="np-stage-copy">' +
        '<p class="np-kicker" id="npStageKind">Paintball · free cabinet</p>' +
        '<h3 id="npStageTitle">Paintball Blitz</h3>' +
        '<div class="np-stage-score"><b id="npStageScore">Loading live #1</b><span id="npStageHolder">Checking the global board</span></div>' +
        '<div class="np-flagship-actions">' +
          '<a class="np-cab-play" id="npStagePlay" href="/arcade/paintball-blitz/">Play Now</a>' +
          '<a href="/arcade.html">See All 27 Free Cabinets</a>' +
        "</div>" +
      "</div>" +
    "</div>" +
    '<div class="np-stage-picks" id="npStagePicks">' +
      FLAGSHIPS.map(function (cab, i) {
        return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === 0) + '">' +
          '<img src="' + esc(cab.cover) + '" alt="" width="180" height="240" decoding="async">' +
          "<span>" + esc(cab.title) + "</span></button>";
      }).join("") +
    "</div>" +
    '<div class="np-ticker" aria-label="Global high-score ticker">' +
      '<div class="np-ticker-track" id="npStageTicker"><span>Loading live global scores</span></div>' +
    "</div>";

  host.addEventListener("click", function (e) {
    var btn = e.target.closest(".np-stage-picks button");
    if (btn) {
      go(Number(btn.getAttribute("data-i")) || 0);
      startRotate();
      return;
    }
    var play = e.target.closest("#npStagePlay, #npStageArt");
    if (play && window.NPPassport && NPPassport.trackArcade) {
      NPPassport.trackArcade(FLAGSHIPS[state.at].slug);
    }
  });
  host.addEventListener("mouseenter", stopRotate);
  host.addEventListener("mouseleave", startRotate);
  host.addEventListener("focusin", stopRotate);
  host.addEventListener("focusout", startRotate);

  render();
  loadScores();
  startRotate();
})();
