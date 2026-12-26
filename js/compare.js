/* Game-vs-game comparator across the 870 photographed shelf games. */
(function () {
  "use strict";
  var P = window.NPPlay;
  var C = window.NPCard;
  if (!P) return;

  var state = { data: null, a: "metal-gear-solid-greatest-hits-playstation-1", b: "legend-of-zelda-ocarina-of-time-nintendo-64" };
  var els = {
    qa: document.getElementById("qA"),
    qb: document.getElementById("qB"),
    nameA: document.getElementById("nameA"),
    nameB: document.getElementById("nameB"),
    sa: document.getElementById("sugA"),
    sb: document.getElementById("sugB"),
    grid: document.getElementById("cmpGrid"),
    rivals: document.getElementById("rivalPills"),
    random: document.getElementById("randomMatch"),
    canvas: document.getElementById("xCard"),
    preview: document.getElementById("xPreview"),
    download: document.getElementById("downloadCard"),
    shareX: document.getElementById("shareCardX")
  };

  function game(slug) {
    return state.data.gameMap[slug] || null;
  }

  function cardHTML(g) {
    if (!g) return '<article class="np-cmp-card"><div class="np-cmp-body"><p>Pick a game from the shelf.</p></div></article>';
    var score = g.score != null ? g.score + "/5" : "Unreviewed";
    var review = g.review ? '<a href="' + P.esc(g.review) + '">Read the review</a>' : "";
    var sysSlug = "";
    P.OWNED.forEach(function (hw) { if (hw.shelf === g.s) sysSlug = hw.slug; });
    var hub = sysSlug ? '<a href="/console/' + sysSlug + '.html">Console hub</a>' : '<a href="/consoles.html">Consoles</a>';
    return (
      '<article class="np-cmp-card">' +
        '<img class="cover" src="' + P.esc(g.cover) + '" alt="' + P.esc(g.t) + '" width="360" height="480" loading="lazy" decoding="async">' +
        '<div class="np-cmp-body">' +
          '<div class="np-meta"><span class="np-plat">' + P.esc(g.s) + "</span>" +
            (g.y ? '<span class="np-badge">' + P.esc(g.y) + "</span>" : "") +
            '<span class="np-badge">' + P.esc(P.condLabel(g.c)) + "</span>" +
            (g.score != null ? '<span class="np-score">' + P.esc(score) + "</span>" : "") +
          "</div>" +
          "<h2>" + P.esc(g.t) + "</h2>" +
          (g.blurb ? '<p class="np-verdict">' + P.esc(g.blurb) + "</p>" : '<p class="np-verdict">No Honest and Unpopular Review on this copy yet.</p>') +
          '<div class="np-play-links"><a href="' + P.esc(g.href) + '">Game page</a>' + hub + review + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function suggest( which, q) {
    var box = which === "a" ? els.sa : els.sb;
    var needle = String(q || "").toLowerCase().trim();
    if (!needle) { box.hidden = true; box.innerHTML = ""; return; }
    var hits = state.data.games.filter(function (g) {
      return (g.t + " " + g.s + " " + g.k).toLowerCase().indexOf(needle) !== -1;
    }).slice(0, 12);
    box.innerHTML = hits.map(function (g) {
      return '<button type="button" data-k="' + P.esc(g.k) + '">' + P.esc(g.t) + " · " + P.esc(g.s) + "</button>";
    }).join("");
    box.hidden = !hits.length;
  }

  function paintCard() {
    var a = game(state.a), b = game(state.b);
    if (!a || !b || !C) return Promise.resolve();
    return C.drawCompare(els.canvas, {
      title: "Game vs. Game",
      a: { t: a.t, s: a.s, y: a.y, cover: a.cover, cond: P.condLabel(a.c), score: a.score },
      b: { t: b.t, s: b.s, y: b.y, cover: b.cover, cond: P.condLabel(b.c), score: b.score }
    }).then(function () { C.preview(els.canvas, els.preview); });
  }

  function loadLive(cb) {
    if (window.NPLive) return cb(window.NPLive);
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=261";
    s.onload = function () { cb(window.NPLive || null); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function paintCompareVote(a, b) {
    var box = document.getElementById("cmpVote");
    if (!box || !a || !b) return;
    loadLive(function (L) {
      var id = L ? L.sortedPair(a.k, b.k) : [a.k, b.k].sort().join("__");
      var picked = L ? L.votedChoice("compare", id) : "";
      function paint(counts, total, note) {
        counts = counts || {};
        var aN = L ? L.countFor(counts, a.k) : (counts[a.k] || 0);
        var bN = L ? L.countFor(counts, b.k) : (counts[b.k] || 0);
        var aPct = total ? Math.round(aN * 1000 / total) / 10 : 0;
        var bPct = total ? Math.round(bN * 1000 / total) / 10 : 0;
        box.innerHTML =
          '<p class="np-vote-kicker">Community vote</p><h2>Who Wins?</h2>' +
          '<div class="np-vote-actions">' +
            '<button type="button" data-choice="' + P.esc(a.k) + '" aria-pressed="' + (picked === a.k) + '"' + (picked ? " disabled" : "") + ">" + P.esc(a.t) + "</button>" +
            '<button type="button" data-choice="' + P.esc(b.k) + '" aria-pressed="' + (picked === b.k) + '"' + (picked ? " disabled" : "") + ">" + P.esc(b.t) + "</button>" +
          "</div>" +
          '<div class="np-vote-bars">' +
            '<div class="np-vote-row"><b>' + P.esc(a.t) + "</b><span>" + aPct + "%</span><i class=\"np-vote-track\"><i class=\"np-vote-fill\" style=\"width:" + aPct + '%"></i></i></div>' +
            '<div class="np-vote-row"><b>' + P.esc(b.t) + "</b><span>" + bPct + "%</span><i class=\"np-vote-track\"><i class=\"np-vote-fill alt\" style=\"width:" + bPct + '%"></i></i></div>' +
          "</div>" +
          '<p class="np-vote-note">' + P.esc(note || (total ? total + " votes" : "Tap a winner.")) + "</p>";
      }
      paint({}, 0, L ? "Loading live votes…" : "Live votes are offline.");
      if (!L) return;
      L.votesGet("compare", id).then(function (res) {
        if (res && res.ok) paint(res.counts, res.total, picked ? "Your vote is in." : "");
        else paint({}, 0, "Live votes are offline. The matchup still works.");
      });
      box.onclick = function (e) {
        var btn = e.target.closest("button[data-choice]");
        if (!btn || picked) return;
        var choice = btn.getAttribute("data-choice");
        L.votesPost({ type: "compare", id: id, choice: L.choiceKey(choice) }).then(function (res) {
          if (res && res.ok) {
            picked = choice;
            L.markVoted("compare", id, choice);
            paint(res.counts, res.total, "Vote counted.");
          } else paint({}, 0, "Could not send that vote.");
        });
      };
    });
  }

  function render() {
    var a = game(state.a), b = game(state.b);
    if (els.qa && a) els.qa.value = a.t + " · " + a.s;
    if (els.qb && b) els.qb.value = b.t + " · " + b.s;
    if (els.nameA && a) els.nameA.textContent = a.t + " · " + a.s;
    if (els.nameB && b) els.nameB.textContent = b.t + " · " + b.s;
    if (els.grid) els.grid.innerHTML = cardHTML(a) + '<div class="np-vote np-cmp-vote" id="cmpVote"></div>' + cardHTML(b);
    paintCompareVote(a, b);
    paintCard();
    var q = new URLSearchParams();
    q.set("a", state.a);
    q.set("b", state.b);
    history.replaceState(null, "", "compare.html?" + q.toString());
  }

  function pick(which, slug) {
    if (!game(slug)) return;
    state[which] = slug;
    if (els.sa) els.sa.hidden = true;
    if (els.sb) els.sb.hidden = true;
    render();
  }

  function bindSide(which, input, box) {
    input.addEventListener("input", function () { suggest(which, input.value); });
    input.addEventListener("focus", function () { input.select(); suggest(which, ""); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (b) pick(which, b.getAttribute("data-k"));
    });
  }

  var params = new URLSearchParams(location.search);
  if (params.get("a")) state.a = params.get("a");
  if (params.get("b")) state.b = params.get("b");

  P.loadAll().then(function (data) {
    state.data = data;
    if (!game(state.a)) state.a = data.games[0].k;
    if (!game(state.b) || state.b === state.a) state.b = data.games[1].k;
    if (els.rivals) {
      els.rivals.innerHTML = P.RIVALS.filter(function (r) {
        return data.gameMap[r.a] && data.gameMap[r.b];
      }).map(function (r) {
        return '<button type="button" data-a="' + r.a + '" data-b="' + r.b + '">' + P.esc(r.label) + "</button>";
      }).join("");
      els.rivals.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        state.a = b.getAttribute("data-a");
        state.b = b.getAttribute("data-b");
        render();
      });
    }
    bindSide("a", els.qa, els.sa);
    bindSide("b", els.qb, els.sb);
    if (els.random) {
      els.random.addEventListener("click", function () {
        var pool = data.games;
        var i = Math.floor(Math.random() * pool.length);
        var j = Math.floor(Math.random() * (pool.length - 1));
        if (j >= i) j++;
        state.a = pool[i].k;
        state.b = pool[j].k;
        render();
      });
    }
    if (els.download) {
      els.download.addEventListener("click", function () {
        C.download(els.canvas, "nostalgia-pro-game-compare.png");
      });
    }
    if (els.shareX) {
      els.shareX.addEventListener("click", function () {
        var a = game(state.a), b = game(state.b);
        C.shareX((a ? a.t : "Game A") + " vs. " + (b ? b.t : "Game B") + " · thenostalgiapro.com/compare.html");
      });
    }
    render();
  }).catch(function () {
    if (els.grid) els.grid.innerHTML = '<p class="np-note">Compare needs JavaScript and the 870-game photographed shelf catalog.</p>';
  });
})();
