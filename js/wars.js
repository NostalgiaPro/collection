/* Console Wars: generation battles and a custom two-console picker. */
(function () {
  "use strict";
  var P = window.NPPlay;
  var C = window.NPCard;
  if (!P) return;

  var state = { data: null, war: "16-bit", a: "snes", b: "sega-genesis" };
  var els = {
    pills: document.getElementById("warPills"),
    grid: document.getElementById("warGrid"),
    pickA: document.getElementById("pickA"),
    pickB: document.getElementById("pickB"),
    custom: document.getElementById("customWar"),
    canvas: document.getElementById("xCard"),
    preview: document.getElementById("xPreview"),
    download: document.getElementById("downloadCard"),
    shareX: document.getElementById("shareCardX"),
    title: document.getElementById("warTitle"),
    blurb: document.getElementById("warBlurb")
  };

  function statsFor(slug) {
    return state.data.consoles.filter(function (c) { return c.hw.slug === slug; })[0];
  }

  function currentSlugs() {
    if (state.war === "custom") return [state.a, state.b].filter(Boolean);
    var war = P.WARS.filter(function (w) { return w.id === state.war; })[0];
    return war ? war.slugs : ["snes", "sega-genesis"];
  }

  function hwImg(hw) {
    if (hw.photo) {
      return '<img class="hw np-focus-' + P.esc(hw.slug) + '" src="' + P.esc(hw.photo) + '" alt="' + P.esc(hw.name) + '" width="753" height="1000" loading="lazy" decoding="async">';
    }
    return '<div class="np-hw-missing">' + P.esc(hw.name) + "</div>";
  }

  function gemHTML(g) {
    return (
      '<a class="np-gem" href="' + P.esc(g.href) + '">' +
        '<img src="' + P.esc(g.cover) + '" alt="" width="120" height="160" loading="lazy" decoding="async">' +
        "<b>" + P.esc(g.t) + "</b></a>"
    );
  }

  function cardHTML(row) {
    var hw = row.hw;
    var tier = hw.tier && hw.tier !== "U"
      ? '<span class="np-tier ' + hw.tier.toLowerCase() + '">' + P.esc(hw.tierLabel || ("Tier " + hw.tier)) + "</span>"
      : '<span class="np-badge">Unranked</span>';
    var avg = row.reviews ? (row.avg + "/5") : "—";
    return (
      '<article class="np-war-card">' +
        hwImg(hw) +
        '<div class="np-war-body">' +
          '<div class="np-meta">' + tier + '<span class="np-plat">' + P.esc(hw.short) + "</span></div>" +
          "<h2>" + P.esc(hw.name) + "</h2>" +
          (hw.note ? '<p class="np-verdict">' + P.esc(hw.note) + "</p>" : "") +
          '<div class="np-metric"><span>Games owned</span><b>' + row.games + "</b></div>" +
          '<div class="np-metric"><span>Complete in box</span><b>' + row.cib + " · " + row.cibPct + "%</b></div>" +
          '<div class="np-metric"><span>Loose</span><b>' + row.loose + "</b></div>" +
          '<div class="np-metric"><span>Reviews</span><b>' + row.reviews + "</b></div>" +
          '<div class="np-metric"><span>Avg score</span><b>' + avg + "</b></div>" +
          (row.hwReview ? '<p class="np-verdict">Hardware review: ' + row.hwReview.score + "/5 · <a href=\"" + P.esc(row.hwReview.href) + "\">No. " + row.hwReview.n + "</a></p>" : "") +
          '<p class="np-barlabel" style="margin:12px 0 0">Top shelf gems</p>' +
          '<div class="np-gems">' + row.gems.map(gemHTML).join("") + "</div>" +
          '<div class="np-play-links"><a href="' + P.consoleHref(hw) + '">Console hub</a>' +
            '<a href="/compare.html">Compare games</a></div>' +
        "</div>" +
      "</article>"
    );
  }

  function fillSelect(sel, value) {
    sel.innerHTML = P.OWNED.map(function (hw) {
      return '<option value="' + hw.slug + '"' + (hw.slug === value ? " selected" : "") + ">" + P.esc(hw.name) + "</option>";
    }).join("");
  }

  function paintCard(rows) {
    if (!C || !els.canvas) return Promise.resolve();
    var title = els.title ? els.title.textContent : "Console Wars";
    var ranked = rows.slice().sort(function (a, b) {
      return b.games - a.games || b.cibPct - a.cibPct;
    });
    var winner = ranked.length > 1
      ? ranked[0].hw.short + " leads on shelf count (" + ranked[0].games + " games, " + ranked[0].cibPct + "% CIB)"
      : "";
    return C.drawWars(els.canvas, {
      title: title,
      kicker: "RC's real collection · 870 games · 24 owned consoles",
      winner: winner,
      sides: rows.map(function (r) {
        return {
          name: r.hw.short,
          photo: r.hw.photo,
          tier: r.hw.tierLabel || (r.hw.tier === "U" ? "Unranked" : "Tier " + r.hw.tier),
          games: r.games,
          cibPct: r.cibPct,
          reviews: r.reviews,
          avg: r.avg
        };
      })
    }).then(function () { C.preview(els.canvas, els.preview); });
  }

  function render() {
    var slugs = currentSlugs();
    var rows = slugs.map(statsFor).filter(Boolean);
    var war = P.WARS.filter(function (w) { return w.id === state.war; })[0];
    if (els.title) els.title.textContent = state.war === "custom" ? "Custom Matchup" : (war ? war.title : "Console Wars");
    if (els.blurb) {
      els.blurb.textContent = state.war === "custom"
        ? "Pick any two of the 24 consoles I own and compare the real shelf."
        : (war ? war.blurb : "");
    }
    if (els.grid) {
      els.grid.className = "np-war-grid " + (rows.length === 4 ? "four" : rows.length === 3 ? "three" : "two");
      els.grid.innerHTML = rows.map(cardHTML).join("");
    }
    if (els.pills) {
      els.pills.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-war") === state.war ? "true" : "false");
      });
    }
    paintCard(rows);
    var q = new URLSearchParams();
    q.set("war", state.war);
    if (state.war === "custom") { q.set("a", state.a); q.set("b", state.b); }
    history.replaceState(null, "", "wars.html?" + q.toString());
  }

  function bind() {
    if (els.pills) {
      els.pills.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        state.war = b.getAttribute("data-war");
        render();
      });
    }
    if (els.custom) {
      els.custom.addEventListener("click", function () {
        state.war = "custom";
        state.a = els.pickA.value;
        state.b = els.pickB.value;
        if (state.a === state.b) {
          var other = P.OWNED.filter(function (hw) { return hw.slug !== state.a; })[0];
          state.b = other.slug;
          els.pickB.value = state.b;
        }
        render();
      });
    }
    if (els.download) {
      els.download.addEventListener("click", function () {
        C.download(els.canvas, "nostalgia-pro-console-wars.png");
      });
    }
    if (els.shareX) {
      els.shareX.addEventListener("click", function () {
        C.shareX((els.title ? els.title.textContent : "Console Wars") + " · thenostalgiapro.com/wars.html");
      });
    }
  }

  var params = new URLSearchParams(location.search);
  if (params.get("war")) state.war = params.get("war");
  if (params.get("a")) state.a = params.get("a");
  if (params.get("b")) state.b = params.get("b");

  P.loadAll().then(function (data) {
    state.data = data;
    fillSelect(els.pickA, state.a);
    fillSelect(els.pickB, state.b);
    bind();
    render();
  }).catch(function () {
    if (els.grid) els.grid.innerHTML = '<p class="np-note">Console Wars needs JavaScript and <a href="/data/shelf-games.json">the shelf data</a>.</p>';
  });
})();
