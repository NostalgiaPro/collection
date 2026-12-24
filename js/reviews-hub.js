/* Reviews magazine hub: search, system select, score, and sort. */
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
  var q = "";

  function fold(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function scoreOk(v) {
    if (score === "all") return true;
    if (score === "5") return v === 5;
    if (score === "4.5") return v === 4.5;
    if (score === "4") return v === 4;
    if (score === "low") return v <= 3.5;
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

  fillSystems();
  bindPills("sysChips", "data-sys", function (v) { sys = v; });
  bindPills("scoreChips", "data-score", function (v) { score = v; });
  if (sysSelect) sysSelect.addEventListener("change", function () { sys = sysSelect.value; draw(); });
  var sortEl = document.getElementById("sortReviews");
  if (sortEl) sortEl.addEventListener("change", function () { sort = sortEl.value; draw(); });
  if (find) find.addEventListener("input", function () { q = fold(find.value); draw(); });

  function hash() {
    var m = location.hash.match(/^#r-(\d+)$/);
    if (!m) return;
    var card = document.getElementById("r-" + m[1]);
    if (!card) return;
    if (card.hidden) {
      sys = "all"; score = "all"; q = "";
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
  draw();
  hash();
})();
