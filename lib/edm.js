// Printful Embedded Design Maker (EDM) integration.
//
// The EDM is a white-label component of Printful's designer. It requires a
// token with the "Embedded Designer" extension and a nonce from the nonce
// endpoint. The nonce endpoint needs the product_templates/write scope,
// which the main Printful token does not grant.
//
// Honest state: the nonce fetch fails with 403 until the enterprise form is
// submitted and a scoped token is created. The design page degrades to the
// built-in panel until then.

import { readFileSync } from "node:fs";
import https from "node:https";

const TTL = 60 * 1000;
let nonceCache = null;
let nonceAt = 0;

function env() {
  if (env._cache) return env._cache;
  const out = {};
  try {
    for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* no .env */ }
  env._cache = out;
  return out;
}

function nonceToken() {
  const fromProcess = (process.env.EDM_API_TOKEN || process.env.PRINTFUL_API_TOKEN || "").trim();
  if (fromProcess) return fromProcess;
  const fromFile = (env().EDM_API_TOKEN || env().PRINTFUL_API_TOKEN || "").trim();
  return fromFile || "";
}

function post(token, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: "api.printful.com",
        path: "/embedded-designer/nonces",
        method: "POST",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let data = null;
          try { data = JSON.parse(text); } catch { /* keep text */ }
          resolve({ status: res.statusCode, data, text });
        });
      }
    );
    req.on("error", reject);
    req.setTimeout(15000, () => req.destroy(new Error("nonce request timed out")));
    req.write(body);
    req.end();
  });
}

// Fetch (and cache briefly) the nonce. Returns { nonce, expires_at } or { error }.
export async function getNonce(templateId) {
  if (nonceCache && Date.now() - nonceAt < TTL) return nonceCache;

  const token = nonceToken();
  if (!token) return { error: "missing token" };

  const body = JSON.stringify(templateId ? { template_id: templateId } : {});
  let res;
  try {
    res = await post(token, body);
  } catch (err) {
    return { error: err.message };
  }

  if (res.status === 200 && res.data && res.data.nonce) {
    nonceCache = { nonce: res.data.nonce, expires_at: res.data.expires_at || null, source: "printful" };
    nonceAt = Date.now();
    return nonceCache;
  }

  // Honest passthrough of the failure — no invented nonce.
  const reason = res.data && res.data.error && res.data.error.message
    ? res.data.error.message
    : (res.data && res.data.result ? res.data.result : "request failed");
  return { error: reason, status: res.status };
}

// The EDM embed URL is best-effort — the exact embed path is not yet verified
// against live Printful docs. Revisit with the enterprise access grant.
export function embedUrl(nonce) {
  if (!nonce) return null;
  return "https://www.printful.com/design/embedded/?nonce=" + encodeURIComponent(nonce);
}