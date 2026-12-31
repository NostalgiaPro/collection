/* ===== GAMES I'VE BEATEN =====
   One title per line, between the backticks. Copy the title exactly as it
   appears on the shelf. Save the file, push, done.
   Same game on two systems? Both get a check. To mark only one, write it as
   Mortal Kombat | Sega Genesis                                            */


/* ===== GAMES WITH NO ENDING =====
   Sports, puzzle, arcade - anything that just keeps going. Same format. */


/* ===== GAMES I'VE 100%'D =====
   Every achievement, the lot. Same format as BEATEN (one per line, as it's
   written on the shelf, "Title | System" for one system's copy). These get
   a 100% badge next to the beaten tick. The tick boxes don't touch this
   list: Save only rewrites BEATEN and NO_ENDING, so edit it here by hand. */


let BEATEN_SET = new Set(
  BEATEN.split("\n").map(x => x.trim()).filter(Boolean).map(x => x.toLowerCase())
);
let ENDLESS_SET = new Set(
  NO_ENDING.split("\n").map(x => x.trim()).filter(Boolean).map(x => x.toLowerCase())
);
const COMPLETED_SET = new Set(
  COMPLETED.split("\n").map(x => x.trim()).filter(Boolean).map(x => x.toLowerCase())
);
const PUBLISHED = new Set(BEATEN_SET);
const PUBLISHED_E = new Set(ENDLESS_SET);

/* Ticking games and the Save bar are for editing the site, so visitors
   don't see them. Edit mode is on when this browser already holds the
   GitHub token, or after opening the page once with ?edit=1 (remembered
   in this browser; ?edit=0 forgets it). Neither is a secret: saving
   still needs the token. */
const EDIT = (() => {
  try {
    const p = new URLSearchParams(location.search).get("edit");
    if (p === "1") localStorage.setItem("np-edit", "1");
    else if (p === "0") localStorage.removeItem("np-edit");
    return !!localStorage.getItem("np-gh-token") || localStorage.getItem("np-edit") === "1";
  } catch (err) { return false; }
})();
document.body.classList.toggle("editing", EDIT);

/* Ticks are backed up to this browser on every click, so a reload,
   a closed tab or a misclick never loses work. */
const DRAFT = "np-beaten-draft";
const DRAFT_E = "np-endless-draft";
const DRAFT_BASE = "np-draft-base";

/* A draft is only valid against the published lists it was started from.
   If the file has changed since, the draft is stale and gets dropped -
   otherwise an old empty draft would wipe a list added in the file. */
const baseStamp = PUBLISHED.size + ":" + PUBLISHED_E.size + ":" +
  [...PUBLISHED].concat([...PUBLISHED_E]).sort().join("|").length;

try {
  if (!EDIT) {
    /* visitors always see the published lists */
  } else if (localStorage.getItem(DRAFT_BASE) === baseStamp) {
    const d = localStorage.getItem(DRAFT);
    if (d) BEATEN_SET = new Set(JSON.parse(d));
    const e = localStorage.getItem(DRAFT_E);
    if (e) ENDLESS_SET = new Set(JSON.parse(e));
  } else {
    localStorage.removeItem(DRAFT);
    localStorage.removeItem(DRAFT_E);
    localStorage.setItem(DRAFT_BASE, baseStamp);
  }
} catch (err) { /* storage blocked: carry on with the published lists */ }

function backup(){
  try {
    localStorage.setItem(DRAFT, JSON.stringify([...BEATEN_SET]));
    localStorage.setItem(DRAFT_E, JSON.stringify([...ENDLESS_SET]));
    localStorage.setItem(DRAFT_BASE, baseStamp);
  } catch (err) {}
}



/* ===== CONSOLES I OWN =====
   One per line: Name | shelf it matches (or leave the shelf blank).
   The shelf name links the console to its games. Revisions and variants
   that share a shelf just repeat it. */
const CONSOLES = `
Nintendo Entertainment System | NES
Famicom | Famicom
Super Nintendo | SNES
Nintendo 64 | Nintendo 64
Nintendo GameCube | GameCube
Game Boy | Game Boy
Game Boy Color | Game Boy Color
Nintendo DS | Nintendo DS
Nintendo 3DS | Nintendo 3DS
Nintendo Wii | Wii
Nintendo Switch | Nintendo Switch
Game & Watch | Game & Watch
Sony PlayStation | PlayStation 1
PlayStation 2 | PlayStation 2
PlayStation 3 | PlayStation 3
PlayStation Portable | PSP
PlayStation 4 | PlayStation 4
Xbox | Xbox
Xbox 360 | Xbox 360
Xbox One | Xbox One
Xbox One X | Xbox One
Xbox Series X | Xbox Series X/S
Xbox Series S | Xbox Series X/S
Sega Genesis | Sega Genesis
Sega Dreamcast | Sega Dreamcast
Sega Saturn | Sega Saturn
Sega Master System | Sega Master System
Atari 7800+ | Atari 7800+
Intellivision | Intellivision
Arcade1Up TMNT cabinet | Arcade1Up
`;


