/* Shared shop bar for every page except the homepage, which already has one. */
(function(){
  if (document.querySelector(".shophead")) return;
  function ready(fn){
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }
  ready(function(){
    if (document.querySelector(".shopbar")) return;
    var play = !!document.querySelector(".crt-frame");
    var header = document.querySelector("header");
    var bar = document.createElement("div");
    bar.className = "shopbar shopbar-site";
    bar.innerHTML =
      '<div class="shopbar-row">' +
      '<p class="wordmark"><a href="/"><img src="/images/np-script.webp" width="1800" height="748" alt="The Nostalgia Pro"></a></p>' +
      '<details class="shopmenu"><summary>Menu</summary>' +
      '<nav class="shopnav" aria-label="Primary">' +
        '<a href="/#theshelf">Shelf</a>' +
        '<a href="/best/">Best games</a>' +
        '<a href="/arcade/">Arcade</a>' +
        '<a href="/#npGame">Game</a>' +
        '<a href="https://shop.thenostalgiapro.com/" target="_blank" rel="noopener">Merch</a>' +
        '<a href="/#videos">Videos</a>' +
        '<a href="/news/">News</a>' +
        '<a href="/time-machine.html">Time Machine</a>' +
      '</nav></details>' +
      '<div class="ht-social shop-soc" role="navigation" aria-label="Nostalgia Pro elsewhere">' +
        '<a class="ht-soc" href="https://x.com/NostalgiaPro" target="_blank" rel="noopener" aria-label="X">X</a>' +
        '<a class="ht-soc" href="https://nostalgiapro.substack.com/" target="_blank" rel="noopener" aria-label="Substack">Sub</a>' +
        '<a class="ht-soc" href="https://www.youtube.com/@TheNostalgiaPro?sub_confirmation=1" target="_blank" rel="noopener" aria-label="YouTube">YT</a>' +
        '<a class="ht-soc" href="https://www.tiktok.com/@rc.the.nostalgia.pro" target="_blank" rel="noopener" aria-label="TikTok">Tik</a>' +
        '<a class="ht-soc" href="https://www.instagram.com/thenostalgiapro/" target="_blank" rel="me noopener" aria-label="Instagram">IG</a>' +
        '<a class="ht-soc" href="https://club.com/nostalgiapro" target="_blank" rel="me noopener" aria-label="Club">Club</a>' +
      '</div></div>';
    var anchor = document.querySelector(".wrap, .page, .crt-frame");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor);
    else document.body.insertBefore(bar, document.body.firstChild);
    var arcade = document.querySelector("header.hd");
    if (arcade && anchor) {
      arcade.hidden = true;
      var banner = document.createElement("header");
      banner.className = "pagehead";
      banner.innerHTML =
        '<h1>Arcade</h1><p class="standfirst">Free games. No ads. No login.</p>' +
        '<nav class="arcade-links" aria-label="Arcade">' +
          '<a href="/arcade/trophies/">Trophies</a>' +
          '<a href="https://tally.so/r/rDDJJl" target="_blank" rel="noopener">Feedback</a>' +
          '<a href="/privacy.html">Privacy</a>' +
          '<a href="/support.html">Contact</a>' +
          '<a href="https://shop.thenostalgiapro.com/pages/donate" data-donate target="_blank" rel="noopener">Support</a>' +
        '</nav>';
      anchor.insertBefore(banner, anchor.firstChild);
    }
    if (header && !header.classList.contains("hd") && !play) header.classList.add("pagehead");
    document.body.classList.add(play ? "np-play" : "np-sub");
    var path = location.pathname.replace(/\/index\.html$/, "/");
    if (path === "/news" || path === "/news/") {
      var here = bar.querySelector('a[href="/news/"]');
      if (here) here.setAttribute("aria-current", "page");
    }
    var foot = document.querySelector("footer .elsewhere");
    if (foot && !foot.querySelector('a[href="/news/"]')) {
      var newsLink = document.createElement("a");
      newsLink.href = "/news/";
      newsLink.textContent = "News";
      foot.appendChild(newsLink);
    }
    var d = bar.querySelector(".shopmenu");
    var mq = window.matchMedia("(min-width:801px)");
    function sync(){ d.open = !!mq.matches; }
    sync();
    if (mq.addEventListener) mq.addEventListener("change", sync);
  });
})();
