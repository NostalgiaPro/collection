/* Shared verified collection facts for the premier pages.
   Photos are RC's real hardware and game shots already in the repo. */
(function (root) {
  "use strict";

  var CONSOLES = [
    { name: "Nintendo Entertainment System", short: "NES", shelf: "NES", photo: "/images/nintendo-entertainment-system-console.webp", gen: "8-bit", year: 1985, slug: "nes", maker: "Nintendo", tier: "A" },
    { name: "AV Famicom", short: "AV Famicom", shelf: "Famicom", photo: "/images/famicom-console.webp", gen: "8-bit", year: 1993, slug: "famicom", maker: "Nintendo", tier: "A", note: "HVC-101 hardware" },
    { name: "Super Nintendo", short: "SNES", shelf: "SNES", photo: "/images/super-nintendo-console.webp", gen: "16-bit", year: 1991, slug: "snes", maker: "Nintendo", tier: "S" },
    { name: "Nintendo 64", short: "Nintendo 64", shelf: "Nintendo 64", photo: "/images/nintendo-64-console.webp", gen: "32-64", year: 1996, slug: "nintendo-64", maker: "Nintendo", tier: "B" },
    { name: "Nintendo GameCube", short: "GameCube", shelf: "GameCube", photo: "/images/nintendo-gamecube-console.webp", gen: "6th", year: 2001, slug: "gamecube", maker: "Nintendo", tier: "B" },
    { name: "Game Boy Color", short: "Game Boy Color", shelf: "Game Boy Color", photo: "/images/legend-of-zelda-oracle-of-seasons-game-boy-color.webp", gen: "handheld", year: 1998, slug: "game-boy-color", maker: "Nintendo", tier: "A", photoNote: "Photographed Game Boy Color copy from the shelf" },
    { name: "Nintendo DS", short: "Nintendo DS", shelf: "Nintendo DS", photo: "/images/nintendo-ds-console.webp", gen: "handheld", year: 2004, slug: "nintendo-ds", maker: "Nintendo", tier: "B" },
    { name: "Nintendo 3DS", short: "Nintendo 3DS", shelf: "Nintendo 3DS", photo: "/images/legend-of-zelda-a-link-between-worlds-nintendo-3ds.webp", gen: "handheld", year: 2011, slug: "nintendo-3ds", maker: "Nintendo", tier: "A", photoNote: "Photographed Nintendo 3DS copy from the shelf" },
    { name: "Nintendo Wii", short: "Wii", shelf: "Wii", photo: "/images/nintendo-wii-console.webp", gen: "7th", year: 2006, slug: "wii", maker: "Nintendo", tier: "B" },
    { name: "Nintendo Switch", short: "Switch", shelf: "Nintendo Switch", photo: "/images/legend-of-zelda-breath-of-the-wild-nintendo-switch.webp", gen: "modern", year: 2017, slug: "nintendo-switch", maker: "Nintendo", tier: "A", photoNote: "Photographed Nintendo Switch copy from the shelf" },
    { name: "Nintendo Switch 2", short: "Switch 2", shelf: "Nintendo Switch 2", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-switch-2.webp", gen: "modern", year: 2025, slug: "nintendo-switch-2", maker: "Nintendo", tier: "A", photoNote: "Photographed Nintendo Switch 2 copy from the shelf" },
    { name: "Sony PlayStation", short: "PlayStation", shelf: "PlayStation 1", photo: "/images/sony-playstation-console.webp", gen: "32-64", year: 1995, slug: "playstation-1", maker: "Sony", tier: "A" },
    { name: "PlayStation 2", short: "PlayStation 2", shelf: "PlayStation 2", photo: "/images/playstation-2-console.webp", gen: "6th", year: 2000, slug: "playstation-2", maker: "Sony", tier: "S" },
    { name: "PlayStation 3", short: "PlayStation 3", shelf: "PlayStation 3", photo: "/images/playstation-3-console.webp", gen: "7th", year: 2006, slug: "playstation-3", maker: "Sony", tier: "A" },
    { name: "PlayStation 4", short: "PlayStation 4", shelf: "PlayStation 4", photo: "/images/playstation-4-console.webp", gen: "modern", year: 2013, slug: "playstation-4", maker: "Sony", tier: "C" },
    { name: "Xbox", short: "Xbox", shelf: "Xbox", photo: "/images/xbox-console.webp", gen: "6th", year: 2001, slug: "xbox", maker: "Microsoft", tier: "A" },
    { name: "Xbox 360", short: "Xbox 360", shelf: "Xbox 360", photo: "/images/xbox-360-console.webp", gen: "7th", year: 2005, slug: "xbox-360", maker: "Microsoft", tier: "S" },
    { name: "Xbox One X", short: "Xbox One X", shelf: "Xbox One", photo: "/images/xbox-one-x-console.webp", gen: "modern", year: 2017, slug: "xbox-one", maker: "Microsoft", tier: "A", note: "Owned Xbox One hardware is the One X" },
    { name: "Xbox Series X", short: "Xbox Series X", shelf: "Xbox Series X/S", photo: "/images/xbox-series-x-console.webp", gen: "modern", year: 2020, slug: "xbox-series-x-s", maker: "Microsoft", tier: "A", extraPhoto: "/images/xbox-series-s-console.webp", extraTier: "B", extraName: "Xbox Series S", note: "Series X is A tier. Series S is B tier." },
    { name: "Sega Genesis", short: "Sega Genesis", shelf: "Sega Genesis", photo: "/images/sega-genesis-console.webp", gen: "16-bit", year: 1989, slug: "sega-genesis", maker: "Sega", tier: "A" },
    { name: "Sega Dreamcast", short: "Dreamcast", shelf: "Sega Dreamcast", photo: "/images/sega-dreamcast-console.webp", gen: "6th", year: 1999, slug: "sega-dreamcast", maker: "Sega", tier: "S" },
    { name: "Sega Saturn", short: "Sega Saturn", shelf: "Sega Saturn", photo: "/images/sega-saturn-console.webp", gen: "32-64", year: 1995, slug: "sega-saturn", maker: "Sega", tier: "B" },
    { name: "Atari 7800+", short: "Atari 7800+", shelf: "Atari 7800+", photo: "/images/atari-7800-console.webp", gen: "8-bit", year: 2024, slug: "atari-7800-", maker: "Atari", tier: "C" },
    { name: "PC", short: "PC", shelf: "PC", photo: "/images/battlefield-2-pc.webp", gen: "modern", year: 0, slug: "pc", maker: "PC", tier: "", photoNote: "Photographed PC copy from the shelf" }
  ];

  var TIER_LIST = {
    S: ["Dreamcast", "PlayStation 2", "SNES", "Xbox 360"],
    A: ["NES", "Xbox", "Switch", "Switch 2", "PlayStation 3", "PlayStation", "Sega Genesis", "Game Boy Color", "Nintendo 3DS", "Xbox One X", "Xbox Series X", "AV Famicom"],
    B: ["GameCube", "Wii", "Nintendo 64", "Sega Saturn", "Nintendo DS", "Xbox Series S"],
    C: ["Xbox One", "PlayStation 4", "Atari 7800+"]
  };

  var N64_TOP = [
    { rank: 1, title: "Wave Race 64", slug: "wave-race-64-nintendo-64", photo: "/images/wave-race-64-nintendo-64.webp" },
    { rank: 2, title: "Perfect Dark", slug: "perfect-dark-nintendo-64", photo: "/images/perfect-dark-nintendo-64.webp" },
    { rank: 3, title: "1080 Snowboarding", slug: "1080-snowboarding-nintendo-64", photo: "/images/1080-snowboarding-nintendo-64.webp" },
    { rank: 4, title: "GoldenEye 007", slug: "goldeneye-007-nintendo-64", photo: "/images/goldeneye-007-nintendo-64.webp" },
    { rank: 5, title: "Pilotwings 64", slug: "pilotwings-64-nintendo-64", photo: "/images/pilotwings-64-nintendo-64.webp" },
    { rank: 6, title: "Killer Instinct Gold", slug: "killer-instinct-gold-nintendo-64", photo: "/images/killer-instinct-gold-nintendo-64.webp" },
    { rank: 7, title: "Duke Nukem: Zero Hour", slug: "duke-nukem-zero-hour-nintendo-64", photo: "/images/duke-nukem-zero-hour-nintendo-64.webp" },
    { rank: 8, title: "Turok: Rage Wars", slug: "turok-rage-wars-nintendo-64", photo: "/images/turok-rage-wars-nintendo-64.webp" },
    { rank: 9, title: "Super Mario 64", slug: "super-mario-64-nintendo-64", photo: "/images/super-mario-64-nintendo-64.webp" },
    { rank: 10, title: "The Legend of Zelda: Majora's Mask", slug: "legend-of-zelda-majora-s-mask-collector-s-edition-nintendo-64", photo: "/images/legend-of-zelda-majora-s-mask-collector-s-edition-nintendo-64.webp" },
    { rank: 11, title: "The Legend of Zelda: Ocarina of Time", slug: "legend-of-zelda-ocarina-of-time-nintendo-64", photo: "/images/legend-of-zelda-ocarina-of-time-nintendo-64.webp" }
  ];

  var VIDEOS = [
    { id: "JmTZEbmclXQ", title: "Review No. 74 Mario Kart 64 Gameplay (Brawler64 Pro)", poster: "/images/reviews/74-retro-fighters-brawler64-pro-controller.webp" },
    { id: "Pb9_OfUizPY", title: "NBA Jam (SNES) Unboxing", poster: "/images/super-nintendo-console.webp" },
    { id: "TxPiCkHxG1o", title: "Super Mario World 2: Yoshi's Island (SNES)", poster: "/images/thumbs/super-mario-world-2-yoshi-s-island-snes.webp" },
    { id: "IbdyxPghLAw", title: "Captain America and the Avengers (Sega Genesis)", poster: "/images/sega-genesis-console.webp" },
    { id: "W9fntIp7X2g", title: "Bram Stoker's Dracula (Sega Genesis)", poster: "/images/sega-genesis-console.webp" },
    { id: "lZILQFmj8fI", title: "Star Wars Galactic Racer Full Gameplay Xbox Series X", poster: "/images/xbox-series-x-console.webp" },
    { id: "1qNYwkBrmI0", title: "Clint Eastwood: A Life in Film and Real Life Tribute", poster: "/images/thumbs/dirty-harry-nes.webp" }
  ];

  function condCls(c) {
    c = String(c || "unknown").toLowerCase();
    if (c === "cib" || c === "cib+" || c === "sealed") return "cib";
    if (c.indexOf("missing") === 0 || c === "partial" || c === "manual only") return "part";
    return "loose";
  }

  function consoleByShort(name) {
    for (var i = 0; i < CONSOLES.length; i++) {
      if (CONSOLES[i].short === name || CONSOLES[i].name === name) return CONSOLES[i];
    }
    if (name === "Xbox Series S") {
      return {
        name: "Xbox Series S",
        short: "Xbox Series S",
        shelf: "Xbox Series X/S",
        photo: "/images/xbox-series-s-console.webp",
        slug: "xbox-series-x-s",
        tier: "B"
      };
    }
    if (name === "Xbox One") {
      return CONSOLES.filter(function (c) { return c.slug === "xbox-one"; })[0];
    }
    return null;
  }

  root.NPPremier = {
    CONSOLES: CONSOLES,
    TIER_LIST: TIER_LIST,
    N64_TOP: N64_TOP,
    VIDEOS: VIDEOS,
    condCls: condCls,
    consoleByShort: consoleByShort
  };
})(window);
