/* Challenge RC's Dec 23 owned-console tiers. Tap a console, then tap a tier.
   Works with mouse and touch; drag is optional, never required. */
(function () {
  "use strict";
  var P = window.NPPlay;
  var C = window.NPCard;
  if (!P || !document.getElementById("tierBoard")) return;

  var TIERS = ["S", "A", "B", "C", "D", "U"];
  var COLORS = { S: "#f2c94c", A: "#3fbf6a", B: "#5aa2e0", C: "#e0913a", D: "#8e93a2", U: "#2c3040" };
  var picks = {};
  var selected = null;
  var data = null;

  var board = document.getElementById("tierBoard");
  var matchEl = document.getElementById("tierMatch");
  var moveEl = document.getElementById("tierMove");
  var canvas = document.getElementById("tierCard");
  var preview = document.getElementById("tierPreview");
  var download = document.getElementById("downloadTiers");
  var shareX = document.getElementById("shareTiersX");
  var reset = document.getElementById("resetTiers");

  function official(hw) { return hw.tier || "U"; }

  function matchCount() {
    var n = 0;
    P.OWNED.forEach(function (hw) {
      if ((picks[hw.slug] || official(hw)) === official(hw)) n++;
    });
    return n;
  }

  function chip(hw) {
    var img = hw.photo
      ? '<img src="' + P.esc(hw.photo) + '" alt="" width="64" height="48" loading="lazy" decoding="async">'
      : '<span class="np-ph-box">' + P.esc(hw.short) + "</span>";
    return (
      '<button type="button" class="np-tier-chip" draggable="true" data-slug="' + hw.slug + '"' +
        (selected === hw.slug ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" +
        img + "<span><b>" + P.esc(hw.short) + "</b><span>RC: " + P.esc(hw.tierLabel || (hw.tier === "U" ? "Unranked" : hw.tier)) + "</span></span>" +
      "</button>"
    );
  }

  function paintCard() {
    if (!C || !canvas) return Promise.resolve();
    var rows = ["S", "A", "B", "C", "D"].map(function (t) {
      return {
        tier: t,
        color: COLORS[t],
        names: P.OWNED.filter(function (hw) { return picks[hw.slug] === t; }).map(function (hw) { return hw.short; }),
        rc: P.OWNED.filter(function (hw) { return official(hw) === t; }).map(function (hw) { return hw.short; })
      };
    });
    return C.drawTiers(canvas, {
      title: "My Console Tiers",
      kicker: "Challenge RC · 24 owned consoles",
      rows: rows,
      match: matchCount() + "/24 match RC's list"
    }).then(function () { C.preview(canvas, preview); });
  }

  function render() {
    board.innerHTML = TIERS.map(function (t) {
      var list = P.OWNED.filter(function (hw) { return picks[hw.slug] === t; });
      var label = t === "U" ? "—" : t;
      return (
        '<div class="np-tier-row ' + t.toLowerCase() + '" data-tier="' + t + '">' +
          '<div class="lab">' + label + "</div>" +
          '<div class="np-tier-pool">' + list.map(chip).join("") + "</div>" +
        "</div>"
      );
    }).join("");
    if (matchEl) matchEl.textContent = matchCount() + "/24 match RC's list";
    if (moveEl) {
      moveEl.hidden = !selected;
      moveEl.querySelectorAll("button").forEach(function (b) {
        b.disabled = !selected;
      });
    }
    paintCard();
  }

  function move(slug, tier) {
    if (!slug || TIERS.indexOf(tier) === -1) return;
    picks[slug] = tier;
    selected = slug;
    render();
  }

  function resetToRC() {
    P.OWNED.forEach(function (hw) { picks[hw.slug] = official(hw); });
    selected = null;
    render();
  }

  board.addEventListener("click", function (e) {
    var chipEl = e.target.closest(".np-tier-chip");
    var row = e.target.closest(".np-tier-row");
    if (chipEl) {
      selected = chipEl.getAttribute("data-slug");
      render();
      return;
    }
    if (row && selected) move(selected, row.getAttribute("data-tier"));
  });

  board.addEventListener("dragstart", function (e) {
    var chipEl = e.target.closest(".np-tier-chip");
    if (!chipEl) return;
    selected = chipEl.getAttribute("data-slug");
    e.dataTransfer.setData("text/plain", selected);
  });
  board.addEventListener("dragover", function (e) {
    if (e.target.closest(".np-tier-row")) e.preventDefault();
  });
  board.addEventListener("drop", function (e) {
    var row = e.target.closest(".np-tier-row");
    if (!row) return;
    e.preventDefault();
    move(e.dataTransfer.getData("text/plain") || selected, row.getAttribute("data-tier"));
  });

  if (moveEl) {
    moveEl.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (b && selected) move(selected, b.getAttribute("data-tier"));
    });
  }
  if (reset) reset.addEventListener("click", resetToRC);
  if (download) {
    download.addEventListener("click", function () {
      C.download(canvas, "nostalgia-pro-console-tiers.png");
    });
  }
  if (shareX) {
    shareX.addEventListener("click", function () {
      C.shareX("My console tiers vs RC · " + matchCount() + "/24 match · thenostalgiapro.com/rankings.html#challenge-tiers");
    });
  }

  P.loadAll().then(function (pack) {
    data = pack;
    resetToRC();
  }).catch(function () {
    board.innerHTML = '<p class="np-note">The tier maker needs JavaScript and the owned-console list.</p>';
  });
})();
