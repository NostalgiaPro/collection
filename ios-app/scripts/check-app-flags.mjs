import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");

const checks = [
  ["growth.js", /app=ios/, "collection pages detect app=ios"],
  ["growth.js", /NostalgiaProShelf/, "collection pages detect the iOS user agent"],
  ["growth.js", /scrubStoreLinks/, "collection pages retarget itch.io links"],
  ["growth.css", /np-ios-app a\[href\*="itch\.io"\]/, "iOS app CSS hides leftover itch.io links"],
  ["growth.css", /\/pages\/donate/, "donate URLs hide inside the app"],
  ["arcade/shared/config.js", /app=ios/, "arcade config detects app=ios"],
  ["arcade/shared/config.js", /scrubIosLinks/, "arcade hub retargets itch.io links"],
  ["arcade/shared-b2/config.js", /app=ios/, "older arcade config detects app=ios"],
  ["arcade/seasonal.js", /app=ios/, "seasonal hub detects app=ios"],
  ["arcade/trophies/shelf.js", /app=ios/, "trophy shelf detects app=ios"],
  ["play/js/config.js", /HIDE_STORE/, "demo hides the paid-game link"],
  ["play/js/game.js", /HIDE_STORE/, "demo title screen skips the buy line"],
  ["play/js/intro.js", /hideStore/, "demo ending skips the buy button"],
  ["ios-app/capacitor.config.json", /com\.thenostalgiapro\.shelf/, "bundle id matches Android"],
  ["ios-app/ios/App/App/CapacitorView.swift", /\/arcade\/index\.html/, "iOS opens the arcade"],
  ["ios-app/android/app/src/main/java/com/thenostalgiapro/shelf/MainActivity.java", /loadLocal\("\/index\.html"\)/, "Android shelf route is the bundled home page"],
  ["ios-app/capacitor.config.json", /NostalgiaProShelf/, "user agent token is set"],
];

let failed = 0;
for (const [file, pattern, label] of checks) {
  const text = read(file);
  if (!pattern.test(text)) {
    console.error(`MISSING: ${label} (${file})`);
    failed += 1;
  }
}

const plist = read("ios-app/ios/App/App/Info.plist");
for (const needle of ["com.thenostalgiapro.shelf.arcade", "nostalgiapro", "Nostalgia Pro", "UIInterfaceOrientationPortrait"]) {
  if (!plist.includes(needle)) {
    console.error(`Info.plist missing ${needle}`);
    failed += 1;
  }
}
if (plist.includes("UIInterfaceOrientationLandscapeLeft")) {
  console.error("Info.plist still allows landscape; v1 is portrait iPhone");
  failed += 1;
}
if (plist.includes("Daily Shelf")) {
  console.error("Info.plist still has a Daily Shelf quick action");
  failed += 1;
}
const gradle = read("ios-app/android/app/build.gradle");
if (!gradle.includes("versionCode 102")) {
  console.error("Android versionCode must be 102, above the Play release 101");
  failed += 1;
}
if (!gradle.includes('applicationId "com.thenostalgiapro.shelf"')) {
  console.error("Android applicationId is not com.thenostalgiapro.shelf");
  failed += 1;
}
const activity = read("ios-app/android/app/src/main/java/com/thenostalgiapro/shelf/MainActivity.java");
if (activity.includes("Daily Shelf") || activity.includes('loadLocal("/daily.html")')) {
  console.error("Android shell still opens Daily Shelf");
  failed += 1;
}

const pbx = read("ios-app/ios/App/App.xcodeproj/project.pbxproj");
if (!pbx.includes("com.thenostalgiapro.shelf")) {
  console.error("Xcode project bundle id was not updated");
  failed += 1;
}
if (pbx.includes('TARGETED_DEVICE_FAMILY = "1,2"')) {
  console.error("Xcode project still targets iPad");
  failed += 1;
}

if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log(`App-flag checks passed (${checks.length} source checks).`);
