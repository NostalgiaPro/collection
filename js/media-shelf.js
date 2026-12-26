/* Shared movie / TV / music magazine shelf. */
(function () {
  "use strict";
  var grid = document.getElementById("mediaGrid");
  if (!grid || !window.NP_MEDIA) return;
  var items = window.NP_MEDIA.items || [];
  var kind = window.NP_MEDIA.kind || "films";
  var wikiKind = window.NP_MEDIA.wiki || "film";
  var qEl = document.getElementById("q");
  var formatEl = document.getElementById("formatFilter");
  var sortEl = document.getElementById("sortMedia");
  var azRoot = document.getElementById("azChips");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var format = "all";
  var letter = "all";
  var query = "";

  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function wiki(t) {
    return "https://en.wikipedia.org/w/index.php?search=" + encodeURIComponent(t + " " + wikiKind);
  }
  function letterOf(t) {
    var ch = fold(t).replace(/^[^a-z0-9]+/, "").charAt(0).toUpperCase();
    return /[A-Z]/.test(ch) ? ch : "#";
  }

  function draw() {
    var rows = items.filter(function (x) {
      if (format !== "all" && x.f !== format) return false;
      if (letter !== "all" && letterOf(x.t) !== letter) return false;
      if (query && fold(x.t).indexOf(query) === -1) return false;
      return true;
    });
    var sort = sortEl ? sortEl.value : "az";
    rows.sort(function (a, b) {
      if (sort === "za") return b.t.localeCompare(a.t);
      if (sort === "year") return (b.y || 0) - (a.y || 0) || a.t.localeCompare(b.t);
      if (sort === "format") return a.f.localeCompare(b.f) || a.t.localeCompare(b.t);
      return a.t.localeCompare(b.t);
    });
    grid.innerHTML = rows.map(function (x) {
      var standin = !!(x.img && x.img.indexOf("/placeholders/") !== -1);
      var shot = x.img
        ? '<img class="shot" src="' + x.img + '" alt="' + esc(x.t) + '" width="240" height="360" loading="lazy" decoding="async"' +
          (x.back ? ' data-back="' + esc(x.back) + '"' : "") + ">"
        : '<div class="np-ph">' + esc(x.f) + "</div>";
      return '<article class="np-card media' + (kind === "albums" ? " music" : "") + (standin ? " is-standin" : "") + '">' +
        shot +
        (standin ? '<span class="np-standin-badge">Stand-in</span>' : "") +
        '<div class="np-card-body">' +
          '<div class="np-meta"><span class="np-plat">' + esc(x.f) + "</span>" +
          (x.s ? '<span class="np-badge">Sealed</span>' : "") +
          (x.y ? '<span class="np-badge">' + x.y + "</span>" : "") +
          "</div>" +
          '<h2 class="np-title"><a href="' + wiki(x.t) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">' + esc(x.t) + "</a></h2>" +
        "</div></article>";
    }).join("");
    if (empty) empty.hidden = rows.length > 0;
    if (countEl) countEl.textContent = rows.length + " of " + items.length + " " + kind;
  }

  if (qEl) qEl.addEventListener("input", function () { query = fold(qEl.value.trim()); draw(); });
  if (formatEl) formatEl.addEventListener("change", function () { format = formatEl.value; draw(); });
  if (sortEl) sortEl.addEventListener("change", draw);
  if (azRoot) {
    azRoot.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      letter = b.getAttribute("data-az");
      azRoot.querySelectorAll("button").forEach(function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      draw();
    });
  }

  var params = new URLSearchParams(location.search);
  if (params.get("q") && qEl) {
    qEl.value = params.get("q");
    query = fold(qEl.value.trim());
  }

  var lb = document.getElementById("lightbox");
  if (lb) {
    var sides = lb.querySelector(".sides");
    var lbFront = "", lbBack = "";
    function showSide(side) {
      var img = lb.querySelector("img");
      var back = side === "back" && lbBack;
      img.src = back ? lbBack : lbFront;
      if (sides) {
        sides.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String((b.dataset.side === "back") === !!back));
        });
      }
    }
    function openShot(shot) {
      lbFront = shot.src;
      lbBack = shot.dataset.back || "";
      if (sides) sides.hidden = !lbBack;
      showSide("front");
      lb.classList.add("on");
    }
    document.addEventListener("click", function (e) {
      var sideBtn = e.target.closest(".sides button");
      if (sideBtn) { showSide(sideBtn.dataset.side); return; }
      var shot = e.target.closest(".shot");
      if (shot) { openShot(shot); return; }
      if (e.target.closest(".np-lightbox")) lb.classList.remove("on");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") lb.classList.remove("on");
    });
  }

  var totalEl = document.getElementById("mediaTotal");
  if (totalEl) totalEl.textContent = items.length;
  draw();
})();
