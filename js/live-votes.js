/* Live Agree / Disagree votes for review pages and the reviews hub. */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function loadApi(cb) {
    if (window.NPLive) return cb();
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=261";
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }
  function reviewSlug() {
    var m = /\/reviews\/(no-[a-z0-9-]+)\.html$/i.exec(location.pathname);
    return m ? m[1] : "";
  }
  function barsHTML(counts, total) {
    var agree = (counts && counts.agree) || 0;
    var disagree = (counts && counts.disagree) || 0;
    var aPct = total ? Math.round(agree * 1000 / total) / 10 : 0;
    var dPct = total ? Math.round(disagree * 1000 / total) / 10 : 0;
    return (
      '<div class="np-vote-bars">' +
        '<div class="np-vote-row"><b>Agree with RC</b><span>' + aPct + "% · " + agree + "</span>" +
          '<i class="np-vote-track"><i class="np-vote-fill" style="width:' + aPct + '%"></i></i></div>' +
        '<div class="np-vote-row"><b>Disagree</b><span>' + dPct + "% · " + disagree + "</span>" +
          '<i class="np-vote-track"><i class="np-vote-fill alt" style="width:' + dPct + '%"></i></i></div>' +
      "</div>"
    );
  }

  function mountReview(L) {
    var slug = reviewSlug();
    if (!slug) return;
    var host = document.querySelector(".review-hero") || document.querySelector(".wrap");
    if (!host) return;
    var box = document.getElementById("npReviewVote");
    if (!box) {
      box = document.createElement("section");
      box.id = "npReviewVote";
      box.className = "np-vote";
      box.setAttribute("aria-label", "Agree with RC's score");
      if (host.classList.contains("review-hero") && host.parentNode) host.parentNode.insertBefore(box, host.nextSibling);
      else host.appendChild(box);
    }
    var picked = L ? L.votedChoice("review", slug) : "";
    function paint(counts, total, note) {
      box.innerHTML =
        '<p class="np-vote-kicker">Community vote</p>' +
        "<h2>Agree with RC's score?</h2>" +
        '<div class="np-vote-actions">' +
          '<button type="button" data-choice="agree" aria-pressed="' + (picked === "agree") + '"' + (picked ? " disabled" : "") + ">Agree with RC</button>" +
          '<button type="button" data-choice="disagree" aria-pressed="' + (picked === "disagree") + '"' + (picked ? " disabled" : "") + ">Disagree</button>" +
        "</div>" +
        barsHTML(counts || {}, total || 0) +
        '<p class="np-vote-note" role="status">' + esc(note || (total ? total + " votes" : "Be the first to vote.")) + "</p>";
    }
    paint({}, 0, L ? "Loading live votes…" : "Votes stay local until the live board is reachable.");
    if (!L) return;
    L.votesGet("review", slug).then(function (res) {
      if (res && res.ok) paint(res.counts, res.total, picked ? "Your vote is in. Live totals update for everyone." : "");
      else paint({}, 0, "Live votes are offline. You can still read the review.");
    });
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-choice]");
      if (!btn || picked) return;
      var choice = btn.getAttribute("data-choice");
      L.votesPost({ type: "review", id: slug, choice: choice }).then(function (res) {
        if (res && res.ok) {
          picked = choice;
          L.markVoted("review", slug, choice);
          paint(res.counts, res.total, "Vote counted. Thanks for weighing in.");
        } else {
          paint({}, 0, "Could not send that vote. Try again when the live board is reachable.");
        }
      });
    });
  }

  function mountHub(L) {
    var grid = document.getElementById("reviewGrid");
    if (!grid || !L) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".np-card"));
    var ids = cards.map(function (card) {
      var a = card.querySelector('a[href*="/reviews/"]');
      var href = a ? a.getAttribute("href") || "" : "";
      var m = /\/reviews\/(no-[a-z0-9-]+)\.html/i.exec(href);
      return m ? m[1] : "";
    }).filter(Boolean);
    L.votesBatchAll("review", ids).then(function (res) {
      var results = (res && res.results) || {};
      cards.forEach(function (card) {
        var a = card.querySelector('a[href*="/reviews/"]');
        var href = a ? a.getAttribute("href") || "" : "";
        var m = /\/reviews\/(no-[a-z0-9-]+)\.html/i.exec(href);
        if (!m) return;
        var row = results[m[1]] || { counts: {}, total: 0 };
        var body = card.querySelector(".np-card-body");
        if (!body || body.querySelector(".np-vote-note")) return;
        var disagree = (row.counts && row.counts.disagree) || 0;
        var note = document.createElement("p");
        note.className = "np-vote-note";
        note.textContent = row.total
          ? Math.round(disagree * 1000 / row.total) / 10 + "% disagree with RC · " + row.total + " votes"
          : "No community votes yet";
        body.appendChild(note);
      });
    });
  }

  function boot() {
    loadApi(function () {
      var L = window.NPLive;
      mountReview(L);
      mountHub(L);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
