/* Console hub filters: All / Complete / Loose / Sealed / Reviewed / Ranked. */
(function () {
  "use strict";
  var grid = document.getElementById("hubGrid");
  if (!grid) return;
  var pills = document.getElementById("hubPills");
  var sortEl = document.getElementById("hubSort");
  var qEl = document.getElementById("hubFilter");
  var mode = "all";

  function tiles() {
    return Array.prototype.slice.call(grid.querySelectorAll("a[data-cond]"));
  }

  function apply() {
    var q = (qEl && qEl.value || "").toLowerCase().trim();
    var rows = tiles();
    rows.forEach(function (a) {
      var cond = a.getAttribute("data-cond") || "";
      var reviewed = a.getAttribute("data-reviewed") === "1";
      var ranked = a.getAttribute("data-ranked") === "1";
      var title = (a.getAttribute("data-title") || "").toLowerCase();
      var ok = true;
      if (mode === "complete") ok = cond === "cib" || cond === "sealed";
      else if (mode === "loose") ok = cond === "loose";
      else if (mode === "sealed") ok = cond === "sealed";
      else if (mode === "reviewed") ok = reviewed;
      else if (mode === "ranked") ok = ranked;
      if (q && title.indexOf(q) === -1) ok = false;
      a.hidden = !ok;
    });
    var sort = sortEl ? sortEl.value : "title";
    rows.sort(function (a, b) {
      if (sort === "year") {
        return (+a.getAttribute("data-year") || 0) - (+b.getAttribute("data-year") || 0) ||
          a.getAttribute("data-title").localeCompare(b.getAttribute("data-title"));
      }
      return a.getAttribute("data-title").localeCompare(b.getAttribute("data-title"));
    });
    rows.forEach(function (a) { grid.appendChild(a); });
  }

  if (pills) {
    pills.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-mode]");
      if (!b) return;
      mode = b.getAttribute("data-mode");
      pills.querySelectorAll("button").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      apply();
    });
  }
  if (sortEl) sortEl.addEventListener("change", apply);
  if (qEl) qEl.addEventListener("input", apply);
  apply();
})();
