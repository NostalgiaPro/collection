/* Branded 1200x675 Challenge My List cards for Best pages, console hubs, and the timeline. */
(function () {
  "use strict";

  var W = 1200, H = 675;
  var modal, canvas, ctx, state = null, tab = "share";

  function esc(s) {
    return String(s == null ? "" : s);
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function wrapText(text, x, y, max, lineH, maxLines) {
    var words = String(text || "").split(/\s+/);
    var line = "";
    var lines = [];
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > max && line) {
        lines.push(line);
        line = w;
      } else line = test;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 2).forEach(function (ln, i) {
      ctx.fillText(ln, x, y + i * lineH);
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFrame(title) {
    ctx.fillStyle = "#0c0e14";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#151821";
    roundRect(24, 24, W - 48, H - 48, 18);
    ctx.fill();
    ctx.strokeStyle = "#ff4b3e";
    ctx.lineWidth = 3;
    roundRect(24, 24, W - 48, H - 48, 18);
    ctx.stroke();
    ctx.fillStyle = "#ff4b3e";
    ctx.font = "700 18px 'Titillium Web', sans-serif";
    ctx.fillText("THE NOSTALGIA PRO", 56, 68);
    ctx.fillStyle = "#eceae2";
    ctx.font = "400 36px Righteous, sans-serif";
    ctx.fillText(title, 56, 112);
    ctx.fillStyle = "#8e93a2";
    ctx.font = "600 18px 'Titillium Web', sans-serif";
    ctx.fillText("thenostalgiapro.com", 56, H - 48);
  }

  function drawCover(img, x, y, w, h) {
    ctx.fillStyle = "#0a0c11";
    ctx.fillRect(x, y, w, h);
    if (!img) return;
    var ir = img.width / img.height, r = w / h;
    var dw = w, dh = h, dx = x, dy = y;
    if (ir > r) {
      dh = h; dw = h * ir; dx = x - (dw - w) / 2;
    } else {
      dw = w; dh = w / ir; dy = y - (dh - h) / 2;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function renderShare() {
    var picks = (state.picks || []).slice(0, state.count || 5);
    drawFrame(state.title || "RC's List");
    var n = picks.length || 1;
    var gap = 18;
    var left = 56;
    var top = 140;
    var avail = W - 112;
    var cw = Math.min(180, (avail - gap * (n - 1)) / n);
    var ch = cw * 4 / 3;
    return Promise.all(picks.map(function (p) { return loadImage(p.cover); })).then(function (imgs) {
      picks.forEach(function (p, i) {
        var x = left + i * (cw + gap);
        drawCover(imgs[i], x, top, cw, ch);
        ctx.fillStyle = "#ffd23f";
        ctx.font = "400 22px Righteous, sans-serif";
        ctx.fillText("#" + (p.rank || i + 1), x, top + ch + 28);
        ctx.fillStyle = "#eceae2";
        ctx.font = "600 16px 'Titillium Web', sans-serif";
        wrapText(p.title, x, top + ch + 52, cw, 20, 2);
      });
    });
  }

  function renderChallenge() {
    var leftPicks = (state.picks || []).slice(0, state.count || 5);
    var mine = (state.mine || []).slice(0, state.count || 5);
    drawFrame("RC's List vs. Mine");
    ctx.fillStyle = "#8e93a2";
    ctx.font = "600 16px 'Titillium Web', sans-serif";
    ctx.fillText("RC", 56, 148);
    ctx.fillText("Mine", 640, 148);
    var jobs = leftPicks.map(function (p) { return loadImage(p.cover); })
      .concat(mine.map(function (p) { return loadImage(p.cover); }));
    return Promise.all(jobs).then(function (imgs) {
      function col(list, images, x0) {
        list.forEach(function (p, i) {
          var y = 164 + i * 88;
          drawCover(images[i], x0, y, 60, 80);
          ctx.fillStyle = "#ffd23f";
          ctx.font = "400 20px Righteous, sans-serif";
          ctx.fillText("#" + (i + 1), x0 + 72, y + 28);
          ctx.fillStyle = "#eceae2";
          ctx.font = "600 18px 'Titillium Web', sans-serif";
          wrapText(p.title, x0 + 112, y + 36, 400, 22, 2);
        });
      }
      col(leftPicks, imgs.slice(0, leftPicks.length), 56);
      col(mine, imgs.slice(leftPicks.length), 640);
    });
  }

  function paint() {
    if (!ctx || !state) return Promise.resolve();
    return (tab === "share" ? renderShare() : renderChallenge()).then(function () {
      canvas.setAttribute("data-ready", "1");
    });
  }

  function download() {
    var a = document.createElement("a");
    a.download = (state && state.kind === "year" ? "nostalgia-pro-year.png" : "nostalgia-pro-list.png");
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  function shareX() {
    var text = (state && state.shareText) || "thenostalgiapro.com";
    var url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
    window.open(url, "_blank", "noopener");
  }

  function ensure() {
    if (modal) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/css/challenge-card.css";
    document.head.appendChild(link);
    modal = document.createElement("div");
    modal.className = "np-cc-back";
    modal.innerHTML =
      '<div class="np-cc" role="dialog" aria-modal="true" aria-labelledby="npCcTitle">' +
        '<button type="button" class="np-cc-close" aria-label="Close">Close</button>' +
        '<h2 id="npCcTitle">Share / Challenge My List</h2>' +
        '<div class="np-cc-tabs">' +
          '<button type="button" data-tab="share" aria-pressed="true">Share RC\'s List</button>' +
          '<button type="button" data-tab="challenge" aria-pressed="false">Challenge My List</button>' +
        "</div>" +
        '<div class="np-cc-challenge" hidden></div>' +
        '<canvas width="1200" height="675" aria-label="Branded ranking card"></canvas>' +
        '<div class="np-cc-actions">' +
          '<button type="button" class="hot" data-act="download">Download PNG</button>' +
          '<button type="button" data-act="share">Share on X</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);
    canvas = modal.querySelector("canvas");
    ctx = canvas.getContext("2d");
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.classList.contains("np-cc-close")) close();
      var t = e.target.closest("[data-tab]");
      if (t) {
        tab = t.getAttribute("data-tab");
        modal.querySelectorAll("[data-tab]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === t ? "true" : "false");
        });
        modal.querySelector(".np-cc-challenge").hidden = tab !== "challenge";
        paint();
      }
      var act = e.target.closest("[data-act]");
      if (act && act.getAttribute("data-act") === "download") download();
      if (act && act.getAttribute("data-act") === "share") shareX();
      var pick = e.target.closest("[data-pick]");
      if (pick) toggleMine(pick.getAttribute("data-pick"));
      var mv = e.target.closest("[data-move]");
      if (mv) moveMine(+mv.getAttribute("data-i"), +mv.getAttribute("data-move"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  function toggleMine(slug) {
    var pool = state.pool || [];
    var item = pool.filter(function (p) { return (p.slug || p.title) === slug; })[0];
    if (!item) return;
    state.mine = state.mine || [];
    var i = state.mine.findIndex(function (p) { return (p.slug || p.title) === slug; });
    if (i >= 0) state.mine.splice(i, 1);
    else if (state.mine.length < (state.count || 5)) state.mine.push(item);
    drawChallengeUi();
    paint();
  }

  function moveMine(i, dir) {
    var j = i + dir;
    if (!state.mine || j < 0 || j >= state.mine.length) return;
    var tmp = state.mine[i];
    state.mine[i] = state.mine[j];
    state.mine[j] = tmp;
    drawChallengeUi();
    paint();
  }

  function drawChallengeUi() {
    var box = modal.querySelector(".np-cc-challenge");
    var pool = state.pool || state.picks || [];
    var mine = state.mine || [];
    var chosen = {};
    mine.forEach(function (p) { chosen[p.slug || p.title] = true; });
    box.innerHTML =
      '<p>Pick and reorder your Top ' + (state.count || 5) + ".</p>" +
      '<div class="np-cc-mine">' + mine.map(function (p, i) {
        return "<div><span>#" + (i + 1) + " " + esc(p.title) + "</span><span>" +
          '<button type="button" data-move="-1" data-i="' + i + '">Up</button> ' +
          '<button type="button" data-move="1" data-i="' + i + '">Down</button></span></div>';
      }).join("") + "</div>" +
      '<div class="np-cc-pool">' + pool.map(function (p) {
        var id = p.slug || p.title;
        return '<button type="button" data-pick="' + esc(id) + '" aria-pressed="' + !!chosen[id] + '">' +
          esc(p.title) + "</button>";
      }).join("") + "</div>";
  }

  function close() {
    if (modal) modal.classList.remove("on");
  }

  function open(opts) {
    ensure();
    state = opts || {};
    state.count = state.count || Math.min(5, (state.picks || []).length || 5);
    state.mine = (state.picks || []).slice(0, state.count).map(function (p) { return p; });
    tab = "share";
    modal.querySelectorAll("[data-tab]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tab") === "share" ? "true" : "false");
    });
    modal.querySelector(".np-cc-challenge").hidden = true;
    drawChallengeUi();
    modal.classList.add("on");
    canvas.removeAttribute("data-ready");
    paint();
  }

  function picksFromBest() {
    var rows = Array.prototype.slice.call(document.querySelectorAll("ol.best > li"));
    return rows.slice(0, 5).map(function (li, i) {
      var img = li.querySelector("img");
      var title = (li.querySelector("h2") || {}).textContent || "";
      var a = li.querySelector("h2 a");
      return {
        rank: i + 1,
        title: title.trim(),
        cover: img ? img.getAttribute("src") : "",
        href: a ? a.getAttribute("href") : "",
        slug: a ? (a.getAttribute("href") || "").replace(/^\/game\//, "").replace(/\.html$/, "") : title
      };
    });
  }

  function poolFromBest() {
    return Array.prototype.slice.call(document.querySelectorAll("ol.best > li")).map(function (li, i) {
      var img = li.querySelector("img");
      var title = ((li.querySelector("h2") || {}).textContent || "").trim();
      var a = li.querySelector("h2 a");
      return {
        rank: i + 1,
        title: title,
        cover: img ? img.getAttribute("src") : "",
        href: a ? a.getAttribute("href") : "",
        slug: a ? (a.getAttribute("href") || "").replace(/^\/game\//, "").replace(/\.html$/, "") : title
      };
    });
  }

  function autoBest() {
    if (!document.querySelector("ol.best")) return;
    var host = document.querySelector("header") || document.body;
    if (document.getElementById("npChallengeLaunch")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "npChallengeLaunch";
    btn.className = "np-challenge-launch";
    btn.textContent = "Share / Challenge My List";
    host.appendChild(btn);
    btn.addEventListener("click", function () {
      var h1 = (document.querySelector("h1") || {}).textContent || "Best Games";
      var path = location.pathname.replace(/^\//, "");
      open({
        kind: "console",
        title: h1,
        shareText: "The Nostalgia Pro's Top 5 " + h1.replace(/^Best\s+/i, "").replace(/\s+Games$/i, "") +
          " Games — thenostalgiapro.com/" + path,
        picks: picksFromBest(),
        pool: poolFromBest(),
        count: 5
      });
    });
  }

  window.npChallenge = { open: open, close: close, paint: paint };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoBest);
  else autoBest();
})();
