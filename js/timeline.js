/* Interactive 1985-2026 timeline. Defaults to 1998 so RC's #1 is Metal Gear Solid.
   Flagship Top 3 rows keep RC's verified #1 → #3 order. */
(function () {
  "use strict";

  var YEARS = [];
  for (var y = 1985; y <= 2026; y++) YEARS.push(y);
  var state = {
    year: 1998,
    decade: "all",
    data: null,
    flagship: null,
    shelf: null,
    movies: [],
    tv: [],
    music: [],
    votes: {}
  };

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
  function yearMap() {
    if (state.flagship && state.flagship.years) {
      var map = {};
      state.flagship.years.forEach(function (row) {
        map[String(row.year)] = (row.picks || []).slice().sort(function (a, b) { return a.rank - b.rank; });
      });
      return map;
    }
    return (state.data && state.data.years) || {};
  }
  function picksFor(year) {
    return yearMap()[String(year)] || [];
  }
  function loadLive(cb) {
    if (window.NPLive) return cb(window.NPLive);
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=261";
    s.onload = function () { cb(window.NPLive || null); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }

  function visibleYears() {
    if (state.decade === "all") return YEARS.slice();
    return YEARS.filter(function (yr) { return decadeOf(yr) === state.decade; });
  }

  function drawFlagPills() {
    var decades = $("tlFlagDecades");
    var years = $("tlFlagYears");
    if (decades) {
      decades.innerHTML = ["all", "1980s", "1990s", "2000s", "2010s", "2020s"].map(function (d) {
        var label = d === "all" ? "All" : d;
        return '<button type="button" data-flag-decade="' + d + '" aria-pressed="' + (d === state.decade) + '">' + label + "</button>";
      }).join("");
    }
    if (years) {
      years.innerHTML = visibleYears().map(function (yr) {
        return '<button type="button" data-flag-year="' + yr + '" aria-pressed="' + (yr === state.year) + '">' + yr + "</button>";
      }).join("");
    }
    var scrub = $("tlScrub");
    if (scrub) scrub.value = String(state.year);
    var scrubLabel = $("tlScrubLabel");
    if (scrubLabel) scrubLabel.textContent = "Jump to " + state.year;
  }

  function voteNote(year) {
    var row = state.votes["year-" + year];
    if (!row) return "Live vote loading…";
    if (!row.total) return "No votes yet";
    var agree = (row.counts && row.counts.agree) || 0;
    return Math.round(agree * 1000 / row.total) / 10 + "% agree with RC's #1 · " + row.total + " votes";
  }

  function drawFlagship() {
    var host = $("tlFlagRows");
    if (!host) return;
    host.innerHTML = visibleYears().map(function (year) {
      var picks = picksFor(year);
      var L = window.NPLive;
      var picked = L ? L.votedChoice("timeline", "year-" + year) : "";
      return '<article class="tl-year-row" id="tl-year-' + year + '">' +
        "<h3>" + year + "</h3>" +
        "<div>" +
          '<div class="tl-year-picks">' + picks.map(function (p) {
            var img = cover(p)
              ? '<img src="' + esc(cover(p)) + '" alt="' + esc(p.title) + '" width="240" height="320" loading="lazy" decoding="async">'
              : '<div class="tl-ph">Photo coming</div>';
            return '<a href="' + esc(p.href || "#") + '">' + img +
              "<b>#" + p.rank + " " + esc(p.title) + "</b><span>" + esc(p.console || "") + "</span></a>";
          }).join("") + "</div>" +
          '<div class="tl-year-tools">' +
            '<button type="button" data-agree-year="' + year + '" aria-pressed="' + (picked === "agree") + '"' + (picked ? " disabled" : "") + ">Agree with RC's #1?</button>" +
            '<button type="button" data-disagree-year="' + year + '" aria-pressed="' + (picked === "disagree") + '"' + (picked ? " disabled" : "") + ">Disagree</button>" +
            '<button type="button" data-save-year="' + year + '">Save Year Card (PNG)</button>' +
          "</div>" +
          '<p class="tl-year-vote" data-vote-year="' + year + '">' + esc(voteNote(year)) + "</p>" +
        "</div></article>";
    }).join("") || '<p class="tl-empty">No ranked years in this decade.</p>';
  }

  function loadVotes() {
    loadLive(function (L) {
      if (!L) {
        YEARS.forEach(function (year) { state.votes["year-" + year] = { counts: {}, total: 0, offline: true }; });
        drawFlagship();
        return;
      }
      var ids = YEARS.map(function (year) { return "year-" + year; });
      L.votesBatchAll("timeline", ids).then(function (res) {
        var results = (res && res.results) || {};
        ids.forEach(function (id) { state.votes[id] = results[id] || { counts: {}, total: 0 }; });
        drawFlagship();
      });
    });
  }

  function saveYearCard(year) {
    var picks = picksFor(year);
    if (!window.npChallenge) return;
    window.npChallenge.open({
      kind: "year",
      title: "RC's Top 3 Games of " + year,
      shareText: "RC's Top 3 Games of " + year + " — thenostalgiapro.com/timeline.html",
      picks: picks,
      pool: picks,
      count: Math.min(3, Math.max(picks.length, 1))
    });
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
    var picks = picksFor(year);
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
    drawFlagPills();
    drawFlagship();
  }

  function setYear(year) {
    year = Math.max(1985, Math.min(2026, +year || 1998));
    state.year = year;
    if (state.decade !== "all") state.decade = decadeOf(year);
    var url = new URL(location.href);
    url.searchParams.set("year", String(year));
    history.replaceState(null, "", url.pathname + "?" + url.searchParams.toString());
    drawYear();
    var row = $("tl-year-" + year);
    if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
  }

  document.addEventListener("click", function (e) {
    var fd = e.target.closest("[data-flag-decade]");
    if (fd) {
      state.decade = fd.getAttribute("data-flag-decade") || "all";
      if (state.decade !== "all" && decadeOf(state.year) !== state.decade) {
        var map = { "1980s": 1985, "1990s": 1990, "2000s": 2000, "2010s": 2010, "2020s": 2020 };
        setYear(map[state.decade] || 1998);
      } else {
        drawYear();
      }
      return;
    }
    var fy = e.target.closest("[data-flag-year]");
    if (fy) { setYear(fy.getAttribute("data-flag-year")); return; }
    var agree = e.target.closest("[data-agree-year]");
    var disagree = e.target.closest("[data-disagree-year]");
    if (agree || disagree) {
      var year = +(agree || disagree).getAttribute(agree ? "data-agree-year" : "data-disagree-year");
      var choice = agree ? "agree" : "disagree";
      loadLive(function (L) {
        if (!L) return;
        var id = "year-" + year;
        if (L.votedChoice("timeline", id)) return;
        L.votesPost({ type: "timeline", id: id, choice: choice }).then(function (res) {
          if (res && res.ok) {
            L.markVoted("timeline", id, choice);
            state.votes[id] = { counts: res.counts, total: res.total };
            drawFlagship();
          }
        });
      });
      return;
    }
    var save = e.target.closest("[data-save-year]");
    if (save) { saveYearCard(+save.getAttribute("data-save-year")); return; }
    var d = e.target.closest("[data-decade]");
    if (d) {
      var dmap = { "1980s": 1985, "1990s": 1990, "2000s": 2000, "2010s": 2010, "2020s": 2020 };
      setYear(dmap[d.getAttribute("data-decade")] || 1998);
      return;
    }
    var y = e.target.closest("[data-year]");
    if (y) setYear(y.getAttribute("data-year"));
  });

  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "tlScrub") setYear(e.target.value);
  });

  var start = 1998;
  try {
    var q = new URLSearchParams(location.search).get("year");
    if (q) start = +q;
  } catch (e) {}
  state.year = start >= 1985 && start <= 2026 ? start : 1998;

  Promise.all([
    fetch("/data/top3_1985_2026.json").then(function (r) { return r.json(); }).catch(function () { return null; }),
    fetch("/data/timeline-top3.json").then(function (r) { return r.json(); }),
    fetch("/data/shelf-games.json").then(function (r) { return r.json(); }),
    fetch("/movies.html").then(function (r) { return r.text(); }),
    fetch("/tv.html").then(function (r) { return r.text(); }),
    fetch("/music.html").then(function (r) { return r.text(); })
  ]).then(function (pack) {
    state.flagship = pack[0];
    state.data = pack[1];
    state.shelf = pack[2];
    state.movies = parseItems(pack[3]);
    state.tv = parseItems(pack[4]);
    state.music = parseItems(pack[5]);
    drawYear();
    loadVotes();
  }).catch(function () {
    var top = $("tlTop3");
    if (top) top.innerHTML = '<p class="tl-empty">Timeline data could not be loaded.</p>';
  });
})();
