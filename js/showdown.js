/* Nostalgia Pro Showdown. Flagship debates use RC's published reviews,
   official N64 exclusive ranks, and the Official Console Tier List. */
(function () {
  "use strict";

  var STORE = "npShowdown.v1";
  var FLAGSHIPS = [
    {
      id: "mgs-oot-1998",
      a: { title: "Metal Gear Solid", photo: "/images/reviews/29-metal-gear-solid.webp", meta: "Review No. 29 · PlayStation", href: "/reviews/no-29-metal-gear-solid.html" },
      b: { title: "The Legend of Zelda: Ocarina of Time", photo: "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp", meta: "Review No. 11 · Nintendo 64", href: "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html" },
      winner: "a",
      verdict: "Metal Gear Solid beats Ocarina of Time in 1998. RC scored Metal Gear Solid 5/5 and the N64 Ocarina of Time review 4/5.",
      links: [
        { href: "/reviews/no-29-metal-gear-solid.html", label: "Read the Metal Gear Solid review" },
        { href: "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html", label: "Read the Ocarina of Time review" }
      ]
    },
    {
      id: "mm-oot-n64",
      a: { title: "The Legend of Zelda: Majora's Mask", photo: "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp", meta: "Review No. 39 · N64 exclusive", href: "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html" },
      b: { title: "The Legend of Zelda: Ocarina of Time", photo: "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp", meta: "Review No. 11 · N64 exclusive", href: "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html" },
      winner: "a",
      verdict: "Majora's Mask ranks #10 on RC's Top 11 N64 Exclusives, ahead of Ocarina of Time at #11. Review scores: Majora's Mask 4.5/5, Ocarina of Time 4/5.",
      links: [
        { href: "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html", label: "Read the Majora's Mask review" },
        { href: "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html", label: "Read the Ocarina of Time review" }
      ]
    },
    {
      id: "wr64-sm64",
      a: { title: "Wave Race 64", photo: "/images/reviews/17-wave-race-64.webp", meta: "Review No. 17 · N64 exclusive", href: "/reviews/no-17-wave-race-64.html" },
      b: { title: "Super Mario 64", photo: "/images/reviews/18-super-mario-64.webp", meta: "Review No. 18 · N64 exclusive", href: "/reviews/no-18-super-mario-64.html" },
      winner: "a",
      verdict: "Wave Race 64 is RC's #1 N64 exclusive. Super Mario 64 sits at #9. Review scores: Wave Race 64 5/5, Super Mario 64 4/5.",
      links: [
        { href: "/reviews/no-17-wave-race-64.html", label: "Read the Wave Race 64 review" },
        { href: "/reviews/no-18-super-mario-64.html", label: "Read the Super Mario 64 review" }
      ]
    },
    {
      id: "pd-ge",
      a: { title: "Perfect Dark", photo: "/images/reviews/43-perfect-dark.webp", meta: "Review No. 43 · N64 exclusive", href: "/reviews/no-43-perfect-dark.html" },
      b: { title: "GoldenEye 007", photo: "/images/reviews/26-goldeneye-007.webp", meta: "Review No. 26 · N64 exclusive", href: "/reviews/no-26-goldeneye-007.html" },
      winner: "a",
      verdict: "Perfect Dark ranks #2 on RC's Top 11 N64 Exclusives. GoldenEye 007 ranks #4. Review scores: Perfect Dark 5/5, GoldenEye 007 4.5/5.",
      links: [
        { href: "/reviews/no-43-perfect-dark.html", label: "Read the Perfect Dark review" },
        { href: "/reviews/no-26-goldeneye-007.html", label: "Read the GoldenEye 007 review" }
      ]
    },
    {
      id: "dc-ps2",
      a: { title: "Sega Dreamcast", photo: "/images/reviews/31-sega-dreamcast.webp", meta: "Review No. 31", href: "/reviews/no-31-sega-dreamcast.html" },
      b: { title: "PlayStation 2", photo: "/images/reviews/60-sony-playstation-2.webp", meta: "Review No. 60", href: "/reviews/no-60-sony-playstation-2.html" },
      winner: "tie",
      verdict: "Sega Dreamcast and PlayStation 2 are both S-Tier on RC's Official Console Tier List. Dreamcast review 5/5. PlayStation 2 review 4.5/5.",
      links: [
        { href: "/reviews/no-31-sega-dreamcast.html", label: "Read the Dreamcast review" },
        { href: "/reviews/no-60-sony-playstation-2.html", label: "Read the PlayStation 2 review" }
      ]
    },
    {
      id: "snes-gen",
      a: { title: "SNES", photo: "/images/super-nintendo-console.webp", meta: "Official Console Tier List", href: "/console/snes.html" },
      b: { title: "Sega Genesis", photo: "/images/sega-genesis-console.webp", meta: "Official Console Tier List", href: "/console/sega-genesis.html" },
      winner: "a",
      verdict: "SNES is S-Tier and Sega Genesis is A-Tier on RC's Official Console Tier List.",
      links: [
        { href: "/rankings.html", label: "Open the rankings" },
        { href: "/consoles.html", label: "Open the console museum" }
      ]
    },
    {
      "id": "n64-17-43",
      "a": {
        "title": "Wave Race 64",
        "photo": "/images/reviews/17-wave-race-64.webp",
        "meta": "Review No. 17 · N64 exclusive",
        "href": "/reviews/no-17-wave-race-64.html"
      },
      "b": {
        "title": "Perfect Dark",
        "photo": "/images/reviews/43-perfect-dark.webp",
        "meta": "Review No. 43 · N64 exclusive",
        "href": "/reviews/no-43-perfect-dark.html"
      },
      "winner": "a",
      "verdict": "Wave Race 64 is RC's #1 N64 exclusive. Perfect Dark sits at #2. Review scores: Wave Race 64 5/5, Perfect Dark 5/5.",
      "links": [
        {
          "href": "/reviews/no-17-wave-race-64.html",
          "label": "Read the Wave Race 64 review"
        },
        {
          "href": "/reviews/no-43-perfect-dark.html",
          "label": "Read the Perfect Dark review"
        }
      ]
    },
    {
      "id": "n64-17-26",
      "a": {
        "title": "Wave Race 64",
        "photo": "/images/reviews/17-wave-race-64.webp",
        "meta": "Review No. 17 · N64 exclusive",
        "href": "/reviews/no-17-wave-race-64.html"
      },
      "b": {
        "title": "GoldenEye 007",
        "photo": "/images/reviews/26-goldeneye-007.webp",
        "meta": "Review No. 26 · N64 exclusive",
        "href": "/reviews/no-26-goldeneye-007.html"
      },
      "winner": "a",
      "verdict": "Wave Race 64 is RC's #1 N64 exclusive. GoldenEye 007 sits at #4. Review scores: Wave Race 64 5/5, GoldenEye 007 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-17-wave-race-64.html",
          "label": "Read the Wave Race 64 review"
        },
        {
          "href": "/reviews/no-26-goldeneye-007.html",
          "label": "Read the GoldenEye 007 review"
        }
      ]
    },
    {
      "id": "n64-17-51",
      "a": {
        "title": "Wave Race 64",
        "photo": "/images/reviews/17-wave-race-64.webp",
        "meta": "Review No. 17 · N64 exclusive",
        "href": "/reviews/no-17-wave-race-64.html"
      },
      "b": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "winner": "a",
      "verdict": "Wave Race 64 is RC's #1 N64 exclusive. Pilotwings 64 sits at #5. Review scores: Wave Race 64 5/5, Pilotwings 64 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-17-wave-race-64.html",
          "label": "Read the Wave Race 64 review"
        },
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        }
      ]
    },
    {
      "id": "n64-17-39",
      "a": {
        "title": "Wave Race 64",
        "photo": "/images/reviews/17-wave-race-64.webp",
        "meta": "Review No. 17 · N64 exclusive",
        "href": "/reviews/no-17-wave-race-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Majora's Mask",
        "photo": "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp",
        "meta": "Review No. 39 · N64 exclusive",
        "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html"
      },
      "winner": "a",
      "verdict": "Wave Race 64 is RC's #1 N64 exclusive. The Legend of Zelda: Majora's Mask sits at #10. Review scores: Wave Race 64 5/5, The Legend of Zelda: Majora's Mask 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-17-wave-race-64.html",
          "label": "Read the Wave Race 64 review"
        },
        {
          "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html",
          "label": "Read the The Legend of Zelda: Majora's Mask review"
        }
      ]
    },
    {
      "id": "n64-17-11",
      "a": {
        "title": "Wave Race 64",
        "photo": "/images/reviews/17-wave-race-64.webp",
        "meta": "Review No. 17 · N64 exclusive",
        "href": "/reviews/no-17-wave-race-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · N64 exclusive",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "Wave Race 64 is RC's #1 N64 exclusive. The Legend of Zelda: Ocarina of Time sits at #11. Review scores: Wave Race 64 5/5, The Legend of Zelda: Ocarina of Time 4/5.",
      "links": [
        {
          "href": "/reviews/no-17-wave-race-64.html",
          "label": "Read the Wave Race 64 review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "n64-43-51",
      "a": {
        "title": "Perfect Dark",
        "photo": "/images/reviews/43-perfect-dark.webp",
        "meta": "Review No. 43 · N64 exclusive",
        "href": "/reviews/no-43-perfect-dark.html"
      },
      "b": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "winner": "a",
      "verdict": "Perfect Dark ranks #2 on RC's Top 11 N64 Exclusives, ahead of Pilotwings 64 at #5. Review scores: Perfect Dark 5/5, Pilotwings 64 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-43-perfect-dark.html",
          "label": "Read the Perfect Dark review"
        },
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        }
      ]
    },
    {
      "id": "n64-43-18",
      "a": {
        "title": "Perfect Dark",
        "photo": "/images/reviews/43-perfect-dark.webp",
        "meta": "Review No. 43 · N64 exclusive",
        "href": "/reviews/no-43-perfect-dark.html"
      },
      "b": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · N64 exclusive",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "winner": "a",
      "verdict": "Perfect Dark ranks #2 on RC's Top 11 N64 Exclusives, ahead of Super Mario 64 at #9. Review scores: Perfect Dark 5/5, Super Mario 64 4/5.",
      "links": [
        {
          "href": "/reviews/no-43-perfect-dark.html",
          "label": "Read the Perfect Dark review"
        },
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        }
      ]
    },
    {
      "id": "n64-43-39",
      "a": {
        "title": "Perfect Dark",
        "photo": "/images/reviews/43-perfect-dark.webp",
        "meta": "Review No. 43 · N64 exclusive",
        "href": "/reviews/no-43-perfect-dark.html"
      },
      "b": {
        "title": "The Legend of Zelda: Majora's Mask",
        "photo": "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp",
        "meta": "Review No. 39 · N64 exclusive",
        "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html"
      },
      "winner": "a",
      "verdict": "Perfect Dark ranks #2 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Majora's Mask at #10. Review scores: Perfect Dark 5/5, The Legend of Zelda: Majora's Mask 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-43-perfect-dark.html",
          "label": "Read the Perfect Dark review"
        },
        {
          "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html",
          "label": "Read the The Legend of Zelda: Majora's Mask review"
        }
      ]
    },
    {
      "id": "n64-43-11",
      "a": {
        "title": "Perfect Dark",
        "photo": "/images/reviews/43-perfect-dark.webp",
        "meta": "Review No. 43 · N64 exclusive",
        "href": "/reviews/no-43-perfect-dark.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · N64 exclusive",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "Perfect Dark ranks #2 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Ocarina of Time at #11. Review scores: Perfect Dark 5/5, The Legend of Zelda: Ocarina of Time 4/5.",
      "links": [
        {
          "href": "/reviews/no-43-perfect-dark.html",
          "label": "Read the Perfect Dark review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "n64-26-51",
      "a": {
        "title": "GoldenEye 007",
        "photo": "/images/reviews/26-goldeneye-007.webp",
        "meta": "Review No. 26 · N64 exclusive",
        "href": "/reviews/no-26-goldeneye-007.html"
      },
      "b": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "winner": "a",
      "verdict": "GoldenEye 007 ranks #4 on RC's Top 11 N64 Exclusives, ahead of Pilotwings 64 at #5. Review scores: GoldenEye 007 4.5/5, Pilotwings 64 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-26-goldeneye-007.html",
          "label": "Read the GoldenEye 007 review"
        },
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        }
      ]
    },
    {
      "id": "n64-26-18",
      "a": {
        "title": "GoldenEye 007",
        "photo": "/images/reviews/26-goldeneye-007.webp",
        "meta": "Review No. 26 · N64 exclusive",
        "href": "/reviews/no-26-goldeneye-007.html"
      },
      "b": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · N64 exclusive",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "winner": "a",
      "verdict": "GoldenEye 007 ranks #4 on RC's Top 11 N64 Exclusives, ahead of Super Mario 64 at #9. Review scores: GoldenEye 007 4.5/5, Super Mario 64 4/5.",
      "links": [
        {
          "href": "/reviews/no-26-goldeneye-007.html",
          "label": "Read the GoldenEye 007 review"
        },
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        }
      ]
    },
    {
      "id": "n64-26-39",
      "a": {
        "title": "GoldenEye 007",
        "photo": "/images/reviews/26-goldeneye-007.webp",
        "meta": "Review No. 26 · N64 exclusive",
        "href": "/reviews/no-26-goldeneye-007.html"
      },
      "b": {
        "title": "The Legend of Zelda: Majora's Mask",
        "photo": "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp",
        "meta": "Review No. 39 · N64 exclusive",
        "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html"
      },
      "winner": "a",
      "verdict": "GoldenEye 007 ranks #4 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Majora's Mask at #10. Review scores: GoldenEye 007 4.5/5, The Legend of Zelda: Majora's Mask 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-26-goldeneye-007.html",
          "label": "Read the GoldenEye 007 review"
        },
        {
          "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html",
          "label": "Read the The Legend of Zelda: Majora's Mask review"
        }
      ]
    },
    {
      "id": "n64-26-11",
      "a": {
        "title": "GoldenEye 007",
        "photo": "/images/reviews/26-goldeneye-007.webp",
        "meta": "Review No. 26 · N64 exclusive",
        "href": "/reviews/no-26-goldeneye-007.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · N64 exclusive",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "GoldenEye 007 ranks #4 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Ocarina of Time at #11. Review scores: GoldenEye 007 4.5/5, The Legend of Zelda: Ocarina of Time 4/5.",
      "links": [
        {
          "href": "/reviews/no-26-goldeneye-007.html",
          "label": "Read the GoldenEye 007 review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "n64-51-18",
      "a": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "b": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · N64 exclusive",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "winner": "a",
      "verdict": "Pilotwings 64 ranks #5 on RC's Top 11 N64 Exclusives, ahead of Super Mario 64 at #9. Review scores: Pilotwings 64 4.5/5, Super Mario 64 4/5.",
      "links": [
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        },
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        }
      ]
    },
    {
      "id": "n64-51-39",
      "a": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Majora's Mask",
        "photo": "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp",
        "meta": "Review No. 39 · N64 exclusive",
        "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html"
      },
      "winner": "a",
      "verdict": "Pilotwings 64 ranks #5 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Majora's Mask at #10. Review scores: Pilotwings 64 4.5/5, The Legend of Zelda: Majora's Mask 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        },
        {
          "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html",
          "label": "Read the The Legend of Zelda: Majora's Mask review"
        }
      ]
    },
    {
      "id": "n64-51-11",
      "a": {
        "title": "Pilotwings 64",
        "photo": "/images/reviews/51-pilotwings-64.webp",
        "meta": "Review No. 51 · N64 exclusive",
        "href": "/reviews/no-51-pilotwings-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · N64 exclusive",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "Pilotwings 64 ranks #5 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Ocarina of Time at #11. Review scores: Pilotwings 64 4.5/5, The Legend of Zelda: Ocarina of Time 4/5.",
      "links": [
        {
          "href": "/reviews/no-51-pilotwings-64.html",
          "label": "Read the Pilotwings 64 review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "n64-18-39",
      "a": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · N64 exclusive",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Majora's Mask",
        "photo": "/images/reviews/39-the-legend-of-zelda-majora-s-mask.webp",
        "meta": "Review No. 39 · N64 exclusive",
        "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html"
      },
      "winner": "a",
      "verdict": "Super Mario 64 ranks #9 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Majora's Mask at #10. Review scores: Super Mario 64 4/5, The Legend of Zelda: Majora's Mask 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        },
        {
          "href": "/reviews/no-39-the-legend-of-zelda-majora-s-mask.html",
          "label": "Read the The Legend of Zelda: Majora's Mask review"
        }
      ]
    },
    {
      "id": "n64-18-11",
      "a": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · N64 exclusive",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · N64 exclusive",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "Super Mario 64 ranks #9 on RC's Top 11 N64 Exclusives, ahead of The Legend of Zelda: Ocarina of Time at #11. Review scores: Super Mario 64 4/5, The Legend of Zelda: Ocarina of Time 4/5.",
      "links": [
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "lttp-oot-n64",
      "a": {
        "title": "Legend of Zelda: A Link to the Past",
        "photo": "/images/reviews/75-legend-of-zelda-a-link-to-the-past.webp",
        "meta": "Review No. 75 · SNES",
        "href": "/reviews/no-75-legend-of-zelda-a-link-to-the-past.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · Nintendo 64",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "Legend of Zelda: A Link to the Past wins on RC's review scores: 5/5 over The Legend of Zelda: Ocarina of Time at 4/5.",
      "links": [
        {
          "href": "/reviews/no-75-legend-of-zelda-a-link-to-the-past.html",
          "label": "Read the Legend of Zelda: A Link to the Past review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "smw-sm64",
      "a": {
        "title": "Super Mario World",
        "photo": "/images/reviews/19-super-mario-world.webp",
        "meta": "Review No. 19 · SNES",
        "href": "/reviews/no-19-super-mario-world.html"
      },
      "b": {
        "title": "Super Mario 64",
        "photo": "/images/reviews/18-super-mario-64.webp",
        "meta": "Review No. 18 · Nintendo 64",
        "href": "/reviews/no-18-super-mario-64.html"
      },
      "winner": "a",
      "verdict": "Super Mario World wins on RC's review scores: 5/5 over Super Mario 64 at 4/5.",
      "links": [
        {
          "href": "/reviews/no-19-super-mario-world.html",
          "label": "Read the Super Mario World review"
        },
        {
          "href": "/reviews/no-18-super-mario-64.html",
          "label": "Read the Super Mario 64 review"
        }
      ]
    },
    {
      "id": "yi-smw",
      "a": {
        "title": "Super Mario World 2: Yoshi's Island",
        "photo": "/images/reviews/10-super-mario-world-2-yoshi-s-island.webp",
        "meta": "Review No. 10 · SNES",
        "href": "/reviews/no-10-super-mario-world-2-yoshi-s-island.html"
      },
      "b": {
        "title": "Super Mario World",
        "photo": "/images/reviews/19-super-mario-world.webp",
        "meta": "Review No. 19 · SNES",
        "href": "/reviews/no-19-super-mario-world.html"
      },
      "winner": "tie",
      "verdict": "RC scored both 5/5. This review showdown is a tie.",
      "links": [
        {
          "href": "/reviews/no-10-super-mario-world-2-yoshi-s-island.html",
          "label": "Read the Super Mario World 2: Yoshi's Island review"
        },
        {
          "href": "/reviews/no-19-super-mario-world.html",
          "label": "Read the Super Mario World review"
        }
      ]
    },
    {
      "id": "halo-halo2",
      "a": {
        "title": "Halo: Combat Evolved",
        "photo": "/images/reviews/46-halo-combat-evolved.webp",
        "meta": "Review No. 46 · Xbox",
        "href": "/reviews/no-46-halo-combat-evolved.html"
      },
      "b": {
        "title": "Halo 2",
        "photo": "/images/reviews/62-halo-2.webp",
        "meta": "Review No. 62 · Xbox",
        "href": "/reviews/no-62-halo-2.html"
      },
      "winner": "tie",
      "verdict": "RC scored both 5/5. This review showdown is a tie.",
      "links": [
        {
          "href": "/reviews/no-46-halo-combat-evolved.html",
          "label": "Read the Halo: Combat Evolved review"
        },
        {
          "href": "/reviews/no-62-halo-2.html",
          "label": "Read the Halo 2 review"
        }
      ]
    },
    {
      "id": "halo-gears",
      "a": {
        "title": "Halo: Combat Evolved",
        "photo": "/images/reviews/46-halo-combat-evolved.webp",
        "meta": "Review No. 46 · Xbox",
        "href": "/reviews/no-46-halo-combat-evolved.html"
      },
      "b": {
        "title": "Gears of War",
        "photo": "/images/reviews/52-gears-of-war.webp",
        "meta": "Review No. 52 · Xbox 360",
        "href": "/reviews/no-52-gears-of-war.html"
      },
      "winner": "a",
      "verdict": "Halo: Combat Evolved wins on RC's review scores: 5/5 over Gears of War at 4/5.",
      "links": [
        {
          "href": "/reviews/no-46-halo-combat-evolved.html",
          "label": "Read the Halo: Combat Evolved review"
        },
        {
          "href": "/reviews/no-52-gears-of-war.html",
          "label": "Read the Gears of War review"
        }
      ]
    },
    {
      "id": "mgs-mgs4",
      "a": {
        "title": "Metal Gear Solid",
        "photo": "/images/reviews/29-metal-gear-solid.webp",
        "meta": "Review No. 29 · PlayStation",
        "href": "/reviews/no-29-metal-gear-solid.html"
      },
      "b": {
        "title": "Metal Gear Solid 4: Guns of the Patriots",
        "photo": "/images/reviews/34-metal-gear-solid-4-guns-of-the-patriots.webp",
        "meta": "Review No. 34 · PlayStation 3",
        "href": "/reviews/no-34-metal-gear-solid-4-guns-of-the-patriots.html"
      },
      "winner": "tie",
      "verdict": "RC scored both 5/5. This review showdown is a tie.",
      "links": [
        {
          "href": "/reviews/no-29-metal-gear-solid.html",
          "label": "Read the Metal Gear Solid review"
        },
        {
          "href": "/reviews/no-34-metal-gear-solid-4-guns-of-the-patriots.html",
          "label": "Read the Metal Gear Solid 4: Guns of the Patriots review"
        }
      ]
    },
    {
      "id": "sf-snes-sf-sw2",
      "a": {
        "title": "Star Fox",
        "photo": "/images/reviews/45-star-fox.webp",
        "meta": "Review No. 45 · SNES",
        "href": "/reviews/no-45-star-fox.html"
      },
      "b": {
        "title": "Star Fox",
        "photo": "/images/reviews/73-star-fox.webp",
        "meta": "Review No. 73 · Nintendo Switch 2",
        "href": "/reviews/no-73-star-fox.html"
      },
      "winner": "a",
      "verdict": "The SNES Star Fox wins on RC's review scores: 5/5 over the Nintendo Switch 2 Star Fox at 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-45-star-fox.html",
          "label": "Read the Star Fox review"
        },
        {
          "href": "/reviews/no-73-star-fox.html",
          "label": "Read the Star Fox review"
        }
      ]
    },
    {
      "id": "sor2-ki-snes",
      "a": {
        "title": "Streets of Rage 2",
        "photo": "/images/reviews/44-streets-of-rage-2.webp",
        "meta": "Review No. 44 · Sega Genesis",
        "href": "/reviews/no-44-streets-of-rage-2.html"
      },
      "b": {
        "title": "Killer Instinct",
        "photo": "/images/reviews/30-killer-instinct.webp",
        "meta": "Review No. 30 · SNES",
        "href": "/reviews/no-30-killer-instinct.html"
      },
      "winner": "a",
      "verdict": "Streets of Rage 2 wins on RC's review scores: 5/5 over Killer Instinct at 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-44-streets-of-rage-2.html",
          "label": "Read the Streets of Rage 2 review"
        },
        {
          "href": "/reviews/no-30-killer-instinct.html",
          "label": "Read the Killer Instinct review"
        }
      ]
    },
    {
      "id": "tetris-ff7",
      "a": {
        "title": "Tetris",
        "photo": "/images/reviews/36-tetris.webp",
        "meta": "Review No. 36 · Game Boy",
        "href": "/reviews/no-36-tetris.html"
      },
      "b": {
        "title": "Final Fantasy VII",
        "photo": "/images/reviews/15-final-fantasy-vii.webp",
        "meta": "Review No. 15 · PlayStation",
        "href": "/reviews/no-15-final-fantasy-vii.html"
      },
      "winner": "a",
      "verdict": "Tetris wins on RC's review scores: 5/5 over Final Fantasy VII at 3/5.",
      "links": [
        {
          "href": "/reviews/no-36-tetris.html",
          "label": "Read the Tetris review"
        },
        {
          "href": "/reviews/no-15-final-fantasy-vii.html",
          "label": "Read the Final Fantasy VII review"
        }
      ]
    },
    {
      "id": "zelda-nes-zelda2",
      "a": {
        "title": "The Legend of Zelda",
        "photo": "/images/reviews/05-the-legend-of-zelda.webp",
        "meta": "Review No. 5 · NES",
        "href": "/reviews/no-5-the-legend-of-zelda.html"
      },
      "b": {
        "title": "Zelda II: The Adventure of Link",
        "photo": "/images/reviews/16-zelda-ii-the-adventure-of-link.webp",
        "meta": "Review No. 16 · NES",
        "href": "/reviews/no-16-zelda-ii-the-adventure-of-link.html"
      },
      "winner": "b",
      "verdict": "Zelda II: The Adventure of Link wins on RC's review scores: 4.5/5 over The Legend of Zelda at 4/5.",
      "links": [
        {
          "href": "/reviews/no-5-the-legend-of-zelda.html",
          "label": "Read the The Legend of Zelda review"
        },
        {
          "href": "/reviews/no-16-zelda-ii-the-adventure-of-link.html",
          "label": "Read the Zelda II: The Adventure of Link review"
        }
      ]
    },
    {
      "id": "mp-sfa",
      "a": {
        "title": "Metroid Prime",
        "photo": "/images/reviews/13-metroid-prime.webp",
        "meta": "Review No. 13 · GameCube",
        "href": "/reviews/no-13-metroid-prime.html"
      },
      "b": {
        "title": "Star Fox Adventures",
        "photo": "/images/reviews/32-star-fox-adventures.webp",
        "meta": "Review No. 32 · GameCube",
        "href": "/reviews/no-32-star-fox-adventures.html"
      },
      "winner": "tie",
      "verdict": "RC scored both 4.5/5. This review showdown is a tie.",
      "links": [
        {
          "href": "/reviews/no-13-metroid-prime.html",
          "label": "Read the Metroid Prime review"
        },
        {
          "href": "/reviews/no-32-star-fox-adventures.html",
          "label": "Read the Star Fox Adventures review"
        }
      ]
    },
    {
      "id": "mvp-mkdd",
      "a": {
        "title": "MVP Baseball 2005",
        "photo": "/images/reviews/14-mvp-baseball-2005.webp",
        "meta": "Review No. 14 · GameCube",
        "href": "/reviews/no-14-mvp-baseball-2005.html"
      },
      "b": {
        "title": "Mario Kart: Double Dash!!",
        "photo": "/images/reviews/47-mario-kart-double-dash.webp",
        "meta": "Review No. 47 · GameCube",
        "href": "/reviews/no-47-mario-kart-double-dash.html"
      },
      "winner": "a",
      "verdict": "MVP Baseball 2005 wins on RC's review scores: 5/5 over Mario Kart: Double Dash!! at 4/5.",
      "links": [
        {
          "href": "/reviews/no-14-mvp-baseball-2005.html",
          "label": "Read the MVP Baseball 2005 review"
        },
        {
          "href": "/reviews/no-47-mario-kart-double-dash.html",
          "label": "Read the Mario Kart: Double Dash!! review"
        }
      ]
    },
    {
      "id": "ffr-swgr",
      "a": {
        "title": "Final Fantasy Resonance",
        "photo": "/images/reviews/76-final-fantasy-resonance.webp",
        "meta": "Review No. 76 · Xbox Series X/S",
        "href": "/reviews/no-76-final-fantasy-resonance.html"
      },
      "b": {
        "title": "Star Wars: Galactic Racer",
        "photo": "/images/reviews/70-star-wars-galactic-racer.webp",
        "meta": "Review No. 70 · Xbox Series X/S",
        "href": "/reviews/no-70-star-wars-galactic-racer.html"
      },
      "winner": "a",
      "verdict": "Final Fantasy Resonance wins on RC's review scores: 4.5/5 over Star Wars: Galactic Racer at 3/5.",
      "links": [
        {
          "href": "/reviews/no-76-final-fantasy-resonance.html",
          "label": "Read the Final Fantasy Resonance review"
        },
        {
          "href": "/reviews/no-70-star-wars-galactic-racer.html",
          "label": "Read the Star Wars: Galactic Racer review"
        }
      ]
    },
    {
      "id": "re9-007fl",
      "a": {
        "title": "Resident Evil Requiem",
        "photo": "/images/reviews/66-resident-evil-requiem.webp",
        "meta": "Review No. 66 · Xbox Series X/S",
        "href": "/reviews/no-66-resident-evil-requiem.html"
      },
      "b": {
        "title": "007 First Light",
        "photo": "/images/reviews/69-007-first-light.webp",
        "meta": "Review No. 69 · Xbox Series X/S",
        "href": "/reviews/no-69-007-first-light.html"
      },
      "winner": "a",
      "verdict": "Resident Evil Requiem wins on RC's review scores: 4.5/5 over 007 First Light at 3.5/5.",
      "links": [
        {
          "href": "/reviews/no-66-resident-evil-requiem.html",
          "label": "Read the Resident Evil Requiem review"
        },
        {
          "href": "/reviews/no-69-007-first-light.html",
          "label": "Read the 007 First Light review"
        }
      ]
    },
    {
      "id": "lttp-zelda-nes",
      "a": {
        "title": "Legend of Zelda: A Link to the Past",
        "photo": "/images/reviews/75-legend-of-zelda-a-link-to-the-past.webp",
        "meta": "Review No. 75 · SNES",
        "href": "/reviews/no-75-legend-of-zelda-a-link-to-the-past.html"
      },
      "b": {
        "title": "The Legend of Zelda",
        "photo": "/images/reviews/05-the-legend-of-zelda.webp",
        "meta": "Review No. 5 · NES",
        "href": "/reviews/no-5-the-legend-of-zelda.html"
      },
      "winner": "a",
      "verdict": "Legend of Zelda: A Link to the Past wins on RC's review scores: 5/5 over The Legend of Zelda at 4/5.",
      "links": [
        {
          "href": "/reviews/no-75-legend-of-zelda-a-link-to-the-past.html",
          "label": "Read the Legend of Zelda: A Link to the Past review"
        },
        {
          "href": "/reviews/no-5-the-legend-of-zelda.html",
          "label": "Read the The Legend of Zelda review"
        }
      ]
    },
    {
      "id": "contra-paperboy",
      "a": {
        "title": "Contra",
        "photo": "/images/reviews/54-contra.webp",
        "meta": "Review No. 54 · NES",
        "href": "/reviews/no-54-contra.html"
      },
      "b": {
        "title": "Paperboy",
        "photo": "/images/reviews/24-paperboy.webp",
        "meta": "Review No. 24 · NES",
        "href": "/reviews/no-24-paperboy.html"
      },
      "winner": "tie",
      "verdict": "RC scored both 4.5/5. This review showdown is a tie.",
      "links": [
        {
          "href": "/reviews/no-54-contra.html",
          "label": "Read the Contra review"
        },
        {
          "href": "/reviews/no-24-paperboy.html",
          "label": "Read the Paperboy review"
        }
      ]
    },
    {
      "id": "smw-smb2",
      "a": {
        "title": "Super Mario World",
        "photo": "/images/reviews/19-super-mario-world.webp",
        "meta": "Review No. 19 · SNES",
        "href": "/reviews/no-19-super-mario-world.html"
      },
      "b": {
        "title": "Super Mario Bros. 2",
        "photo": "/images/reviews/48-super-mario-bros-2.webp",
        "meta": "Review No. 48 · NES",
        "href": "/reviews/no-48-super-mario-bros-2.html"
      },
      "winner": "a",
      "verdict": "Super Mario World wins on RC's review scores: 5/5 over Super Mario Bros. 2 at 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-19-super-mario-world.html",
          "label": "Read the Super Mario World review"
        },
        {
          "href": "/reviews/no-48-super-mario-bros-2.html",
          "label": "Read the Super Mario Bros. 2 review"
        }
      ]
    },
    {
      "id": "sf2t-kaa",
      "a": {
        "title": "Street Fighter II Turbo",
        "photo": "/images/reviews/50-street-fighter-ii-turbo.webp",
        "meta": "Review No. 50 · SNES",
        "href": "/reviews/no-50-street-fighter-ii-turbo.html"
      },
      "b": {
        "title": "Captain America and the Avengers",
        "photo": "/images/reviews/22-captain-america-and-the-avengers.webp",
        "meta": "Review No. 22 · SNES",
        "href": "/reviews/no-22-captain-america-and-the-avengers.html"
      },
      "winner": "a",
      "verdict": "Street Fighter II Turbo wins on RC's review scores: 5/5 over Captain America and the Avengers at 4/5.",
      "links": [
        {
          "href": "/reviews/no-50-street-fighter-ii-turbo.html",
          "label": "Read the Street Fighter II Turbo review"
        },
        {
          "href": "/reviews/no-22-captain-america-and-the-avengers.html",
          "label": "Read the Captain America and the Avengers review"
        }
      ]
    },
    {
      "id": "gt-tnd",
      "a": {
        "title": "Gran Turismo",
        "photo": "/images/reviews/21-gran-turismo.webp",
        "meta": "Review No. 21 · PlayStation",
        "href": "/reviews/no-21-gran-turismo.html"
      },
      "b": {
        "title": "007 Tomorrow Never Dies",
        "photo": "/images/reviews/35-007-tomorrow-never-dies.webp",
        "meta": "Review No. 35 · PlayStation",
        "href": "/reviews/no-35-007-tomorrow-never-dies.html"
      },
      "winner": "a",
      "verdict": "Gran Turismo wins on RC's review scores: 4.5/5 over 007 Tomorrow Never Dies at 4/5.",
      "links": [
        {
          "href": "/reviews/no-21-gran-turismo.html",
          "label": "Read the Gran Turismo review"
        },
        {
          "href": "/reviews/no-35-007-tomorrow-never-dies.html",
          "label": "Read the 007 Tomorrow Never Dies review"
        }
      ]
    },
    {
      "id": "gearseday-dkb",
      "a": {
        "title": "Gears of War: E-Day",
        "photo": "/images/reviews/71-gears-of-war-e-day.webp",
        "meta": "Review No. 71 · Xbox Series X/S",
        "href": "/reviews/no-71-gears-of-war-e-day.html"
      },
      "b": {
        "title": "Donkey Kong Bananza",
        "photo": "/images/reviews/72-donkey-kong-bananza.webp",
        "meta": "Review No. 72 · Nintendo Switch 2",
        "href": "/reviews/no-72-donkey-kong-bananza.html"
      },
      "winner": "a",
      "verdict": "Gears of War: E-Day wins on RC's review scores: 4.5/5 over Donkey Kong Bananza at 4/5.",
      "links": [
        {
          "href": "/reviews/no-71-gears-of-war-e-day.html",
          "label": "Read the Gears of War: E-Day review"
        },
        {
          "href": "/reviews/no-72-donkey-kong-bananza.html",
          "label": "Read the Donkey Kong Bananza review"
        }
      ]
    },
    {
      "id": "halo2-reach",
      "a": {
        "title": "Halo 2",
        "photo": "/images/reviews/62-halo-2.webp",
        "meta": "Review No. 62 · Xbox",
        "href": "/reviews/no-62-halo-2.html"
      },
      "b": {
        "title": "Halo: Reach",
        "photo": "/images/reviews/41-halo-reach.webp",
        "meta": "Review No. 41 · Xbox 360",
        "href": "/reviews/no-41-halo-reach.html"
      },
      "winner": "a",
      "verdict": "Halo 2 wins on RC's review scores: 5/5 over Halo: Reach at 4.5/5.",
      "links": [
        {
          "href": "/reviews/no-62-halo-2.html",
          "label": "Read the Halo 2 review"
        },
        {
          "href": "/reviews/no-41-halo-reach.html",
          "label": "Read the Halo: Reach review"
        }
      ]
    },
    {
      "id": "epm-fable2",
      "a": {
        "title": "Disney Epic Mickey: Rebrushed",
        "photo": "/images/reviews/58-disney-epic-mickey-rebrushed.webp",
        "meta": "Review No. 58 · Xbox One",
        "href": "/reviews/no-58-disney-epic-mickey-rebrushed.html"
      },
      "b": {
        "title": "Fable II",
        "photo": "/images/reviews/55-fable-ii.webp",
        "meta": "Review No. 55 · Xbox 360",
        "href": "/reviews/no-55-fable-ii.html"
      },
      "winner": "a",
      "verdict": "Disney Epic Mickey: Rebrushed wins on RC's review scores: 5/5 over Fable II at 3.5/5.",
      "links": [
        {
          "href": "/reviews/no-58-disney-epic-mickey-rebrushed.html",
          "label": "Read the Disney Epic Mickey: Rebrushed review"
        },
        {
          "href": "/reviews/no-55-fable-ii.html",
          "label": "Read the Fable II review"
        }
      ]
    },
    {
      "id": "oot-sw2-oot-n64",
      "a": {
        "title": "Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/64-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 64 · Nintendo Switch 2",
        "href": "/reviews/no-64-legend-of-zelda-ocarina-of-time.html"
      },
      "b": {
        "title": "The Legend of Zelda: Ocarina of Time",
        "photo": "/images/reviews/11-the-legend-of-zelda-ocarina-of-time.webp",
        "meta": "Review No. 11 · Nintendo 64",
        "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html"
      },
      "winner": "a",
      "verdict": "The Nintendo Switch 2 Ocarina of Time wins on RC's review scores: 5/5 over the N64 Ocarina of Time at 4/5.",
      "links": [
        {
          "href": "/reviews/no-64-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the Legend of Zelda: Ocarina of Time review"
        },
        {
          "href": "/reviews/no-11-the-legend-of-zelda-ocarina-of-time.html",
          "label": "Read the The Legend of Zelda: Ocarina of Time review"
        }
      ]
    },
    {
      "id": "sor2-gun",
      "a": {
        "title": "Streets of Rage 2",
        "photo": "/images/reviews/44-streets-of-rage-2.webp",
        "meta": "Review No. 44 · Sega Genesis",
        "href": "/reviews/no-44-streets-of-rage-2.html"
      },
      "b": {
        "title": "Gun",
        "photo": "/images/reviews/28-gun.webp",
        "meta": "Review No. 28 · Xbox",
        "href": "/reviews/no-28-gun.html"
      },
      "winner": "a",
      "verdict": "Streets of Rage 2 wins on RC's review scores: 5/5 over Gun at 4/5.",
      "links": [
        {
          "href": "/reviews/no-44-streets-of-rage-2.html",
          "label": "Read the Streets of Rage 2 review"
        },
        {
          "href": "/reviews/no-28-gun.html",
          "label": "Read the Gun review"
        }
      ]
    },
    {
      "id": "dc-snes",
      "a": {
        "title": "Dreamcast",
        "photo": "/images/sega-dreamcast-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-dreamcast.html"
      },
      "b": {
        "title": "SNES",
        "photo": "/images/super-nintendo-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/snes.html"
      },
      "winner": "tie",
      "verdict": "Dreamcast and SNES are both S-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "ps2-x360",
      "a": {
        "title": "PlayStation 2",
        "photo": "/images/playstation-2-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/playstation-2.html"
      },
      "b": {
        "title": "Xbox 360",
        "photo": "/images/xbox-360-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/xbox-360.html"
      },
      "winner": "tie",
      "verdict": "PlayStation 2 and Xbox 360 are both S-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "x360-gen",
      "a": {
        "title": "Xbox 360",
        "photo": "/images/xbox-360-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/xbox-360.html"
      },
      "b": {
        "title": "Sega Genesis",
        "photo": "/images/sega-genesis-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-genesis.html"
      },
      "winner": "a",
      "verdict": "Xbox 360 is S-Tier and Sega Genesis is A-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "nes-n64",
      "a": {
        "title": "NES",
        "photo": "/images/nintendo-entertainment-system-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/nes.html"
      },
      "b": {
        "title": "Nintendo 64",
        "photo": "/images/nintendo-64-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/nintendo-64.html"
      },
      "winner": "a",
      "verdict": "NES is A-Tier and Nintendo 64 is B-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "snes-gc",
      "a": {
        "title": "SNES",
        "photo": "/images/super-nintendo-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/snes.html"
      },
      "b": {
        "title": "GameCube",
        "photo": "/images/nintendo-gamecube-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/gamecube.html"
      },
      "winner": "a",
      "verdict": "SNES is S-Tier and GameCube is B-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "gen-sat",
      "a": {
        "title": "Sega Genesis",
        "photo": "/images/sega-genesis-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-genesis.html"
      },
      "b": {
        "title": "Sega Saturn",
        "photo": "/images/sega-saturn-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-saturn.html"
      },
      "winner": "a",
      "verdict": "Sega Genesis is A-Tier and Sega Saturn is B-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "dc-nes",
      "a": {
        "title": "Dreamcast",
        "photo": "/images/sega-dreamcast-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-dreamcast.html"
      },
      "b": {
        "title": "NES",
        "photo": "/images/nintendo-entertainment-system-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/nes.html"
      },
      "winner": "a",
      "verdict": "Dreamcast is S-Tier and NES is A-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "x360-n64",
      "a": {
        "title": "Xbox 360",
        "photo": "/images/xbox-360-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/xbox-360.html"
      },
      "b": {
        "title": "Nintendo 64",
        "photo": "/images/nintendo-64-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/nintendo-64.html"
      },
      "winner": "a",
      "verdict": "Xbox 360 is S-Tier and Nintendo 64 is B-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "ps2-gc",
      "a": {
        "title": "PlayStation 2",
        "photo": "/images/playstation-2-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/playstation-2.html"
      },
      "b": {
        "title": "GameCube",
        "photo": "/images/nintendo-gamecube-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/gamecube.html"
      },
      "winner": "a",
      "verdict": "PlayStation 2 is S-Tier and GameCube is B-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    },
    {
      "id": "nes-gen",
      "a": {
        "title": "NES",
        "photo": "/images/nintendo-entertainment-system-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/nes.html"
      },
      "b": {
        "title": "Sega Genesis",
        "photo": "/images/sega-genesis-console.webp",
        "meta": "Official Console Tier List",
        "href": "/console/sega-genesis.html"
      },
      "winner": "tie",
      "verdict": "NES and Sega Genesis are both A-Tier on RC's Official Console Tier List.",
      "links": [
        {
          "href": "/rankings.html",
          "label": "Open the rankings"
        },
        {
          "href": "/consoles.html",
          "label": "Open the console museum"
        }
      ]
    }
  ];

  var hosts = Array.prototype.slice.call(document.querySelectorAll("[data-np-showdown]"));
  if (!hosts.length) return;

  var reviews = [];
  var HARDWARE = {
    "retro fighters brawler64 pro controller": 1,
    "sony playstation 2": 1,
    "nintendo 64": 1,
    "sony playstation": 1,
    "sega dreamcast": 1
  };
  var state = {
    mode: "flagship",
    at: 0,
    match: FLAGSHIPS[0],
    pick: "",
    data: load(),
    global: {},
    liveOk: false,
    posting: false
  };

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || "null");
      if (raw && typeof raw === "object") {
        raw.votes = raw.votes || {};
        raw.agree = raw.agree || 0;
        raw.decided = raw.decided || 0;
        raw.streak = raw.streak || 0;
        raw.bestStreak = raw.bestStreak || 0;
        raw.cast = raw.cast || 0;
        return raw;
      }
    } catch (e) {}
    return { votes: {}, agree: 0, decided: 0, streak: 0, bestStreak: 0, cast: 0 };
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state.data)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fold(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function isGameReview(r) {
    if (!r || !r.title || !r.image || !r.href) return false;
    var key = fold(r.title);
    if (HARDWARE[key]) return false;
    if (/\b(controller|accessory|accessories|hardware)\b/.test(key)) return false;
    return true;
  }
  function scoreLabel(n) {
    if (n == null || n === "") return "";
    var v = Number(n);
    if (!isFinite(v)) return "";
    return (Math.round(v * 10) / 10) + "/5";
  }
  function agreePct() {
    if (!state.data.decided) return 0;
    return Math.round((state.data.agree * 1000) / state.data.decided) / 10;
  }
  function tally(id) {
    var row = state.data.votes[id] || { a: 0, b: 0, pick: "" };
    return row;
  }
  function globalOf(id) {
    var row = state.global[id] || { a: 0, b: 0, total: 0 };
    var a = Number(row.a) || 0;
    var b = Number(row.b) || 0;
    var total = Number(row.total);
    if (!isFinite(total)) total = a + b;
    return { a: a, b: b, total: total };
  }
  function clientId() {
    if (window.NPLive && NPLive.getClientId) return NPLive.getClientId();
    try {
      var id = localStorage.getItem("np_client_id");
      if (id) return id;
    } catch (e) {}
    return "";
  }
  function loadGlobal() {
    var req = window.NPLive && NPLive.showdownVotesGet
      ? NPLive.showdownVotesGet()
      : fetch("https://api.thenostalgiapro.com/api/showdown/votes", { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .catch(function () { return { ok: false }; });
    return req.then(function (res) {
      if (res && res.ok && res.matchups && typeof res.matchups === "object") {
        state.global = res.matchups;
        state.liveOk = true;
      } else {
        state.liveOk = false;
      }
      hosts.forEach(paint);
    }).catch(function () {
      state.liveOk = false;
      hosts.forEach(paint);
    });
  }

  function endlessMatch(a, b) {
    var winner = "tie";
    if (Number(a.score) > Number(b.score)) winner = "a";
    else if (Number(b.score) > Number(a.score)) winner = "b";
    var verdict;
    if (winner === "tie") {
      verdict = "RC scored both " + scoreLabel(a.score) + ". This review showdown is a tie.";
    } else {
      var win = winner === "a" ? a : b;
      var lose = winner === "a" ? b : a;
      verdict = win.title + " wins on RC's review scores: " + scoreLabel(win.score) + " over " + lose.title + " at " + scoreLabel(lose.score) + ".";
    }
    return {
      id: "rev-" + [a.n, b.n].sort(function (x, y) { return x - y; }).join("-"),
      a: { title: a.title, photo: a.image, meta: "Review No. " + a.n, href: a.href },
      b: { title: b.title, photo: b.image, meta: "Review No. " + b.n, href: b.href },
      winner: winner,
      verdict: verdict,
      links: [
        { href: a.href, label: "Read the " + a.title + " review" },
        { href: b.href, label: "Read the " + b.title + " review" }
      ]
    };
  }

  function current() {
    return state.match;
  }

  /* Daily rotation: the opening debate is picked by the calendar date in
     America/Phoenix, so it changes once a day at midnight Phoenix time. */
  function phoenixDayNumber(now) {
    var d = now || new Date();
    var y, m, day;
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Phoenix",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(d).forEach(function (p) {
        if (p.type === "year") y = Number(p.value);
        if (p.type === "month") m = Number(p.value);
        if (p.type === "day") day = Number(p.value);
      });
    } catch (e) {}
    if (!y || !m || !day) {
      var shifted = new Date(d.getTime() - 7 * 3600000);
      y = shifted.getUTCFullYear();
      m = shifted.getUTCMonth() + 1;
      day = shifted.getUTCDate();
    }
    return Math.floor(Date.UTC(y, m - 1, day) / 86400000);
  }
  function hasVoted(id) {
    var row = state.data.votes[id];
    return !!(row && row.pick);
  }
  function dailyStart(now) {
    var n = FLAGSHIPS.length;
    return ((phoenixDayNumber(now) % n) + n) % n;
  }
  function openingIndex(now) {
    var start = dailyStart(now);
    var n = FLAGSHIPS.length;
    for (var i = 0; i < n; i++) {
      var idx = (start + i) % n;
      if (!hasVoted(FLAGSHIPS[idx].id)) return idx;
    }
    return start;
  }
  function openDailyDebate() {
    state.mode = "flagship";
    state.at = openingIndex();
    setMatch(FLAGSHIPS[state.at]);
  }

  function paint(host) {
    var match = current();
    var row = tally(match.id);
    var live = globalOf(match.id);
    var total = live.total;
    var aPct = total ? Math.round((live.a * 100) / total) : 0;
    var bPct = total ? 100 - aPct : 0;
    var voted = !!row.pick;
    var liveLine = state.liveOk
      ? ("Global votes: <b>" + aPct + "% vs " + bPct + "%</b> · <b>" + total + "</b> total")
      : "Global votes: live board offline";
    host.innerHTML =
      '<div class="np-show-poster-kicker"><p class="np-kicker">The Showdown · Fight Night</p><p class="np-kicker">Live global votes</p></div>' +
      "<h2>NOSTALGIA PRO SHOWDOWN</h2>" +
      '<p class="np-flagship-lead">Head-to-head debates from RC\'s published reviews, Top 11 N64 Exclusives, and Official Console Tier List. Cast a vote, watch the live global bars, then see RC\'s official verdict.</p>' +
      '<div class="np-show-tabs np-pills">' +
        '<button type="button" data-mode="flagship" aria-pressed="' + (state.mode === "flagship") + '">Flagship debates</button>' +
        '<button type="button" data-mode="endless" aria-pressed="' + (state.mode === "endless") + '">Endless Review Showdown</button>' +
      "</div>" +
      '<div class="np-show-endless"' + (state.mode === "endless" ? "" : " hidden") + ">" +
        '<select id="' + host.id + '-left" aria-label="Left review"></select>' +
        '<select id="' + host.id + '-right" aria-label="Right review"></select>' +
        '<button type="button" class="np-show-next" data-pair="1">Pair these reviews</button>' +
      "</div>" +
      '<div class="np-show-arena">' +
        sideHTML(match.a, "a", voted, row.pick) +
        '<div class="np-show-vs">VS</div>' +
        sideHTML(match.b, "b", voted, row.pick) +
      "</div>" +
      '<div class="np-show-bar" aria-hidden="true"><i class="a" style="width:' + aPct + '%"></i><i class="b" style="width:' + bPct + '%"></i></div>' +
      '<div class="np-show-meta">' +
        "<span>" + liveLine + "</span>" +
        "<span>A <b>" + live.a + "</b> · B <b>" + live.b + "</b></span>" +
        "<span>Session streak: <b>" + (state.data.streak || 0) + "</b></span>" +
        "<span>Agree With RC: <b>" + agreePct() + "%</b></span>" +
      "</div>" +
      '<div class="np-show-verdict"' + (voted ? "" : " hidden") + ">" +
        "<h3>RC's Official Verdict</h3>" +
        "<p>" + esc(match.verdict) + "</p>" +
        '<p class="np-flagship-actions">' + (match.links || []).map(function (lnk) {
          return '<a href="' + esc(lnk.href) + '">' + esc(lnk.label) + "</a>";
        }).join("") +
        '<button type="button" class="np-show-dl hot">Download Debate Card (PNG)</button>' +
        "</p>" +
      "</div>" +
      (state.mode === "flagship" ? '<p class="np-flagship-actions"><button type="button" class="np-show-next" data-next="1">Next debate</button></p>' : "");
    if (state.mode === "endless") fillSelects(host, match);
  }

  function sideHTML(side, key, voted, pick) {
    return (
      '<div class="np-show-side">' +
        '<img src="' + esc(side.photo) + '" alt="' + esc(side.title) + ', photographed for the review or collection" width="360" height="480" decoding="async">' +
        "<div><h3>" + esc(side.title) + "</h3><p>" + esc(side.meta) + "</p></div>" +
        '<button type="button" class="np-show-pick" data-pick="' + key + '"' + (voted ? " disabled" : "") + ">" +
          (voted && pick === key ? "Your pick" : "Pick " + esc(side.title)) +
        "</button>" +
      "</div>"
    );
  }

  function fillSelects(host, match) {
    var left = host.querySelector("select[id$='-left']");
    var right = host.querySelector("select[id$='-right']");
    if (!left || !right || !reviews.length) return;
    var opts = reviews.map(function (r) {
      return '<option value="' + r.n + '">' + esc(r.title) + " (Review No. " + r.n + ")</option>";
    }).join("");
    left.innerHTML = opts;
    right.innerHTML = opts;
    var aN = reviews.filter(function (r) { return r.href === match.a.href; })[0];
    var bN = reviews.filter(function (r) { return r.href === match.b.href; })[0];
    if (aN) left.value = String(aN.n);
    if (bN) right.value = String(bN.n);
  }

  function reviewByN(n) {
    n = Number(n);
    for (var i = 0; i < reviews.length; i++) if (reviews[i].n === n) return reviews[i];
    return null;
  }

  function setMatch(match) {
    state.match = match;
    state.pick = (tally(match.id).pick) || "";
    hosts.forEach(paint);
  }

  function vote(side) {
    var match = current();
    var row = tally(match.id);
    if (row.pick || state.posting) return;
    if (side !== "a" && side !== "b") return;
    row.pick = side;
    row[side] = (row[side] || 0) + 1;
    state.data.votes[match.id] = row;
    state.data.cast += 1;
    var agreed = match.winner === "tie" ? true : match.winner === side;
    if (match.winner !== "tie") {
      state.data.decided += 1;
      if (agreed) {
        state.data.agree += 1;
        state.data.streak += 1;
        if (state.data.streak > state.data.bestStreak) state.data.bestStreak = state.data.streak;
      } else {
        state.data.streak = 0;
      }
    } else {
      state.data.streak += 1;
    }
    save();
    var live = globalOf(match.id);
    live[side] += 1;
    live.total += 1;
    state.global[match.id] = live;
    if (window.NPPassport && NPPassport.trackShowdown) {
      NPPassport.trackShowdown({
        agreed: agreed,
        decided: match.winner !== "tie",
        streak: state.data.streak,
        agreePct: agreePct(),
        votes: state.data.cast
      });
    }
    hosts.forEach(paint);
    state.posting = true;
    var payload = { matchupId: match.id, side: side, clientId: clientId() };
    var req = window.NPLive && NPLive.showdownVotesPost
      ? NPLive.showdownVotesPost(payload)
      : fetch("https://api.thenostalgiapro.com/api/showdown/votes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); }).catch(function () { return { ok: false }; });
    req.then(function (res) {
      state.posting = false;
      if (res && res.ok) {
        state.liveOk = true;
        state.global[match.id] = {
          a: Number(res.a) || 0,
          b: Number(res.b) || 0,
          total: Number(res.total) || 0
        };
        if (res.userSide === "a" || res.userSide === "b") {
          row.pick = res.userSide;
          state.data.votes[match.id] = row;
          save();
        }
      }
      hosts.forEach(paint);
    }).catch(function () {
      state.posting = false;
      hosts.forEach(paint);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h) {
    ctx.fillStyle = "#1d2029";
    ctx.fillRect(x, y, w, h);
    if (!img) return;
    var ir = img.width / img.height;
    var r = w / h;
    var dw, dh, dx, dy;
    if (ir > r) {
      dh = h;
      dw = h * ir;
      dx = x - (dw - w) / 2;
      dy = y;
    } else {
      dw = w;
      dh = w / ir;
      dx = x;
      dy = y - (dh - h) / 2;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function downloadCard() {
    var match = current();
    var row = tally(match.id);
    var canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    var ctx = canvas.getContext("2d");
    Promise.all([loadImage(match.a.photo), loadImage(match.b.photo)]).then(function (imgs) {
      ctx.fillStyle = "#101219";
      ctx.fillRect(0, 0, 1200, 675);
      ctx.fillStyle = "#ff4b3e";
      ctx.fillRect(0, 0, 1200, 10);
      ctx.fillStyle = "#eceae2";
      ctx.font = "700 28px Righteous, sans-serif";
      ctx.fillText("NOSTALGIA PRO SHOWDOWN", 40, 58);
      ctx.fillStyle = "#8e93a2";
      ctx.font = "20px Titillium Web, sans-serif";
      ctx.fillText("thenostalgiapro.com", 40, 88);
      drawCover(ctx, imgs[0], 40, 120, 300, 400);
      drawCover(ctx, imgs[1], 860, 120, 300, 400);
      ctx.fillStyle = "#eceae2";
      ctx.font = "700 26px Righteous, sans-serif";
      wrapText(ctx, match.a.title, 40, 548, 300, 28);
      wrapText(ctx, match.b.title, 860, 548, 300, 28);
      ctx.fillStyle = "#ff4b3e";
      ctx.font = "700 42px Righteous, sans-serif";
      ctx.fillText("VS", 575, 300);
      ctx.fillStyle = "#eceae2";
      ctx.font = "22px Titillium Web, sans-serif";
      var pickName = row.pick === "a" ? match.a.title : row.pick === "b" ? match.b.title : "No pick yet";
      var live = globalOf(match.id);
      var aPct = live.total ? Math.round((live.a * 100) / live.total) : 0;
      var bPct = live.total ? 100 - aPct : 0;
      ctx.fillText("Your pick: " + pickName, 370, 180);
      ctx.fillText("Agree With RC: " + agreePct() + "%", 370, 216);
      ctx.fillText("Global: " + aPct + "% vs " + bPct + "% · " + live.total + " votes", 370, 248);
      ctx.fillStyle = "#8e93a2";
      wrapText(ctx, match.verdict, 370, 286, 460, 28);
      ctx.fillStyle = "#eceae2";
      ctx.font = "18px Titillium Web, sans-serif";
      ctx.fillText("Honest and Unpopular Reviews · Free Arcade · thenostalgiapro.com", 40, 650);
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "nostalgia-pro-showdown.png";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
      }, "image/png");
    });
  }

  function wrapText(ctx, text, x, y, max, lineH) {
    var words = String(text || "").split(/\s+/);
    var line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > max && line) {
        ctx.fillText(line, x, y);
        y += lineH;
        line = w;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, y);
  }

  hosts.forEach(function (host, i) {
    if (!host.id) host.id = "npShowdown" + i;
    host.classList.add("np-flagship");
    host.addEventListener("click", function (e) {
      var modeBtn = e.target.closest("[data-mode]");
      if (modeBtn) {
        state.mode = modeBtn.getAttribute("data-mode") === "endless" ? "endless" : "flagship";
        if (state.mode === "flagship") setMatch(FLAGSHIPS[state.at]);
        else if (reviews.length >= 2) setMatch(endlessMatch(reviews[0], reviews[1]));
        else hosts.forEach(paint);
        return;
      }
      var pick = e.target.closest("[data-pick]");
      if (pick) {
        vote(pick.getAttribute("data-pick"));
        return;
      }
      if (e.target.closest(".np-show-dl")) {
        downloadCard();
        return;
      }
      if (e.target.closest("[data-next]")) {
        state.mode = "flagship";
        state.at = (state.at + 1) % FLAGSHIPS.length;
        setMatch(FLAGSHIPS[state.at]);
        return;
      }
      if (e.target.closest("[data-pair]")) {
        var left = host.querySelector("select[id$='-left']");
        var right = host.querySelector("select[id$='-right']");
        var a = reviewByN(left && left.value);
        var b = reviewByN(right && right.value);
        if (a && b && a.n !== b.n) setMatch(endlessMatch(a, b));
      }
    });
  });

  fetch("/data/reviews.json").then(function (r) {
    if (!r.ok) throw new Error("reviews");
    return r.json();
  }).then(function (rows) {
    reviews = (rows || []).filter(isGameReview);
    openDailyDebate();
    loadGlobal();
  }).catch(function () {
    reviews = [];
    openDailyDebate();
    loadGlobal();
  });
})();
