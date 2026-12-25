/* Interactive Hardware Museum and Official Tier List.
   Counts come from data/shelf-games.json. Photos are RC's real shots. */
(function () {
  "use strict";
  var P = window.NPPremier;
  var FALLBACK_GAMES = 870;
  var OWNED = (P && P.CONSOLES) || [];
  var TINT = { cib: "#3fbf6a", part: "#c9c34a", loose: "#6b7185" };
  var GEN_LABEL = { "8-bit": "8-Bit", "16-bit": "16-Bit", "32-64": "32/64-Bit", "6th": "6th Gen", "7th": "7th Gen", modern: "Modern", handheld: "Handhelds" };

  var gallery = document.getElementById("museumGallery");
  var tiers = document.getElementById("tierGallery");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var cards = [];
  var reviews = [];
  var mode = "museum";
  var query = "";
  var active = null;
  var lastFocus = null;
  var modal = document.getElementById("itemModal");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function condCls(c) {
    return P && P.condCls ? P.condCls(c) : "loose";
  }

  function apply() {
    var q = query.toLowerCase();
    var shown = 0;
    cards.forEach(function (card) {
      var on = !q || (card.name + " " + card.shelf + " " + card.maker).toLowerCase().indexOf(q) > -1;
      if (card.el) card.el.hidden = !on;
      if (on) shown++;
    });
    if (gallery) gallery.hidden = mode !== "museum";
    if (tiers) tiers.hidden = mode !== "tiers";
    if (empty) empty.hidden = shown > 0;
    if (countEl) countEl.textContent = shown + " console" + (shown === 1 ? "" : "s");
  }

  function plateHTML(card) {
    var n = card.n;
    var seg = n ? ["cib", "part", "loose"].map(function (k) {
      var c = card[k] || 0;
      return c ? '<i style="width:' + (c / n * 100) + "%;background:" + TINT[k] + '"></i>' : "";
    }).join("") : "";
    var tier = card.tier ? '<span class="pr-tier ' + card.tier.toLowerCase() + '">' + card.tier + "</span>" : "";
    return '<button type="button" class="pr-plate np-inspect" data-slug="' + esc(card.slug) + '">' +
      '<img src="' + esc(card.photo) + '" alt="' + esc(card.name) + ', photographed hardware" width="480" height="640" loading="lazy" decoding="async">' +
      '<div class="pr-plate-copy"><div class="pr-hw-meta">' + tier + "<span>" + esc(card.maker) + "</span><span>" + esc(GEN_LABEL[card.gen] || card.gen) + "</span></div>" +
      "<h2>" + esc(card.name) + "</h2>" +
      (card.note ? "<p>" + esc(card.note) + "</p>" : "") +
      '<div class="pr-bar">' + seg + "</div>" +
      '<div class="pr-plate-nums"><span>' + (n === 1 ? "1 game" : n + " games") + "</span><span>" + card.cib + " complete</span><span>" + Math.round(n ? card.cib / n * 100 : 0) + "% CIB</span></div>" +
      "</div></button>";
  }

  function paintTiers() {
    if (!tiers || !P) return;
    tiers.innerHTML = ["S", "A", "B", "C"].map(function (tier) {
      var photos = (P.TIER_LIST[tier] || []).map(function (name) {
        var hw = P.consoleByShort(name);
        if (!hw) return "";
        return '<a href="#item=' + encodeURIComponent(hw.slug) + '" class="np-inspect" data-slug="' + esc(hw.slug) + '">' +
          '<img src="' + esc(hw.photo) + '" alt="' + esc(hw.name || name) + '" width="92" height="92" loading="lazy" decoding="async">' +
          "<span>" + esc(name) + "</span></a>";
      }).join("");
      return '<div class="pr-tier-row sz-tier-block ' + tier.toLowerCase() + '"><h3>TIER ' + tier + '</h3><div class="pr-tier-photos">' + photos + "</div></div>";
    }).join("");
  }

  function render(data) {
    var byShelf = {};
    data.systems.forEach(function (s) { byShelf[s.n] = { games: [] }; });
    data.games.forEach(function (g) {
      var sys = data.systems[g.s];
      if (!sys) return;
      byShelf[sys.n].games.push({
        cls: condCls(g.c),
        t: g.d || g.t,
        k: g.k,
        i: g.i
      });
    });
    cards = OWNED.map(function (hw) {
      var s = byShelf[hw.shelf] || { games: [] };
      var n = s.games.length;
      return {
        name: hw.name,
        short: hw.short,
        shelf: hw.shelf,
        gen: hw.gen,
        year: hw.year,
        maker: hw.maker,
        n: n,
        cib: s.games.filter(function (g) { return g.cls === "cib"; }).length,
        part: s.games.filter(function (g) { return g.cls === "part"; }).length,
        loose: s.games.filter(function (g) { return g.cls === "loose"; }).length,
        tier: hw.tier || "",
        photo: hw.photo,
        href: "/console/" + hw.slug + ".html",
        slug: hw.slug,
        note: hw.note || hw.photoNote || "",
        games: s.games.slice()
      };
    });
    if (gallery) {
      gallery.innerHTML = cards.map(plateHTML).join("");
      cards.forEach(function (card) {
        card.el = gallery.querySelector('[data-slug="' + card.slug + '"]');
      });
    }
    paintTiers();
    apply();
  }

  function cardBySlug(slug) {
    for (var i = 0; i < cards.length; i++) if (cards[i].slug === slug) return cards[i];
    return null;
  }

  function photoOf(g) {
    var src = g.i ? "/" + String(g.i).replace(/^\//, "") : "/images/" + g.k + ".webp";
    if (src.indexOf("/placeholders/") !== -1) src = "/images/" + g.k + ".webp";
    return src;
  }

  function reviewsFor(card) {
    return reviews.filter(function (r) {
      var systems = r.systems || [];
      return systems.indexOf(card.shelf) > -1 || systems.indexOf(card.short) > -1 || (r.title === card.name);
    });
  }

  function openItem(slug, push) {
    var card = cardBySlug(slug);
    if (!card || !modal) return;
    active = card;
    lastFocus = document.activeElement;
    document.getElementById("modalTitle").textContent = card.name;
    document.getElementById("modalPhoto").src = card.photo;
    document.getElementById("modalPhoto").alt = card.name;
    document.getElementById("modalMeta").innerHTML =
      '<div class="pr-hw-meta">' +
      (card.tier ? '<span class="pr-tier ' + card.tier.toLowerCase() + '">' + card.tier + "</span>" : "") +
      "<span>" + esc(card.maker) + "</span>" +
      "<span>" + esc(GEN_LABEL[card.gen] || card.gen) + "</span>" +
      (card.year ? "<span>" + card.year + "</span>" : "") +
      "<span>" + card.n + " games</span></div>" +
      (card.note ? "<p>" + esc(card.note) + "</p>" : "");
    var rank = document.getElementById("modalRank");
    if (rank) {
      rank.innerHTML = '<p class="pr-kicker">Owned game breakdown</p><div class="pr-plate-nums">' +
        "<span>" + card.cib + " complete</span>" +
        "<span>" + card.part + " missing a piece</span>" +
        "<span>" + card.loose + " loose</span></div>";
    }
    var pieces = document.getElementById("modalPieces");
    if (pieces) {
      var sysReviews = reviewsFor(card);
      pieces.innerHTML = sysReviews.length
        ? '<p class="pr-kicker">Reviews for this system</p>' + sysReviews.map(function (r) {
          return '<p><a href="' + esc(r.href) + '">No. ' + r.n + ": " + esc(r.title) + "</a> · " + r.score + " / 5</p>";
        }).join("")
        : '<p class="np-note">No Honest and Unpopular Review is posted for this system yet.</p>';
    }
    var related = document.getElementById("modalRelated");
    if (related) {
      var rows = (card.games || []).slice(0, 6);
      related.innerHTML = rows.length
        ? '<p class="pr-kicker">From this system</p><div class="np-related-strip">' +
          rows.map(function (g) {
            return '<a class="np-related-card" href="/game/' + g.k + '.html">' +
              '<img src="' + photoOf(g) + '" alt="' + esc(g.t) + '" width="96" height="128" loading="lazy" decoding="async">' +
              "<span>" + esc(g.t) + "</span></a>";
          }).join("") + "</div>"
        : "";
    }
    var hub = document.getElementById("openGamePage");
    if (hub) {
      hub.href = "/games.html?system=" + encodeURIComponent(card.shelf);
      hub.textContent = "Browse owned games";
    }
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = document.getElementById("modalClose");
    if (closeBtn) closeBtn.focus();
    if (push !== false) {
      var next = "#item=" + encodeURIComponent(card.slug);
      if (location.hash !== next) history.replaceState(null, "", next);
    }
  }

  function closeLightbox() {
    var lightbox = document.getElementById("photoLightbox");
    if (!lightbox) return;
    lightbox.hidden = true;
    lightbox.classList.remove("on");
  }
  function openLightbox() {
    var lightbox = document.getElementById("photoLightbox");
    var photo = document.getElementById("modalPhoto");
    var shot = document.getElementById("lightboxPhoto");
    if (!lightbox || !photo || !shot) return;
    shot.src = photo.src;
    shot.alt = photo.alt;
    lightbox.hidden = false;
    lightbox.classList.add("on");
  }
  function closeItem() {
    if (!modal) return;
    closeLightbox();
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    active = null;
    if (location.hash.indexOf("#item=") === 0) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function hashOpen() {
    var m = location.hash.match(/^#item=([^&]+)/);
    if (m) openItem(decodeURIComponent(m[1]), false);
  }

  var modeRoot = document.getElementById("consoleMode");
  if (modeRoot) {
    modeRoot.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-mode]");
      if (!b) return;
      mode = b.getAttribute("data-mode");
      modeRoot.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      apply();
    });
  }
  var findEl = document.getElementById("findConsole");
  if (findEl) findEl.addEventListener("input", function () { query = findEl.value.trim(); apply(); });

  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".np-inspect");
    if (!btn) return;
    e.preventDefault();
    openItem(btn.getAttribute("data-slug"));
  });
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeItem(); });
  var closeBtn = document.getElementById("modalClose");
  if (closeBtn) closeBtn.addEventListener("click", closeItem);
  var copyBtn = document.getElementById("copyLink");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    if (!active) return;
    var url = location.origin + location.pathname + "#item=" + encodeURIComponent(active.slug);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
    copyBtn.textContent = "Link copied";
    setTimeout(function () { copyBtn.textContent = "Copy Link"; }, 1400);
  });
  var zoomBtn = document.getElementById("photoZoom");
  if (zoomBtn) zoomBtn.addEventListener("click", openLightbox);
  var lightbox = document.getElementById("photoLightbox");
  if (lightbox) lightbox.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    var box = document.getElementById("photoLightbox");
    if (box && !box.hidden && e.key === "Escape") { e.preventDefault(); closeLightbox(); return; }
    if (!modal || !modal.classList.contains("on")) return;
    if (e.key === "Escape") { e.preventDefault(); closeItem(); }
  });
  addEventListener("hashchange", hashOpen);

  Promise.all([
    fetch("/data/shelf-games.json").then(function (r) {
      if (!r.ok) throw new Error("shelf-games.json " + r.status);
      return r.json();
    }),
    fetch("/data/reviews-index.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
  ]).then(function (pack) {
    reviews = pack[1] || [];
    render(pack[0]);
    hashOpen();
  }).catch(function () {
    if (gallery) gallery.innerHTML = '<p class="np-note">The console list needs JavaScript and <a href="/data/shelf-games.json">the shelf data</a>. The collection is <b data-count="games">' + FALLBACK_GAMES + "</b> games.</p>";
  });
})();