const FRANCHISES = [["Star Wars", ["star wars", "super star wars", "lego star wars"]], ["Metal Gear", ["metal gear", "snake's revenge"]], ["Mario", ["mario", "yoshi", "luigi's mansion", "wrecking crew"]], ["Batman", ["batman", "arkham"]], ["Halo", ["halo"]], ["Teenage Mutant Ninja Turtles", ["teenage mutant", "tmnt"]], ["James Bond 007", ["007", "goldeneye", "james bond", "nightfire", "tomorrow never dies", "world is not enough", "quantum of solace", "blood stone", "russia with love", "everything or nothing", "agent under fire", "the duel"]], ["Spider-Man", ["spider-man", "venom - ", "separation anxiety", "maximum carnage"]], ["X-Men", ["x-men", "x2:", "wolverine"]], ["Mortal Kombat", ["mortal kombat"]], ["Call of Duty", ["call of duty"]], ["Sonic the Hedgehog", ["sonic"]], ["Street Fighter", ["street fighter"]], ["Tom Clancy", ["tom clancy", "ghost recon", "splinter cell", "rainbow six", "the division"]], ["The Legend of Zelda", ["zelda"]], ["Terminator", ["terminator", "t2: the arcade", "t2: judgment"]], ["RoboCop", ["robocop"]], ["Tiger Woods PGA Tour", ["tiger woods"]], ["Final Fantasy", ["final fantasy"]], ["Battlefield", ["battlefield"]], ["Mega Man", ["mega man"]], ["Gran Turismo", ["gran turismo"]], ["WWF / WWE", ["wwf", "wwe", "wrestlemania"]], ["Madden NFL", ["madden"]], ["NBA Jam", ["nba jam"]], ["Looney Tunes", ["looney tunes", "bugs bunny", "taz-mania", "tiny toon", "speedy gonzales", "sylvester and tweety", "road runner"]], ["Gears of War", ["gears of war"]], ["Doom", ["doom"]], ["Quake", ["quake"]], ["Wolfenstein", ["wolfenstein"]], ["Star Fox", ["star fox"]], ["Syphon Filter", ["syphon filter"]], ["Assassin's Creed", ["assassin's creed"]], ["Project Gotham Racing", ["project gotham"]], ["World Series Baseball", ["world series baseball"]], ["Major League Baseball 2K", ["major league baseball 2k", "mlb 20", "mlb the show", "mlb slugfest", "mlb superstars"]], ["Metroid", ["metroid"]], ["Donkey Kong", ["donkey kong", "diddy kong", "dk: jungle"]], ["Punch-Out!!", ["punch-out"]], ["Tetris", ["tetris"]], ["Contra", ["contra", "super c "]], ["Killer Instinct", ["killer instinct"]], ["Outlaw", ["outlaw "]], ["Army Men", ["army men"]], ["Turok", ["turok"]], ["Streets of Rage", ["streets of rage"]], ["Twisted Metal", ["twisted metal"]], ["Onimusha", ["onimusha"]], ["Darksiders", ["darksiders"]], ["Ken Griffey Jr.", ["griffey"]], ["WCW / nWo", ["wcw"]], ["NFL Quarterback Club", ["quarterback club"]], ["ESPN", ["espn"]], ["NCAA Football", ["ncaa football", "ncaa college", "ncaa gamebreaker"]], ["Triple Play", ["triple play"]], ["NBA Live / ShootOut", ["nba live", "nba shootout", "nba shootout", "nba showtime", "nba street", "nba showdown"]], ["Extreme-G", ["extreme-g", "xgiii"]], ["ATV / MX Offroad", ["atv offroad", "mx vs. atv"]], ["Need for Speed", ["need for speed"]], ["Simpsons", ["simpsons"]], ["Jurassic Park", ["jurassic park"]], ["Mission: Impossible", ["mission: impossible"]], ["Ren & Stimpy", ["ren & stimpy"]], ["Adventure Island", ["adventure island"]], ["Adventures of Lolo", ["adventures of lolo"]], ["Double Dragon", ["double dragon"]], ["Ikari Warriors", ["ikari warriors"]], ["Dragon Warrior", ["dragon warrior"]], ["Top Gun", ["top gun"]], ["Pitfall", ["pitfall"]], ["Pac-Man", ["pac-man"]], ["Caesars Palace", ["caesar"]], ["Sly Cooper", ["sly collection"]], ["Wave Race", ["wave race"]], ["Pilotwings", ["pilotwings"]], ["Excite", ["excitebike", "excite truck"]], ["Crazy Taxi", ["crazy taxi"]], ["Carmen Sandiego", ["carmen sandiego"]], ["Frogger", ["frogger"]], ["Justice League", ["justice league"]], ["Superman", ["superman"]], ["Hulk", ["hulk"]], ["Guitar Hero", ["guitar hero"]], ["Civilization", ["civilization"]], ["Chessmaster", ["chessmaster"]], ["Hardball", ["hardball"]], ["Big Bumpin' / Burger King", ["big bumpin", "sneak king"]], ["Unreal", ["unreal"]], ["Bram Stoker's Dracula", ["bram stoker"]], ["Cliffhanger", ["cliffhanger"]], ["American Gladiators", ["american gladiators"]], ["Judge Dredd", ["judge dredd"]], ["Captain America and the Avengers", ["captain america"]], ["Minority Report", ["minority report"]], ["Gun", ["gun ("]], ["Barkley Shut Up and Jam!", ["barkley"]], ["Strike series", ["desert strike", "jungle strike", "urban strike"]], ["Epic Mickey", ["epic mickey"]], ["The Jungle Book", ["jungle book"]], ["Spot", ["spot:", "spot goes", "cool spot"]]];


/* Everything on the other shelves, so one search covers the lot. */

const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/* Letters and digits only, so "punch out" finds Punch-Out!! and "spiderman" finds Spider-Man. */
const squash = s => fold(s).replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
MEDIA_INDEX.forEach(m => { m.key = fold(m.t); m.sk = squash(m.t); });

/* Short names people type. Keys and values are squashed. */
const TITLE_ALIAS = {
  ff1:"finalfantasy", ff2:"finalfantasyii", ff3:"finalfantasyiii", ff4:"finalfantasyiv", ff5:"finalfantasyv", ff6:"finalfantasyvi",
  ff7:"finalfantasyvii", ff8:"finalfantasyviii", ff9:"finalfantasyix", ff10:"finalfantasyx", ff12:"finalfantasyxii", ff13:"finalfantasyxiii",
  ffx:"finalfantasyx", ff:"finalfantasy", gta:"grandtheftauto", tmnt:"teenagemutantninjaturtles", mk:"mortalkombat", loz:"legendofzelda",
  smb:"supermariobros", smb3:"supermariobros3", mgs:"metalgearsolid", mgs2:"metalgearsolid2", mgs3:"metalgearsolid3", re:"residentevil",
  re2:"residentevil2", re4:"residentevil4", kh:"kingdomhearts", oot:"ocarinaoftime", botw:"breathofthewild", totk:"tearsofthekingdom",
  dkc:"donkeykongcountry", cod:"callofduty", nfs:"needforspeed", thps:"tonyhawksproskater", sf2:"streetfighterii", mk64:"mariokart64",
  sm64:"supermario64", ge007:"goldeneye", ssb:"supersmashbros", ctr:"crashteamracing", gow:"godofwar", ac:"assassinscreed", pokemon:"pokemon"
};
/* Console names people type. Values are the shelf names in RAW. */
const SYS_ALIAS = {
  nes:"NES", nintendo:"NES", famicom:"Famicom", snes:"SNES", supernintendo:"SNES", n64:"Nintendo 64", nintendo64:"Nintendo 64",
  gc:"GameCube", ngc:"GameCube", gamecube:"GameCube", gcn:"GameCube", gb:"Game Boy", gameboy:"Game Boy", gbc:"Game Boy Color",
  gameboycolor:"Game Boy Color", ds:"Nintendo DS", nds:"Nintendo DS", nintendods:"Nintendo DS", "3ds":"Nintendo 3DS", n3ds:"Nintendo 3DS",
  nintendo3ds:"Nintendo 3DS", wii:"Wii", switch:"Nintendo Switch", nintendoswitch:"Nintendo Switch", switch2:"Nintendo Switch 2",
  nintendoswitch2:"Nintendo Switch 2", gameandwatch:"Game & Watch", ps1:"PlayStation 1", psx:"PlayStation 1", psone:"PlayStation 1",
  playstation:"PlayStation 1", playstation1:"PlayStation 1", ps2:"PlayStation 2", playstation2:"PlayStation 2", ps3:"PlayStation 3",
  playstation3:"PlayStation 3", ps4:"PlayStation 4", playstation4:"PlayStation 4", psp:"PSP", xbox:"Xbox", ogxbox:"Xbox", "360":"Xbox 360",
  x360:"Xbox 360", xbox360:"Xbox 360", xb1:"Xbox One", xbone:"Xbox One", xboxone:"Xbox One", xsx:"Xbox Series X/S", xss:"Xbox Series X/S",
  seriesx:"Xbox Series X/S", xboxseriesx:"Xbox Series X/S", xboxseriess:"Xbox Series X/S", xboxseriesxs:"Xbox Series X/S", genesis:"Sega Genesis",
  segagenesis:"Sega Genesis", megadrive:"Sega Genesis", dreamcast:"Sega Dreamcast", dc:"Sega Dreamcast", segadreamcast:"Sega Dreamcast",
  saturn:"Sega Saturn", segasaturn:"Sega Saturn", sms:"Sega Master System", mastersystem:"Sega Master System", segamastersystem:"Sega Master System",
  atari:"Atari 7800+", atari7800:"Atari 7800+", atari2600:"Atari 2600", intellivision:"Intellivision", arcade1up:"Arcade1Up", pc:"PC"
};
/* The parsed search: q.text is the folded search, q.ts its squashed form (or its
   alias), q.sys a console named in it ("n64", "mario n64"), q.rest what's left. */
