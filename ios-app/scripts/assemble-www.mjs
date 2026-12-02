import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const repo = path.resolve(appRoot, "..");
const www = path.join(appRoot, "www");

const skipRoot = new Set([
  ".git",
  ".github",
  "ios-app",
  "node_modules",
  "tools",
  "np2-test",
  "arcade-test",
  "play-test",
  "home-test",
  "eras-test",
  "growth-test",
  "preview",
  "game-card-test",
  "_site",
]);

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

for (const name of readdirSync(repo)) {
  if (name.startsWith(".") && name !== ".nojekyll") continue;
  if (skipRoot.has(name)) continue;
  cpSync(path.join(repo, name), path.join(www, name), { recursive: true, dereference: true });
}

function dropLegacy(dir) {
  if (!statExists(dir)) return;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    let st;
    try { st = statSync(full); } catch { continue; }
    if (!st.isDirectory()) continue;
    if (name.startsWith("legacy")) rmSync(full, { recursive: true, force: true });
    else dropLegacy(full);
  }
}

function statExists(p) {
  try { statSync(p); return true; } catch { return false; }
}

dropLegacy(path.join(www, "arcade"));
cpSync(path.join(appRoot, "overlay", "offline.html"), path.join(www, "offline.html"));

function measure(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      const sub = measure(full);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      bytes += st.size;
    }
  }
  return { files, bytes };
}

const size = measure(www);
const required = [
  "index.html",
  "daily.html",
  "lists.html",
  "reviews.html",
  "anniversaries.html",
  "onthisday.html",
  "offline.html",
  "arcade/index.html",
  "arcade/hub-v2.js",
  "arcade/shared/config.js",
  "arcade/shelf-links/index.html",
  "arcade/shelf-links/game.js",
  "play/index.html",
  "play/js/game.js",
  "growth.js",
  "sw.js",
];
const missing = required.filter((rel) => !statExists(path.join(www, rel)));
if (missing.length) {
  console.error("Bundle is missing:", missing.join(", "));
  process.exit(1);
}

const info = {
  files: size.files,
  bytes: size.bytes,
  megabytes: Math.round((size.bytes / 1024 / 1024) * 10) / 10,
  note: "Shelf, lists, dates, arcade games, demo, and photos are copied into the app. Test builds and legacy arcade copies are left out.",
};
writeFileSync(path.join(www, "bundle-info.json"), JSON.stringify(info, null, 2));
console.log(`Assembled ${info.files} files, ${info.megabytes} MB -> ${www}`);
