/* Homepage museum, rankings, theater, and review spread. */
(function () {
  "use strict";
  var P = window.NPPremier;
  if (!P) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function bindHomeSearch() {
    var form = document.getElementById("prHomeSearch");
    var input = document.getElementById("prHomeFind");
    if (!form || !input) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      var desk = document.getElementById("npSearchDesk");
      if (desk) {
        desk.focus();
        desk.value = q;
        desk.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (q) {
        location.href = "/games.html?q=" + encodeURIComponent(q);
      }
    });
  }

  function paintMuseum(counts) {
    var rail = document.getElementById("prMuseumRail");
    if (!rail) return;
    rail.innerHTML = P.CONSOLES.map(function (hw) {
      var n = counts[hw.shelf] || 0;
      var tier = hw.tier ? '<span class="pr-tier ' + hw.tier.toLowerCase() + '">' + hw.tier + "</span>" : "";
      return '<a class="pr-hw-card" href="/consoles.html#item=' + encodeURIComponent(hw.slug) + '">' +
        '<img src="' + esc(hw.photo) + '" alt="' + esc(hw.name) + ', photographed from the collection" width="360" height="480" loading="lazy" decoding="async">' +
        '<div class="pr-hw-body"><div class="pr-hw-meta">' + tier + "<span>" + n + " games</span></div>" +
        "<h3>" + esc(hw.short) + "</h3></div></a>";
    }).join("");
  }

  function paintTiers() {
    var board = document.getElementById("prTierBoard");
    if (!board) return;
    board.innerHTML = ["S", "A", "B", "C"].map(function (tier) {
      var photos = (P.TIER_LIST[tier] || []).map(function (name) {
        var hw = P.consoleByShort(name);
        if (!hw) return "";
        return '<a href="/consoles.html#item=' + encodeURIComponent(hw.slug) + '">' +
          '<img src="' + esc(hw.photo) + '" alt="' + esc(hw.name || name) + '" width="92" height="92" loading="lazy" decoding="async">' +
          "<span>" + esc(name) + "</span></a>";
      }).join("");
      return '<div class="pr-tier-row"><h3>' + tier + '</h3><div class="pr-tier-photos">' + photos + "</div></div>";
    }).join("");
  }

  function paintN64() {
    var list = document.getElementById("prN64List");
    if (!list) return;
    list.innerHTML = P.N64_TOP.map(function (g) {
      return '<a class="pr-rank-item" href="/game/' + esc(g.slug) + '.html">' +
        '<span class="pr-rank-num">' + g.rank + "</span>" +
        '<img src="' + esc(g.photo) + '" alt="' + esc(g.title) + ', photographed copy" width="72" height="96" loading="lazy" decoding="async">' +
        "<div><b>" + esc(g.title) + "</b><div>Nintendo 64 exclusive</div></div>" +
        "<span>Owned</span></a>";
    }).join("");
  }

  function paintHall(reviews) {
    var hall = document.getElementById("prHall");
    if (!hall) return;
    var rows = reviews.filter(function (r) { return r.score >= 4.5; })
      .sort(function (a, b) { return b.score - a.score || b.n - a.n; })
      .slice(0, 8);
    hall.innerHTML = rows.map(function (r) {
      return '<a href="' + esc(r.href) + '"><img src="' + esc(r.image) + '" alt="' + esc(r.title) + '" width="240" height="180" loading="lazy" decoding="async">' +
        "<div><b>" + esc(r.title) + "</b><div>No. " + r.n + " · " + r.score + " / 5</div></div></a>";
    }).join("");
  }

  function paintSpread(reviews) {
    var lead = reviews.filter(function (r) { return r.n !== 74; })[0];
    var side = reviews.filter(function (r) { return r.n !== 74 && (!lead || r.n !== lead.n); }).slice(0, 5);
    var leadEl = document.getElementById("prSpreadLead");
    var sideEl = document.getElementById("prSpreadSide");
    if (leadEl && lead) {
      leadEl.href = lead.href;
      leadEl.innerHTML = '<img src="' + esc(lead.image) + '" alt="' + esc(lead.title) + '" width="480" height="640" decoding="async">' +
        "<div><p class=\"pr-kicker\">Latest review · No. " + lead.n + "</p><h3>" + esc(lead.title) + "</h3>" +
        "<p class=\"pr-score\">" + lead.score + " / 5</p><p>" + esc((lead.systems || []).join(", ")) + "</p></div>";
    }
    if (sideEl) {
      sideEl.innerHTML = side.map(function (r, i) {
        return '<a href="' + esc(r.href) + '"><img src="' + esc(r.image) + '" alt="' + esc(r.title) + '" width="78" height="104" loading="lazy" decoding="async">' +
          "<div><b>" + (i + 2) + ". " + esc(r.title) + "</b><div>No. " + r.n + " · " + r.score + " / 5</div></div></a>";
      }).join("");
    }
  }

  function bindTabs() {
    var tabs = document.getElementById("prRankTabs");
    if (!tabs) return;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-panel]");
      if (!btn) return;
      tabs.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      document.querySelectorAll("[data-rank-panel]").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-rank-panel") !== btn.getAttribute("data-panel");
      });
    });
  }

  function bindTheater() {
    var stage = document.getElementById("prStage");
    var list = document.getElementById("prPlaylist");
    if (!stage || !list) return;
    var current = P.VIDEOS[0];

    function showPoster(video) {
      current = video;
      stage.innerHTML = '<img src="' + esc(video.poster) + '" alt="' + esc(video.title) + '" width="960" height="540" decoding="async">' +
        '<button type="button" class="pr-play" aria-label="Play ' + esc(video.title) + '"><span>Play</span></button>';
      list.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-current", b.getAttribute("data-id") === video.id ? "true" : "false");
      });
    }

    function play(video) {
      current = video;
      stage.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(video.id) + '?autoplay=1" title="' + esc(video.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
    }

    list.innerHTML = P.VIDEOS.map(function (v) {
      return '<button type="button" data-id="' + esc(v.id) + '"><img src="' + esc(v.poster) + '" alt="" width="112" height="72" loading="lazy" decoding="async"><span>' + esc(v.title) + "</span></button>";
    }).join("");

    list.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-id]");
      if (!btn) return;
      var video = P.VIDEOS.filter(function (v) { return v.id === btn.getAttribute("data-id"); })[0];
      if (video) showPoster(video);
    });
    stage.addEventListener("click", function (e) {
      if (e.target.closest(".pr-play")) play(current);
    });
    showPoster(current);
  }

  bindHomeSearch();
  bindTabs();
  paintTiers();
  paintN64();
  bindTheater();

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/data/reviews-index.json").then(function (r) { return r.json(); })
  ]).then(function (pack) {
    var shelf = pack[0];
    var counts = {};
    (shelf.systems || []).forEach(function (s) { counts[s.n] = 0; });
    (shelf.games || []).forEach(function (g) {
      var name = shelf.systems[g.s] && shelf.systems[g.s].n;
      if (name) counts[name] += 1;
    });
    paintMuseum(counts);
    var reviews = pack[1] || [];
    paintHall(reviews);
    paintSpread(reviews);
  }).catch(function () {
    paintMuseum({});
  });
})();