let Q = null;
/* Shelves with their own page in /console/ (shelf id -> page name). */
const CONSOLE_PAGES = new Map(Object.entries({"nes":"nes","famicom":"famicom","snes":"snes","nintendo-64":"nintendo-64","gamecube":"gamecube","game-boy":"game-boy","game-boy-color":"game-boy-color","nintendo-ds":"nintendo-ds","nintendo-3ds":"nintendo-3ds","wii":"wii","nintendo-switch":"nintendo-switch","nintendo-switch-2":"nintendo-switch-2","game-watch":"game-watch","playstation-1":"playstation-1","playstation-2":"playstation-2","playstation-3":"playstation-3","psp":"psp","playstation-4":"playstation-4","xbox":"xbox","xbox-360":"xbox-360","xbox-one":"xbox-one","xbox-series-x-s":"xbox-series-x-s","sega-genesis":"sega-genesis","sega-dreamcast":"sega-dreamcast","sega-saturn":"sega-saturn","sega-master-system":"sega-master-system","atari-2600":"atari-2600","atari-7800-":"atari-7800-","intellivision":"intellivision","arcade1up":"arcade1up","pc":"pc"}));
function parseQuery(raw){
  const f = fold((raw || "").trim());
  if (!f) return null;
  const ts0 = squash(f);
  const q = { text: f, ts: TITLE_ALIAS[ts0] || ts0, sys: SYS_ALIAS[ts0] || null, rest: "", rs: "" };
  if (!q.sys) {
    const words = f.split(/\s+/), keep = [];
    for (const w of words) { const s = SYS_ALIAS[squash(w)]; if (s && !q.sys && words.length > 1) q.sys = s; else keep.push(w); }
    if (q.sys) { q.rest = keep.join(" "); const rs = squash(q.rest); q.rs = TITLE_ALIAS[rs] || rs; }
  }
  return q;
}
/* A game matches when its title has the search in it (as typed or squashed),
   or when the search names its console (plus any title words left over). */
function qMatch(g){
  if (!Q) return true;
  if (g.key.includes(Q.text) || (Q.ts && g.sk.includes(Q.ts))) return true;
  if (Q.sys && g.system === Q.sys) return !Q.rs || g.sk.includes(Q.rs);
  return false;
}

const HARDWARE = CONSOLES.split("\n").map(x => x.trim()).filter(Boolean).map(x => {
  const [name, shelf] = x.split("|").map(p => (p || "").trim());
  return { name, shelf, key: fold(name), sk: squash(name) };
});
const systems = [];
let cur = null;
for (const rawLine of RAW.split("\n")) {
  const line = rawLine.trim();
  if (!line) continue;
  if (line.startsWith("## ")) {
    const name = line.slice(3).trim();
    cur = { name, id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), games: [],
            color: (COLORS[name] || FALLBACK)[0], ink: (COLORS[name] || FALLBACK)[1] };
    systems.push(cur);
    continue;
  }
  if (!cur) continue;
  const m = line.match(/^(.*)\s\(([^()]*)\)$/);
  const title = m ? m[1].trim() : line;
  const cond = m ? m[2].trim() : "unknown";
  const c = cond.toLowerCase();
  let cls = "";
  if (c === "cib" || c === "cib+") cls = "cib";
  else if (c === "sealed") cls = "sealed";
  else if (c.startsWith("missing") || c === "partial" || c === "manual only") cls = "part";
  cur.games.push({ title, cond, cls, key: fold(title), sk: squash(title), system: cur.name, color: cur.color });
}

const all = systems.flatMap(s => s.games);
const total = all.length;
{ const gc = document.getElementById("gamecount"); if (gc) gc.textContent = total; }
const cibCount = all.filter(g => g.cls === "cib" || g.cls === "sealed").length;
const looseCount = all.filter(g => g.cls === "").length;

const isBeaten = g =>
  BEATEN_SET.has(g.title.toLowerCase()) ||
  BEATEN_SET.has((g.title + " | " + g.system).toLowerCase());
const isCompleted = g =>
  COMPLETED_SET.has(g.title.toLowerCase()) ||
  COMPLETED_SET.has((g.title + " | " + g.system).toLowerCase());
const isEndless = g =>
  ENDLESS_SET.has(g.title.toLowerCase()) ||
  ENDLESS_SET.has((g.title + " | " + g.system).toLowerCase());

let query = "";
let condFilter = "all";
let beatFilter = "all";
let view = "system";
/* Which row of the left list is open. The page starts on the first one (NES). */
let selectedId = null;

/* Series grouping is keyword-driven off the titles. Anything that lands in a
   group of one falls back into the unsorted pile at the bottom. */
function seriesOf(title){
  const tl = title.toLowerCase();
  for (const [name, pats] of FRANCHISES)
    for (const p of pats) if (tl.includes(p)) return name;
  return null;
}
const sysIndex = new Map(systems.map((s,i) => [s.name, i]));
const byName = new Map();
for (const g of all) {
  const n = seriesOf(g.title);
  if (!n) continue;
  if (!byName.has(n)) byName.set(n, []);
  byName.get(n).push(g);
}
const loose_ = [];
const series = [];
for (const [name, gs] of byName) {
  if (gs.length < 2) { loose_.push(...gs); continue; }
  gs.sort((a,b) => (sysIndex.get(a.system) - sysIndex.get(b.system)) || a.title.localeCompare(b.title));
  const tally = {};
  for (const g of gs) tally[g.system] = (tally[g.system] || 0) + 1;
  const top = Object.entries(tally).sort((a,b) => b[1] - a[1])[0][0];
  const pal = COLORS[top] || FALLBACK;
  series.push({ name, id: "s-" + name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),
                games: gs, color: pal[0], ink: pal[1], showSys: true });
}
series.sort((a,b) => b.games.length - a.games.length || a.name.localeCompare(b.name));
for (const g of all) if (!seriesOf(g.title)) loose_.push(g);
loose_.sort((a,b) => (sysIndex.get(a.system) - sysIndex.get(b.system)) || a.title.localeCompare(b.title));
series.push({ name: "Not part of a series", id: "s-standalone", games: loose_,
              color: "#7b8294", ink: "#0b0d12", showSys: true });


/* Genre per game, keyed "title|console". */




