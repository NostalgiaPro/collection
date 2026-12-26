/* Game-over global submit for cabinets that use the shared arcade shell. */
(function () {
  "use strict";

  function ensureApi(cb) {
    if (window.NPLive) return cb();
    var s = document.createElement("script");
    s.src = "/js/live-api.js?v=261";
    s.onload = function () { cb(); };
    s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }

  function style() {
    if (document.getElementById("npl-style")) return;
    var st = document.createElement("style");
    st.id = "npl-style";
    st.textContent = ".npl-over{margin:10px 0 0;padding:10px;border:1px solid #2c3040;border-radius:8px;background:#0b0c12;text-align:left}" +
      ".npl-over p{margin:0 0 8px;font-size:13px;color:#eceae2}" +
      ".npl-over input{width:100%;min-height:40px;margin:0 0 8px;padding:0 10px;border-radius:6px;border:1px solid #2c3040;background:#101219;color:#eceae2}" +
      ".npl-over button{width:100%;min-height:40px;border-radius:6px;border:0;background:#ff4b3e;color:#12070a;font-family:Righteous,sans-serif;cursor:pointer}";
    document.head.appendChild(st);
  }

  function over(info) {
    if (!info || !info.slug) return;
    style();
    ensureApi(function () {
      var L = window.NPLive;
      var card = document.querySelector("#np-ov-over .np-card");
      if (!card) return;
      var box = document.getElementById("npl-over");
      if (!box) {
        box = document.createElement("section");
        box.id = "npl-over";
        box.className = "npl-over";
        box.setAttribute("aria-label", "Global leaderboard submit");
      }
      var anchor = card.querySelector(".np-actions");
      if (anchor && anchor.parentNode === card) card.insertBefore(box, anchor);
      else if (!box.parentNode) card.appendChild(box);

      var raw = Number(info.score);
      var best = raw;
      try {
        var saved = localStorage.getItem("npArcade." + info.slug + ".best");
        if (saved != null && saved !== "" && isFinite(Number(saved))) best = Number(saved);
      } catch (e) {}
      var tag = L ? L.getTag() : "";
      box.innerHTML =
        "<p>Post this run or your personal best to the global Top 10.</p>" +
        '<input id="npl-tag" maxlength="12" spellcheck="false" placeholder="Arcade tag" value="' +
          String(tag).replace(/"/g, "") + '">' +
        '<button type="button" id="npl-post">Submit score</button>' +
        '<p id="npl-msg" role="status"></p>';
      var btn = document.getElementById("npl-post");
      if (!btn) return;
      btn.onclick = function () {
        var msg = document.getElementById("npl-msg");
        if (!L) {
          if (msg) msg.textContent = "Global board is offline. Local scores still save.";
          return;
        }
        var nextTag = L.setTag((document.getElementById("npl-tag") || {}).value || "");
        if (!nextTag) {
          if (msg) msg.textContent = "Enter a 2–12 character arcade tag.";
          return;
        }
        var use = isFinite(raw) ? raw : best;
        if (L.isLower(info.slug)) use = Math.min(best, isFinite(raw) ? raw : best);
        else use = Math.max(best, isFinite(raw) ? raw : best);
        var boardScore = L.encodeScore(info.slug, use);
        if (boardScore == null) {
          if (msg) msg.textContent = "That score cannot be posted.";
          return;
        }
        var day = L.azStamp();
        if (msg) msg.textContent = "Posting…";
        Promise.all([
          L.submitScore({ game: info.slug, player_tag: nextTag, score: boardScore, mode: "alltime" }),
          L.submitScore({ game: info.slug, player_tag: nextTag, score: boardScore, mode: "daily", day: day })
        ]).then(function (pack) {
          var all = pack[0] || {};
          var daily = pack[1] || {};
          if (all.ok) L.markScorePosted(info.slug, "alltime", null, boardScore);
          if (daily.ok) L.markScorePosted(info.slug, "daily", day, boardScore);
          if (msg) {
            if (all.ok || daily.ok) {
              msg.textContent = "Posted" + (all.ok ? " · all-time rank #" + all.rank : "") +
                (daily.ok ? " · daily rank #" + daily.rank : "") + ".";
            } else {
              msg.textContent = (all.error && all.error !== "offline") ? all.error
                : "Could not reach the global board. Local scores still save.";
            }
          }
        });
      };
    });
  }

  window.NPLiveSubmit = { over: over };
})();
