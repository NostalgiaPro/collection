// App Store Connect API helper. Reads key from env; never prints it.
import { createPrivateKey, sign } from "node:crypto";
const { KEY_ID, ISSUER_ID, API_KEY } = { KEY_ID: process.env.APP_STORE_CONNECT_KEY_ID, ISSUER_ID: process.env.APP_STORE_CONNECT_ISSUER_ID, API_KEY: process.env.APP_STORE_CONNECT_API_KEY };
const b64 = (b) => Buffer.from(b).toString("base64url");
function token() {
  const h = b64(JSON.stringify({ alg: "ES256", kid: KEY_ID, typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const p = b64(JSON.stringify({ iss: ISSUER_ID, iat: now, exp: now + 1000, aud: "appstoreconnect-v1" }));
  const sig = sign("sha256", Buffer.from(h + "." + p), { key: createPrivateKey(API_KEY), dsaEncoding: "ieee-p1363" });
  return h + "." + p + "." + b64(sig);
}
export async function api(method, path, body) {
  const r = await fetch("https://api.appstoreconnect.apple.com" + path, {
    method, headers: { Authorization: "Bearer " + token(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  let j; try { j = t ? JSON.parse(t) : {}; } catch { j = { raw: t.slice(0, 500) }; }
  if (!r.ok) { console.log("HTTP", r.status, method, path, JSON.stringify(j.errors || j).slice(0, 1500)); }
  return { status: r.status, json: j };
}
