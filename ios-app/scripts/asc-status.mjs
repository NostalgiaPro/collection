import { api } from "./asc.mjs";
const apps = await api("GET", "/v1/apps?filter[bundleId]=com.thenostalgiapro.shelf");
const app = apps.json.data?.[0];
if (!app) { console.log("no app", JSON.stringify(apps.json).slice(0,300)); process.exit(1); }
console.log("APP", app.id, app.attributes.name);
const v = await api("GET", `/v1/apps/${app.id}/appStoreVersions?limit=10`);
for (const x of v.json.data || []) console.log("VERSION", x.id, x.attributes.versionString, x.attributes.appStoreState, x.attributes.platform, x.attributes.releaseType);
const b = await api("GET", `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=10`);
for (const x of b.json.data || []) console.log("BUILD", x.id, "v"+x.attributes.version, x.attributes.processingState, x.attributes.uploadedDate, "expired="+x.attributes.expired);
const s = await api("GET", `/v1/apps/${app.id}/reviewSubmissions?limit=5`);
for (const x of s.json.data || []) console.log("SUBMISSION", x.id, x.attributes.state, x.attributes.submittedDate);
