/* Homepage console shelf and free arcade cabinet rows.
   Photos are RC's real hardware shots and original arcade cabinet art. */
(function () {
  "use strict";

  var CONSOLES = [
    { name: "NES", photo: "/images/nintendo-entertainment-system-console.webp", href: "/console/nes.html" },
    { name: "Famicom", photo: "/images/famicom-console.webp", href: "/console/famicom.html" },
    { name: "SNES", photo: "/images/super-nintendo-console.webp", href: "/console/snes.html" },
    { name: "Nintendo 64", photo: "/images/nintendo-64-console.webp", href: "/console/nintendo-64.html" },
    { name: "GameCube", photo: "/images/nintendo-gamecube-console.webp", href: "/console/gamecube.html" },
    { name: "Game Boy Color", photo: "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp", href: "/console/game-boy-color.html" },
    { name: "Nintendo DS", photo: "/images/nintendo-ds-console.webp", href: "/console/nintendo-ds.html" },
    { name: "Nintendo 3DS", photo: "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp", href: "/console/nintendo-3ds.html" },
    { name: "Wii", photo: "/images/nintendo-wii-console.webp", href: "/console/wii.html" },
    { name: "Nintendo Switch", photo: "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp", href: "/console/nintendo-switch.html" },
    { name: "Nintendo Switch 2", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp", href: "/console/nintendo-switch-2.html" },
    { name: "PlayStation", photo: "/images/sony-playstation-console.webp", href: "/console/playstation-1.html" },
    { name: "PlayStation 2", photo: "/images/playstation-2-console.webp", href: "/console/playstation-2.html" },
    { name: "PlayStation 3", photo: "/images/playstation-3-console.webp", href: "/console/playstation-3.html" },
    { name: "PlayStation 4", photo: "/images/playstation-4-console.webp", href: "/console/playstation-4.html" },
    { name: "Xbox", photo: "/images/xbox-console.webp", href: "/console/xbox.html" },
    { name: "Xbox 360", photo: "/images/xbox-360-console.webp", href: "/console/xbox-360.html" },
    { name: "Xbox One X", photo: "/images/xbox-one-x-console.webp", href: "/console/xbox-one.html" },
    { name: "Xbox Series X", photo: "/images/xbox-series-x-console.webp", href: "/console/xbox-series-x-s.html" },
    { name: "Sega Genesis", photo: "/images/sega-genesis-console.webp", href: "/console/sega-genesis.html" },
    { name: "Dreamcast", photo: "/images/sega-dreamcast-console.webp", href: "/console/sega-dreamcast.html" },
    { name: "Sega Saturn", photo: "/images/sega-saturn-console.webp", href: "/console/sega-saturn.html" },
    { name: "Atari 7800+", photo: "/images/atari-7800-console.webp", href: "/console/atari-7800-.html" },
    { name: "PC", photo: "/images/battlefield-2-pc.webp", href: "/console/pc.html" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  var strip = document.getElementById("npConsoleStrip");
  if (strip) {
    strip.innerHTML = CONSOLES.map(function (c) {
      return '<a href="' + esc(c.href) + '"><img src="' + esc(c.photo) + '" alt="' + esc(c.name) + ', photographed from RC\'s collection" width="336" height="252" loading="lazy" decoding="async"><span>' + esc(c.name) + "</span></a>";
    }).join("");
  }

  var arcade = document.getElementById("npArcadeStrip");
  if (arcade) {
    fetch("/data/search-index.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (idx) {
      var rows = (idx && idx.arcade) || [];
      arcade.innerHTML = rows.map(function (g) {
        var img = g.i ? "/" + String(g.i).replace(/^\//, "") : "";
        return '<a href="' + esc(g.h) + '"><img src="' + esc(img) + '" alt="' + esc(g.t) + ' arcade cabinet" width="240" height="320" loading="lazy" decoding="async"><span>' + esc(g.t) + "</span></a>";
      }).join("");
    }).catch(function () {});
  }
})();
