/* Criterion-style physical media shelf with format, decade, and poster dossier. */
(function () {
  "use strict";
  var grid = document.getElementById("mediaGrid");
  if (!grid || !window.NP_MEDIA) return;
  var items = window.NP_MEDIA.items || [];
  var kind = window.NP_MEDIA.kind || "films";
  var qEl = document.getElementById("q");
  var formatEl = document.getElementById("formatFilter");
  var decadeEl = document.getElementById("decadeFilter");
  var sortEl = document.getElementById("sortMedia");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var format = "all";
  var decade = "all";
  var query = "";
  var active = null;

  function fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function decadeOf(y) {
    if (!y) return "unknown";
    return String(Math.floor(y / 10) * 10);
  }

  function filtered() {
    var rows = items.filter(function (x) {
      if (format !== "all" && x.f !== format) return false;
      if (decade !== "all" && decadeOf(x.y) !== decade) return false;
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
    return rows;
  }

  function draw() {
    var rows = filtered();
    grid.innerHTML = rows.map(function (x, i) {
      var shot = x.img
        ? '<img src="' + esc(x.img) + '" alt="' + esc(x.t) + '" width="240" height="360" loading="lazy" decoding="async">'
        : '<div class="np-ph">' + esc(x.f) + "</div>";
      return '<button type="button" class="pr-poster" data-i="' + i + '" data-title="' + esc(x.t) + '">' +
        shot +
        '<span class="pr-format">' + esc(x.f) + "</span>" +
        "<h2>" + esc(x.t) + "</h2>" +
        (x.y ? "<span>" + x.y + "</span>" : "") +
        "</button>";
    }).join("");
    grid._rows = rows;
    if (empty) empty.hidden = rows.length > 0;
    if (countEl) countEl.textContent = rows.length + " of " + items.length + " " + kind;
  }

  function openDossier(item) {
    var modal = document.getElementById("filmModal");
    if (!modal || !item) return;
    active = item;
    document.getElementById("filmTitle").textContent = item.t;
    document.getElementById("filmPhoto").src = item.img || "";
    document.getElementById("filmPhoto").alt = item.t;
    document.getElementById("filmMeta").innerHTML =
      '<span class="pr-format">' + esc(item.f) + "</span>" +
      (item.y ? '<span class="np-badge">' + item.y + "</span>" : "") +
      (item.s ? '<span class="np-badge">Sealed</span>' : "");
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeDossier() {
    var modal = document.getElementById("filmModal");
    if (!modal) return;
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    active = null;
  }

  function paintFeature() {
    var feature = document.getElementById("filmFeature");
    if (!feature) return;
    var pick = items.filter(function (x) { return x.t === "The Matrix" && x.img && x.img.indexOf("placeholders") === -1; })[0] ||
      items.filter(function (x) { return x.f === "4K Ultra HD" && x.img && x.img.indexOf("placeholders") === -1; })[0] ||
      items[0];
    if (!pick) return;
    feature.innerHTML = '<img src="' + esc(pick.img) + '" alt="' + esc(pick.t) + '" width="280" height="420" decoding="async">' +
      "<div><p class=\"pr-kicker\">Featured from the cinema shelf</p><h2 class=\"pr-display\" style=\"font-size:clamp(2rem,4vw,3.2rem)\">" + esc(pick.t) + "</h2>" +
      "<p class=\"pr-lead\">" + esc(pick.f) + (pick.y ? " · " + pick.y : "") + ". Photographed from the physical collection.</p>" +
      '<p style="margin-top:16px"><button type="button" class="pr-btn" id="filmFeatureOpen">Open dossier</button></p></div>';
    var btn = document.getElementById("filmFeatureOpen");
    if (btn) btn.addEventListener("click", function () { openDossier(pick); });
  }

  if (qEl) qEl.addEventListener("input", function () { query = fold(qEl.value.trim()); draw(); });
  if (formatEl) formatEl.addEventListener("change", function () { format = formatEl.value; draw(); });
  if (decadeEl) decadeEl.addEventListener("change", function () { decade = decadeEl.value; draw(); });
  if (sortEl) sortEl.addEventListener("change", draw);

  var params = new URLSearchParams(location.search);
  if (params.get("q") && qEl) {
    qEl.value = params.get("q");
    query = fold(qEl.value.trim());
  }

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".pr-poster");
    if (!btn) return;
    var rows = grid._rows || [];
    openDossier(rows[+btn.getAttribute("data-i")]);
  });
  var modal = document.getElementById("filmModal");
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeDossier(); });
  var closeBtn = document.getElementById("filmClose");
  if (closeBtn) closeBtn.addEventListener("click", closeDossier);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeDossier();
  });

  var totalEl = document.getElementById("mediaTotal");
  if (totalEl) totalEl.textContent = items.length;
  paintFeature();
  draw();
})();
