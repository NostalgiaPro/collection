/* Homepage Happening Now strip. Arizona calendar day. Offline-safe copy only. */
(function () {
  "use strict";

  function azDay() {
    if (window.NPLive && NPLive.azStamp) return NPLive.azStamp();
    var d = new Date(Date.now() - 7 * 3600e3);
    return d.toISOString().slice(0, 10);
  }
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function text(v, fallback) {
    var s = String(v == null ? "" : v).trim();
    return s || fallback;
  }
  function debateHref(debate) {
    if (!debate) return "/overrated.html";
    if (debate.type === "review" && debate.id) return "/reviews.html";
    if (debate.type === "overrated") return "/overrated.html";
    if (debate.type === "ranking") return "/rankings.html";
    if (debate.type === "game" && debate.id) return "/game/" + encodeURIComponent(debate.id) + ".html";
    return "/overrated.html";
  }
  function paint(pulse) {
    var host = document.getElementById("npPulse");
    if (!host) return;
    pulse = pulse || {};
    var mystery = pulse.mystery || {};
    var plays = num(mystery.plays);
    var wins = num(mystery.wins);
    var rate = mystery.solveRate;
    var rateText = plays
      ? (isFinite(Number(rate)) ? Number(rate) : Math.round(wins * 1000 / plays) / 10) + "% solve rate · " + plays + " plays"
      : "Today's Mystery Cart is waiting for the first solve.";
    var arcade = pulse.arcadeTop;
    var arcadeText = arcade && arcade.tag
      ? text(arcade.tag, "Player") + " · " + num(arcade.score) + (arcade.game ? " · " + arcade.game : "")
      : "No arcade high score posted yet today.";
    var trivia = pulse.triviaTop;
    var triviaText = trivia && trivia.tag
      ? text(trivia.tag, "Player") + " · " + num(trivia.score) + " / " + (num(trivia.total) || 10)
      : "Today's trivia board is open.";
    var debate = pulse.hotDebate;
    var debateText = debate && debate.id
      ? text(debate.id, "Community debate") + " · " + num(debate.total) + " votes"
      : "No heated debate yet. Cast the first vote.";
    host.innerHTML =
      '<div class="np-pulse-head"><h2>Happening Now</h2><span>Live community pulse</span></div>' +
      '<div class="np-pulse-grid">' +
        '<a href="/mystery.html"><b>Mystery Cart</b><span>' + rateText + "</span><em>Today's puzzle</em></a>" +
        '<a href="/arcade.html"><b>Arcade #1</b><span>' + arcadeText + "</span><em>Today's high score</em></a>" +
        '<a href="/trivia.html"><b>Trivia #1</b><span>' + triviaText + "</span><em>Daily photo trivia</em></a>" +
        '<a href="' + debateHref(debate) + '"><b>Hottest debate</b><span>' + debateText + "</span><em>Community votes</em></a>" +
      "</div>";
  }
  function boot() {
    var host = document.getElementById("npPulse");
    if (!host) return;
    paint(null);
    function go(L) {
      if (!L || !L.pulseGet) return;
      L.pulseGet(azDay()).then(function (res) {
        if (res && res.ok) paint(res);
      });
    }
    if (window.NPLive) go(window.NPLive);
    else {
      var s = document.createElement("script");
      s.src = "/js/live-api.js?v=262";
      s.onload = function () { go(window.NPLive); };
      document.head.appendChild(s);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
