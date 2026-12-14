// Delete the trimmed products from the Printful sync store (user-approved 2026-12)
// Usage: node scripts/printful-delete.mjs
import { readFileSync } from "node:fs";
import https from "node:https";

const ENV = {};
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) ENV[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const TOKEN = ENV.PRINTFUL_API_TOKEN;
const IDS = [
  505082503, 505082505, 505082509, 505082511, 505082685, 505082689, 505082705,
  505157312, 505157325, 505157340, 505157348, 505157352, 505157782, 505157804,
  505157985, 505158002, 505158011, 505158536, 505158542, 505158555, 505158600,
  505158626, 505158674, 505159334, 505159345, 505159355, 505159422, 505159443,
  505159467, 505159480, 505159489, 505159951, 505159956, 505159963, 505159973,
  505159990, 505160015, 505160038, 505160054, 505161133, 505161136, 505161138,
  505161167, 505161175, 505161178, 505161182, 505161439, 505161442, 505161444,
  505161633, 505161635, 505161638, 505161658, 505161682, 505161717, 505161722,
  505161739, 505161953, 505161956, 505161957, 505161980, 505161983, 505161994,
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function req(method, path, attempt = 1) {
  return new Promise((resolve, reject) => {
    const r = https.request(
      { host: "api.printful.com", path, method, headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" } },
      (resp) => { let d = ""; resp.on("data", (c) => d += c); resp.on("end", () => resolve({ status: resp.statusCode, body: d })); }
    );
    r.on("error", reject); r.end();
  }).then(async (r) => {
    if (r.status === 429 && attempt <= 3) { await sleep(70000); return req(method, path, attempt + 1); }
    if (r.status === 500 && attempt <= 3) { await sleep(5000); return req(method, path, attempt + 1); }
    return r;
  });
}

let ok = 0, fail = 0;
const failures = [];
for (const id of IDS) {
  const r = await req("DELETE", `/sync/products/${id}`);
  const body = (r.body || "").slice(0, 200).replace(/\s+/g, " ");
  if (r.status >= 200 && r.status < 300) {
    ok++;
    console.log(`OK   ${id}`);
  } else {
    fail++;
    failures.push({ id, status: r.status, body });
    console.log(`FAIL ${id}: ${r.status} ${body}`);
  }
  await sleep(250);
}
console.log(`\ndone: ${ok} ok, ${fail} failed`);
if (failures.length) {
  console.log("failures:");
  failures.forEach(f => console.log(`  ${f.id}: ${f.status} ${f.body}`));
  process.exit(1);
}
