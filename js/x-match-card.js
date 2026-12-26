/* 1200x675 X cards for Mystery Cart, Console Wars, Game vs Game, and tiers. */
(function (root) {
  "use strict";

  var W = 1200, H = 675;

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.decoding = "async";
      try {
        var abs = new URL(src, location.href);
        if (abs.origin !== location.origin) img.crossOrigin = "anonymous";
      } catch (e) {}
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, x, y, max, lineH, maxLines) {
    var words = String(text || "").split(/\s+/);
    var line = "", lines = [];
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

  function drawCover(ctx, img, x, y, w, h) {
    ctx.fillStyle = "#0a0c11";
    ctx.fillRect(x, y, w, h);
    if (!img) return;
    var ir = img.width / img.height, r = w / h;
    var dw = w, dh = h, dx = x, dy = y;
    if (ir > r) { dh = h; dw = h * ir; dx = x - (dw - w) / 2; }
    else { dw = w; dh = w / ir; dy = y - (dh - h) / 2; }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function frame(ctx, kicker, title) {
    ctx.fillStyle = "#0c0e14";
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#171b27");
    g.addColorStop(1, "#10131c");
    ctx.fillStyle = g;
    roundRect(ctx, 24, 24, W - 48, H - 48, 18);
    ctx.fill();
    ctx.strokeStyle = "#ff4b3e";
    ctx.lineWidth = 3;
    roundRect(ctx, 24, 24, W - 48, H - 48, 18);
    ctx.stroke();
    ctx.fillStyle = "#ff4b3e";
    ctx.font = "700 18px 'Titillium Web', sans-serif";
    ctx.fillText("THE NOSTALGIA PRO", 56, 68);
    ctx.fillStyle = "#eceae2";
    ctx.font = "400 34px Righteous, sans-serif";
    ctx.fillText(title, 56, 110);
    ctx.fillStyle = "#8e93a2";
    ctx.font = "600 16px 'Titillium Web', sans-serif";
    ctx.fillText(kicker, 56, 136);
    ctx.fillText("thenostalgiapro.com  ·  @NostalgiaPro", 56, H - 46);
  }

  function readyFonts() {
    if (document.fonts && document.fonts.ready) return document.fonts.ready;
    return Promise.resolve();
  }

  function paintCanvas(canvas) {
    canvas.width = W;
    canvas.height = H;
    return canvas.getContext("2d");
  }

  function drawWars(canvas, payload) {
    var ctx = paintCanvas(canvas);
    var sides = payload.sides || [];
    return readyFonts().then(function () {
      frame(ctx, payload.kicker || "Console Wars · real shelf counts", payload.title || "Console Wars");
      var n = Math.max(sides.length, 1);
      var gap = 16;
      var left = 56;
      var top = 156;
      var avail = W - 112;
      var cw = (avail - gap * (n - 1)) / n;
      return Promise.all(sides.map(function (s) { return loadImage(s.photo); })).then(function (imgs) {
        var winner = payload.winner || "";
        sides.forEach(function (s, i) {
          var x = left + i * (cw + gap);
          drawCover(ctx, imgs[i], x, top, cw, 168);
          ctx.fillStyle = "#f2c94c";
          ctx.font = "400 18px Righteous, sans-serif";
          ctx.fillText(s.tier || "", x, top + 196);
          ctx.fillStyle = "#eceae2";
          ctx.font = "600 20px 'Titillium Web', sans-serif";
          wrap(ctx, s.name, x, top + 222, cw, 24, 2);
          ctx.fillStyle = "#8e93a2";
          ctx.font = "600 15px 'Titillium Web', sans-serif";
          ctx.fillText(s.games + " games · " + s.cibPct + "% CIB", x, top + 278);
          ctx.fillText(s.reviews ? (s.reviews + " reviews · " + s.avg + "/5") : "No game reviews yet", x, top + 300);
        });
        if (winner) {
          ctx.fillStyle = "#f4c430";
          ctx.font = "400 20px Righteous, sans-serif";
          ctx.fillText(winner, 56, H - 78);
        }
        canvas.setAttribute("data-ready", "1");
        return canvas;
      });
    });
  }

  function drawCompare(canvas, payload) {
    var ctx = paintCanvas(canvas);
    var a = payload.a, b = payload.b;
    return readyFonts().then(function () {
      frame(ctx, "Head-to-head · photographed shelf games", payload.title || "Game vs. Game");
      return Promise.all([loadImage(a.cover), loadImage(b.cover)]).then(function (imgs) {
        function side(g, img, x) {
          drawCover(ctx, img, x, 160, 210, 280);
          ctx.fillStyle = "#eceae2";
          ctx.font = "600 22px 'Titillium Web', sans-serif";
          wrap(ctx, g.t, x + 230, 190, 280, 26, 3);
          ctx.fillStyle = "#8e93a2";
          ctx.font = "600 16px 'Titillium Web', sans-serif";
          ctx.fillText((g.s || "") + (g.y ? " · " + g.y : ""), x + 230, 280);
          ctx.fillText(g.cond || "", x + 230, 306);
          ctx.fillStyle = "#ff4b3e";
          ctx.font = "400 28px Righteous, sans-serif";
          ctx.fillText(g.score != null ? g.score + "/5" : "Unreviewed", x + 230, 350);
        }
        side(a, imgs[0], 56);
        ctx.fillStyle = "#ff4b3e";
        ctx.font = "400 28px Righteous, sans-serif";
        ctx.fillText("VS", 575, 310);
        side(b, imgs[1], 640);
        canvas.setAttribute("data-ready", "1");
        return canvas;
      });
    });
  }

  function drawTiers(canvas, payload) {
    var ctx = paintCanvas(canvas);
    var rows = payload.rows || [];
    return readyFonts().then(function () {
      frame(ctx, payload.kicker || "Challenge RC's console tiers", payload.title || "My Console Tiers");
      var y = 156;
      rows.forEach(function (row) {
        ctx.fillStyle = row.color || "#2c3040";
        roundRect(ctx, 56, y, 54, 70, 8);
        ctx.fill();
        ctx.fillStyle = "#12070a";
        ctx.font = "400 26px Righteous, sans-serif";
        ctx.fillText(row.tier, 70, y + 44);
        ctx.fillStyle = "#eceae2";
        ctx.font = "600 16px 'Titillium Web', sans-serif";
        wrap(ctx, "You: " + ((row.names || []).join("  ·  ") || "—"), 126, y + 26, 1000, 20, 1);
        ctx.fillStyle = "#8e93a2";
        wrap(ctx, "RC: " + ((row.rc || []).join("  ·  ") || "—"), 126, y + 50, 1000, 20, 1);
        y += 78;
      });
      ctx.fillStyle = "#8e93a2";
      ctx.font = "600 16px 'Titillium Web', sans-serif";
      ctx.fillText(payload.match || "", 56, H - 72);
      canvas.setAttribute("data-ready", "1");
      return canvas;
    });
  }

  function drawMystery(canvas, payload) {
    var ctx = paintCanvas(canvas);
    return readyFonts().then(function () {
      frame(ctx, payload.kicker || "Daily Mystery Cart", payload.title || "Mystery Cart");
      return loadImage(payload.photo).then(function (img) {
        if (payload.image) img = payload.image;
        drawCover(ctx, img, 56, 160, 300, 400);
        ctx.fillStyle = "#eceae2";
        ctx.font = "600 28px 'Titillium Web', sans-serif";
        wrap(ctx, payload.game || "", 388, 210, 740, 32, 2);
        ctx.fillStyle = "#f4c430";
        ctx.font = "600 20px 'Titillium Web', sans-serif";
        ctx.fillText(payload.result || "", 388, 280);
        ctx.fillStyle = "#8e93a2";
        ctx.font = "600 18px 'Titillium Web', sans-serif";
        ctx.fillText(payload.meta || "", 388, 314);
        ctx.fillText("Attempts " + (payload.attempts || "—") + "  ·  Streak " + (payload.streak || 0), 388, 348);
        ctx.font = "36px sans-serif";
        ctx.fillText(payload.marks || "", 388, 410);
        canvas.setAttribute("data-ready", "1");
        return canvas;
      });
    });
  }

  function drawTrivia(canvas, payload) {
    var ctx = paintCanvas(canvas);
    var thumbs = payload.thumbs || [];
    return readyFonts().then(function () {
      frame(ctx, payload.kicker || "Shelf Trivia · 10 rounds from the photographed shelf catalog", payload.title || "Shelf Trivia");
      ctx.fillStyle = "#f2c94c";
      ctx.font = "400 22px Righteous, sans-serif";
      ctx.fillText(payload.rank || "Shelf Regular", 56, 176);
      ctx.fillStyle = "#eceae2";
      ctx.font = "400 72px Righteous, sans-serif";
      ctx.fillText((payload.score != null ? payload.score : 0) + " / 10", 56, 250);
      ctx.fillStyle = "#8e93a2";
      ctx.font = "600 18px 'Titillium Web', sans-serif";
      ctx.fillText("Personal best " + (payload.best != null ? payload.best : payload.score) + "/10  ·  Daily streak " + (payload.streak || 1), 56, 286);
      var left = 56;
      var top = 318;
      var size = 96;
      var gap = 12;
      return Promise.all(thumbs.slice(0, 10).map(function (src) { return loadImage(src); })).then(function (imgs) {
        imgs.forEach(function (img, i) {
          var x = left + (i % 10) * (size + gap);
          if (x + size > W - 56) return;
          drawCover(ctx, img, x, top, size, 128);
        });
        canvas.setAttribute("data-ready", "1");
        return canvas;
      });
    });
  }

  function canvasBlob(canvas) {
    return new Promise(function (resolve, reject) {
      try {
        if (canvas.toBlob) {
          canvas.toBlob(function (blob) {
            if (!blob) reject(new Error("empty blob"));
            else resolve(blob);
          }, "image/png");
        } else {
          var data = canvas.toDataURL("image/png");
          var bin = atob(data.split(",")[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: "image/png" }));
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function download(canvas, name) {
    return canvasBlob(canvas).then(function (blob) {
      var a = document.createElement("a");
      a.download = name || "nostalgia-pro-card.png";
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
      return blob;
    }).catch(function () {
      var a = document.createElement("a");
      a.download = name || "nostalgia-pro-card.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
  }

  function shareX(text) {
    var url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text || "thenostalgiapro.com");
    window.open(url, "_blank", "noopener");
  }

  function preview(canvas, img) {
    if (!img) return;
    canvasBlob(canvas).then(function (blob) {
      img.src = URL.createObjectURL(blob);
    }).catch(function () {
      try { img.src = canvas.toDataURL("image/png"); } catch (e) {}
    });
  }

  root.NPCard = {
    W: W,
    H: H,
    drawWars: drawWars,
    drawCompare: drawCompare,
    drawTiers: drawTiers,
    drawMystery: drawMystery,
    drawTrivia: drawTrivia,
    download: download,
    shareX: shareX,
    preview: preview,
    blob: canvasBlob,
    loadImage: loadImage
  };
})(window);