const genres = [];
{
  const byGenre = new Map();
  for (const g of all) {
    const k = GENRES[g.title + "|" + g.system] || "Other";
    if (!byGenre.has(k)) byGenre.set(k, []);
    byGenre.get(k).push(g);
  }
  for (const name of GENRE_ORDER) {
    const gs = byGenre.get(name);
    if (!gs || !gs.length) continue;
    gs.sort((a,b) => (sysIndex.get(a.system) - sysIndex.get(b.system)) || a.title.localeCompare(b.title));
    const pal = GENRE_PAL[name] || FALLBACK;
    genres.push({ name, id: "g-" + name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),
                  games: gs, color: pal[0], ink: pal[1], showSys: true });
  }
}

function yearOf(g){
  const r = RELEASED[nkey(g.title) + "|" + g.system];
  return r && r[2] ? r[2] : 0;
}
let yearOrder = "newest";
function yearGroups(){
  const byYear = new Map();
  const unknown = [];
  for (const g of all) {
    const y = yearOf(g);
    if (!y) { unknown.push(g); continue; }
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(g);
  }
  const years = [...byYear.keys()].sort((a,b) => yearOrder === "oldest" ? a - b : b - a);
  const out = years.map(y => {
    const gs = byYear.get(y).slice().sort((a,b) =>
      (sysIndex.get(a.system) - sysIndex.get(b.system)) || a.title.localeCompare(b.title));
    const pal = COLORS[gs[0].system] || FALLBACK;
    return { name: String(y), id: "y-" + y, games: gs, color: pal[0], ink: pal[1], showSys: true };
  });
  if (unknown.length) {
    unknown.sort((a,b) => (sysIndex.get(a.system) - sysIndex.get(b.system)) || a.title.localeCompare(b.title));
    out.push({ name: "Year unknown", id: "y-unknown", games: unknown,
               color: "#7b8294", ink: "#0b0d12", showSys: true });
  }
  return out;
}

let addedRecent = [];
function gameFromSlug(s){
  return all.find(g => slug(g) === s) || null;
}
function addedGroups(){
  const recent = [];
  const seen = new Set();
  for (const g of addedRecent) {
    if (!g || seen.has(g)) continue;
    recent.push(g); seen.add(g);
  }
  if (!recent.length) {
    for (const g of all.slice(-12).reverse()) {
      recent.push(g); seen.add(g);
    }
  }
  const rest = all.filter(g => !seen.has(g)).slice().reverse();
  const groupsOut = [];
  if (recent.length)
    groupsOut.push({ name: "Recently added", id: "recently-added", games: recent,
                     color: "#ff4b3e", ink: "#12070a", showSys: true });
  if (rest.length)
    groupsOut.push({ name: "Earlier on the shelf", id: "earlier-added", games: rest,
                     color: "#7b8294", ink: "#0b0d12", showSys: true });
  return groupsOut;
}
fetch("/data/new-this-week.json").then(r => r.ok ? r.json() : null).then(news => {
  if (!news || !news.items) return;
  const next = [];
  const seen = new Set();
  for (const it of news.items) {
    const href = String(it.url || "");
    if (!href.startsWith("/game/")) continue;
    const g = gameFromSlug(href.replace(/^\/game\//, "").replace(/\.html$/, ""));
    if (!g || seen.has(g)) continue;
    next.push(g); seen.add(g);
  }
  if (!next.length) return;
  addedRecent = next;
  if (view === "added") { drawRail(); render(); }
}).catch(() => {});

const groups = () =>
  view === "system" ? systems :
  view === "genre" ? genres :
  view === "year" ? yearGroups() :
  view === "added" ? addedGroups() :
  series;

/* Photos: images/<slug>.webp first, then a .jpg straight off the phone,
   then a stand-in cover from images/placeholders/ (see credits.html).
   Whatever loads first wins. */
const SHOT_TRIES = ["/images/{s}.webp", "/images/{s}.jpg", "/images/placeholders/{s}.webp"];
function shotTries(s){ return SHOT_TRIES.map(p => p.replace("{s}", s)); }
function shotAttrs(s){
  const t = shotTries(s);
  return `src="${t[0]}" data-next="${t.slice(1).join("|")}" onerror="nextShot(this)"`;
}
function nextShot(img){
  const t = (img.dataset.next || "").split("|").filter(Boolean);
  if (!t.length) { img.remove(); return; }
  img.dataset.next = t.slice(1).join("|");
  img.src = t[0];
}
function loadShot(s, ok, fail){
  const t = shotTries(s);
  (function next(){
    if (!t.length) { if (fail) fail(); return; }
    const u = t.shift(), i = new Image();
    i.onload = () => ok(u); i.onerror = next; i.src = u;
  })();
}
/* Filename a photo gets to appear next to its game: images/<slug>.webp */
function slug(g){
  return (g.title + "-" + g.system).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}
function slugPart(s){
  return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}
/* Same names the consoles page uses: images/<name>-console.webp, then the placeholder. */
const HW_PULL_STANDIN = {"Xbox Series X/S":"xbox-series-x-console"};
function consoleShotSlugs(system){
  const slugs = [];
  for (const h of HARDWARE) if (h.shelf === system) slugs.push(slugPart(h.name) + "-console");
  slugs.push(slugPart(system) + "-console");
  if (HW_PULL_STANDIN[system]) slugs.push(HW_PULL_STANDIN[system]);
  return slugs;
}
/* Game photo first (the file on the game page), then that console's photo. */
function pullShotAttrs(g){
  const game = shotTries(slug(g));
  const hw = [];
  for (const s of consoleShotSlugs(g.system)) {
    for (const p of shotTries(s)) if (!hw.includes(p) && !game.includes(p)) hw.push(p);
  }
  const tries = game.concat(hw);
  return `src="${tries[0]}" data-next="${tries.slice(1).join("|")}" width="112" height="149"`;
}
function nextPullShot(img){
  if (!img.isConnected) return;
  const t = (img.dataset.next || "").split("|").filter(Boolean);
  if (!t.length) {
    const box = img.closest(".vpull-shot");
    if (box) box.classList.add("vpull-empty");
    return;
  }
  img.dataset.next = t.slice(1).join("|");
  img.src = t[0];
}
function pullCard(g, head, sub){
  return `<div class="vbox vpull" style="--hit:${g.color}">
    <div class="vpull-shot">
      <img loading="lazy" decoding="async" alt="${esc(g.title)}" ${pullShotAttrs(g)} onerror="nextPullShot(this)">
      <span class="vpull-ph">No photo yet</span>
    </div>
    <div class="vpull-body">
      <p class="vhead">${head}</p>
      <p class="vtitle">${esc(g.title)}</p>
      <p class="vpull-sub">${sub}</p>
      ${extras(g)}
    </div>
  </div>`;
}

/* What else the site knows about a game: its review, and where it ranks. */


const nkey = t => t.toLowerCase().replace(/\s*\[[^\]]*\]/g,"").replace(/^the\s+/,"").replace(/[^a-z0-9]+/g," ").trim();


/* One video per game: "nkey(title)|console" -> YouTube URL, so a game
   owned on two systems links to the right copy. */

function videoFor(g){ return VIDEOS[nkey(g.title) + "|" + g.system] || null; }


/* Release dates, keyed "title|console". Day 0 means only the month is on record. */

const MONTHNAME=["January","February","March","April","May","June","July",
  "August","September","October","November","December"];
/* This year's date for a release day. A February 29 release has its
   birthday on February 28 when the year isn't a leap year. */
function annivDate(year, m, d){
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return new Date(year, m-1, (m === 2 && d === 29 && !leap) ? 28 : d);
}
function anniversary(g){
  const r = RELEASED[nkey(g.title) + "|" + g.system];
  if (!r || !r[0]) return null;      /* no date, or the year only */
  const [m,d,y] = r;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!d) {                         /* month only */
    let when = new Date(today.getFullYear(), m-1, 1);
    if (when.getMonth() < today.getMonth() && when.getFullYear() === today.getFullYear())
      when = new Date(today.getFullYear()+1, m-1, 1);
    const age = when.getFullYear() - y;
    const nowMonth = m === now.getMonth()+1 && when.getFullYear() === now.getFullYear();
    return { text: nowMonth ? `Turns ${age} this month` : `${MONTHNAME[m-1]} ${y}`, age, soon: nowMonth };
  }
  let when = annivDate(today.getFullYear(), m, d);
  if (when < today) when = annivDate(today.getFullYear()+1, m, d);
  const age = when.getFullYear() - y;
  const days = Math.round((when - today) / 86400000);
  if (days === 0) return { text: `Turns ${age} today`, age, soon: true };
  if (days === 1) return { text: `Turns ${age} tomorrow`, age, soon: true };
  if (days <= 30) return { text: `Turns ${age} in ${days} days`, age, soon: true };
  return { text: `${MONTHNAME[m-1]} ${d}, ${y}`, age, soon: false };
}

