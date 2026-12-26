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

  var CATALOG = {
    "shelf-links": { title: "Shelf Links", kind: "Mini golf", desc: "Nine holes of mini golf through the collection shelves.", cover: "/arcade/covers/01-shelf-links.webp" },
    "bargain-bin-buckets": { title: "Bargain Bin Buckets", kind: "Arcade basketball", desc: "Sink bargain-bin shots before the clock hits zero.", cover: "/arcade/covers/02-bargain-bin-buckets.webp" },
    "bleacher-carts": { title: "Bleacher Carts", kind: "Home run derby", desc: "Launch carts from the bleachers and chase distance.", cover: "/arcade/covers/03-bleacher-carts.webp" },
    "tape-pin-lanes": { title: "Tape Pin Lanes", kind: "Ten-pin bowling", desc: "Classic ten-pin lanes with a collector twist.", cover: "/arcade/covers/04-tape-pin-lanes.webp" },
    "ticket-roll-alley": { title: "Ticket Roll Alley", kind: "Boardwalk ball roll", desc: "Roll for the high cup on the boardwalk alley.", cover: "/arcade/covers/05-ticket-roll-alley.webp" },
    "pawn-shop-pool": { title: "Pawn Shop Pool", kind: "Billiards speed rack", desc: "Clear the pawn-shop rack as fast as you can.", cover: "/arcade/covers/06-pawn-shop-pool.webp" },
    "rink-rat-shootout": { title: "Rink Rat Shootout", kind: "Hockey shootout", desc: "Take the ice and bury the shootout chances.", cover: "/arcade/covers/07-rink-rat-shootout.webp" },
    "fourth-and-collect": { title: "Fourth and Collect", kind: "Field goal kicking", desc: "Line up the kick and chase long field goals.", cover: "/arcade/covers/08-fourth-and-collect.webp" },
    "powder-day-haul": { title: "Powder Day Haul", kind: "Downhill snowboarding", desc: "Carve downhill and grab loose discs on the way.", cover: "/arcade/covers/09-powder-day-haul.webp" },
    "table-rink-rumble": { title: "Table Rink Rumble", kind: "Air hockey", desc: "Air hockey against the CPU on a table rink.", cover: "/arcade/covers/10-table-rink-rumble.webp" },
    "creature-feature-ko": { title: "Creature Feature KO", kind: "Halloween boss rush", desc: "A Halloween boss rush through creature features.", cover: "/arcade/covers/11-creature-feature-ko.webp" },
    "battle-karts": { title: "Battle Karts", kind: "Kart racing", desc: "Kart racing with items, rivals, and a live board.", cover: "/arcade/covers/12-battle-karts.webp" },
    "shift-racing": { title: "Shift Racing", kind: "Street racing", desc: "Hit every shift window on the street circuit.", cover: "/arcade/covers/13-shift-racing.webp" },
    "marble-drop": { title: "Marble Drop", kind: "Marble matcher", desc: "Match marbles before they reach the drain.", cover: "/arcade/covers/14-marble-drop.webp" },
    "pinball-rings": { title: "Pinball Rings", kind: "Pinball", desc: "Light the rings and chase a multiball run.", cover: "/arcade/covers/15-pinball-rings.webp" },
    "circuit-box": { title: "Circuit Box", kind: "Wiring puzzle", desc: "Wire the box and light every gadget.", cover: "/arcade/covers/16-circuit-box.webp" },
    "clutch-ball-4000": { title: "Clutch Ball 4000", kind: "Arcade basketball", desc: "Beat the horn with clutch arcade buckets.", cover: "/arcade/covers/17-clutch-ball-4000.webp" },
    "flea-fortress-flyby": { title: "Flea Fortress Flyby", kind: "Space shooter", desc: "Fly the fortress run with fuel to spare.", cover: "/arcade/covers/18-flea-fortress-flyby.webp" },
    "gem-shop": { title: "Gem Shop", kind: "Match three", desc: "Match gems and bank coins in one shop day.", cover: "/arcade/covers/19-gem-shop.webp" },
    "mini-golf-classic": { title: "Mini Golf Classic", kind: "Mini golf", desc: "A classic front nine of mini golf.", cover: "/arcade/covers/20-mini-golf-classic.webp" },
    "monster-truck-rally": { title: "Monster Truck Rally", kind: "Monster trucks", desc: "Crush cars before the rally clock runs out.", cover: "/arcade/covers/21-monster-truck-rally.webp" },
    "paintball-blitz": { title: "Paintball Blitz", kind: "Paintball", desc: "Take the flag without getting tagged twice.", cover: "/arcade/covers/22-paintball-blitz.webp" },
    "pool-hall-hustle": { title: "Pool Hall Hustle", kind: "Pool", desc: "Play a full rack in the pool hall.", cover: "/arcade/covers/23-pool-hall-hustle.webp" },
    "vector-siege": { title: "Vector Siege", kind: "Tower defense", desc: "Hold the master tape through the vector waves.", cover: "/arcade/covers/24-vector-siege.webp" },
    "gravy-or-bust": { title: "Gravy or Bust!", kind: "Thanksgiving travel dash", desc: "Get the pies home before the gravy.", cover: "/arcade/covers/25-gravy-or-bust.webp" },
    "mall-santa-dash": { title: "Mall Santa Dash '94", kind: "Christmas mall runner", desc: "Reach the toy store before the mall gates come down.", cover: "/arcade/covers/26-mall-santa-dash.webp" },
    "before-the-ball": { title: "Before the Ball", kind: "New Year's Eve countdown", desc: "Finish the party jobs before the ball drops.", cover: "/arcade/covers/27-before-the-ball.webp" }
  };

  var ALL = Object.keys(CATALOG).map(function (slug) {
    return { slug: slug, title: CATALOG[slug].title };
  });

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

  var state = {
    at: 0,
    boards: {},
    timer: null,
    champ: null,
    champTab: "week",
    clock: null,
    challenge: null
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function cabOf(slug) {
    var meta = CATALOG[slug];
    if (!meta) return null;
    return {
      slug: slug,
      title: meta.title,
      kind: meta.kind,
      desc: meta.desc,
      cover: meta.cover,
      href: "/arcade/" + slug + "/"
    };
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

  function cleanGame(raw) {
    var slug = String(raw || "").trim().toLowerCase();
    return CATALOG[slug] ? slug : "";
  }
  function cleanScore(raw) {
    var n = Number(raw);
    if (!isFinite(n) || n < 0 || n > 1e12) return "";
    return String(Math.round(n));
  }
  function cleanBy(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 14);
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
          var lower = slug === "shelf-links" || slug === "pawn-shop-pool" || slug === "mini-golf-classic";
          board.forEach(function (row) {
            var s = Number(row && (row.s != null ? row.s : row));
            if (!isFinite(s)) return;
            if (best == null || (lower ? s < best : s > best)) best = s;
          });
        }
      } catch (e) {}
    }
    if (best == null && window.NPLive && NPLive.scorePosted) {
      var posted = NPLive.scorePosted(slug, "alltime", null);
      if (posted != null) best = decode(slug, posted);
    }
    return best;
  }
  function playerHandle() {
    var handle = "";
    try {
      if (window.NPPassport && NPPassport.data) handle = cleanBy(NPPassport.data().handle);
    } catch (e) {}
    if (!handle && window.NPLive && NPLive.getTag) handle = cleanBy(NPLive.getTag());
    return handle || "PLAYER";
  }
  function challengeScore(slug) {
    var best = readBest(slug);
    if (best != null && isFinite(best)) return String(Math.round(best));
    var typed = window.prompt("Enter the score a friend must beat on " + ((CATALOG[slug] && CATALOG[slug].title) || slug) + ":", "1000");
    if (typed == null) return "";
    return cleanScore(typed) || "1000";
  }
  function challengeUrl(slug, score, by) {
    return "https://thenostalgiapro.com/?challenge=" + encodeURIComponent(slug) +
      "&score=" + encodeURIComponent(score) +
      "&by=" + encodeURIComponent(by);
  }
  function copyChallenge(slug, btn) {
    slug = cleanGame(slug);
    if (!slug) return;
    var score = challengeScore(slug);
    if (!score) return;
    var url = challengeUrl(slug, score, playerHandle());
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = "Challenge Link Copied!";
      setTimeout(function () { btn.textContent = old; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        window.prompt("Copy this challenge link:", url);
        done();
      });
    } else {
      window.prompt("Copy this challenge link:", url);
      done();
    }
  }

  function parseChallenge() {
    var q = new URLSearchParams(location.search || "");
    var slug = cleanGame(q.get("challenge"));
    var score = cleanScore(q.get("score"));
    var by = cleanBy(q.get("by"));
    if (!slug || !score || !by) return null;
    return { slug: slug, score: score, by: by, cab: cabOf(slug) };
  }

  function countdownText(endsAt) {
    var end = Date.parse(endsAt || "");
    if (!isFinite(end)) return "Week ending soon";
    var ms = Math.max(0, end - Date.now());
    var sec = Math.floor(ms / 1000);
    var d = Math.floor(sec / 86400);
    var h = Math.floor((sec % 86400) / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return d + "D : " + pad(h) + "H : " + pad(m) + "M";
  }

  function standingsHTML(rows, emptyText) {
    if (!rows || !rows.length) {
      return '<p class="np-champ-empty">' + esc(emptyText) + "</p>";
    }
    return '<table class="np-champ-table"><thead><tr><th>Rank</th><th>Player</th><th>Score</th></tr></thead><tbody>' +
      rows.map(function (row) {
        var score = row.display_score != null ? row.display_score : row.score;
        return "<tr><td>" + esc(row.rank) + "</td><td>" + esc(row.player_tag || "Player") +
          "</td><td>" + esc(score) + "</td></tr>";
      }).join("") +
      "</tbody></table>";
  }

  function paintChallenge() {
    var box = document.getElementById("npChallengeBanner");
    if (!box) return;
    var ch = state.challenge;
    if (!ch) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.hidden = false;
    box.innerHTML =
      '<p class="np-kicker">Live challenge</p>' +
      "<h2>CHALLENGE FROM " + esc(ch.by) + ": Beat " + esc(ch.score) + " on " + esc(ch.cab.title) + "</h2>" +
      '<p class="np-flagship-lead">A friend posted a Beat My Score challenge. Accept it to open this exact cabinet right away.</p>' +
      '<div class="np-flagship-actions">' +
        '<a class="np-cab-play" id="npChallengePlay" href="' + esc(ch.cab.href) + '">Accept Challenge &amp; Play</a>' +
        '<button type="button" id="npChallengeDismiss">Dismiss</button>' +
      "</div>";
  }

  function paintChamp() {
    var box = document.getElementById("npChampionship");
    if (!box) return;
    var data = state.champ;
    if (!data || !data.ok) {
      box.innerHTML =
        '<p class="np-kicker">Official Weekly Arcade Championship</p>' +
        "<h2>OFFICIAL WEEKLY CHAMPIONSHIP</h2>" +
        '<p class="np-flagship-lead">The live championship board is offline right now. Local cabinet play still works.</p>';
      return;
    }
    var cab = cabOf(data.gameId) || cabOf("vector-siege");
    var weekRows = data.top25 || [];
    var fameRows = data.allTimeTop10 || [];
    var showingWeek = state.champTab !== "fame";
    box.innerHTML =
      '<div class="np-marquee-head"><div><p class="np-kicker">The Arcade · Official Weekly Arcade Championship · ' + esc(data.weekKey || "") + "</p>" +
      "<h2>OFFICIAL WEEKLY CHAMPIONSHIP</h2></div>" +
      '<div class="np-champ-clock"><b id="npChampClock">' + esc(countdownText(data.endsAt)) + "</b><span>Until Monday 12:00 AM MST</span></div></div>" +
      '<p class="np-flagship-lead">This week\'s featured cabinet is live. The board resets Monday at 12:00 AM MST.</p>' +
      '<div class="np-champ-spot">' +
        '<a class="np-stage-art" href="' + esc(cab.href) + '"><img src="' + esc(cab.cover) + '" alt="' + esc(cab.title) + ' championship cabinet" width="360" height="480" decoding="async"></a>' +
        '<div class="np-stage-copy">' +
          '<p class="np-kicker">' + esc(cab.kind) + " · featured cabinet</p>" +
          "<h3>" + esc(cab.title) + "</h3>" +
          "<p>" + esc(cab.desc) + "</p>" +
          '<div class="np-flagship-actions">' +
            '<a class="np-cab-play" id="npChampPlay" href="' + esc(cab.href) + '">Play Now</a>' +
            '<button type="button" class="np-challenge-btn" data-challenge="' + esc(cab.slug) + '">Challenge a Friend</button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div class="np-show-tabs np-pills" id="npChampTabs">' +
        '<button type="button" data-champ-tab="week" aria-pressed="' + showingWeek + '">Weekly Top 25</button>' +
        '<button type="button" data-champ-tab="fame" aria-pressed="' + (!showingWeek) + '">All-Time Hall of Fame</button>' +
      "</div>" +
      (showingWeek
        ? standingsHTML(weekRows, "No weekly scores yet. Be the first to set the #1 Weekly Score.")
        : standingsHTML(fameRows, "The All-Time Hall of Fame is waiting for its first posted championship score."));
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
    var challenge = document.getElementById("npStageChallenge");
    if (art) {
      art.href = cab.href;
      art.innerHTML = '<img src="' + esc(cab.cover) + '" alt="' + esc(cab.title) + ' arcade cabinet" width="360" height="480" decoding="async">';
    }
    if (title) title.textContent = cab.title;
    if (kind) kind.textContent = cab.kind + " · free cabinet";
    if (score) score.textContent = line.score;
    if (holder) holder.textContent = line.holder;
    if (play) play.href = cab.href;
    if (challenge) challenge.setAttribute("data-challenge", cab.slug);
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

  function loadChamp() {
    var req = window.NPLive && NPLive.championshipGet
      ? NPLive.championshipGet()
      : fetch("https://api.thenostalgiapro.com/api/arcade/championship", { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .catch(function () { return { ok: false }; });
    return req.then(function (res) {
      state.champ = res && res.ok ? res : { ok: false };
      paintChamp();
    }).catch(function () {
      state.champ = { ok: false };
      paintChamp();
    });
  }

  function startClock() {
    stopClock();
    state.clock = setInterval(function () {
      var el = document.getElementById("npChampClock");
      if (el && state.champ && state.champ.endsAt) el.textContent = countdownText(state.champ.endsAt);
    }, 1000);
  }
  function stopClock() {
    if (state.clock) clearInterval(state.clock);
    state.clock = null;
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

  function revealChallenge() {
    if (!state.challenge) return;
    host.classList.add("is-challenge");
    try { host.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { host.scrollIntoView(); }
  }

  host.innerHTML =
    '<div class="np-challenge-banner" id="npChallengeBanner" hidden></div>' +
    '<div class="np-champ" id="npChampionship"></div>' +
    '<p class="np-kicker">The Arcade · Live Free Arcade Stage</p>' +
    '<h2 id="npArcadeStageH">CABINET POSTER STRIP</h2>' +
    '<p class="np-flagship-lead">Twenty-seven original Nostalgia Pro cabinets. Real cabinet art, live global #1 scores, and a 1-click Play Now launch. No ads. No login.</p>' +
    '<div class="np-stage-spot">' +
      '<a class="np-stage-art" id="npStageArt" href="/arcade/paintball-blitz/"></a>' +
      '<div class="np-stage-copy">' +
        '<p class="np-kicker" id="npStageKind">Paintball · free cabinet</p>' +
        '<h3 id="npStageTitle">Paintball Blitz</h3>' +
        '<div class="np-stage-score"><b id="npStageScore">Loading live #1</b><span id="npStageHolder">Checking the global board</span></div>' +
        '<div class="np-flagship-actions">' +
          '<a class="np-cab-play" id="npStagePlay" href="/arcade/paintball-blitz/">Play Now</a>' +
          '<button type="button" class="np-challenge-btn" id="npStageChallenge" data-challenge="paintball-blitz">Challenge a Friend</button>' +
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
    var tab = e.target.closest("[data-champ-tab]");
    if (tab) {
      state.champTab = tab.getAttribute("data-champ-tab") === "fame" ? "fame" : "week";
      paintChamp();
      return;
    }
    var challengeBtn = e.target.closest("[data-challenge]");
    if (challengeBtn) {
      copyChallenge(challengeBtn.getAttribute("data-challenge"), challengeBtn);
      return;
    }
    if (e.target.closest("#npChallengeDismiss")) {
      state.challenge = null;
      host.classList.remove("is-challenge");
      paintChallenge();
      return;
    }
    var play = e.target.closest("#npStagePlay, #npStageArt, #npChampPlay, #npChallengePlay");
    if (play && window.NPPassport && NPPassport.trackArcade) {
      var href = play.getAttribute("href") || "";
      var m = href.match(/\/arcade\/([^/]+)\//);
      NPPassport.trackArcade(m ? m[1] : FLAGSHIPS[state.at].slug);
    }
  });
  host.addEventListener("mouseenter", stopRotate);
  host.addEventListener("mouseleave", startRotate);
  host.addEventListener("focusin", stopRotate);
  host.addEventListener("focusout", startRotate);

  state.challenge = parseChallenge();
  paintChallenge();
  paintChamp();
  render();
  loadScores();
  loadChamp().then(function () {
    startClock();
    revealChallenge();
  });
  startRotate();
})();
