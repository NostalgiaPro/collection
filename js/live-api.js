/* Shared live client for thenostalgiapro.com.
   Talks only to https://api.thenostalgiapro.com. Local storage keeps the
   arcade tag, vote guards, and mystery post guards. Offline or API errors
   resolve to { ok:false } so pages keep working from local data. */
(function (root) {
  "use strict";

  var BASE = "https://api.thenostalgiapro.com";
  var CLIENT_KEY = "np_client_id";
  var TAG_KEY = "npPlayerTag";
  var VOTE_KEY = "npVote.";
  var MYSTERY_KEY = "npMysteryPosted.";
  var SCORE_KEY = "npScorePosted.";
  var TAG_RE = /^[A-Z0-9_-]{2,12}$/;
  var LOWER = {
    "shelf-links": true,
    "pawn-shop-pool": true,
    "mini-golf-classic": true
  };
  var LOWER_BASE = 1000000;
  var TIMEOUT = 8000;

  function rd(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function wr(k, v) {
    try { localStorage.setItem(k, String(v)); } catch (e) { /* private mode */ }
  }
  function azStamp(ms) {
    var d = new Date((ms == null ? Date.now() : ms) - 7 * 3600e3);
    return d.toISOString().slice(0, 10);
  }
  function cleanTag(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 12);
  }
  function validTag(raw) {
    return TAG_RE.test(cleanTag(raw));
  }
  function getTag() {
    var t = cleanTag(rd(TAG_KEY) || "");
    return TAG_RE.test(t) ? t : "";
  }
  function setTag(raw) {
    var t = cleanTag(raw);
    if (!TAG_RE.test(t)) return "";
    wr(TAG_KEY, t);
    return t;
  }
  function voteId(type, id) {
    return VOTE_KEY + type + "." + id;
  }
  function votedChoice(type, id) {
    return rd(voteId(type, id)) || "";
  }
  function markVoted(type, id, choice) {
    wr(voteId(type, id), choice);
  }
  function mysteryPosted(day) {
    return rd(MYSTERY_KEY + day) === "1";
  }
  function markMysteryPosted(day) {
    wr(MYSTERY_KEY + day, "1");
  }
  function scorePosted(slug, mode, day) {
    var v = rd(SCORE_KEY + slug + "." + mode + "." + (day || "all"));
    if (v == null || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function markScorePosted(slug, mode, day, boardScore) {
    wr(SCORE_KEY + slug + "." + mode + "." + (day || "all"), boardScore);
  }
  function isLower(slug) {
    return !!LOWER[slug];
  }
  function encodeScore(slug, raw) {
    var n = Math.round(Number(raw));
    if (!isFinite(n)) return null;
    if (isLower(slug)) n = LOWER_BASE - n;
    if (n < 0) n = 0;
    if (n > 1e12) n = 1e12;
    return n;
  }
  function decodeScore(slug, board) {
    var n = Math.round(Number(board));
    if (!isFinite(n)) return null;
    return isLower(slug) ? LOWER_BASE - n : n;
  }
  function hash32(s) {
    var h = 5381;
    String(s || "").split("").forEach(function (ch) {
      h = ((h << 5) + h) + ch.charCodeAt(0);
      h |= 0;
    });
    return (h >>> 0).toString(16);
  }
  function topicId(raw) {
    var id = String(raw || "");
    if (/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(id)) return id;
    return "h" + hash32(id);
  }
  function choiceKey(raw) {
    var c = String(raw || "").trim().toLowerCase();
    if (/^[a-z0-9][a-z0-9_-]{0,63}$/.test(c)) return c;
    return "g" + hash32(c);
  }
  function sortedPair(a, b) {
    return topicId([String(a || ""), String(b || "")].sort().join("__"));
  }
  function sortedJoin(list) {
    return topicId((list || []).map(String).filter(Boolean).sort().join("__"));
  }
  function countFor(counts, raw) {
    counts = counts || {};
    var key = choiceKey(raw);
    if (counts[key] != null) return counts[key];
    if (counts[raw] != null) return counts[raw];
    return 0;
  }

  function request(path, opts) {
    opts = opts || {};
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () {
      try { if (ctrl) ctrl.abort(); } catch (e) {}
    }, TIMEOUT);
    var init = {
      method: opts.method || "GET",
      headers: opts.body ? { "Content-Type": "application/json" } : {},
      cache: "no-store"
    };
    if (opts.body) init.body = JSON.stringify(opts.body);
    if (ctrl) init.signal = ctrl.signal;
    return fetch(BASE + path, init).then(function (res) {
      return res.json().catch(function () { return { ok: false, error: "Bad response" }; }).then(function (data) {
        if (!res.ok && data && data.ok !== false) data = { ok: false, error: "Request failed" };
        return data || { ok: false };
      });
    }).catch(function () {
      return { ok: false, error: "offline" };
    }).then(function (data) {
      clearTimeout(timer);
      return data;
    });
  }

  function health() {
    return request("/health");
  }
  function leaderboard(game, mode, day, limit) {
    var q = "/api/leaderboard?game=" + encodeURIComponent(game) +
      "&mode=" + encodeURIComponent(mode || "alltime") +
      "&limit=" + encodeURIComponent(limit || 10);
    if ((mode || "alltime") === "daily") q += "&day=" + encodeURIComponent(day || azStamp());
    return request(q);
  }
  function submitScore(payload) {
    return request("/api/leaderboard", { method: "POST", body: payload });
  }
  function mysteryGet(day) {
    return request("/api/mystery?day=" + encodeURIComponent(day || azStamp()));
  }
  function mysteryPost(payload) {
    return request("/api/mystery", { method: "POST", body: payload });
  }
  function votesGet(type, id) {
    return request("/api/votes?type=" + encodeURIComponent(type) + "&id=" + encodeURIComponent(id));
  }
  function votesPost(payload) {
    return request("/api/votes", { method: "POST", body: payload });
  }
  function votesBatch(type, ids) {
    var list = (ids || []).slice(0, 50);
    if (!list.length) return Promise.resolve({ ok: true, type: type, results: {} });
    return request("/api/votes/batch?type=" + encodeURIComponent(type) + "&ids=" + encodeURIComponent(list.join(",")));
  }
  function votesTop(type, limit) {
    return request("/api/votes/top?type=" + encodeURIComponent(type || "overrated") +
      "&limit=" + encodeURIComponent(limit || 10));
  }
  function triviaLeaderboard(mode, day, limit) {
    var q = "/api/trivia/leaderboard?mode=" + encodeURIComponent(mode || "daily") +
      "&limit=" + encodeURIComponent(limit || 10);
    if ((mode || "daily") === "daily") q += "&day=" + encodeURIComponent(day || azStamp());
    return request(q);
  }
  function triviaSubmit(payload) {
    return request("/api/trivia/leaderboard", { method: "POST", body: payload });
  }
  function shelfGet(slugs) {
    var list = (slugs || []).slice(0, 50);
    if (!list.length) return Promise.resolve({ ok: true, results: {} });
    return request("/api/shelf?slugs=" + encodeURIComponent(list.join(",")));
  }
  function shelfGetAll(slugs) {
    var chunks = [];
    var copy = (slugs || []).slice();
    while (copy.length) chunks.push(copy.splice(0, 50));
    return chunks.reduce(function (prev, chunk) {
      return prev.then(function (acc) {
        return shelfGet(chunk).then(function (res) {
          if (res && res.ok && res.results) {
            Object.keys(res.results).forEach(function (k) { acc.results[k] = res.results[k]; });
          } else acc.ok = false;
          return acc;
        });
      });
    }, Promise.resolve({ ok: true, results: {} }));
  }
  function shelfPost(payload) {
    return request("/api/shelf", { method: "POST", body: payload });
  }
  function pulseGet(day) {
    return request("/api/pulse?day=" + encodeURIComponent(day || azStamp()));
  }
  function votesBatchAll(type, ids) {
    var chunks = [];
    var copy = (ids || []).slice();
    while (copy.length) chunks.push(copy.splice(0, 50));
    return chunks.reduce(function (prev, chunk) {
      return prev.then(function (acc) {
        return votesBatch(type, chunk).then(function (res) {
          if (res && res.ok && res.results) {
            Object.keys(res.results).forEach(function (k) { acc.results[k] = res.results[k]; });
          } else acc.ok = false;
          return acc;
        });
      });
    }, Promise.resolve({ ok: true, type: type, results: {} }));
  }

  function pct(part, total) {
    if (!total) return 0;
    return Math.round((Number(part) || 0) * 1000 / total) / 10;
  }
  function makeClientId() {
    var raw = "";
    try {
      if (root.crypto && crypto.randomUUID) raw = crypto.randomUUID();
    } catch (e) {}
    if (!raw) {
      raw = "np" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    }
    return String(raw).replace(/[^A-Za-z0-9._:-]/g, "").slice(0, 80);
  }
  function getClientId() {
    var id = "";
    try { id = String(localStorage.getItem(CLIENT_KEY) || ""); } catch (e) { id = ""; }
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{7,79}$/.test(id)) {
      id = makeClientId();
      wr(CLIENT_KEY, id);
    }
    try {
      if (root.NPPassport && NPPassport.rememberClientId) NPPassport.rememberClientId(id);
    } catch (e) {}
    return id;
  }
  function reviewsRatingsGet() {
    return request("/api/reviews/ratings");
  }
  function reviewsRatingsPost(payload) {
    payload = payload || {};
    return request("/api/reviews/ratings", {
      method: "POST",
      body: {
        reviewId: String(payload.reviewId || ""),
        score: Number(payload.score),
        clientId: payload.clientId || getClientId()
      }
    });
  }
  function showdownVotesGet() {
    return request("/api/showdown/votes");
  }
  function showdownVotesPost(payload) {
    payload = payload || {};
    return request("/api/showdown/votes", {
      method: "POST",
      body: {
        matchupId: String(payload.matchupId || ""),
        side: payload.side === "b" ? "b" : "a",
        clientId: payload.clientId || getClientId()
      }
    });
  }
  function championshipGet() {
    return request("/api/arcade/championship");
  }

  root.NPLive = {
    BASE: BASE,
    azStamp: azStamp,
    cleanTag: cleanTag,
    validTag: validTag,
    getTag: getTag,
    setTag: setTag,
    votedChoice: votedChoice,
    markVoted: markVoted,
    mysteryPosted: mysteryPosted,
    markMysteryPosted: markMysteryPosted,
    scorePosted: scorePosted,
    markScorePosted: markScorePosted,
    isLower: isLower,
    encodeScore: encodeScore,
    decodeScore: decodeScore,
    topicId: topicId,
    choiceKey: choiceKey,
    countFor: countFor,
    sortedPair: sortedPair,
    sortedJoin: sortedJoin,
    pct: pct,
    getClientId: getClientId,
    reviewsRatingsGet: reviewsRatingsGet,
    reviewsRatingsPost: reviewsRatingsPost,
    showdownVotesGet: showdownVotesGet,
    showdownVotesPost: showdownVotesPost,
    championshipGet: championshipGet,
    health: health,
    leaderboard: leaderboard,
    submitScore: submitScore,
    mysteryGet: mysteryGet,
    mysteryPost: mysteryPost,
    votesGet: votesGet,
    votesPost: votesPost,
    votesBatch: votesBatch,
    votesBatchAll: votesBatchAll,
    votesTop: votesTop,
    triviaLeaderboard: triviaLeaderboard,
    triviaSubmit: triviaSubmit,
    shelfGet: shelfGet,
    shelfGetAll: shelfGetAll,
    shelfPost: shelfPost,
    pulseGet: pulseGet
  };
})(window);