/* Stamp today's date on the band, and only show the band once a list has something. */
function stampDatesHead(){
  const when = document.getElementById("hpDatesWhen");
  if (when && !when.textContent) {
    const now = new Date();
    when.textContent = now.toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    });
  }
  const band = document.getElementById("hpDates");
  const t = document.getElementById("todaybar");
  const o = document.getElementById("otdbar");
  if (band && t && o)
    band.classList.toggle("on", t.classList.contains("on") || o.classList.contains("on"));
}

/* The front page's one moving part: what's having a birthday. */
(function todayBar(){
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const hits = [], seen = new Set();
  /* plain copies first, so a game's own title wins over its Limited Edition */
  for (const g of [...all].sort((a,b) => a.title.includes("[") - b.title.includes("["))) {
    const k = nkey(g.title) + "|" + g.system;
    const r = RELEASED[k];
    if (!r) continue;
    const [m,d,y] = r;
    if (!m || !d) continue;
    /* a second copy of the same game (Limited Edition...) is the same birthday */
    if (seen.has(k)) continue;
    seen.add(k);
    let when = annivDate(today.getFullYear(), m, d);
    if (when < today) when = annivDate(today.getFullYear()+1, m, d);
    const days = Math.round((when - today) / 86400000);
    hits.push({ g, age: when.getFullYear() - y, days });
  }
  hits.sort((a,b) => a.days - b.days || b.age - a.age);
  const annivBox = document.getElementById("htAnniv");
  if (annivBox) {
    const week = hits.filter(h => h.days <= 7);
    const todays = week.filter(h => h.days === 0);
    const pick = (todays.length ? todays : week).slice(0, 3);
    if (!pick.length) annivBox.textContent = "Nothing this week.";
    else annivBox.innerHTML = pick.map(h => {
      const when = h.days === 0 ? "today" : h.days === 1 ? "tomorrow" : "in " + h.days + " days";
      return `<a href="${gamePage(h.g)}">${esc(h.g.title)} turns ${h.age} ${when}</a>`;
    }).join("");
  }
  const bar = document.getElementById("todaybar");
  if (!bar) return;
  if (!hits.length) { stampDatesHead(); return; }

  const soon = hits.filter(h => h.days === hits[0].days).slice(0, 3);
  const when = hits[0].days === 0 ? "Today"
             : hits[0].days === 1 ? "Tomorrow"
             : "In " + hits[0].days + " days";
  bar.className = "todaybar on";
  bar.innerHTML =
    `<h3 class="lbl">${when}</h3>
     <div class="items">` +
     soon.map(h => {
       const s = slug(h.g);
       return `<a class="tb-card" href="${gamePage(h.g)}">
         <span class="tb-cover"><img ${shotAttrs(s)} alt=""></span>
         <span class="tb-meta">
           <span class="tb-title">${esc(h.g.title)}</span>
           <span class="tb-sys">${esc(h.g.system)}</span>
         </span>
         <span class="tb-age">
           <span class="tb-turns">turns</span>
           <strong class="tb-num">${h.age}</strong>
         </span>
       </a>`;
     }).join("") +
     `</div>
     <a class="more" href="/anniversaries.html">All anniversaries</a>`;
  stampDatesHead();
})();

function wiki(title){
  return "https://en.wikipedia.org/w/index.php?search=" +
         encodeURIComponent(title + " video game");
}
function esc(s){ return s.replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }

function drawScores(){
  const beat = all.filter(isBeaten).length;
  const endless = all.filter(isEndless).length;
  const beatable = total - endless;
  const pct = beatable ? Math.round(beat / beatable * 100) : 0;
  document.getElementById("scores").innerHTML = [
    [total, "games", null],
    [systems.length, "systems", "/consoles.html"],
    [cibCount, "complete", "cond:cib"],
    [looseCount, "loose", "cond:"],
    [beat, "beaten", "beat:beaten"],
    [pct + "%", "of beatable", null]   /* no-ending games are left out of "beatable" */
  ].map(([n, l, go]) => go
      ? `<a class="score go" href="${go.includes(":") ? "#" : go}" data-go="${go}"><b>${n}</b><span>${l}</span></a>`
      : `<div class="score"><b>${n}</b><span>${l}</span></div>`
  ).join("");
}

document.getElementById("scores").addEventListener("click", e => {
  const a = e.target.closest("a[data-go]"); if (!a) return;
  const go = a.dataset.go;
  if (!go.includes(":")) return;          /* a real page, let the link work */
  e.preventDefault();
  const [kind, val] = go.split(":");
  if (kind === "cond") { condFilter = val; beatFilter = "all"; }
  else { beatFilter = val; condFilter = "all"; }
  filterBox.querySelectorAll(".chip").forEach(c => {
    if (c.dataset.beat !== undefined) c.setAttribute("aria-pressed", c.dataset.beat === beatFilter);
    else c.setAttribute("aria-pressed", c.dataset.cond === condFilter);
  });
  render();
  document.getElementById("results").scrollIntoView({behavior:"smooth", block:"start"});
});

const FILTERS = [["all","Everything"],["cib","Complete in box"],["","Loose"],["part","Missing a piece"]];
const BEATFILTERS = [["beaten","Beaten"],["unbeaten","Not beaten"],["endless","No ending"]];
const filterBox = document.getElementById("filters");
filterBox.innerHTML =
  FILTERS.map(([v,l]) =>
    `<button class="chip" type="button" data-cond="${v}" aria-pressed="${v==="all"}">${l}</button>`).join("") +
  BEATFILTERS.map(([v,l]) =>
    `<button class="chip" type="button" data-beat="${v}" aria-pressed="false">${l}</button>`).join("");
