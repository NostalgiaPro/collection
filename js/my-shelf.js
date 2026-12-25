/* Visitor shelf vs RC's 870-game photographed shelf catalog. No login. State lives in localStorage. */
(function (root) {
  "use strict";

  var KEY = "npMyShelfV1";
  var OWNED_CONSOLES = 24;
  var TOTAL_GAMES = 870;
  var SHELF = null;
  var COMMUNITY = {};
  var drawer, back, canvas;

  function rd() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || typeof data !== "object") data = {};
      data.ownedGames = data.ownedGames || {};
      data.playedGames = data.playedGames || {};
      data.ownedConsoles = data.ownedConsoles || {};
      return data;
    } catch (e) {
      return { ownedGames: {}, playedGames: {}, ownedConsoles: {} };
    }
  }
  function wr(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function rootPath() {
    var parts = location.pathname.split("/").filter(Boolean);
    if (parts.length && /\.[a-z0-9]+$/i.test(parts[parts.length - 1])) parts.pop();
    if (!parts.length) return "/";
    return "/" + parts.map(function () { return ".."; }).join("/") + "/";
  }
  function href(path) {
    if (!path) return "/";
    if (path.charAt(0) === "/") return path;
    return rootPath() + path;
  }
  function loadJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }
  function loadShelf() {
    if (SHELF) return Promise.resolve(SHELF);
    return loadJSON(href("data/shelf-games.json")).then(function (d) {
      SHELF = d;
      return d;
    });
  }
  function loadApi(cb) {
    if (root.NPLive) return cb(root.NPLive);
    var s = document.createElement("script");
    s.src = href("js/live-api.js?v=262");
    s.onload = function () { cb(root.NPLive); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function gameSlug() {
    var m = /\/game\/([^/]+)\.html$/i.exec(location.pathname);
    return m ? m[1] : "";
  }
  function ownedCount(map) {
    return Object.keys(map || {}).filter(function (k) { return map[k]; }).length;
  }
  function pct(part, total) {
    if (!total) return "0";
    var n = Math.round((part * 1000) / total) / 10;
    return String(n);
  }
  function photoFor(game) {
    if (game && game.i) return "/" + String(game.i).replace(/^\//, "");
    if (game && game.k) return "/images/" + game.k + ".webp";
    return "";
  }

  function toggleGame(slug, field) {
    var data = rd();
    var bag = field === "played" ? data.playedGames : data.ownedGames;
    var next = !bag[slug];
    if (next) bag[slug] = 1;
    else delete bag[slug];
    wr(data);
    paintToggles();
    paintDrawer();
    loadApi(function (L) {
      if (!L || !L.shelfPost) return;
      L.shelfPost({ slug: slug, field: field === "played" ? "played" : "owned", delta: next ? 1 : -1 }).then(function (res) {
        if (res && res.ok) {
          COMMUNITY[slug] = { owned: res.owned || 0, played: res.played || 0 };
          paintCommunity(slug);
        }
      });
    });
    return next;
  }
  function toggleConsole(id) {
    var data = rd();
    if (data.ownedConsoles[id]) delete data.ownedConsoles[id];
    else data.ownedConsoles[id] = 1;
    wr(data);
    paintToggles();
    paintDrawer();
  }

  function ownHTML(slug, compact) {
    var data = rd();
    var owned = !!data.ownedGames[slug];
    var played = !!data.playedGames[slug];
    return (
      '<span class="np-own" data-shelf-slug="' + esc(slug) + '">' +
        '<button type="button" data-shelf-own="' + esc(slug) + '" aria-pressed="' + owned + '">' +
          (owned ? "Owned" : "I Own This") +
        "</button>" +
        '<button type="button" data-shelf-play="' + esc(slug) + '" aria-pressed="' + played + '">' +
          (played ? "Played" : (compact ? "Played" : "Played")) +
        "</button>" +
      "</span>"
    );
  }
  function consoleHTML(id) {
    var on = !!rd().ownedConsoles[id];
    return (
      '<span class="np-own" data-shelf-console="' + esc(id) + '">' +
        '<button type="button" data-shelf-console-btn="' + esc(id) + '" aria-pressed="' + on + '">' +
          (on ? "On my shelf" : "I Own This Console") +
        "</button>" +
      "</span>"
    );
  }

  function paintToggles() {
    document.querySelectorAll("[data-shelf-own]").forEach(function (btn) {
      var slug = btn.getAttribute("data-shelf-own");
      var on = !!rd().ownedGames[slug];
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "Owned" : "I Own This";
    });
    document.querySelectorAll("[data-shelf-play]").forEach(function (btn) {
      var slug = btn.getAttribute("data-shelf-play");
      var on = !!rd().playedGames[slug];
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = "Played";
    });
    document.querySelectorAll("[data-shelf-console-btn]").forEach(function (btn) {
      var id = btn.getAttribute("data-shelf-console-btn");
      var on = !!rd().ownedConsoles[id];
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "On my shelf" : "I Own This Console";
    });
  }

  function injectHomeCards() {
    document.querySelectorAll("#results li[data-slug]").forEach(function (li) {
      if (li.querySelector(".np-own")) return;
      var slug = li.getAttribute("data-slug");
      if (!slug) return;
      li.insertAdjacentHTML("beforeend", ownHTML(slug, true));
    });
  }
  function injectConsoles() {
    document.querySelectorAll("#grid .np-card.console").forEach(function (card) {
      if (card.querySelector(".np-own")) return;
      var img = card.querySelector("img");
      var name = (card.querySelector(".np-title") || {}).textContent || "";
      var id = (card.className.match(/np-focus-([a-z0-9-]+)/) || [])[1] || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      var body = card.querySelector(".np-card-body") || card;
      body.insertAdjacentHTML("beforeend", consoleHTML(id));
      if (img) img.setAttribute("data-console-photo", "1");
    });
  }

  function communityText(slug) {
    var row = COMMUNITY[slug];
    if (!row) return "Community counts load when the live board is reachable.";
    var owned = Number(row.owned) || 0;
    var played = Number(row.played) || 0;
    return owned + " collectors own this · " + played + " played";
  }
  function paintCommunity(slug) {
    var el = document.getElementById("npShelfCommunity");
    if (el) el.textContent = communityText(slug);
  }

  function mountGamePage() {
    var slug = gameSlug();
    if (!slug || /Redirect/i.test(document.title || "")) return;
    var host = document.querySelector(".gm-pills") || document.querySelector(".gm-hero") || document.querySelector(".wrap");
    if (!host || document.getElementById("npGameShelf")) return;
    var box = document.createElement("section");
    box.id = "npGameShelf";
    box.className = "np-game-live";
    box.innerHTML =
      '<p class="np-shelf-kicker">My Shelf vs. RC</p>' +
      "<h2>Track this copy</h2>" +
      ownHTML(slug) +
      '<p class="np-shelf-note" id="npShelfCommunity">Community counts load when the live board is reachable.</p>' +
      '<div id="npGameVote"></div>';
    if (host.classList.contains("gm-pills") && host.parentNode) host.parentNode.insertBefore(box, host.nextSibling);
    else host.appendChild(box);

    loadApi(function (L) {
      if (L && L.shelfGet) {
        L.shelfGet([slug]).then(function (res) {
          if (res && res.ok && res.results && res.results[slug]) {
            COMMUNITY[slug] = res.results[slug];
            paintCommunity(slug);
          }
        });
      }
      mountGameVote(L, slug);
    });
    mountRelated(slug);
  }

  function mountGameVote(L, slug) {
    var host = document.getElementById("npGameVote");
    if (!host) return;
    var picked = L ? L.votedChoice("game", slug) : "";
    function bars(counts, total) {
      counts = counts || {};
      var agree = counts.agree || 0;
      var disagree = counts.disagree || 0;
      var aPct = total ? Math.round(agree * 1000 / total) / 10 : 0;
      var dPct = total ? Math.round(disagree * 1000 / total) / 10 : 0;
      return (
        '<div class="np-vote-bars">' +
          '<div class="np-vote-row"><b>Agree with RC</b><span>' + aPct + "% · " + agree + "</span>" +
            '<i class="np-vote-track"><i class="np-vote-fill" style="width:' + aPct + '%"></i></i></div>' +
          '<div class="np-vote-row"><b>Disagree</b><span>' + dPct + "% · " + disagree + "</span>" +
            '<i class="np-vote-track"><i class="np-vote-fill alt" style="width:' + dPct + '%"></i></i></div>' +
        "</div>"
      );
    }
    function paint(counts, total, note) {
      host.innerHTML =
        '<div class="np-vote" style="margin-top:14px">' +
          '<p class="np-vote-kicker">Community rating</p>' +
          "<h2>Agree with RC?</h2>" +
          '<div class="np-vote-actions">' +
            '<button type="button" data-choice="agree" aria-pressed="' + (picked === "agree") + '"' + (picked ? " disabled" : "") + ">Agree with RC</button>" +
            '<button type="button" data-choice="disagree" aria-pressed="' + (picked === "disagree") + '"' + (picked ? " disabled" : "") + ">Disagree</button>" +
          "</div>" +
          bars(counts, total) +
          '<p class="np-vote-note" role="status">' + esc(note || (total ? total + " votes" : "Be the first to vote.")) + "</p>" +
        "</div>";
    }
    paint({}, 0, L ? "Loading live votes…" : "Votes stay local until the live board is reachable.");
    if (!L) return;
    L.votesGet("game", slug).then(function (res) {
      if (res && res.ok) paint(res.counts, res.total, picked ? "Your vote is in." : "");
      else paint({}, 0, "Live votes are offline. You can still browse the shelf.");
    });
    host.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-choice]");
      if (!btn || picked) return;
      var choice = btn.getAttribute("data-choice");
      L.votesPost({ type: "game", id: slug, choice: choice }).then(function (res) {
        if (res && res.ok) {
          picked = choice;
          L.markVoted("game", slug, choice);
          paint(res.counts, res.total, "Vote counted.");
        } else paint({}, 0, "Could not send that vote. Try again when the live board is reachable.");
      });
    });
  }

  function mountRelated(slug) {
    if (document.getElementById("npRelatedShelf")) return;
    loadShelf().then(function (data) {
      var names = (data.systems || []).map(function (s) { return s.n; });
      var game = (data.games || []).filter(function (g) { return g.k === slug; })[0];
      if (!game) return;
      var sys = names[game.s] || "";
      var peers = (data.games || []).filter(function (g) {
        return g.k !== slug && g.s === game.s && g.ph && g.i;
      });
      peers.sort(function (a, b) {
        var ay = a.y || 0, by = b.y || 0;
        var gy = game.y || 0;
        return Math.abs(ay - gy) - Math.abs(by - gy);
      });
      var picks = peers.slice(0, 6);
      if (!picks.length) return;
      var sec = document.createElement("section");
      sec.id = "npRelatedShelf";
      sec.className = "np-related-shelf";
      sec.innerHTML =
        '<p class="np-shelf-kicker">Keep browsing</p>' +
        "<h2>More on RC's " + esc(sys) + " Shelf</h2>" +
        '<div class="np-related-rail">' +
          picks.map(function (g) {
            return '<a href="/game/' + esc(g.k) + '.html"><img src="' + esc(photoFor(g)) + '" alt="' + esc(g.d || g.t) + ', my physical copy" width="112" height="148" loading="lazy" decoding="async"><span>' + esc(g.d || g.t) + "</span></a>";
          }).join("") +
        "</div>";
      var related = document.querySelector(".gm-related");
      var wrap = document.querySelector(".wrap");
      if (related && related.parentNode) related.parentNode.insertBefore(sec, related);
      else if (wrap) wrap.appendChild(sec);
    }).catch(function () {});
  }

  function systemBreakdown(data, shelf) {
    var names = (shelf.systems || []).map(function (s) { return s.n; });
    var totals = {};
    var mine = {};
    (shelf.games || []).forEach(function (g) {
      var sys = names[g.s] || "Other";
      totals[sys] = (totals[sys] || 0) + 1;
      if (data.ownedGames[g.k]) mine[sys] = (mine[sys] || 0) + 1;
    });
    return Object.keys(totals).map(function (sys) {
      return { sys: sys, mine: mine[sys] || 0, total: totals[sys] };
    }).sort(function (a, b) { return b.mine - a.mine || b.total - a.total; });
  }

  function ensureChrome() {
    if (!document.getElementById("npShelfCSS")) {
      var link = document.createElement("link");
      link.id = "npShelfCSS";
      link.rel = "stylesheet";
      link.href = href("css/shelf.css?v=262");
      document.head.appendChild(link);
    }
    if (!document.getElementById("npLiveCSS") && !document.querySelector('link[href*="css/live.css"]')) {
      var live = document.createElement("link");
      live.id = "npLiveCSS";
      live.rel = "stylesheet";
      live.href = href("css/live.css?v=262");
      document.head.appendChild(live);
    }
    var actions = document.querySelector(".np-actions");
    if (actions && !document.getElementById("npShelfLaunch")) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "npShelfLaunch";
      btn.className = "np-shelf-launch";
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = "My Shelf";
      var random = actions.querySelector(".np-random");
      if (random) actions.insertBefore(btn, random);
      else actions.appendChild(btn);
      btn.addEventListener("click", openDrawer);
    }
    if (!document.getElementById("npShelfDrawer")) {
      back = document.createElement("div");
      back.className = "np-shelf-back";
      back.id = "npShelfBack";
      drawer = document.createElement("aside");
      drawer.className = "np-shelf-drawer";
      drawer.id = "npShelfDrawer";
      drawer.setAttribute("aria-label", "My Shelf vs. RC");
      document.body.appendChild(back);
      document.body.appendChild(drawer);
      back.addEventListener("click", closeDrawer);
    } else {
      drawer = document.getElementById("npShelfDrawer");
      back = document.getElementById("npShelfBack");
    }
  }

  function paintDrawer() {
    if (!drawer) return;
    var data = rd();
    var games = ownedCount(data.ownedGames);
    var consoles = ownedCount(data.ownedConsoles);
    var overlap = pct(games, TOTAL_GAMES);
    var rows = SHELF ? systemBreakdown(data, SHELF).filter(function (r) { return r.mine; }).slice(0, 8) : [];
    drawer.innerHTML =
      '<button type="button" class="np-shelf-close" id="npShelfClose">Close</button>' +
      '<p class="np-shelf-kicker">No login needed</p>' +
      "<h2>My Shelf vs. RC</h2>" +
      '<p class="np-shelf-lead">Mark the games and consoles you own. Overlap is counted against RC\'s 870 photographed shelf games and 24 owned consoles.</p>' +
      '<div class="np-shelf-kpis">' +
        "<div><b>" + games + " / " + TOTAL_GAMES + "</b><span>games · " + overlap + "% overlap</span></div>" +
        "<div><b>" + consoles + " / " + OWNED_CONSOLES + "</b><span>owned consoles</span></div>" +
      "</div>" +
      (rows.length
        ? '<div class="np-shelf-bars">' + rows.map(function (r) {
            var w = r.total ? Math.round(r.mine * 100 / r.total) : 0;
            return '<div class="np-shelf-bar"><span>' + esc(r.sys) + "</span><span>" + r.mine + " / " + r.total + "</span><i><b style=\"width:" + w + '%"></b></i></div>';
          }).join("") + "</div>"
        : '<p class="np-shelf-note">Tap I Own This on a game or console to start the overlap chart.</p>') +
      '<div class="np-shelf-actions">' +
        '<button type="button" class="hot" id="npShelfSave">Save My Shelf vs. RC Card (PNG)</button>' +
        '<button type="button" id="npShelfShare">Share on X</button>' +
      "</div>" +
      '<div class="np-shelf-card"><canvas id="npShelfCanvas" width="1200" height="675" hidden></canvas><img id="npShelfPreview" alt="My Shelf vs. RC share card" hidden></div>' +
      '<p class="np-shelf-note" id="npShelfCardNote"></p>';
    document.getElementById("npShelfClose").addEventListener("click", closeDrawer);
    document.getElementById("npShelfSave").addEventListener("click", saveCard);
    document.getElementById("npShelfShare").addEventListener("click", shareCard);
  }

  function drawCard() {
    canvas = document.getElementById("npShelfCanvas");
    if (!canvas) return Promise.resolve(null);
    var ctx = canvas.getContext("2d");
    var data = rd();
    var games = ownedCount(data.ownedGames);
    var consoles = ownedCount(data.ownedConsoles);
    var W = 1200, H = 675;
    canvas.width = W;
    canvas.height = H;
    ctx.fillStyle = "#0c0e14";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#151821";
    ctx.fillRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = "#f4c430";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.fillStyle = "#ff4b3e";
    ctx.font = "700 18px 'Titillium Web', sans-serif";
    ctx.fillText("THE NOSTALGIA PRO", 56, 72);
    ctx.fillStyle = "#eceae2";
    ctx.font = "400 40px Righteous, sans-serif";
    ctx.fillText("My Shelf vs. RC", 56, 124);
    ctx.fillStyle = "#f4c430";
    ctx.font = "400 64px Righteous, sans-serif";
    ctx.fillText(pct(games, TOTAL_GAMES) + "%", 56, 220);
    ctx.fillStyle = "#eceae2";
    ctx.font = "600 24px 'Titillium Web', sans-serif";
    ctx.fillText(games + " / " + TOTAL_GAMES + " games  ·  " + consoles + " / " + OWNED_CONSOLES + " consoles", 56, 268);
    var owned = [];
    return loadShelf().then(function (shelf) {
      (shelf.games || []).forEach(function (g) {
        if (data.ownedGames[g.k] && g.i) owned.push(g);
      });
      var picks = owned.slice(0, 6);
      return Promise.all(picks.map(function (g) {
        return new Promise(function (resolve) {
          var img = new Image();
          img.onload = function () { resolve(img); };
          img.onerror = function () { resolve(null); };
          img.src = photoFor(g);
        });
      })).then(function (imgs) {
        imgs.forEach(function (img, i) {
          var x = 56 + i * 180;
          ctx.fillStyle = "#0a0c11";
          ctx.fillRect(x, 310, 160, 214);
          if (!img) return;
          var ir = img.width / img.height, r = 160 / 214;
          var dw = 160, dh = 214, dx = x, dy = 310;
          if (ir > r) { dh = 214; dw = 214 * ir; dx = x - (dw - 160) / 2; }
          else { dw = 160; dh = 160 / ir; dy = 310 - (dh - 214) / 2; }
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, 310, 160, 214);
          ctx.clip();
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.restore();
        });
        ctx.fillStyle = "#8e93a2";
        ctx.font = "600 18px 'Titillium Web', sans-serif";
        ctx.fillText("thenostalgiapro.com  ·  real copies, no stock art", 56, H - 48);
        var preview = document.getElementById("npShelfPreview");
        if (preview) {
          preview.hidden = false;
          preview.src = canvas.toDataURL("image/png");
        }
        return canvas;
      });
    });
  }

  function saveCard() {
    var note = document.getElementById("npShelfCardNote");
    drawCard().then(function (c) {
      if (!c) return;
      var a = document.createElement("a");
      a.download = "my-shelf-vs-rc.png";
      a.href = c.toDataURL("image/png");
      a.click();
      if (note) note.textContent = "1200×675 card saved.";
    }).catch(function () {
      if (note) note.textContent = "Could not draw the card in this browser.";
    });
  }
  function shareCard() {
    var data = rd();
    var games = ownedCount(data.ownedGames);
    var text = "My Shelf vs. RC: " + games + " / " + TOTAL_GAMES + " games · " + pct(games, TOTAL_GAMES) + "% overlap. thenostalgiapro.com";
    window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  function openDrawer() {
    ensureChrome();
    loadShelf().then(function () {
      paintDrawer();
      drawer.classList.add("is-on");
      back.classList.add("is-on");
      var launch = document.getElementById("npShelfLaunch");
      if (launch) launch.setAttribute("aria-expanded", "true");
    }).catch(function () {
      paintDrawer();
      drawer.classList.add("is-on");
      back.classList.add("is-on");
    });
  }
  function closeDrawer() {
    if (drawer) drawer.classList.remove("is-on");
    if (back) back.classList.remove("is-on");
    var launch = document.getElementById("npShelfLaunch");
    if (launch) launch.setAttribute("aria-expanded", "false");
  }

  function mountStats() {
    if (!/stats\.html$/i.test(location.pathname) && location.pathname.indexOf("stats.html") === -1) return;
    var host = document.querySelector(".np-kpis") || document.querySelector("header");
    if (!host || document.getElementById("npStatsShelf")) return;
    var box = document.createElement("section");
    box.id = "npStatsShelf";
    box.className = "np-game-live";
    box.innerHTML =
      '<p class="np-shelf-kicker">Visitor tracker</p>' +
      "<h2>My Shelf vs. RC</h2>" +
      '<p class="np-shelf-lead">Open the header panel to compare your shelf with RC\'s 870 photographed shelf games and 24 consoles.</p>' +
      '<div class="np-shelf-actions"><button type="button" class="hot" id="npStatsOpenShelf">Open My Shelf vs. RC</button></div>';
    host.parentNode.insertBefore(box, host.nextSibling);
    document.getElementById("npStatsOpenShelf").addEventListener("click", openDrawer);
  }

  function onClick(e) {
    var own = e.target.closest("[data-shelf-own]");
    if (own) {
      e.preventDefault();
      e.stopPropagation();
      toggleGame(own.getAttribute("data-shelf-own"), "owned");
      return;
    }
    var play = e.target.closest("[data-shelf-play]");
    if (play) {
      e.preventDefault();
      e.stopPropagation();
      toggleGame(play.getAttribute("data-shelf-play"), "played");
      return;
    }
    var con = e.target.closest("[data-shelf-console-btn]");
    if (con) {
      e.preventDefault();
      e.stopPropagation();
      toggleConsole(con.getAttribute("data-shelf-console-btn"));
    }
  }

  function boot() {
    ensureChrome();
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
    injectHomeCards();
    injectConsoles();
    mountGamePage();
    mountStats();
    var results = document.getElementById("results");
    if (results && window.MutationObserver) {
      new MutationObserver(injectHomeCards).observe(results, { childList: true, subtree: true });
    }
    var grid = document.getElementById("grid");
    if (grid && window.MutationObserver) {
      new MutationObserver(injectConsoles).observe(grid, { childList: true, subtree: true });
    }
    loadShelf().catch(function () {});
  }

  root.NPShelf = {
    read: rd,
    toggleGame: toggleGame,
    ownHTML: ownHTML,
    open: openDrawer
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
