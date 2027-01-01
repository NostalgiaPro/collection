/* Restores the homepage Latest Posts section removed by the magazine redesign.
   Reads /data/new-this-week.json. Shows up to six recent X posts, Substack
   posts, and other site news; game, movie, and music purchases stay separate. */
(function(){
  var SRC = "/data/new-this-week.json", MAX = 6, DAYS = 7;
  var section = document.getElementById("htPosts");
  if (!section) return;
  var LABEL = { x: "On X", substack: "On Substack", site: "On the site", game: "The game", purchase: "On the site" };
  var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var MARK = {                       /* 8 x 8 pixel marks for cards with no picture */
    substack: ["........","wwwwwwww","wrwwwwrw","wwrwwrww","wwwrrwww","wwwwwwww","wwwwwwww","........"],
    site:     ["........",".r.b..y.",".r.bg.y.",".r.bg.y.",".r.bg.y.","wwwwwwww","........","........"],
    purchase: ["........",".r.b..y.",".r.bg.y.",".r.bg.y.",".r.bg.y.","wwwwwwww","........","........"],
    game:     ["........",".rryybb.",".rryybb.",".rryybb.",".rryybb.","wwwwwwww",".w....w.","........"],
    x:        ["........",".w....w.","..w..w..","...ww...","...ww...","..w..w..",".w....w.","........"],
    other:    ["........","...rr...","..rrrr..",".rrrrrr.","..rrrr..","...rr...","........","........"]
  };
  var FILL = { w: "#eceae2", r: "#ff4b3e", b: "#5a8fd6", g: "#3fbf6a", y: "#ffd23f" };

  var row = document.getElementById("htRow");
  var movieSec = document.getElementById("htMovieBuy");
  var movieRow = document.getElementById("htMovieBuyRow");
  var musicSec = document.getElementById("htMusicBuy");
  var musicRow = document.getElementById("htMusicBuyRow");
  if ((!row && !movieRow && !musicRow) || !window.fetch) return;

  var DAY = 864e5;
  var az = new Date(Date.now() - 7 * 3600e3);      /* Arizona wall clock, read with the UTC getters */
  var today = Math.floor(Date.UTC(az.getUTCFullYear(), az.getUTCMonth(), az.getUTCDate()) / DAY);

  function val(v){ v = (v == null ? "" : String(v)).trim(); return /^TODO/i.test(v) ? "" : v; }
  function link(v){ v = val(v); return /^(https?:\/\/|\/(?!\/))/i.test(v) ? v : ""; }
  function dayOf(v){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val(v));
    if (!m) return null;
    var t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (t.getUTCMonth() !== +m[2] - 1 || t.getUTCDate() !== +m[3]) return null;   /* not a real day */
    return { n: Math.floor(t.getTime() / DAY), label: MON[+m[2] - 1] + " " + (+m[3]) };
  }
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var skip = {};
  function isExcluded(it){
    var u = link(it && it.url);
    return !!(u && skip[u.toLowerCase()]);
  }
  function pathOf(url){
    var u = link(url);
    if (!u) return "";
    if (/^https?:/i.test(u)){
      try { u = new URL(u).pathname; } catch (err) { return ""; }
    }
    return u.split("?")[0].split("#")[0].toLowerCase();
  }
  function purchaseKind(it){
    if (isExcluded(it)) return "";
    var cat = String((it && it.category) || "").toLowerCase().trim();
    if (cat === "games") cat = "game";
    if (cat === "tv" || cat === "movies" || cat === "film") cat = "movie";
    if (cat === "album" || cat === "albums") cat = "music";
    if (cat === "game" || cat === "movie" || cat === "music") return cat;
    var typ = String((it && it.type) || "").toLowerCase();
    if (typ === "purchase") return "game";
    var p = pathOf(it && it.url);
    if (/^\/game\//.test(p)) return "game";
    if (p === "/movies.html" || p === "/tv.html" || /^\/movies\//.test(p) || /^\/movie\//.test(p) || /^\/tv\//.test(p)) return "movie";
    if (p === "/music.html" || /^\/music\//.test(p) || /^\/album\//.test(p)) return "music";
    return "";
  }
  function sleeve(type){
    var NS = "http://www.w3.org/2000/svg", box = el("span", "ht-cm ht-sleeve"), svg = null;
    box.setAttribute("aria-hidden", "true");
    if (type === "game"){                 /* same mark as the Play Nostalgia Pro cart, when it is on the page */
      var cart = document.querySelector(".ht-act-play .ht-px");
      if (cart) svg = cart.cloneNode(true);
    }
    if (!svg){
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "ht-px");
      svg.setAttribute("viewBox", "0 0 8 8");
      svg.setAttribute("shape-rendering", "crispEdges");
      (MARK[type] || MARK.other).forEach(function(line, y){
        line.split("").forEach(function(c, x){
          if (!FILL[c]) return;
          var r = document.createElementNS(NS, "rect");
          r.setAttribute("x", x); r.setAttribute("y", y);
          r.setAttribute("width", 1); r.setAttribute("height", 1);
          r.setAttribute("fill", FILL[c]);
          if (c === "w" || c === "r") r.setAttribute("class", c);
          svg.appendChild(r);
        });
      });
    }
    box.appendChild(svg);
    return box;
  }
  function card(e){
    var it = e.it, type = LABEL[e.type] ? e.type : "other";
    var href = link(it.url), img = link(it.image), text = val(it.text);
    if (type === "purchase") type = "site";
    var c = el(href ? "a" : "div", "ht-card ht-t-" + type + (href ? "" : " ht-nolink"));
    if (href){
      c.href = href;
      if (/^https?:/i.test(href)){ c.target = "_blank"; c.rel = "noopener"; }
    }
    if (type === "x" && !img){
      c.className += " ht-quote";
    } else if (img){
      var art = el("span", "ht-cm"), pic = el("img");
      pic.alt = ""; pic.loading = "lazy"; pic.decoding = "async";
      pic.onerror = function(){ if (art.parentNode) art.parentNode.replaceChild(sleeve(type), art); };
      pic.src = img;
      art.appendChild(pic);
      c.appendChild(art);
    } else {
      c.appendChild(sleeve(type));
    }
    var t = el("span", "ht-ctxt");
    t.appendChild(el("span", "ht-ck", (LABEL[type] ? LABEL[type] + " \u00b7 " : "") + e.d.label));
    t.appendChild(el("b", "ht-ch", e.title));
    if (text) t.appendChild(el("span", "ht-cs", text));
    c.appendChild(t);
    return c;
  }
  function fill(rowEl, list){
    if (!rowEl || !list.length) return false;
    var out = document.createDocumentFragment();
    list.slice(0, MAX).forEach(function(e){ out.appendChild(card(e)); });
    rowEl.textContent = "";
    rowEl.appendChild(out);
    return true;
  }

  fetch(SRC, { cache: "no-cache" }).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
    skip = {};
    ((data && Array.isArray(data.excludeFromPurchases)) ? data.excludeFromPurchases : []).forEach(function(x){
      var u = link(x && x.url);
      if (u) skip[u.toLowerCase()] = true;
    });
    var fresh = [];
    ((data && Array.isArray(data.items)) ? data.items : []).forEach(function(it, i){
      if (!it) return;
      var title = val(it.title), d = dayOf(it.date);
      if (!title || !d) return;
      var age = today - d.n;
      if (age < 0 || age > DAYS) return;
      fresh.push({ it: it, d: d, i: i, title: title, type: String(it.type || "").toLowerCase() });
    });
    fresh.sort(function(a, b){ return (b.d.n - a.d.n) || (a.i - b.i); });
    var buckets = { movie: [], music: [], post: [] };
    fresh.forEach(function(e){
      var kind = purchaseKind(e.it);
      if (kind === "game") return; /* already on the Latest games row */
      if (kind && buckets[kind]) buckets[kind].push(e);
      else if (kind) buckets.post.push(e);
      else if (!isExcluded(e.it)) buckets.post.push(e);
    });
    function show(sec, rowEl, list){
      if (list.length && sec && rowEl){
        fill(rowEl, list);
        sec.hidden = false;
      }
    }
    show(movieSec, movieRow, buckets.movie);
    show(musicSec, musicRow, buckets.music);
    if (buckets.post.length) { fill(row, buckets.post); var postSec = document.getElementById("htPosts"); if (postSec) postSec.hidden = false; }
  }).catch(function(){});                            /* file missing or broken: purchase rows and Latest Posts stay hidden */
})();
