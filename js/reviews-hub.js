/* Reviews magazine hub: editorial tabs, score spread, search, and links. */
(function () {
  "use strict";
  var grid = document.getElementById("reviewGrid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".np-card"));
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var find = document.getElementById("find");
  var sysSelect = document.getElementById("sysSelect");
  var sys = "all";
  var score = "all";
  var sort = "new";
  var tab = "all";
  var q = "";
  var links = {};
  var HARDWARE = { "31": 1, "40": 1, "53": 1, "60": 1, "74": 1 };
  cards.forEach(function (card) {
    if (HARDWARE[card.dataset.n]) card.dataset.kind = "console";
  });

  function fold(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function scoreOk(v) {
    if (score === "all") return true;
    if (score === "5") return v === 5;
    if (score === "4.5") return v === 4.5;
    if (score === "4") return v === 4;
    if (score === "3.5") return v === 3.5;
    if (score === "3") return v === 3;
    if (score === "low") return v < 3;
    return true;
  }

  function tabOk(card) {
    var v = +card.dataset.v;
    if (tab === "fame") return v >= 4.5;
    if (tab === "shame") return v <= 3;
    if (tab === "hardware") return card.dataset.kind === "console";
    return true;
  }

  function fillSystems() {
    if (!sysSelect) return;
    var tally = {};
    cards.forEach(function (card) {
      (card.dataset.sys || "").split("|").forEach(function (name) {
        name = name.trim();
        if (!name) return;
        tally[name] = (tally[name] || 0) + 1;
      });
    });
    var names = Object.keys(tally).sort(function (a, b) {
      return tally[b] - tally[a] || a.localeCompare(b);
    });
    sysSelect.innerHTML = '<option value="all">All systems (' + cards.length + ")</option>" +
      names.map(function (name) {
        return '<option value="' + name.replace(/"/g, "&quot;") + '">' + name + " (" + tally[name] + ")</option>";
      }).join("");
  }

  function paintDist() {
    var root = document.getElementById("scoreDist");
    if (!root) return;
    var buckets = { "5": 0, "4.5": 0, "4": 0, "3.5": 0, "3": 0, "low": 0 };
    cards.forEach(function (card) {
      var v = +card.dataset.v;
      if (v === 5) buckets["5"]++;
      else if (v === 4.5) buckets["4.5"]++;
      else if (v === 4) buckets["4"]++;
      else if (v === 3.5) buckets["3.5"]++;
      else if (v === 3) buckets["3"]++;
      else buckets.low++;
    });
    var max = Math.max.apply(null, Object.keys(buckets).map(function (k) { return buckets[k]; })) || 1;
    var labels = [["5", "5 / 5"], ["4.5", "4.5"], ["4", "4"], ["3.5", "3.5"], ["3", "3"], ["low", "Under 3"]];
    root.innerHTML = labels.map(function (row) {
      var n = buckets[row[0]];
      return '<button type="button" class="pr-dist-row" data-score="' + row[0] + '"><b>' + row[1] + '</b><div class="pr-dist-track"><i style="width:' + (n / max * 100) + '%"></i></div><span>' + n + "</span></button>";
    }).join("");
    root.querySelectorAll("button[data-score]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        score = btn.getAttribute("data-score");
        var chips = document.getElementById("scoreChips");
        if (chips) {
          chips.querySelectorAll("button").forEach(function (c) {
            var val = c.getAttribute("data-score");
            var on = (score === "low" && val === "low") || val === score;
            c.setAttribute("aria-pressed", on ? "true" : "false");
          });
        }
        draw();
      });
    });
  }

  function paintLinks() {
    cards.forEach(function (card) {
      var n = card.dataset.n;
      var row = links[n];
      var actions = card.querySelector(".np-card-actions");
      if (!actions || !row) return;
      var extra = "";
      if (row.url) extra += '<a href="' + row.url + '" target="_blank" rel="noopener">X</a>';
      if (row.substack_url) extra += '<a href="' + row.substack_url + '" target="_blank" rel="noopener">Substack</a>';
      if (row.youtube_url) extra += '<a href="' + row.youtube_url + '" target="_blank" rel="noopener">YouTube</a>';
      if (extra && actions.innerHTML.indexOf(">X<") === -1) actions.insertAdjacentHTML("beforeend", extra);
      if (row.kind) card.dataset.kind = row.kind;
      if (!card.querySelector(".sz-seal")) {
        var seal = document.createElement("span");
        seal.className = "sz-seal";
        seal.innerHTML = card.dataset.v + "<small>/ 5</small>";
        card.appendChild(seal);
      }
    });
  }

  function draw() {
    var rows = cards.slice();
    if (sort === "new") rows.sort(function (a, b) { return (b.dataset.t || "").localeCompare(a.dataset.t || ""); });
    if (sort === "high") rows.sort(function (a, b) { return (+b.dataset.v || -1) - (+a.dataset.v || -1) || (+b.dataset.n) - (+a.dataset.n); });
    if (sort === "low") rows.sort(function (a, b) { return (+a.dataset.v || 99) - (+b.dataset.v || 99) || (+b.dataset.n) - (+a.dataset.n); });
    if (sort === "az") rows.sort(function (a, b) { return (a.dataset.k || "").localeCompare(b.dataset.k || ""); });
    var shown = 0;
    rows.forEach(function (card) {
      var systems = (card.dataset.sys || "").split("|");
      var on = sys === "all" || systems.indexOf(sys) > -1;
      if (on) on = scoreOk(+card.dataset.v);
      if (on) on = tabOk(card);
      if (on && q) on = fold(card.dataset.k + " " + card.dataset.n + " " + card.dataset.sys).indexOf(q) > -1;
      card.hidden = !on;
      if (on) shown++;
      grid.appendChild(card);
    });
    if (empty) empty.hidden = shown > 0;
    if (countEl) countEl.textContent = shown + " review" + (shown === 1 ? "" : "s");
  }

  function bindPills(id, attr, set) {
    var root = document.getElementById(id);
    if (!root) return;
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      set(b.getAttribute(attr));
      root.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      draw();
    });
  }

  cards.forEach(function (card) {
    if (card.querySelector(".sz-seal")) return;
    var seal = document.createElement("span");
    seal.className = "sz-seal";
    seal.innerHTML = card.dataset.v + "<small>/ 5</small>";
    card.appendChild(seal);
  });
  fillSystems();
  paintDist();
  bindPills("sysChips", "data-sys", function (v) { sys = v; });
  bindPills("scoreChips", "data-score", function (v) { score = v; });
  if (sysSelect) sysSelect.addEventListener("change", function () { sys = sysSelect.value; draw(); });
  var sortEl = document.getElementById("sortReviews");
  if (sortEl) sortEl.addEventListener("change", function () { sort = sortEl.value; draw(); });
  if (find) find.addEventListener("input", function () { q = fold(find.value); draw(); });

  var tabRoot = document.getElementById("reviewTabs");
  if (tabRoot) {
    tabRoot.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-tab]");
      if (!b) return;
      tab = b.getAttribute("data-tab");
      tabRoot.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-selected", c === b ? "true" : "false");
      });
      draw();
    });
  }

  function hash() {
    var m = location.hash.match(/^#r-(\d+)$/);
    if (!m) return;
    var card = document.getElementById("r-" + m[1]);
    if (!card) return;
    if (card.hidden) {
      sys = "all"; score = "all"; q = ""; tab = "all";
      if (find) find.value = "";
      if (sysSelect) sysSelect.value = "all";
      document.querySelectorAll("#sysChips button, #scoreChips button").forEach(function (b) {
        var on = (b.getAttribute("data-sys") === "all") || (b.getAttribute("data-score") === "all");
        if (b.hasAttribute("data-sys") || b.hasAttribute("data-score")) b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      draw();
    }
    card.scrollIntoView();
  }
  addEventListener("hashchange", hash);

  fetch("/tools/data/reviews.json").then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
    (rows || []).forEach(function (r) { links[r.n] = r; });
    paintLinks();
    draw();
    hash();
  }).catch(function () {
    draw();
    hash();
  });
})();
