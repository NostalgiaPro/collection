/* App-bundle only. Not published on the website. Hides donate asks, paid-game
   checkout links, and Daily Shelf, which is not part of either app. */
(function () {
  try {
    sessionStorage.setItem("np-twa", "1");
    sessionStorage.setItem("npInApp", "1");
    sessionStorage.setItem("np-ios-app", "1");
  } catch (e) {}
  var root = document.documentElement;
  root.classList.add("np-twa", "np-ios-app");
  var css = document.createElement("style");
  css.textContent = "html.np-twa [data-donate],html.np-twa a[href*='/pages/donate'],html.np-ios-app a[href*='itch.io'],a[href*='daily.html'],.ht-daily,.ht-act-daily{display:none!important}";
  root.appendChild(css);
  function scrub(node) {
    if (!node || !node.querySelectorAll) return;
    var itch = node.querySelectorAll("a[href*='itch.io']");
    for (var i = 0; i < itch.length; i++) {
      itch[i].setAttribute("href", "/play/?app=ios");
      itch[i].removeAttribute("target");
    }
    var donate = node.querySelectorAll("[data-donate], a[href*='/pages/donate']");
    for (var j = 0; j < donate.length; j++) donate[j].hidden = true;
    var daily = node.querySelectorAll("a[href*='daily.html'], .ht-daily, .ht-act-daily");
    for (var d = 0; d < daily.length; d++) daily[d].remove();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scrub(document); });
  else scrub(document);
  try {
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var nodes = recs[i].addedNodes;
        for (var n = 0; n < nodes.length; n++) if (nodes[n].querySelectorAll) scrub(nodes[n]);
      }
    }).observe(root, { childList: true, subtree: true });
  } catch (e) {}
})();
