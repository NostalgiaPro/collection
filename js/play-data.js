/* Shared collection math for Console Wars, Compare, and the tier maker.
   Every count comes from data/shelf-games.json, data/search-index.json,
   and data/review-blurbs.json. No invented scores or placeholder games. */
(function (root) {
  "use strict";

  var OWNED = [
    { name: "Nintendo Entertainment System", short: "NES", shelf: "NES", photo: "/images/nintendo-entertainment-system-console.webp", gen: "8-bit", year: 1985, slug: "nes", tier: "A" },
    { name: "Famicom", short: "Famicom", shelf: "Famicom", photo: "/images/famicom-console.webp", gen: "8-bit", year: 1983, slug: "famicom", tier: "A", tierLabel: "A · AV Famicom" },
    { name: "Super Nintendo", short: "SNES", shelf: "SNES", photo: "/images/super-nintendo-console.webp", gen: "16-bit", year: 1991, slug: "snes", tier: "S" },
    { name: "Nintendo 64", short: "N64", shelf: "Nintendo 64", photo: "/images/nintendo-64-console.webp", gen: "32-64", year: 1996, slug: "nintendo-64", tier: "B" },
    { name: "Nintendo GameCube", short: "GameCube", shelf: "GameCube", photo: "/images/nintendo-gamecube-console.webp", gen: "6th", year: 2001, slug: "gamecube", tier: "B" },
    { name: "Game Boy Color", short: "GBC", shelf: "Game Boy Color", photo: "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp", gen: "handheld", year: 1998, slug: "game-boy-color", tier: "A" },
    { name: "Nintendo DS", short: "DS", shelf: "Nintendo DS", photo: "/images/nintendo-ds-console.webp", gen: "handheld", year: 2004, slug: "nintendo-ds", tier: "B" },
    { name: "Nintendo 3DS", short: "3DS", shelf: "Nintendo 3DS", photo: "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp", gen: "handheld", year: 2011, slug: "nintendo-3ds", tier: "A" },
    { name: "Nintendo Wii", short: "Wii", shelf: "Wii", photo: "/images/nintendo-wii-console.webp", gen: "7th", year: 2006, slug: "wii", tier: "B" },
    { name: "Nintendo Switch", short: "Switch", shelf: "Nintendo Switch", photo: "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp", gen: "modern", year: 2017, slug: "nintendo-switch", tier: "A" },
    { name: "Nintendo Switch 2", short: "Switch 2", shelf: "Nintendo Switch 2", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp", gen: "modern", year: 2025, slug: "nintendo-switch-2", tier: "A" },
    { name: "Sony PlayStation", short: "PS1", shelf: "PlayStation 1", photo: "/images/sony-playstation-console.webp", gen: "32-64", year: 1995, slug: "playstation-1", tier: "A" },
    { name: "PlayStation 2", short: "PS2", shelf: "PlayStation 2", photo: "/images/playstation-2-console.webp", gen: "6th", year: 2000, slug: "playstation-2", tier: "S" },
    { name: "PlayStation 3", short: "PS3", shelf: "PlayStation 3", photo: "/images/playstation-3-console.webp", gen: "7th", year: 2006, slug: "playstation-3", tier: "A" },
    { name: "PlayStation 4", short: "PS4", shelf: "PlayStation 4", photo: "/images/playstation-4-console.webp", gen: "modern", year: 2013, slug: "playstation-4", tier: "C" },
    { name: "Xbox", short: "Xbox", shelf: "Xbox", photo: "/images/xbox-console.webp", gen: "6th", year: 2001, slug: "xbox", tier: "A" },
    { name: "Xbox 360", short: "Xbox 360", shelf: "Xbox 360", photo: "/images/xbox-360-console.webp", gen: "7th", year: 2005, slug: "xbox-360", tier: "S" },
    { name: "Xbox One", short: "Xbox One", shelf: "Xbox One", photo: "/images/xbox-one-x-console.webp", gen: "modern", year: 2013, slug: "xbox-one", tier: "A", tierLabel: "A · One X", note: "Xbox One X hardware" },
    { name: "Xbox Series X|S", short: "Series X|S", shelf: "Xbox Series X/S", photo: "/images/xbox-series-x-console.webp", gen: "modern", year: 2020, slug: "xbox-series-x-s", tier: "A", tierLabel: "X: A · S: B", note: "Series X and Series S hardware" },
    { name: "Sega Genesis", short: "Genesis", shelf: "Sega Genesis", photo: "/images/sega-genesis-console.webp", gen: "16-bit", year: 1989, slug: "sega-genesis", tier: "A" },
    { name: "Sega Dreamcast", short: "Dreamcast", shelf: "Sega Dreamcast", photo: "/images/sega-dreamcast-console.webp", gen: "6th", year: 1999, slug: "sega-dreamcast", tier: "S" },
    { name: "Sega Saturn", short: "Saturn", shelf: "Sega Saturn", photo: "/images/sega-saturn-console.webp", gen: "32-64", year: 1995, slug: "sega-saturn", tier: "B" },
    { name: "Atari 7800+", short: "7800+", shelf: "Atari 7800+", photo: "/images/atari-7800-console.webp", gen: "8-bit", year: 2024, slug: "atari-7800-", tier: "C" },
    { name: "PC", short: "PC", shelf: "PC", photo: "/images/battlefield-2-pc.webp", gen: "modern", year: 0, slug: "pc", tier: "U", tierLabel: "Unranked" }
  ];

  var WARS = [
    { id: "16-bit", title: "16-Bit War", blurb: "SNES vs. Genesis, using the copies on my shelf.", slugs: ["snes", "sega-genesis"] },
    { id: "32-64", title: "32/64-Bit War", blurb: "PlayStation vs. Nintendo 64 vs. Saturn.", slugs: ["playstation-1", "nintendo-64", "sega-saturn"] },
    { id: "6th", title: "6th-Gen War", blurb: "PS2 vs. Dreamcast vs. GameCube vs. original Xbox.", slugs: ["playstation-2", "sega-dreamcast", "gamecube", "xbox"] },
    { id: "7th", title: "7th-Gen War", blurb: "Xbox 360 vs. PS3 vs. Wii.", slugs: ["xbox-360", "playstation-3", "wii"] },
    { id: "handheld", title: "Handheld War", blurb: "Game Boy Color vs. DS vs. 3DS.", slugs: ["game-boy-color", "nintendo-ds", "nintendo-3ds"] }
  ];

  var RIVALS = [
    { a: "metal-gear-solid-greatest-hits-playstation-1", b: "legend-of-zelda-ocarina-of-time-nintendo-64", label: "Metal Gear Solid vs. Ocarina of Time" },
    { a: "super-mario-64-nintendo-64", b: "legend-of-zelda-ocarina-of-time-nintendo-64", label: "Super Mario 64 vs. Ocarina of Time" },
    { a: "wave-race-64-nintendo-64", b: "1080-snowboarding-nintendo-64", label: "Wave Race 64 vs. 1080° Snowboarding" },
    { a: "super-mario-world-snes", b: "sonic-the-hedgehog-sega-genesis", label: "Super Mario World vs. Sonic the Hedgehog" },
    { a: "street-fighter-ii-snes", b: "mortal-kombat-snes", label: "Street Fighter II vs. Mortal Kombat" },
    { a: "goldeneye-007-nintendo-64", b: "perfect-dark-nintendo-64", label: "GoldenEye 007 vs. Perfect Dark" },
    { a: "halo-combat-evolved-xbox", b: "metroid-prime-gamecube", label: "Halo vs. Metroid Prime" },
    { a: "donkey-kong-country-snes", b: "super-mario-world-snes", label: "Donkey Kong Country vs. Super Mario World" }
  ];

  function condCls(c) {
    c = String(c || "unknown").toLowerCase();
    if (c === "cib" || c === "cib+" || c === "sealed") return "cib";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "part";
    return "loose";
  }

  function condLabel(c) {
    var raw = String(c || "").trim();
    var cls = condCls(raw);
    if (raw.toLowerCase() === "sealed") return "Sealed";
    if (cls === "cib") return "Complete in box";
    if (cls === "part") return raw || "Missing a piece";
    return "Loose";
  }

  function thumb(src, slug) {
    if (slug) return "/images/thumbs/" + slug + ".webp";
    if (!src) return "";
    var path = String(src).replace(/^\//, "");
    var stem = (path.split("/").pop() || "").replace(/\.[^.]+$/, "");
    return stem ? "/images/thumbs/" + stem + ".webp" : "";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function loadJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function bySlug(list) {
    var map = {};
    (list || []).forEach(function (g) { if (g && g.k) map[g.k] = g; });
    return map;
  }

  function ownedBySlug(slug) {
    for (var i = 0; i < OWNED.length; i++) if (OWNED[i].slug === slug) return OWNED[i];
    return null;
  }

  function consoleHref(hw) {
    return "/console/" + hw.slug + ".html";
  }

  function build(shelf, index, blurbs) {
    var sysNames = (shelf.systems || []).map(function (s) { return s.n; });
    var games = (shelf.games || []).map(function (g) {
      var meta = (index.games || []).filter(function (x) { return x.k === g.k; })[0] || {};
      var blurb = ((blurbs && blurbs.games) || {})[g.k] || null;
      return {
        t: g.d || g.t,
        title: g.t,
        k: g.k,
        s: sysNames[g.s] || meta.s || "",
        c: g.c,
        cls: condCls(g.c),
        y: g.y || meta.y || "",
        href: "/game/" + g.k + ".html",
        cover: thumb(g.i, g.k),
        score: meta.sc != null ? meta.sc : (blurb && blurb.score),
        review: meta.rv || (blurb && blurb.href) || "",
        blurb: blurb && blurb.blurb || "",
        rank: meta.rk || ""
      };
    });
    var gameMap = bySlug(games);
    var consoles = OWNED.map(function (hw) {
      var rows = games.filter(function (g) { return g.s === hw.shelf; });
      var cib = rows.filter(function (g) { return g.cls === "cib"; }).length;
      var loose = rows.filter(function (g) { return g.cls === "loose"; }).length;
      var reviewed = rows.filter(function (g) { return g.score != null; });
      var avg = reviewed.length
        ? Math.round((reviewed.reduce(function (n, g) { return n + Number(g.score); }, 0) / reviewed.length) * 100) / 100
        : null;
      var gems = reviewed.slice().sort(function (a, b) {
        return Number(b.score) - Number(a.score) || a.t.localeCompare(b.t);
      });
      if (gems.length < 3) {
        rows.filter(function (g) { return g.rank; }).forEach(function (g) {
          if (gems.indexOf(g) === -1) gems.push(g);
        });
      }
      if (gems.length < 3) {
        rows.filter(function (g) { return g.cls === "cib"; }).forEach(function (g) {
          if (gems.indexOf(g) === -1) gems.push(g);
        });
      }
      if (gems.length < 3) {
        rows.forEach(function (g) { if (gems.indexOf(g) === -1) gems.push(g); });
      }
      var hwReview = ((blurbs && blurbs.consoles) || {})[hw.shelf] || null;
      return {
        hw: hw,
        games: rows.length,
        cib: cib,
        loose: loose,
        cibPct: rows.length ? Math.round((cib / rows.length) * 1000) / 10 : 0,
        reviews: reviewed.length,
        avg: avg,
        gems: gems.slice(0, 3),
        hwReview: hwReview
      };
    });
    return { games: games, gameMap: gameMap, consoles: consoles, owned: OWNED, wars: WARS, rivals: RIVALS };
  }

  function loadAll() {
    return Promise.all([
      loadJSON("/data/shelf-games.json"),
      loadJSON("/data/search-index.json"),
      loadJSON("/data/review-blurbs.json")
    ]).then(function (pack) {
      return build(pack[0], pack[1], pack[2]);
    });
  }

  root.NPPlay = {
    OWNED: OWNED,
    WARS: WARS,
    RIVALS: RIVALS,
    condCls: condCls,
    condLabel: condLabel,
    thumb: thumb,
    esc: esc,
    ownedBySlug: ownedBySlug,
    consoleHref: consoleHref,
    loadAll: loadAll
  };
})(window);
