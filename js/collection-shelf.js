/* Magazine cards for books, comics, and board games. */
(function () {
  "use strict";
  var grid = document.getElementById("mediaGrid");
  if (!grid || !window.NP_COLLECTION) return;
  var items = window.NP_COLLECTION.items || [];
  var kind = window.NP_COLLECTION.kind || "items";
  var wikiKind = window.NP_COLLECTION.wiki || "";
  var qEl = document.getElementById("q");
  var formatEl = document.getElementById("formatFilter");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("shownCount");
  var format = "all";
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
    return "https://en.wikipedia.org/w/index.php?search=" + encodeURIComponent(t + (wikiKind ? " " + wikiKind : ""));
  }

  function draw() {
    var rows = items.filter(function (x) {
      if (format !== "all" && x.f !== format) return false;
      if (query && fold(x.t).indexOf(query) === -1) return false;
      return true;
    });
    rows.sort(function (a, b) { return a.t.localeCompare(b.t); });
    grid.innerHTML = rows.map(function (x) {
      var standin = !!(x.img && x.img.indexOf("/placeholders/") !== -1);
      var href = x.href || wiki(x.t);
      var ext = x.href ? "" : ' target="_blank" rel="noopener"';
      var shot = x.img
        ? '<img class="shot" src="' + x.img + '" alt="' + esc(x.t) + '" width="240" height="360" loading="lazy" decoding="async">'
        : '<div class="np-ph">' + esc(x.f) + "</div>";
      return '<article class="np-card media book' + (standin ? " is-standin" : "") + '">' +
        shot +
        (standin ? '<span class="np-standin-badge">Stand-in</span>' : "") +
        '<div class="np-card-body">' +
          '<div class="np-meta"><span class="np-plat">' + esc(x.f) + "</span>" +
          (x.s ? '<span class="np-badge">Sealed</span>' : "") +
          (x.y ? '<span class="np-badge">' + x.y + "</span>" : "") +
          "</div>" +
          '<h2 class="np-title"><a href="' + href + '"' + ext + ' style="color:inherit;text-decoration:none">' + esc(x.t) + "</a></h2>" +
        "</div></article>";
    }).join("");
    if (empty) empty.hidden = rows.length > 0;
    if (countEl) countEl.textContent = rows.length + " of " + items.length + " " + kind;
  }

  if (qEl) qEl.addEventListener("input", function () { query = fold(qEl.value.trim()); draw(); });
  if (formatEl) formatEl.addEventListener("change", function () { format = formatEl.value; draw(); });

  var params = new URLSearchParams(location.search);
  if (params.get("q") && qEl) {
    qEl.value = params.get("q");
    query = fold(qEl.value.trim());
  }

  var lb = document.getElementById("lightbox");
  if (lb) {
    document.addEventListener("click", function (e) {
      var shot = e.target.closest(".shot");
      if (shot) {
        var img = lb.querySelector("img");
        img.src = shot.src;
        img.hidden = false;
        lb.classList.add("on");
        return;
      }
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
