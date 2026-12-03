/* App-bundle only. Not published on the website. Hides donate asks and the
   paid itch.io game (including the "$1 on itch.io" arcade tile). Also stops
   YouTube embeds from loading inside the iOS app; "Watch on YouTube" links
   still open in Safari. */
(function () {
  try {
    sessionStorage.setItem("np-twa", "1");
    sessionStorage.setItem("npInApp", "1");
    sessionStorage.setItem("np-ios-app", "1");
  } catch (e) {}
  var root = document.documentElement;
  root.classList.add("np-twa", "np-ios-app");
  var css = document.createElement("style");
  css.textContent =
    "html.np-twa [data-donate],html.np-twa a[href*='/pages/donate']," +
    "html.np-ios-app a[href*='itch.io'],html.np-ios-app .promo-game,html.np-ios-app .sp-game," +
    "html.np-ios-app .np-ios-hide-itch,html.np-ios-app .npsc," +
    "a[href*='daily.html'],.ht-daily,.ht-act-daily{display:none!important}" +
    "html.np-ios-app iframe.np-ios-hide-yt,html.np-ios-app .np-ios-hide-yt{display:none!important}";
  root.appendChild(css);

  function isYt(url) {
    if (!url) return false;
    return /youtube\.com|youtube-nocookie\.com|youtu\.be|googlevideo\.com/i.test(url);
  }

  function hideItchEl(el) {
    if (!el || el.nodeType !== 1) return;
    var box = el;
    if (el.closest) {
      box = el.closest(".promo-game, .promo, .sp-game, .npsc, .npsc-buy, li") || el;
    }
    box.classList.add("np-ios-hide-itch");
    if ("hidden" in box) box.hidden = true;
  }

  function blockYouTube(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === "IFRAME") {
      var src = el.getAttribute("src") || el.getAttribute("data-src") || "";
      if (isYt(src) || isYt(el.src)) {
        el.classList.add("np-ios-hide-yt");
        try { el.src = "about:blank"; } catch (e) {}
        el.removeAttribute("src");
        el.removeAttribute("data-src");
        el.hidden = true;
      }
      return;
    }
    if (el.querySelectorAll) {
      var frames = el.querySelectorAll(
        "iframe[src*='youtube'],iframe[src*='youtu.be'],iframe[data-src*='youtube'],iframe[src*='youtube-nocookie']"
      );
      for (var i = 0; i < frames.length; i++) blockYouTube(frames[i]);
    }
  }

  function scrub(node) {
    if (!node) return;
    if (node.tagName === "IFRAME") {
      blockYouTube(node);
      return;
    }
    if (!node.querySelectorAll) return;
    if (node.matches && (node.matches("a[href*='itch.io']") || node.matches(".promo-game, .sp-game, .npsc"))) {
      hideItchEl(node);
    }
    var itch = node.querySelectorAll("a[href*='itch.io'], .promo-game, .sp-game, .npsc");
    for (var i = 0; i < itch.length; i++) hideItchEl(itch[i]);
    var donate = node.querySelectorAll("[data-donate], a[href*='/pages/donate']");
    for (var j = 0; j < donate.length; j++) donate[j].hidden = true;
    var daily = node.querySelectorAll("a[href*='daily.html'], .ht-daily, .ht-act-daily");
    for (var d = 0; d < daily.length; d++) daily[d].remove();
    blockYouTube(node);
  }

  /* This script is injected at the start of <head>, so the observer can
     blank YouTube iframes as the body is parsed, before they start loading. */
  try {
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var rec = recs[i];
        if (rec.type === "attributes" && rec.target && rec.target.tagName === "IFRAME") {
          blockYouTube(rec.target);
        }
        var nodes = rec.addedNodes;
        for (var n = 0; n < nodes.length; n++) scrub(nodes[n]);
      }
    }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "data-src"] });
  } catch (e) {}

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scrub(document); });
  else scrub(document);
})();
