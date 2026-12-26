/* Live collection analytics from shelf, movie, and review data. */
(function () {
  "use strict";
  var OWNED = {
    "NES": 1, "Famicom": 1, "SNES": 1, "Nintendo 64": 1, "GameCube": 1,
    "Game Boy Color": 1, "Nintendo DS": 1, "Nintendo 3DS": 1, "Wii": 1,
    "Nintendo Switch": 1, "Nintendo Switch 2": 1, "PlayStation 1": 1,
    "PlayStation 2": 1, "PlayStation 3": 1, "PlayStation 4": 1, "Xbox": 1,
    "Xbox 360": 1, "Xbox One": 1, "Xbox Series X/S": 1, "Sega Genesis": 1,
    "Sega Dreamcast": 1, "Sega Saturn": 1, "Atari 7800+": 1, "PC": 1
  };
  var SLUG = {
    "NES": "nes", "Famicom": "famicom", "SNES": "snes", "Nintendo 64": "nintendo-64",
    "GameCube": "gamecube", "Game Boy": "game-boy", "Game Boy Color": "game-boy-color",
    "Nintendo DS": "nintendo-ds", "Nintendo 3DS": "nintendo-3ds", "Wii": "wii",
    "Nintendo Switch": "nintendo-switch", "Nintendo Switch 2": "nintendo-switch-2",
    "Game & Watch": "game-watch", "PlayStation 1": "playstation-1", "PlayStation 2": "playstation-2",
    "PlayStation 3": "playstation-3", "PSP": "psp", "PlayStation 4": "playstation-4",
    "Xbox": "xbox", "Xbox 360": "xbox-360", "Xbox One": "xbox-one",
    "Xbox Series X/S": "xbox-series-x-s", "Sega Genesis": "sega-genesis",
    "Sega Dreamcast": "sega-dreamcast", "Sega Saturn": "sega-saturn",
    "Sega Master System": "sega-master-system", "Atari 7800+": "atari-7800-",
    "Intellivision": "intellivision", "Arcade1Up": "arcade1up", "PC": "pc"
  };
  var ERA = {
    "NES": "8-Bit", "Famicom": "8-Bit", "Atari 7800+": "8-Bit", "Sega Master System": "8-Bit",
    "Intellivision": "8-Bit", "Game & Watch": "Handhelds",
    "SNES": "16-Bit", "Sega Genesis": "16-Bit",
    "Nintendo 64": "32/64-Bit", "PlayStation 1": "32/64-Bit", "Sega Saturn": "32/64-Bit",
    "Sega Dreamcast": "6th Gen", "PlayStation 2": "6th Gen", "GameCube": "6th Gen", "Xbox": "6th Gen",
    "Xbox 360": "7th Gen", "PlayStation 3": "7th Gen", "Wii": "7th Gen",
    "Nintendo Switch": "Modern", "Nintendo Switch 2": "Modern", "PlayStation 4": "Modern",
    "Xbox One": "Modern", "Xbox Series X/S": "Modern", "PC": "Modern", "Arcade1Up": "Modern",
    "Game Boy": "Handhelds", "Game Boy Color": "Handhelds", "Nintendo DS": "Handhelds",
    "Nintendo 3DS": "Handhelds", "PSP": "Handhelds"
  };
  var ERA_ORDER = ["8-Bit", "16-Bit", "32/64-Bit", "6th Gen", "7th Gen", "Modern", "Handhelds"];
  var TINT = { cib: "#3fbf6a", part: "#c9c34a", loose: "#6b7185" };

  function condCls(c) {
    c = String(c || "unknown").toLowerCase();
    if (c === "cib" || c === "cib+" || c === "sealed") return "cib";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "part";
    return "loose";
  }

  function kpi(n, label) {
    return '<div class="np-kpi"><b>' + n + "</b><span>" + label + "</span></div>";
  }

  function barRow(name, value, max, href, segs) {
    var w = max ? (value / max * 100) : 0;
    var inner = segs || ('<i style="width:100%;background:#ff4b3e"></i>');
    var label = href ? '<a class="nm" href="' + href + '">' + name + "</a>" : '<span class="nm">' + name + "</span>";
    return '<div class="np-chart-row">' + label +
      '<span class="np-track"><span class="fill" style="width:' + w.toFixed(2) + '%">' + inner + "</span></span>" +
      '<span class="v">' + value + "</span></div>";
  }

  function movieCountFromHtml(html) {
    var marked = html.match(/id="mediaTotal">(\d+)/);
    if (marked) return +marked[1];
    var m = html.match(/const ITEMS = (\[[\s\S]*?\]);/);
    if (!m) return 245;
    try { return JSON.parse(m[1]).length; } catch (e) { return 245; }
  }

  function render(shelf, movies, reviews) {
    var systems = shelf.systems.map(function (s) { return { name: s.n, games: [], color: s.c }; });
    shelf.games.forEach(function (g) {
      var sys = systems[g.s];
      if (!sys) return;
      sys.games.push({ cls: condCls(g.c) });
    });
    var all = [];
    systems.forEach(function (s) { all = all.concat(s.games); });
    var n = function (c) { return all.filter(function (g) { return g.cls === c; }).length; };
    var owned = Object.keys(OWNED).length;
    var reviewN = reviews.length;
    var photographed = shelf.games.filter(function (g) {
      return g.i && String(g.i).indexOf("placeholders/") === -1;
    }).length;
    document.getElementById("kpis").innerHTML = [
      kpi(all.length, "Games"),
      kpi(systems.filter(function (s) { return s.games.length; }).length, "Systems"),
      kpi(n("cib"), "Complete"),
      kpi(n("part"), "Missing a piece"),
      kpi(n("loose"), "Loose"),
      kpi(owned, "Owned Consoles"),
      kpi(movies, "Movies"),
      kpi(reviewN, "Total Reviews")
    ].join("");
    var split = document.getElementById("condSplit");
    if (split) {
      var total = all.length || 1;
      split.innerHTML = '<div class="np-split" role="img" aria-label="Complete, missing a piece, and loose">' +
        '<i style="width:' + (n("cib") / total * 100) + '%;background:#3fbf6a"></i>' +
        '<i style="width:' + (n("part") / total * 100) + '%;background:#c9c34a"></i>' +
        '<i style="width:' + (n("loose") / total * 100) + '%;background:#6b7185"></i></div>' +
        '<div class="np-legend"><span><i style="background:#3fbf6a"></i>' + n("cib") + ' complete</span>' +
        '<span><i style="background:#c9c34a"></i>' + n("part") + ' missing a piece</span>' +
        '<span><i style="background:#6b7185"></i>' + n("loose") + ' loose</span>' +
        '<span>' + photographed + ' photographed</span></div>';
    }
    var yearsEl = document.getElementById("byYear");
    if (yearsEl) {
      var decades = {};
      shelf.games.forEach(function (g) {
        if (!g.y) return;
        var d = Math.floor(g.y / 10) * 10;
        decades[d] = (decades[d] || 0) + 1;
      });
      var keys = Object.keys(decades).map(Number).sort(function (a, b) { return a - b; });
      var maxD = Math.max.apply(null, keys.map(function (k) { return decades[k]; }).concat([1]));
      yearsEl.innerHTML = '<div class="np-yearbars">' + keys.map(function (k) {
        var h = Math.max(6, Math.round(decades[k] / maxD * 100));
        return '<span title="' + k + "s: " + decades[k] + '"><i style="height:' + h + '%"></i><b>' + String(k).slice(2) + "s</b></span>";
      }).join("") + "</div>";
    }
    var countEl = document.querySelector('[data-count="games"]');
    if (countEl) countEl.textContent = all.length;

    var bySys = systems.filter(function (s) { return s.games.length; })
      .sort(function (a, b) { return b.games.length - a.games.length; });
    var maxSys = bySys[0] ? bySys[0].games.length : 1;
    document.getElementById("bySys").innerHTML = bySys.map(function (s) {
      var href = SLUG[s.name] ? "/console/" + SLUG[s.name] + ".html" : "";
      return barRow(s.name, s.games.length, maxSys, href);
    }).join("");

    document.getElementById("byCondSys").innerHTML = bySys.map(function (s) {
      var segs = ["cib", "part", "loose"].map(function (k) {
        var c = s.games.filter(function (g) { return g.cls === k; }).length;
        return c ? '<i style="width:' + (c / s.games.length * 100) + '%;background:' + TINT[k] + '"></i>' : "";
      }).join("");
      var href = SLUG[s.name] ? "/console/" + SLUG[s.name] + ".html" : "";
      return barRow(s.name, s.games.length, maxSys, href, segs);
    }).join("");

    var eras = {};
    ERA_ORDER.forEach(function (e) { eras[e] = 0; });
    systems.forEach(function (s) {
      var era = ERA[s.name] || "Modern";
      eras[era] = (eras[era] || 0) + s.games.length;
    });
    var maxEra = Math.max.apply(null, ERA_ORDER.map(function (e) { return eras[e] || 0; }).concat([1]));
    document.getElementById("byEra").innerHTML = ERA_ORDER.map(function (e) {
      return barRow(e, eras[e] || 0, maxEra);
    }).join("");

    var buckets = [
      ["5/5", function (v) { return v === 5; }],
      ["4.5/5", function (v) { return v === 4.5; }],
      ["4/5", function (v) { return v === 4; }],
      ["3.5/5", function (v) { return v === 3.5; }],
      ["3/5", function (v) { return v === 3; }],
      ["≤2.5/5", function (v) { return v <= 2.5; }]
    ];
    var scored = reviews.filter(function (r) { return r.score != null; });
    var counts = buckets.map(function (b) {
      return scored.filter(function (r) { return b[1](+r.score); }).length;
    });
    var maxScore = Math.max.apply(null, counts.concat([1]));
    document.getElementById("byScore").innerHTML = buckets.map(function (b, i) {
      return barRow(b[0], counts[i], maxScore);
    }).join("");
  }

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { if (!r.ok) throw new Error("shelf"); return r.json(); }),
    fetch("/movies.html").then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }),
    fetch("/data/reviews-index.json").then(function (r) { if (!r.ok) throw new Error("reviews"); return r.json(); })
  ]).then(function (pair) {
    render(pair[0], movieCountFromHtml(pair[1]) || 245, pair[2] || []);
  }).catch(function () {
    document.getElementById("kpis").innerHTML = kpi('<span data-count="games">870</span>', "Games");
  });
})();