filterBox.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  if (b.dataset.beat) {
    beatFilter = (beatFilter === b.dataset.beat) ? "all" : b.dataset.beat;
  } else {
    condFilter = b.dataset.cond;
  }
  filterBox.querySelectorAll(".chip").forEach(c => {
    if (c.dataset.beat) c.setAttribute("aria-pressed", c.dataset.beat === beatFilter);
    else c.setAttribute("aria-pressed", c.dataset.cond === condFilter);
  });
  render();
});

function showView(next){
  view = next;
  document.querySelectorAll("#viewtoggle button")
    .forEach(x => x.setAttribute("aria-pressed", x.dataset.view === view));
  const order = document.getElementById("yearorder");
  if (order) order.hidden = view !== "year";
}
function scrollShelf(id){
  const target = (id && document.getElementById(id)) ||
    document.getElementById("hpShelfH") ||
    document.getElementById("results");
  if (target) target.scrollIntoView({behavior:"smooth", block:"start"});
}
/* #nes (and the series / genre / year ids) still open that row, including links from other pages. */
function applyHash(){
  const id = decodeURIComponent((location.hash || "").replace(/^#/, ""));
  if (!id) return false;
  if (id === "results" || id === "viewtoggle" || id === "full-shelf" || id === "theshelf" || id === "hpShelfH") {
    return "scroll";
  }
  if (id === "recently-added" || id === "added" || id === "earlier-added") {
    if (view !== "added") showView("added");
    selectedId = id === "earlier-added" ? "earlier-added" : "recently-added";
    return true;
  }
  let next = null;
  if (systems.some(s => s.id === id)) next = "system";
  else if (series.some(s => s.id === id)) next = "franchise";
  else if (genres.some(s => s.id === id)) next = "genre";
  else if (id === "y-unknown" || /^y-\d{4}$/.test(id)) next = "year";
  else return false;
  if (view !== next) showView(next);
  selectedId = id;
  return true;
}
function onShelfHash(){
  const prev = view + ":" + selectedId;
  const hit = applyHash();
  if (!hit) return;
  if (hit !== "scroll" && view + ":" + selectedId === prev) {
    scrollShelf(selectedId);
    return;
  }
  if (hit !== "scroll") render();
  scrollShelf(hit === "scroll" ? "hpShelfH" : selectedId);
}
window.addEventListener("hashchange", onShelfHash);
window.addEventListener("popstate", onShelfHash);

function ensureSelected(){
  const list = groups();
  if (!list.length) { selectedId = null; return null; }
  if (!list.some(s => s.id === selectedId)) selectedId = list[0].id;
  return list.find(s => s.id === selectedId);
}
function drawRail(){
  ensureSelected();
  document.getElementById("rail").innerHTML = groups().map(s =>
    `<li><a href="#${s.id}" style="--c:${s.color};--ink:${s.ink}"${s.id === selectedId ? ' aria-current="true"' : ""}>${esc(s.name)}<em>${s.games.length}</em></a></li>`).join("");
  const cur = document.querySelector('#rail a[aria-current="true"]');
  if (!cur) return;
  const rail = document.getElementById("rail");
  if (rail.scrollWidth > rail.clientWidth + 8) {
    const left = cur.offsetLeft, right = left + cur.offsetWidth;
    if (left < rail.scrollLeft || right > rail.scrollLeft + rail.clientWidth)
      rail.scrollLeft = Math.max(0, left - 8);
  }
  const nav = cur.closest("nav");
  if (nav && nav.scrollHeight > nav.clientHeight + 8) {
    const c = cur.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (c.top < n.top || c.bottom > n.bottom) nav.scrollTop += c.top - n.top - 8;
  }
}
document.getElementById("rail").addEventListener("click", e => {
  const a = e.target.closest("a[href^='#']");
  if (!a) return;
  e.preventDefault();
  const id = decodeURIComponent(a.getAttribute("href").slice(1));
  if (!groups().some(s => s.id === id)) return;
  selectedId = id;
  collapsed.delete(id);
  render();
  scrollShelf(id);
});

const results = document.getElementById("results");
const verdict = document.getElementById("verdict");

function matches(g) {
  if (condFilter !== "all" && g.cls !== condFilter) return false;
  if (beatFilter === "beaten" && !isBeaten(g)) return false;
  /* Not beaten is a to-do list, so games with no ending stay out of it. */
  if (beatFilter === "unbeaten" && (isBeaten(g) || isEndless(g))) return false;
  if (beatFilter === "endless" && !isEndless(g)) return false;
  if (query && !qMatch(g)) return false;
  return true;
}

const collapsed = new Set();

function toggleShelf(head){
  const sec = head.closest("section.shelf");
  if (!sec || query) return;
  const shut = sec.classList.toggle("shut");
  head.setAttribute("aria-expanded", String(!shut));
  if (shut) collapsed.add(sec.id); else collapsed.delete(sec.id);
}

function render() {
  drawRail();
  const html = groups().map(s => {
    const hits = s.games.filter(matches);
    if (!hits.length) return "";
    const shut = !query && collapsed.has(s.id);
    return `<section class="shelf${shut?" shut":""}" id="${s.id}" style="--c:${s.color};--ink:${s.ink}">
      <div class="shelfhead" role="button" tabindex="0" aria-expanded="${!shut}">
        <h2><span class="caret">\u25be</span> ${esc(s.name)}</h2>
        <p>${hits.length} of ${s.games.length}</p></div>
      <ol class="games">${hits.map(g =>
        `<li data-slug="${slug(g)}" data-beatkey="${esc(g.title.toLowerCase())}"${s.showSys ? ` style="--c:${g.color}"` : ""}>` +
        `<img class="shot" loading="lazy" ${shotAttrs(slug(g))} alt="${esc(g.title)}">` +
        `<i class="mark ${g.cls}"></i>` +
        `<i class="beat${isBeaten(g) ? " on" : isEndless(g) ? " endless" : ""}"></i>` +
        (isCompleted(g) ? `<i class="hundo" title="100% complete">100%</i>` : "") +
        `<span class="title"><a href="${gamePage(g)}">${esc(g.title)}</a></span>` +
        (s.showSys ? `<span class="sysflag">${esc(g.system)}</span>` : "") +
        (videoFor(g) ? `<a class="play" href="${videoFor(g)}" target="_blank" rel="noopener" title="ASMR short on YouTube">&#9654;</a>` : "") +
        `<span class="cond">${esc(g.cond)}</span></li>`
      ).join("")}</ol>
    </section>`;
  }).join("");
  results.innerHTML = html || `<p class="empty">Nothing on the shelf matches that.</p>`;
  drawScores();
  updateVerdict();
}

/* Every game has its own page (built by tools/build_game_pages.py). */
function gamePage(g){ return "/game/" + slug(g) + ".html"; }

function extras(g){
  const k = nkey(g.title), out = [`<a href="${gamePage(g)}">Game page</a>`];
  const r = REVIEWED[k + "|" + g.system] || REVIEWED[k];
  if (r) out.push(`<a href="/reviews.html#r-${r[0]}">Reviewed ${r[1]}/5 &middot; No. ${r[0]}</a>`);
  const ranks = RANKED[k];
  if (ranks) {
    const best = ranks.slice().sort((a,b) => a[1] - b[1])[0];
    out.push(`<a href="/rankings.html#game=${encodeURIComponent(g.title)}">No. ${best[1]} &middot; ${best[0]}</a>`);
    if (ranks.length > 1)
      out.push(`<a href="/rankings.html#game=${encodeURIComponent(g.title)}">on ${ranks.length} lists</a>`);
  }
  if (isBeaten(g)) out.push(`<span class="done">Beaten</span>`);
  if (isCompleted(g)) out.push(`<span class="hundo">100%</span>`);
  else if (isEndless(g)) out.push(`<span>No ending</span>`);
  const vid = videoFor(g);
  if (vid) out.push(`<a href="${vid}" target="_blank" rel="noopener">ASMR short</a>`);
  const ann = anniversary(g);
  if (ann) out.push(`<a class="${ann.soon?"soon":""}" href="/anniversaries.html">${ann.text}</a>`);
  return out.length ? `<div class="vextra">${out.join("")}</div>` : "";
}

function updateVerdict() {
  if (!query) { verdict.className = ""; verdict.innerHTML = ""; return; }
  const hits = all.filter(qMatch);
  const sysOnly = Q && Q.sys && !Q.rs && !all.some(g => g.key.includes(Q.text) || g.sk.includes(Q.ts));
  const cons = HARDWARE.filter(h => h.key.includes(query) || (Q.ts.length > 2 && h.sk.includes(Q.ts)) || (sysOnly && h.shelf === Q.sys));
  const med  = MEDIA_INDEX.filter(m => m.key.includes(query) || (Q.ts.length > 2 && m.sk.includes(Q.ts)));
  if (!hits.length && !cons.length && !med.length) {
    verdict.className = "on";
    verdict.innerHTML = `<div class="vbox" style="--hit:#8e93a2">
      <p class="vhead">Not on the shelf</p>
      <p style="margin:0;color:var(--dim)">No match for "${esc(query)}".</p></div>`;
    return;
  }
  verdict.className = "on";
  const tint = hits.length ? hits[0].color : "#ff4b3e";
  const head = !hits.length && cons.length ? (cons.length === 1 ? "That's a console" : "Those are consoles")
             : !hits.length ? (med.length === 1 ? "Not a game, but yes" : "Not games, but yes")
             : hits.length === 1 ? "Got it" : `Got it &times;${hits.length}`;
  verdict.innerHTML = `<div class="vbox" style="--hit:${tint}">
    <p class="vhead">${head}</p>
    <ul class="vlist">` +
    cons.map(h => {
      const shelf = systems.find(s => s.name === h.shelf);
      return `<li><strong>${esc(h.name)}</strong><br><span class="sys">Console` +
        (shelf ? ` &middot; ${shelf.games.length} games on the shelf` : "") + `</span>` +
        `<div class="vextra">` + (shelf && CONSOLE_PAGES.has(shelf.id) ? `<a href="/console/${CONSOLE_PAGES.get(shelf.id)}.html">All ${esc(shelf.name)} games</a>` : "") +
        `<a href="/consoles.html">See the consoles</a>` +
        (shelf ? `<a href="#${shelf.id}">Go to the shelf</a>` : "") + `</div></li>`;
    }).join("") +
    hits.slice(0, 8).map(g =>
      `<li><strong>${esc(g.title)}</strong><br><span class="sys">${esc(g.system)} &middot; ${esc(g.cond)}</span>${extras(g)}</li>`
    ).join("") +
    (hits.length > 8 ? `<li><span class="sys">and ${hits.length - 8} more on the shelves below</span></li>` : "") +
    med.slice(0, 6).map(m =>
      `<li><strong>${esc(m.t)}</strong><br><span class="sys">${esc(m.f)} &middot; ${esc(m.k)}</span>` +
      `<div class="vextra"><a href="/${m.p}">On the ${m.k === "film" ? "movies" : m.k === "tv" ? "TV" :
        m.k === "music" ? "music" : m.k === "board game" ? "board games" : m.k === "book" ? "books" : m.k === "trading card" ? "trading cards" : "comics & books"} shelf</a></div></li>`).join("") +
    (med.length > 6 ? `<li><span class="sys">and ${med.length - 6} more elsewhere on the site</span></li>` : "") +
    `</ul></div>`;
}

const qEl = document.getElementById("q");
if (qEl) qEl.addEventListener("input", () => { query = fold(qEl.value.trim()); Q = parseQuery(qEl.value); render(); });

var luckyBtn = document.getElementById("lucky");
if (luckyBtn) luckyBtn.addEventListener("click", () => {
  const g = all[Math.floor(Math.random() * all.length)];
  qEl.value = ""; query = ""; Q = null; condFilter = "all";
  filterBox.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.cond === "all"));
  render();
  verdict.className = "on";
  verdict.innerHTML = pullCard(g, "Random pull", `${esc(g.system)} &middot; ${esc(g.cond)}`);
});

/* Hero search is wired by /js/site-header.js to the site-wide Content Router. */

document.getElementById("viewtoggle").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.dataset.view === view) return;
  showView(b.dataset.view);
  selectedId = null;
  collapsed.clear();
  render();
});
const yearOrderEl = document.getElementById("yearorder");
if (yearOrderEl) yearOrderEl.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.dataset.order === yearOrder) return;
  yearOrder = b.dataset.order;
  yearOrderEl.querySelectorAll("button")
    .forEach(x => x.setAttribute("aria-pressed", x.dataset.order === yearOrder));
  selectedId = null;
  render();
});
results.addEventListener("click", e => {
  const head = e.target.closest(".shelfhead");
  if (head) toggleShelf(head);
});
results.addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const head = e.target.closest(".shelfhead");
  if (!head) return;
  e.preventDefault();
  toggleShelf(head);
});

const lb = document.getElementById("lightbox");
document.addEventListener("click", e => {
  const shot = e.target.closest(".shot");
  if (shot) { lb.querySelector("img").src = shot.src; lb.classList.add("on"); return; }
  if (e.target.closest(".lightbox")) lb.classList.remove("on");
});
document.addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("on"); });

/* ---------------------------------------------------------------
   Click a box to tick a game. Then hit Save to site.
   Saving commits straight to your repo, so it's live in a minute.
   First save asks for a GitHub token once and remembers it.
   --------------------------------------------------------------- */
const REPO_OWNER  = "NostalgiaPro";
const REPO_NAME   = "collection";
const REPO_BRANCH = "main";
const REPO_FILE   = "data/catalog-home.js";

const savebar = document.getElementById("savebar");
const savemsg = document.getElementById("savemsg");
const saveBtn = document.getElementById("saveBtn");

function beatKey(g){ return g.title.toLowerCase(); }

/* Empty -> beaten -> no ending -> empty. */
results.addEventListener("click", e => {
  const box = e.target.closest(".beat");
  if (!box || !EDIT) return;
  const li = box.closest("li[data-slug]");
  const key = li.dataset.beatkey;
  if (BEATEN_SET.has(key)) {            /* beaten -> no ending */
    BEATEN_SET.delete(key); ENDLESS_SET.add(key);
  } else if (ENDLESS_SET.has(key)) {    /* no ending -> empty */
    ENDLESS_SET.delete(key);
  } else {                              /* empty -> beaten */
    BEATEN_SET.add(key);
  }
  box.classList.toggle("on", BEATEN_SET.has(key));
  box.classList.toggle("endless", ENDLESS_SET.has(key));
  backup();
  drawScores();
  showBar();
});

function sameSet(a,b){
  if (a.size !== b.size) return false;
  for (const k of a) if (!b.has(k)) return false;
  return true;
}
function dirty(){
  return !sameSet(BEATEN_SET, PUBLISHED) || !sameSet(ENDLESS_SET, PUBLISHED_E);
}
function showBar(){
  if (!EDIT) return;
  savebar.classList.toggle("on", dirty());
  savemsg.textContent = BEATEN_SET.size + " beaten, " +
                        ENDLESS_SET.size + " no ending, not saved yet";
  saveBtn.disabled = false;
  saveBtn.textContent = "Save to site";
}

document.getElementById("undoBtn").addEventListener("click", () => {
  let n = 0;
  for (const k of BEATEN_SET) if (!PUBLISHED.has(k)) n++;
  for (const k of PUBLISHED) if (!BEATEN_SET.has(k)) n++;
  for (const k of ENDLESS_SET) if (!PUBLISHED_E.has(k)) n++;
  for (const k of PUBLISHED_E) if (!ENDLESS_SET.has(k)) n++;
  if (!confirm("Throw away " + n + " unsaved change" + (n === 1 ? "" : "s") +
               " and go back to what's on the site? This can't be undone.")) return;
  BEATEN_SET = new Set(PUBLISHED);
  ENDLESS_SET = new Set(PUBLISHED_E);
  backup();
  render();
  savebar.classList.remove("on");
});

function token(){
  let t = localStorage.getItem("np-gh-token");
  if (!t) {
    t = prompt(
      "One-time setup.\n\n" +
      "Paste your GitHub token. Make one at github.com/settings/tokens , " +
      "fine-grained, repository access limited to 'collection', " +
      "with Contents set to Read and write.\n\n" +
      "It stays in this browser and is never shown on the page."
    );
    if (t) localStorage.setItem("np-gh-token", t.trim());
  }
  return t && t.trim();
}

saveBtn.addEventListener("click", async () => {
  const t = token();
  if (!t) return;
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving";
  savemsg.textContent = "Talking to GitHub";
  const api = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${REPO_FILE}`;
  const head = { Authorization: "Bearer " + t, Accept: "application/vnd.github+json" };
  try {
    const cur = await fetch(api + "?ref=" + REPO_BRANCH, { headers: head });
    if (cur.status === 401 || cur.status === 403) {
      localStorage.removeItem("np-gh-token");
      throw new Error("GitHub rejected that token. Click Save again to enter a new one.");
    }
    if (!cur.ok) throw new Error("Could not read the file from GitHub (" + cur.status + ").");
    const meta = await cur.json();
    let text = new TextDecoder().decode(
      Uint8Array.from(atob(meta.content.replace(/\n/g, "")), c => c.charCodeAt(0))
    );

    const list = [...BEATEN_SET].sort().join("\n");
    const block = /(?:const|var) BEATEN = `[\s\S]*?`;/;
    if (!block.test(text)) throw new Error("Could not find the beaten list in the file on GitHub.");
    text = text.replace(block, "var BEATEN = `\n" + list + "\n`;");

    /* COMPLETED (100%) is edited by hand and never rewritten here; make sure
       the file still has it before and after so a save can't drop it. */
    const cblock = /(?:const|var) COMPLETED = `[\s\S]*?`;/;
    const hadCompleted = cblock.test(text);

    const elist = [...ENDLESS_SET].sort().join("\n");
    const eblock = /(?:const|var) NO_ENDING = `[\s\S]*?`;/;
    if (!eblock.test(text)) throw new Error("Could not find the no-ending list in the file on GitHub.");
    text = text.replace(eblock, "var NO_ENDING = `\n" + elist + "\n`;");

    if (hadCompleted && !cblock.test(text))
      throw new Error("Save stopped: it would have lost the 100% list.");

    /* The file is well over 100KB, so encode in chunks - spreading the whole
       byte array into one call blows the argument limit. */
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 8192)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));

    const body = {
      message: "beaten: " + BEATEN_SET.size + " / no ending: " + ENDLESS_SET.size,
      content: btoa(bin),
      sha: meta.sha,
      branch: REPO_BRANCH
    };
    const put = await fetch(api, { method: "PUT", headers: head, body: JSON.stringify(body) });
    if (!put.ok) throw new Error("GitHub refused the save (" + put.status + ").");

    PUBLISHED.clear();
    for (const k of BEATEN_SET) PUBLISHED.add(k);
    PUBLISHED_E.clear();
    for (const k of ENDLESS_SET) PUBLISHED_E.add(k);
    try { localStorage.removeItem(DRAFT); localStorage.removeItem(DRAFT_E); } catch (err) {}
    savebar.classList.remove("on");
    saveBtn.disabled = false;
    saveBtn.textContent = "Save to site";
  } catch (err) {
    savemsg.textContent = err.message;
    saveBtn.disabled = false;
    saveBtn.textContent = "Try again";
  }
});

