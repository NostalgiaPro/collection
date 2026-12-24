/* Interactive 1985-2026 timeline. Defaults to 1998 so RC's #1 is Metal Gear Solid. */
(function () {
  "use strict";

  var YEARS = [];
  for (var y = 1985; y <= 2026; y++) YEARS.push(y);
  var state = { year: 1998, data: null, shelf: null, movies: [], tv: [], music: [] };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function decadeOf(year) {
    if (year < 1990) return "1980s";
    if (year < 2000) return "1990s";
    if (year < 2010) return "2000s";
    if (year < 2020) return "2010s";
    return "2020s";
  }
  function parseItems(html) {
    var m = /const ITEMS = (\[[\s\S]*?\]);/.exec(html || "");
    if (!m) return [];
    try { return JSON.parse(m[1]); } catch (e) { return []; }
  }
  function thumb(src) {
    if (!src) return "";
    var path = String(src).replace(/^\//, "");
    var base = path.split("/").pop() || "";
    var stem = base.replace(/\.[^.]+$/, "");
    return stem ? "/images/thumbs/" + stem + ".webp" : src;
  }
  function cover(row) {
    if (row.cover) return thumb(row.cover);
    if (row.slug) return thumb("/images/" + row.slug + ".webp");
    return "";
  }

  function drawPills() {
    var decades = $("tlDecades");
    var years = $("tlYears");
    var dNow = decadeOf(state.year);
    if (decades) {
      decades.innerHTML = ["1980s", "1990s", "2000s", "2010s", "2020s"].map(function (d) {
        return '<button type="button" data-decade="' + d + '" aria-pressed="' + (d === dNow) + '">' + d + "</button>";
      }).join("");
    }
    if (years) {
      years.innerHTML = YEARS.map(function (yr) {
        return '<button type="button" data-year="' + yr + '" aria-pressed="' + (yr === state.year) + '">' + yr + "</button>";
      }).join("");
      var on = years.querySelector('[aria-pressed="true"]');
      if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }

  function drawYear() {
    var year = state.year;
    var label = $("tlYearLabel");
    if (label) label.textContent = String(year);
    var picks = ((state.data && state.data.years) || {})[String(year)] || [];
    var top = $("tlTop3");
    if (top) {
      top.innerHTML = picks.map(function (p) {
        var img = cover(p)
          ? '<img src="' + esc(cover(p)) + '" alt="' + esc(p.title) + '" width="360" height="478" decoding="async">'
          : '<div class="tl-ph">No cover yet</div>';
        var href = p.href || "#";
        return '<a class="tl-pick r' + p.rank + '" href="' + esc(href) + '"><div class="tl-art">' +
          img + '<span class="tl-medal">#' + p.rank + "</span></div><div class=\"tl-copy\"><b>" +
          esc(p.title) + "</b><span>" + esc(p.console || "") + (p.year ? " · " + p.year : "") +
          "</span></div></a>";
      }).join("") || '<p class="tl-empty">No ranked picks for this year.</p>';
    }

    var taken = {};
    picks.forEach(function (p) { if (p.slug) taken[p.slug] = true; });
    var shelfGames = ((state.shelf && state.shelf.games) || []).filter(function (g) {
      return g.y === year && !taken[g.k];
    });
    var also = $("tlAlso");
    if (also) {
      also.innerHTML = shelfGames.length
        ? shelfGames.map(function (g) {
            var sys = state.shelf.systems[g.s] ? state.shelf.systems[g.s].n : "";
            return '<a href="/game/' + esc(g.k) + '.html"><img src="' + esc(thumb("/" + String(g.i || "").replace(/^\//, ""))) +
              '" alt="" loading="lazy" decoding="async" width="240" height="320"><span>' + esc(g.d || g.t) + (sys ? " · " + esc(sys) : "") + "</span></a>";
          }).join("")
        : '<p class="tl-empty">No other shelf games from ' + year + ".</p>";
    }

    function mediaList(id, rows, hrefBase) {
      var el = $(id);
      if (!el) return;
      var hit = rows.filter(function (x) { return x.y === year; });
      el.innerHTML = hit.length
        ? "<ul>" + hit.map(function (x) {
            return "<li><a href=\"" + hrefBase + encodeURIComponent(x.t) + "\">" + esc(x.t) +
              (x.f ? " · " + esc(x.f) : "") + "</a></li>";
          }).join("") + "</ul>"
        : '<p class="tl-empty">None from ' + year + " on this shelf.</p>";
    }
    mediaList("tlMovies", state.movies, "/movies.html?q=");
    mediaList("tlTv", state.tv, "/tv.html?q=");
    mediaList("tlMusic", state.music, "/music.html?q=");

    var challenge = $("tlChallenge");
    if (challenge && window.npChallenge) {
      var pool = picks.concat(shelfGames.map(function (g) {
        return {
          rank: 0,
          title: g.d || g.t,
          console: state.shelf.systems[g.s] ? state.shelf.systems[g.s].n : "",
          cover: g.i ? "/" + String(g.i).replace(/^\//, "") : "",
          slug: g.k,
          href: "/game/" + g.k + ".html"
        };
      }));
      challenge.onclick = function () {
        window.npChallenge.open({
          kind: "year",
          title: "Top 3 Games of " + year,
          shareText: "The Nostalgia Pro's Top 3 Games of " + year + " — thenostalgiapro.com/timeline.html",
          picks: picks,
          pool: pool,
          count: Math.min(3, Math.max(picks.length, 1))
        });
      };
    }
    drawPills();
  }

  function setYear(year) {
    year = Math.max(1985, Math.min(2026, +year || 1998));
    state.year = year;
    var url = new URL(location.href);
    url.searchParams.set("year", String(year));
    history.replaceState(null, "", url.pathname + "?" + url.searchParams.toString());
    drawYear();
  }

  document.addEventListener("click", function (e) {
    var d = e.target.closest("[data-decade]");
    if (d) {
      var map = { "1980s": 1985, "1990s": 1990, "2000s": 2000, "2010s": 2010, "2020s": 2020 };
      setYear(map[d.getAttribute("data-decade")] || 1998);
      return;
    }
    var y = e.target.closest("[data-year]");
    if (y) setYear(y.getAttribute("data-year"));
  });

  var start = 1998;
  try {
    var q = new URLSearchParams(location.search).get("year");
    if (q) start = +q;
  } catch (e) {}
  state.year = start >= 1985 && start <= 2026 ? start : 1998;

  Promise.all([
    fetch("/data/timeline-top3.json").then(function (r) { return r.json(); }),
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/movies.html").then(function (r) { return r.text(); }),
    fetch("/tv.html").then(function (r) { return r.text(); }),
    fetch("/music.html").then(function (r) { return r.text(); })
  ]).then(function (pack) {
    state.data = pack[0];
    state.shelf = pack[1];
    state.movies = parseItems(pack[2]);
    state.tv = parseItems(pack[3]);
    state.music = parseItems(pack[4]);
    drawYear();
  }).catch(function () {
    var top = $("tlTop3");
    if (top) top.innerHTML = '<p class="tl-empty">Timeline data could not be loaded.</p>';
  });
})();
