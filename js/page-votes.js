/* Live Agree / Disagree votes for Overrated takes and Rankings lists. */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function slugify(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "take";
  }
  function loadApi(cb) {
    if (window.NPLive) return cb(window.NPLive);
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=262";
    s.onload = function () { cb(window.NPLive); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  function barsHTML(counts, total, left, right) {
    counts = counts || {};
    var agree = counts.agree || 0;
    var disagree = counts.disagree || counts.wrong || 0;
    var aPct = total ? Math.round(agree * 1000 / total) / 10 : 0;
    var dPct = total ? Math.round(disagree * 1000 / total) / 10 : 0;
    return (
      '<div class="np-vote-bars">' +
        '<div class="np-vote-row"><b>' + esc(left) + "</b><span>" + aPct + "% · " + agree + "</span>" +
          '<i class="np-vote-track"><i class="np-vote-fill" style="width:' + aPct + '%"></i></i></div>' +
        '<div class="np-vote-row"><b>' + esc(right) + "</b><span>" + dPct + "% · " + disagree + "</span>" +
          '<i class="np-vote-track"><i class="np-vote-fill alt" style="width:' + dPct + '%"></i></i></div>' +
      "</div>"
    );
  }
  function mountVote(host, L, type, id, leftLabel, rightLabel, rightChoice) {
    if (!host || host.getAttribute("data-vote-ready") === "1") return;
    host.setAttribute("data-vote-ready", "1");
    var picked = L ? L.votedChoice(type, id) : "";
    function paint(counts, total, note) {
      host.innerHTML =
        '<div class="np-vote np-rank-vote">' +
          '<div class="np-vote-actions">' +
            '<button type="button" data-choice="agree" aria-pressed="' + (picked === "agree") + '"' + (picked ? " disabled" : "") + ">" + esc(leftLabel) + "</button>" +
            '<button type="button" data-choice="' + esc(rightChoice) + '" aria-pressed="' + (picked === rightChoice) + '"' + (picked ? " disabled" : "") + ">" + esc(rightLabel) + "</button>" +
          "</div>" +
          barsHTML(counts, total, leftLabel, rightLabel) +
          '<p class="np-vote-note" role="status">' + esc(note || (total ? total + " votes" : "Be the first to vote.")) + "</p>" +
        "</div>";
    }
    paint({}, 0, L ? "Loading live votes…" : "Votes stay local until the live board is reachable.");
    if (!L) return;
    L.votesGet(type, id).then(function (res) {
      if (res && res.ok) paint(res.counts, res.total, picked ? "Your vote is in." : "");
      else paint({}, 0, "Live votes are offline.");
    });
    host.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-choice]");
      if (!btn || picked) return;
      var choice = btn.getAttribute("data-choice");
      L.votesPost({ type: type, id: id, choice: choice }).then(function (res) {
        if (res && res.ok) {
          picked = choice;
          L.markVoted(type, id, choice);
          paint(res.counts, res.total, "Vote counted.");
        } else paint({}, 0, "Could not send that vote.");
      });
    });
  }

  function overratedId(el) {
    var link = el.querySelector('a[href*="/game/"]');
    if (link) {
      var m = /\/game\/([^/]+)\.html/i.exec(link.getAttribute("href") || "");
      if (m) return m[1];
    }
    var title = (el.querySelector("h2, h3, .nm") || {}).textContent || el.id || "take";
    return slugify(title);
  }

  function mountOverrated(L) {
    var wrap = document.querySelector(".wrap");
    if (!wrap) return;
    if (!document.getElementById("npHotTakes")) {
      var panel = document.createElement("section");
      panel.id = "npHotTakes";
      panel.className = "np-hot-takes";
      panel.innerHTML = '<p class="np-shelf-kicker">Live votes</p><h2>Most Controversial Takes</h2><p class="np-shelf-note">Loading the live board…</p>';
      var header = wrap.querySelector("header");
      if (header && header.nextSibling) wrap.insertBefore(panel, header.nextSibling);
      else wrap.insertBefore(panel, wrap.firstChild);
    }
    document.querySelectorAll(".entry, .oq, #top-5-list li.ent").forEach(function (el) {
      if (el.querySelector(".np-over-vote")) return;
      var id = overratedId(el);
      var box = document.createElement("div");
      box.className = "np-over-vote";
      (el.querySelector(".links") || el.querySelector("div") || el).appendChild(box);
      mountVote(box, L, "overrated", id, "Agree with RC", "RC Is Wrong", "disagree");
    });
    var panel = document.getElementById("npHotTakes");
    if (!L || !L.votesTop) {
      panel.innerHTML = '<p class="np-shelf-kicker">Live votes</p><h2>Most Controversial Takes</h2><p class="np-shelf-note">The live board is offline. Vote on any take below.</p>';
      return;
    }
    L.votesTop("overrated", 5).then(function (res) {
      var items = (res && res.ok && res.items) || [];
      if (!items.length) {
        panel.innerHTML = '<p class="np-shelf-kicker">Live votes</p><h2>Most Controversial Takes</h2><p class="np-shelf-note">No community votes yet. Be the first to agree or push back.</p>';
        return;
      }
      panel.innerHTML =
        '<p class="np-shelf-kicker">Live votes</p><h2>Most Controversial Takes</h2>' +
        '<ol class="np-hot-list">' + items.map(function (it) {
          var total = Number(it.total) || 0;
          return "<li><a href=\"#\">" + esc(it.id) + "</a> · " + total + " votes</li>";
        }).join("") + "</ol>";
    });
  }

  function mountRankings(L) {
    document.querySelectorAll("article.rk[id]").forEach(function (article) {
      var id = article.id;
      if (!id || /earlier/i.test(id)) return;
      var title = ((article.querySelector("h3") || {}).textContent || "").toLowerCase();
      var major = /top 10|top 5|tier list|greatest|ranked/.test(title) || /top-10|tiers|greatest/.test(id);
      if (!major) return;
      if (article.querySelector(".np-rank-vote-host")) return;
      var box = document.createElement("div");
      box.className = "np-rank-vote-host";
      var h3 = article.querySelector("h3");
      if (h3 && h3.nextSibling) article.insertBefore(box, h3.nextSibling);
      else article.appendChild(box);
      mountVote(box, L, "ranking", id, "Agree with RC", "Disagree", "disagree");
    });
  }

  function boot() {
    var path = location.pathname || "";
    loadApi(function (L) {
      if (/overrated\.html$/i.test(path)) mountOverrated(L);
      if (/rankings\.html$/i.test(path)) mountRankings(L);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
