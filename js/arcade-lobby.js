/* Free Arcade lobby filters. Every cabinet keeps its original /arcade/<slug>/ launch URL. */
(function () {
  "use strict";
  var pills = document.getElementById("arcadePills");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".np-cab"));
  var count = document.getElementById("arcadeCount");
  if (!pills) return;

  function apply(tag) {
    var shown = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
      var on = tag === "all" || tags.indexOf(tag) !== -1;
      card.hidden = !on;
      if (on) shown += 1;
    });
    if (count) count.textContent = shown + " cabinet" + (shown === 1 ? "" : "s") + " ready to play";
  }

  pills.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    pills.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    apply(btn.getAttribute("data-filter"));
  });

  apply("all");
})();
