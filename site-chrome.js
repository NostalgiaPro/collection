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
      '<p class="wordmark"><a href="/"><img src="/images/np-script.webp" width="1800" height="748" alt="The Nostalgia Pro"></a></p>' +
      '<details class="shopmenu"><summary>Menu</summary>' +
      '<nav class="shopnav" aria-label="Primary">' +
        '<a href="/#theshelf">Shelf</a>' +
        '<a href="/arcade/">Arcade</a>' +
        '<a href="/#npGame">Game</a>' +
        '<a href="https://nostalgiapro-shop.fourthwall.com/" target="_blank" rel="noopener">Merch</a>' +
        '<a href="/#videos">Videos</a>' +
        '<a href="#npEras">Time Machine</a>' +
      '</nav></details>' +
      '<div class="ht-social shop-soc" role="navigation" aria-label="Nostalgia Pro elsewhere">' +
        '<a class="ht-soc" href="https://x.com/NostalgiaPro" target="_blank" rel="noopener" aria-label="X">X</a>' +
        '<a class="ht-soc" href="https://nostalgiapro.substack.com/" target="_blank" rel="noopener" aria-label="Substack">Sub</a>' +
        '<a class="ht-soc" href="https://www.youtube.com/@TheNostalgiaPro?sub_confirmation=1" target="_blank" rel="noopener" aria-label="YouTube">YT</a>' +
        '<a class="ht-soc" href="https://www.tiktok.com/@rc.the.nostalgia.pro" target="_blank" rel="noopener" aria-label="TikTok">Tik</a>' +
        '<a class="ht-soc" href="https://www.instagram.com/thenostalgiapro/" target="_blank" rel="me noopener" aria-label="Instagram">IG</a>' +
      '</div>';
    var host = header && header.parentNode ? header.parentNode : document.body;
    if (header) host.insertBefore(bar, header);
    else document.body.insertBefore(bar, document.body.firstChild);
    if (header && !header.classList.contains("hd") && !play) header.classList.add("pagehead");
    document.body.classList.add(play ? "np-play" : "np-sub");
    var d = bar.querySelector(".shopmenu");
    var mq = window.matchMedia("(min-width:801px)");
    function sync(){ d.open = !!mq.matches; }
    sync();
    if (mq.addEventListener) mq.addEventListener("change", sync);
  });
})();
