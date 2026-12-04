import { api } from "./asc.mjs";
const VER = process.env.VER || "1.0.1";
const NOTES = "Fixes arcade games not opening on iPhone.";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const app = (await api("GET", "/v1/apps?filter[bundleId]=com.thenostalgiapro.shelf")).json.data[0];
console.log("APP", app.id);
// 1. newest build
let build;
for (let i = 0; i < 40; i++) {
  const b = await api("GET", `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`);
  const list = b.json.data || [];
  for (const x of list) console.log("BUILD", x.id, "v" + x.attributes.version, x.attributes.processingState, x.attributes.uploadedDate);
  build = list.find((x) => Number(x.attributes.version) > 2);
  if (build && build.attributes.processingState === "VALID") break;
  if (build && ["FAILED", "INVALID"].includes(build.attributes.processingState)) { console.log("BUILD FAILED"); process.exit(1); }
  console.log("waiting for processing..."); await sleep(30000);
}
if (!build || build.attributes.processingState !== "VALID") { console.log("build not ready"); process.exit(1); }
console.log("USING build", build.attributes.version);
// 2. version
const vs = await api("GET", `/v1/apps/${app.id}/appStoreVersions?limit=20`);
let ver = (vs.json.data || []).find((x) => x.attributes.versionString === VER && x.attributes.platform === "IOS");
if (!ver) {
  const c = await api("POST", "/v1/appStoreVersions", { data: { type: "appStoreVersions", attributes: { platform: "IOS", versionString: VER, releaseType: "AFTER_APPROVAL" }, relationships: { app: { data: { type: "apps", id: app.id } } } } });
  ver = c.json.data;
  if (!ver) process.exit(1);
}
console.log("VERSION", ver.id, ver.attributes.versionString, ver.attributes.appStoreState);
// 3. what's new, all localizations
const locs = await api("GET", `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`);
for (const l of locs.json.data || []) {
  const r = await api("PATCH", `/v1/appStoreVersionLocalizations/${l.id}`, { data: { type: "appStoreVersionLocalizations", id: l.id, attributes: { whatsNew: NOTES } } });
  console.log("WHATSNEW", l.attributes.locale, r.status);
}
// 4. attach build
const ab = await api("PATCH", `/v1/appStoreVersions/${ver.id}/relationships/build`, { data: { type: "builds", id: build.id } });
console.log("ATTACH", ab.status);
// encryption compliance
if (build.attributes.usesNonExemptEncryption === null || build.attributes.usesNonExemptEncryption === undefined) {
  const e = await api("PATCH", `/v1/builds/${build.id}`, { data: { type: "builds", id: build.id, attributes: { usesNonExemptEncryption: false } } });
  console.log("ENCRYPTION", e.status);
}
// 5. submit
const subs = await api("GET", `/v1/apps/${app.id}/reviewSubmissions?filter[state]=READY_FOR_REVIEW&filter[platform]=IOS`);
let sub = subs.json.data?.[0];
if (!sub) sub = (await api("POST", "/v1/reviewSubmissions", { data: { type: "reviewSubmissions", attributes: { platform: "IOS" }, relationships: { app: { data: { type: "apps", id: app.id } } } } })).json.data;
console.log("SUBMISSION", sub?.id);
const items = await api("GET", `/v1/reviewSubmissions/${sub.id}/items`);
if (!(items.json.data || []).length) {
  const it = await api("POST", "/v1/reviewSubmissionItems", { data: { type: "reviewSubmissionItems", relationships: { reviewSubmission: { data: { type: "reviewSubmissions", id: sub.id } }, appStoreVersion: { data: { type: "appStoreVersions", id: ver.id } } } } });
  console.log("ITEM", it.status);
}
const sb = await api("PATCH", `/v1/reviewSubmissions/${sub.id}`, { data: { type: "reviewSubmissions", id: sub.id, attributes: { submitted: true } } });
console.log("SUBMIT", sb.status, sb.json.data?.attributes?.state);