window.addEventListener("beforeunload", e => {
  if (dirty()) { e.preventDefault(); e.returnValue = ""; }
});

/* Site-wide search lives in the sticky header. ?find= is handled there. */

/* Browse by console: one chip per shelf, to its console page when it has one
   (/console/<id>.html), otherwise straight to that row of the shelf. */
function drawConsoleChips(){
  const box = document.getElementById("consoleChips");
  if (!box) return;
  box.innerHTML = systems.filter(s => s.games.length).map(s => {
    const page = CONSOLE_PAGES.get(s.id);
    const href = page ? `/console/${page}.html` : `#${s.id}`;
    return `<a href="${href}" style="--c:${s.color}"${page ? "" : ` data-open="${s.id}"`}><span>${esc(s.name)}</span><em>${s.games.length}</em></a>`;
  }).join("");
  box.addEventListener("click", e => {
    const a = e.target.closest("a[data-open]"); if (!a) return;
    if (view !== "system") showView("system");
    selectedId = a.dataset.open;
    render();
  });
}

const openedFromHash = applyHash();
drawRail();
drawConsoleChips();
render();
if (openedFromHash) {
  scrollShelf(openedFromHash === "scroll" ? "hpShelfH" : selectedId);
}

/* Browse by console is a disclosure on a phone and a plain heading on desktop. */
(function(){
  var det = document.querySelector(".hp-cons-details");
  var sum = document.getElementById("hpConsH");
  if (!det || !sum || !window.matchMedia) return;
  var mq = matchMedia("(min-width:700px)");
  function sync(){
    if (mq.matches) { det.open = true; sum.tabIndex = -1; }
    else sum.tabIndex = 0;
  }
  sync();
  if (mq.addEventListener) mq.addEventListener("change", sync);
  else if (mq.addListener) mq.addListener(sync);
})();
