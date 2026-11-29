// 1920x1080 renderer for the weekly compilation. usage: node render.mjs <outDir> <spec|all> [workers]   (THUMB=1 → thumbnail)
import { chromium } from "playwright";
import http from "http"; import fs from "fs"; import path from "path";
const [,, outDir, spec, nw = "1"] = process.argv; fs.mkdirSync(outDir, { recursive: true });
const root = path.resolve("web");
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); const ext = path.extname(p);
  r.writeHead(200, { "content-type": ext === ".js" ? "text/javascript" : ext === ".html" ? "text/html" : "application/octet-stream" }); fs.createReadStream(p).pipe(r); }).listen(8124);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell" });
async function page() { const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on("pageerror", (e) => console.log("PAGEERR", e.message)); pg.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
  await pg.goto("http://localhost:8124/index.html"); await pg.waitForFunction(() => window.ready, null, { timeout: 30000 });
  if (process.env.THUMB) await pg.evaluate(() => { window.THUMB = true; }); return pg; }
const pg0 = await page(); const N = await pg0.evaluate(() => window.NF);
let frames = [];
if (spec === "all") frames = [...Array(N).keys()];
else spec.split(",").forEach((s) => { if (s.includes("-")) { const [a, c] = s.split("-").map(Number); for (let i = a; i <= c; i++) frames.push(i); } else frames.push(Number(s)); });
const W = Number(nw), pages = [pg0]; for (let i = 1; i < W; i++) pages.push(await page());
const t0 = Date.now(); let done = 0;
await Promise.all(pages.map(async (pg, wi) => { for (let j = wi; j < frames.length; j += W) { const f = frames[j];
  const out = path.join(outDir, `f${String(f).padStart(5, "0")}.jpg`); if (process.env.RESUME && fs.existsSync(out)) continue;
  const url = await pg.evaluate((f) => { window.renderFrame(f); return document.getElementById("c").toDataURL("image/jpeg", 0.92); }, f);
  fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); if (++done % 500 === 0) console.log("frames", done, "/", frames.length, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } }));
console.log("done", frames.length, "frames in", ((Date.now() - t0) / 1000).toFixed(1), "s");
await b.close(); srv.close();
