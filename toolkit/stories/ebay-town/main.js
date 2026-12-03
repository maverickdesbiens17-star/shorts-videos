import { Pen, bodyFront } from "./toon.js";
import * as P from "./paint.js";
const { clamp, lerp, ss, easeOut, back, rnd } = P;

export const W = 1080, H = 1920, FPS = 30;
const cv = document.getElementById("c"); cv.width = W; cv.height = H;
const g = cv.getContext("2d");



const blink = (T, seed) => ((T + seed * 0.77) % 3.4) < 0.11;
const talk = (T, a, b, seed = 0) => (Math.floor(T * 7 + seed) % 2 ? a : b);
function ch(x, y, s, o, opts = {}, flip = 1, T = 0, seed = 1) {
  if (flip < 0 && o.letter) o = { ...o, letterFlip: !o.letterFlip };
  g.save(); g.translate(x, y);
  if (!opts.noShadow) P.shadow(g, 0, 0, 120 * s, 0.22);
  g.scale(s * flip, s); g.translate(-300, -975);
  const idle = opts.mode === "march" || opts.mode === "stroll" ? 0 : 0.025 * Math.sin(T * 2.1 + seed * 1.7);
  bodyFront(new Pen(g), o, { mode: "stand", seed, blink: blink(T, seed), tilt: idle, headTilt: idle * 1.5, ...opts });
  g.restore();
}
const face = (x, hy, s, o, opts, flip, T, seed) => ch(x, hy + 670 * s, s, o, { noShadow: true, ...opts }, flip, T, seed);

// ---------------- timing ----------------
const segs = window.SEGS;
export const DUR = window.DUR;
for (const s of segs) {
  const ws = s.text.split(/\s+/), weights = ws.map((w) => w.replace(/[^A-Za-z0-9]/g, "").length + 1.5 + (/[.,?:]$/.test(w) ? 2 : 0));
  const tot = weights.reduce((a, b) => a + b, 0); let t = s.start;
  s.words = ws.map((w, i) => { const d = ((s.end - s.start) * weights[i]) / tot; const o = { w, t0: t, t1: t + d }; t += d; return o; });
}
const T_ = (word, nth = 0) => { let k = 0; for (const s of segs) for (const ww of s.words) if (ww.w.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "") === word) { if (k++ === nth) return ww.t0; } throw new Error("T_ missing " + word + " " + nth); };
const SEG = (i) => (segs[i] ? segs[i].start : 1e9);

// ---------------- camera & fx ----------------
let shakeAmt = 0;
function cam(cx, cy, z, roll = 0, T = 0) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, H / 2); g.rotate(roll); g.scale(z, z);
  const sx = shakeAmt ? shakeAmt * (rnd(Math.floor(T * 30), 1) - 0.5) : 0, sy = shakeAmt ? shakeAmt * (rnd(Math.floor(T * 30), 2) - 0.5) : 0;
  g.translate(-cx + sx, -cy + sy);
}
const screen = () => g.setTransform(1, 0, 0, 1, 0, 0);
const push = (t, d, cx = 540, cy = 1000, z0 = 1.0, z1 = 1.07, T = 0) => cam(cx, cy, lerp(z0, z1, 0.5 * ss(t / d) + 0.5 * clamp(t / d, 0, 1)), 0, T); // half-linear: never settles into a freeze
function sweat(x, y, s, T) {
  const dy = ((T * 1.5) % 1) * 60 * s;
  g.beginPath(); g.moveTo(x, y + dy - 30 * s); g.quadraticCurveTo(x + 18 * s, y + dy, x, y + dy + 14 * s); g.quadraticCurveTo(x - 18 * s, y + dy, x, y + dy - 30 * s);
  g.fillStyle = "#9fdcff"; g.fill(); g.lineWidth = 4 * s; g.strokeStyle = P.INK; g.stroke();
}
function sparkle(x, y, r, T, col = "#fff6c2") {
  for (let i = 0; i < 3; i++) {
    const a = T * 4 + i * 2.1, k = 0.6 + 0.4 * Math.sin(T * 6 + i), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.6;
    g.save(); g.translate(px, py); g.scale(k, k); g.beginPath();
    for (let j = 0; j < 8; j++) { const rr = j % 2 ? 6 : 22, aa = (j * Math.PI) / 4; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = P.INK; g.stroke(); g.restore();
  }
}
function speedLines(T, n = 14, col = "rgba(255,255,255,0.75)", dir = 1) {
  screen(); g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const y = rnd(i, 3) * H, len = 200 + rnd(i, 4) * 300, x0 = ((T * 2600 + rnd(i, 5) * 2000) % (W + len * 2)) - len, x = dir > 0 ? W - x0 : x0;
    g.lineWidth = 6 + rnd(i, 6) * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
}
function confetti(T, t0, n = 60) {
  screen(); const cols = [TERRA, SUNY, COBALT, "#ffffff", OLIVE, CYAN];
  for (let i = 0; i < n; i++) { const k = (T - t0) * (0.35 + rnd(i, 1) * 0.35) + rnd(i, 2), y = (k % 1) * (H + 200) - 100, x = rnd(i, 3) * W + 40 * Math.sin(T * 2 + i);
    g.save(); g.translate(x, y); g.rotate(T * 4 + i); g.fillStyle = cols[i % 6]; g.fillRect(-12, -6, 24, 12); g.restore(); }
}
function qmark(x, y, s, T, col = SUNY) {
  g.save(); g.translate(x, y + 8 * Math.sin(T * 5)); g.rotate(0.08 * Math.sin(T * 3)); g.scale(s, s);
  g.font = "900 200px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText("?", 0, 0); g.fillStyle = col; g.fillText("?", 0, 0); g.restore();
}
function bigNum(n, col, label, pop = 1, y = 330) {
  if (pop <= 0) return;
  screen(); g.save(); g.translate(W / 2, y); const k = clamp(pop, 0, 1.3); g.scale(k, k);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = "900 170px Montserrat"; g.lineWidth = 26; g.strokeStyle = "#111"; const s = typeof n === "number" ? n.toLocaleString("en-US") : n;
  g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0);
  if (label) { g.font = "900 64px Montserrat"; g.lineWidth = 16; g.strokeText(label, 0, 120); g.fillStyle = "#fff"; g.fillText(label, 0, 120); }
  g.restore();
}
function tag(txt, x, y, col, k = 1, size = 60) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `900 ${size}px Montserrat`; g.lineWidth = size / 3.7; g.strokeStyle = "#111"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
}
function stamp(txt, x, y, k, col = "#d8323a", rot = -0.12, size = 110) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); const s = k < 1 ? lerp(2.4, 1, easeOut(k)) : 1; g.scale(s, s); g.globalAlpha = clamp(k * 2, 0, 1);
  g.font = `900 ${size}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(txt).width + 70;
  g.lineWidth = 12; g.strokeStyle = col; g.strokeRect(-w / 2, -size * 0.72, w, size * 1.44); g.fillStyle = col; g.fillText(txt, 0, 6); g.restore();
}
function bigX(x, y, r, k, col = "#e0303a") {
  if (k <= 0) return; g.save(); g.translate(x, y); g.lineCap = "round";
  for (const [i, d] of [[0, 1], [1, -1]]) { const kk = clamp(k * 2 - i, 0, 1); if (kk <= 0) continue; g.beginPath(); g.moveTo(-r * d, -r); g.lineTo(-r * d + 2 * r * d * kk, -r + 2 * r * kk);
    g.lineWidth = r * 0.34; g.strokeStyle = "#111"; g.stroke(); g.lineWidth = r * 0.22; g.strokeStyle = col; g.stroke(); }
  g.restore();
}
function check(x, y, r, k, col = "#3fbf5a") {
  if (k <= 0) return; g.save(); g.translate(x, y); g.lineCap = "round"; g.lineJoin = "round"; const kk = clamp(k, 0, 1);
  g.beginPath(); g.moveTo(-r, 0); g.lineTo(-r * 0.3, r * 0.7); if (kk > 0.4) g.lineTo(-r * 0.3 + r * 1.3 * (kk - 0.4) / 0.6, r * 0.7 - r * 1.6 * (kk - 0.4) / 0.6);
  g.lineWidth = r * 0.36; g.strokeStyle = "#111"; g.stroke(); g.lineWidth = r * 0.24; g.strokeStyle = col; g.stroke(); g.restore();
}
function pin(x, y, k, col = TERRA, label = "", lc = "#fff") {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-40, -50, -40, -95, 0, -95); g.bezierCurveTo(40, -95, 40, -50, 0, 0);
  g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(0, -62, 14, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.restore();
  if (label) tag(label, x, y - 150 * k, lc, k, 60);
}
function angry(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s * (1 + 0.1 * Math.sin(T * 14)), s * (1 + 0.1 * Math.sin(T * 14))); g.strokeStyle = "#e0352b"; g.lineWidth = 9; g.lineCap = "round";
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a * 8, b * 26); g.quadraticCurveTo(a * 8, b * 8, a * 26, b * 8); g.stroke(); }); g.restore(); }


// « Why Was a Whole Town Sold on eBay? » — Bridgeville, California (Humboldt County, on the Van Duzen River): Dec 2002 the 82-acre
// town (about 8 houses, a post office, a cemetery, ~25 residents) was auctioned on eBay; bidding closed near $1.77-1.78 million but the
// winning bidder never completed the purchase. May 2004 it sold (off eBay) for $700,000 to an L.A. developer, who relisted it on eBay
// in 2006; it sold in Aug 2006 for $1.25 million; June 2007 it was listed for sale again (NYT 2007: "Five Years, Two Owners and a Town
// Still in Limbo"). Sources: Wikipedia, North Coast Journal 2016, Techdirt 2002/2004, GlobeSt 2003, NBC/CBS 2006-07.
// Structure: PRICE-HISTORY LOOP — the same town goes round and round a "for sale" loop; a running stock-ticker price chart fills in one
// sale at a time (2002 ✗ never paid → 2004 → 2006 → 2007 FOR SALE again), auction web page + CRT monitor + mouse pointer as devices.
// Palette: Northern California redwood rust + deep forest green + river teal + golden-hour sky, against Y2K beige-CRT / link-blue /
// web-yellow / bid-green. Caption accent: bid green.
const GOLDH = "#f6c86a", RUST = "#9a4a2e", FOREST = "#2e5a3a", TEAL = "#3a9ad0", LINK = "#1a3a9a", WEBY = "#ffe14a", BIDG = "#38e07a", BEIGE = "#e2dac2", REDX = "#e0303a", CREAM = "#f6f0dc";
const TERRA = RUST, SUNY = WEBY, COBALT = LINK, OLIVE = FOREST, CYAN = "#5ad1ff";
const ACC = BIDG;

// ---------------- cast ----------------
const OWNER = { jacket: "#6a8a5a", dress: "#6a8a5a", pants: "#6a8a5a", boots: "#3a2a1a", hat: "hair", hair: "#d8d8e0", longHair: "#d8d8e0", skin: "#f0cba8", glasses: true };
const BIDA = { jacket: "#d8452a", pants: "#3a4a6a", boots: "#222", hat: "cap", cap: "#2a5bd7", skin: "#c98f62" };
const BIDB = { jacket: "#7a4aa8", dress: "#7a4aa8", pants: "#2a2a3a", boots: "#222", hat: "hair", hair: "#2a1a10", longHair: "#2a1a10", skin: "#8a5a3a" };
const BIDC = { jacket: "#8a8a5a", tie: "#c82a2a", shirt: "#fff", pants: "#4a4a3a", boots: "#222", hat: "bald", hair: "#a8a8a8", moustache: "#a8a8a8", glasses: true, skin: "#f2d2b8", build: "stout" };
const SHADOW = { jacket: "#24242e", pants: "#24242e", boots: "#111", hat: "fedora", cap: "#14141a", band: "#3a3a44", skin: "#4a4a58", tie: "#111", shirt: "#3a3a44" };
const DEV = { jacket: "#ece4cc", tie: "#3a7ad8", shirt: "#9ad0f0", pants: "#ece4cc", boots: "#6a4224", hat: "hair", hair: "#e8c040", skin: "#e8b48a", glasses: true };
const BUYER = { jacket: "#2a7a6a", pants: "#3a3a4a", boots: "#222", hat: "hair", hair: "#4a2a14", skin: "#f0cba8" };
const LOGGER = { jacket: "#b83a2a", pants: "#3a4a6a", boots: "#4a2a14", hat: "cap", cap: "#e8a040", beard: "#6a4a2a", skin: "#e8b48a" };
const POSTM = { jacket: "#3a5a9a", dress: "#3a5a9a", pants: "#3a5a9a", boots: "#2a2a2a", hat: "hair", hair: "#8a4a2a", longHair: "#8a4a2a", skin: "#f2d2b8" };
const KID = { jacket: "#f2b030", pants: "#4a6a9a", boots: "#a03a2a", hat: "hair", hair: "#1a1a1a", skin: "#a8704a", build: "kid" };
const GRAMPS = { jacket: "#5a7a8a", pants: "#4a4a4a", boots: "#2a1a10", hat: "bald", hair: "#e8e8e8", beard: "#e8e8e8", skin: "#d8a884" };

// ---------------- scenery ----------------
const pop = (T, w, d = 0.25) => back((T - w) / d);
function skyGold(dusk = 0) {
  screen(); const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, dusk ? "#3a3a7a" : "#6ab0e8"); gr.addColorStop(0.55, dusk ? "#e8826a" : "#cfe8f2"); gr.addColorStop(1, dusk ? "#f6c86a" : "#f6e2b0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
/** the valley: redwood ridges, river with the old truss bridge, cottages + post office. o: dusk, houses, river, sign */
function valley(T, o = {}) {
  const { dusk = 0, river: rv = true, town = true, hy = 1180, ppl = false } = o;
  skyGold(dusk); P.cloud(g, 160 + T * 12, 330, 0.8); P.cloud(g, 760 - T * 9, 520, 0.6); if (!dusk) sun(860, 300, 70, "#fff6c8"); else sun(820, 760, 90, "#ffd27a");
  P.hills(g, -400, 1500, hy - 260, 90, dusk ? "#4a5a6a" : "#7aa0a0", 5); for (let i = 0; i < 9; i++) P.redwood(g, -40 + i * 140, hy - 130 + (i % 2) * 20, 520 + rnd(i, 4) * 160, T, { col: dusk ? "#2a3a3a" : "#3a6a4a" });
  P.hills(g, -400, 1500, hy - 60, 50, dusk ? "#3a5a3a" : "#5a9a4a", 6); P.ground(g, -3000, 4000, hy, dusk ? "#3a6a3a" : "#6ab04a");
  if (town) { P.cottage(g, 150, hy + 40, 0.75, T, { col: "#f2e2c0", roof: RUST, lit: dusk }); P.cottage(g, 880, hy + 30, 0.7, T, { col: "#cfe2f2", roof: "#4a5a7a", lit: dusk, smoke: false });
    P.postOffice(g, 520, hy + 70, 0.8, T); }
  if (rv) { P.river(g, -100, 1180, hy + 160, 170, T, TEAL); P.trussBridge(g, 300, 780, hy + 150, 120); }
  for (const fx of [-90, 1170]) P.redwood(g, fx, H + 40, 1000, T, { col: dusk ? "#1f3a2a" : FOREST });
}
function room2002(T) {
  screen(); g.fillStyle = "#3a8a8a"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(255,255,255,0.07)"; for (let i = 0; i < 12; i++) g.fillRect(i * 100, 0, 40, H);
  g.beginPath(); g.rect(640, 260, 340, 420); g.fillStyle = "#9ad0f0"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#f6f0dc"; g.stroke(); g.beginPath(); g.moveTo(810, 260); g.lineTo(810, 680); g.moveTo(640, 470); g.lineTo(980, 470); g.lineWidth = 10; g.stroke();
  P.redwood(g, 760, 690, 380, T, { col: FOREST }); P.redwood(g, 900, 690, 300, T, { col: "#3a6a4a" });
  g.beginPath(); g.rect(100, 300, 300, 220); g.fillStyle = "#f2e2b0"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.font = "900 64px Montserrat"; g.textAlign = "center"; g.fillStyle = "#c8323a"; g.fillText("Y2K", 250, 400); g.font = "800 36px Montserrat"; g.fillStyle = P.INK; g.fillText("SURVIVOR", 250, 460);
  g.fillStyle = "#8a5a3a"; g.fillRect(-100, 1380, 1300, 700); g.fillStyle = "#6a4024"; g.fillRect(-100, 1380, 1300, 26);
}
function townThumb(gg, x, y, w, h) { gg.save(); gg.translate(x, y); gg.scale(w / 1080, h / 900); gg.translate(0, -560);
  const gr = gg.createLinearGradient(0, 560, 0, 1460); gr.addColorStop(0, "#6ab0e8"); gr.addColorStop(1, "#f6e2b0"); gg.fillStyle = gr; gg.fillRect(0, 560, 1080, 900);
  for (let i = 0; i < 6; i++) P.redwood(gg, i * 200, 1150, 520, 0, {}); P.ground(gg, -100, 1200, 1150, "#6ab04a"); P.river(gg, -100, 1200, 1280, 200, 0, TEAL);
  P.cottage(gg, 200, 1200, 0.8, 0, {}); P.postOffice(gg, 560, 1230, 0.8, 0); P.cottage(gg, 900, 1200, 0.75, 0, { col: "#cfe2f2", roof: "#4a5a7a" }); gg.restore(); }
/** running PRICE HISTORY strip (stock-ticker look). n = points shown, k = growth of the newest */
const PTS = [["2002", 1.77, "$1.77M"], ["2004", 0.7, "$700K"], ["2006", 1.25, "$1.25M"], ["2007", null, "FOR SALE"]];
function chart(n, k, T, opts = {}) {
  const { y = 150, xMark = 0 } = opts; if (n <= 0) return; screen(); g.save(); g.translate(540, y);
  g.beginPath(); g.roundRect(-470, -95, 940, 270, 22); g.fillStyle = "#0e1428"; g.fill(); g.lineWidth = 7; g.strokeStyle = WEBY; g.stroke();
  g.font = "900 30px Montserrat"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = WEBY; g.fillText("PRICE HISTORY", 440, -64);
  g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-440, -20 + i * 50); g.lineTo(440, -20 + i * 50); g.stroke(); }
  const px = (i) => -330 + i * 220, py = (v) => 150 - (v / 1.9) * 170;
  const pts = PTS.slice(0, n).map((p, i) => [px(i), p[1] == null ? py(1.0) : py(p[1])]);
  g.beginPath(); pts.forEach(([x, yy], i) => { const kk = i === n - 1 ? clamp(k, 0, 1) : 1; const [x0, y0] = i ? pts[i - 1] : [x, yy]; const xx = lerp(x0, x, kk), y2 = lerp(y0, yy, kk); i ? g.lineTo(xx, y2) : g.moveTo(xx, y2); });
  g.lineWidth = 10; g.strokeStyle = BIDG; g.lineJoin = "round"; g.stroke();
  pts.forEach(([x, yy], i) => { if (i === n - 1 && k < 0.95) return; const p = PTS[i]; g.beginPath(); g.arc(x, yy, 14, 0, Math.PI * 2); g.fillStyle = p[1] == null ? REDX : "#fff"; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke();
    g.font = "900 30px Montserrat"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(p[0], x, 160); g.fillStyle = p[1] == null ? "#ff8a8a" : WEBY; g.fillText(p[2], i === 0 ? x + 110 : x, i === 0 ? yy + 4 : yy - 38); });
  if (xMark > 0) bigX(px(0), py(1.77), 42, xMark);
  g.restore();
}
function calFlip(from, to, k, x = 540, y = 900, s = 1) { // flip calendar: page with `from` tears away revealing `to`
  g.save(); g.translate(x, y); g.scale(s, s);
  const page = (txt, rot = 0, dy = 0, a = 1) => { g.save(); g.translate(0, dy); g.rotate(rot); g.globalAlpha = a; g.beginPath(); g.roundRect(-260, -230, 520, 460, 24); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
    g.fillStyle = "#d8323a"; g.fillRect(-260, -230, 520, 110); g.strokeRect(-260, -230, 520, 110); g.font = "900 58px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("YEAR", 0, -172);
    g.font = "900 190px Montserrat"; g.fillStyle = P.INK; g.fillText(txt, 0, 60); g.restore(); };
  page(to); const kk = clamp(k, 0, 1); if (kk < 1) page(from, -kk * 1.2, -kk * 700, 1 - kk * 0.6);
  for (const rx of [-150, 150]) { g.beginPath(); g.arc(rx, -232, 22, Math.PI, 0); g.lineWidth = 10; g.strokeStyle = "#8a8e9a"; g.stroke(); }
  g.restore();
}
function people(T, xs, y, s, list, exprs) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900 }, x > 540 ? -1 : 1, T, 30 + i)); }
function bird(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 60, 40, 0, 0, Math.PI * 2); g.fillStyle = "#22222e"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-60, -50 - 20 * Math.sin(T * 10), -80, -6); g.closePath(); g.fillStyle = "#2e2e3a"; g.fill(); g.stroke(); g.beginPath(); g.arc(45, -30, 26, 0, Math.PI * 2); g.fillStyle = "#22222e"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(66, -34); g.lineTo(104, -24); g.lineTo(66, -18); g.closePath(); g.fillStyle = "#e8b030"; g.fill(); g.stroke(); g.beginPath(); g.arc(52, -36, 6, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(53, -36, 3, 0, Math.PI * 2); g.fillStyle = P.INK; g.fill();
  g.beginPath(); g.moveTo(-50, 10); g.lineTo(-100, 30); g.lineTo(-56, 26); g.closePath(); g.fillStyle = "#22222e"; g.fill(); g.stroke(); g.restore(); }
function shoppingCart(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-300, -260); g.lineTo(300, -260); g.lineTo(240, 0); g.lineTo(-240, 0); g.closePath(); g.fillStyle = "rgba(200,210,225,0.55)"; g.fill(); g.lineWidth = 12; g.strokeStyle = P.INK; g.stroke();
  g.lineWidth = 5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-300 + i * 100, -260); g.lineTo(-240 + i * 80, 0); g.stroke(); } for (let j = 1; j < 3; j++) { g.beginPath(); g.moveTo(-300 + j * 20, -260 + j * 87); g.lineTo(300 - j * 20, -260 + j * 87); g.stroke(); }
  g.beginPath(); g.moveTo(300, -260); g.lineTo(380, -330); g.lineTo(450, -330); g.lineWidth = 14; g.stroke(); g.beginPath(); g.moveTo(-240, 0); g.lineTo(-200, 70); g.lineTo(220, 70); g.lineTo(240, 0); g.stroke();
  for (const wx of [-170, 170]) { g.beginPath(); g.arc(wx, 100, 32, 0, Math.PI * 2); g.fillStyle = "#333"; g.fill(); g.lineWidth = 6; g.stroke(); }
  g.restore(); }

// ---------------- shots: [start, fn(t in shot, shot length, global T)] ----------------
const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: the whole little town under a giant swinging price tag, a mouse pointer clicks it: A WHOLE TOWN FOR SALE?!
    valley(T, {}); push(t, d, 540, 1150, 1.08, 1.18, T);
    P.priceTag(g, 560, 760 + 10 * Math.sin(T * 2), 1.4, T, T > T_("sold", 0) ? "SOLD!" : "$ ? ? ?", { col: T > T_("sold", 0) ? BIDG : WEBY, rot: 0.06 });
    P.cursorArrow(g, lerp(1000, 640, clamp(t / 0.45, 0, 1)), lerp(1500, 800, clamp(t / 0.45, 0, 1)), 1.4, clamp((T - T_("sold", 0)) / 0.4, 0, 1));
    if (T > T_("sold", 0) && T < T_("sold", 0) + 0.25) shakeAmt = 12;
    screen(); tag("A WHOLE TOWN", 540, 210, "#fff", 1, 120); tag("FOR SALE?!", 540, 360, WEBY, 1 + 0.04 * Math.sin(T * 6), 140);
  }],
  [T_("entire"), (t, d, T) => { // "an entire American town" — pull back: the town is inside a 2002 CRT monitor on a desk
    room2002(T); push(t, d, 540, 1100, 1.1, 0.98, T);
    P.crt(g, 540, 1460, 1.45, T, (gg, x, y, w, h) => townThumb(gg, x, y, w, h));
    screen(); tag("ENTIRE", 540, 230, "#fff", pop(T, T_("entire")), 120); tag("AMERICAN TOWN", 540, 370, BIDG, pop(T, T_("american")), 110);
  }],
  [T_("internet"), (t, d, T) => { // "on the internet." — screen close-up: auction page loads, dial-up progress bar
    room2002(T); push(t, d, 540, 900, 1.6, 1.7, T);
    P.crt(g, 540, 1460, 1.45, T, (gg, x, y, w, h) => { const k = clamp(t / 0.8, 0, 1); gg.save(); gg.beginPath(); gg.rect(x, y, w, h * (0.25 + 0.75 * k)); gg.clip(); P.auctionPage(gg, x, y, w, h, T, { thumb: townThumb, bid: "$0.99", time: "10 days" }); gg.restore();
      if (k < 1) { gg.fillStyle = "#c8ccd8"; gg.fillRect(x + 40, y + h - 40, w - 80, 18); gg.fillStyle = "#2a5bd7"; gg.fillRect(x + 40, y + h - 40, (w - 80) * k, 18); } });
    screen(); tag("ON THE INTERNET", 540, 1830, WEBY, pop(T, T_("internet")), 96);
  }],
  [SEG(1), (t, d, T) => { // "In 2002," — big flip calendar 2001 → 2002 on the teal Y2K wall
    room2002(T); push(t, d, 540, 960, 1.0, 1.06, T);
    calFlip("2001", "2002", (T - T_("2002")) / 0.45, 540, 900, 1.2);
    P.crt(g, 540, 1760, 0.8, T, (gg, x, y, w, h) => townThumb(gg, x, y, w, h), { kb: false });
  }],
  [T_("tiny"), (t, d, T) => { // "the tiny town of Bridgeville," — the green road sign BRIDGEVILLE in front of the redwood valley
    valley(T, {}); push(t, d, 540, 1100, 1.0, 1.08, T);
    P.townSign(g, 540, 1560, 1.05, "BRIDGEVILLE", "");
    screen(); tag("TINY TOWN", 540, 260, "#fff", pop(T, T_("tiny")), 120);
  }],
  [T_("california"), (t, d, T) => { // "California," — map of California with a pin up north on the Van Duzen River
    screen(); g.fillStyle = "#7ac0e8"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(0, 300 + i * 150 + 10 * Math.sin(T + i)); g.lineTo(260, 300 + i * 150 + 10 * Math.sin(T + i)); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,0.4)"; g.stroke(); }
    P.california(g, 250, 420, 720, 1180, "#e8c46a"); for (let i = 0; i < 5; i++) P.redwood(g, 300 + i * 40, 600 + i * 30, 90, T, {});
    pin(285, 600, pop(T, T_("california")), REDX, "BRIDGEVILLE", "#fff");
    screen(); tag("CALIFORNIA", 540, 230, WEBY, pop(T, T_("california")), 120);
  }],
  [T_("went"), (t, d, T) => { // "went up on eBay." — the auction page fills the screen, the town photo listed, the pointer hovers BID
    screen(); g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.auctionPage(g, 60, 420, 960, 1000, T, { thumb: townThumb, bid: "$0.99", time: "10 days", title: "FOR SALE: ONE TOWN" });
    P.cursorArrow(g, 820 + 20 * Math.sin(T * 2), 1100 + 14 * Math.cos(T * 2), 1.2, 0);
    screen(); tag("ONLINE AUCTION", 540, 250, WEBY, pop(T, T_("ebay", 0)), 110);
  }],
  [SEG(2), (t, d, T) => { // "Eighty-two acres," — aerial survey: dashed boundary draws itself around the land: 82 ACRES
    screen(); g.fillStyle = "#5a9a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    for (let i = 0; i < 40; i++) { const x = rnd(i, 1) * 1080, y = rnd(i, 2) * 1920; g.beginPath(); g.arc(x, y, 46 + rnd(i, 3) * 30, 0, Math.PI * 2); g.fillStyle = i % 2 ? "#2e5a3a" : "#3a6a4a"; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke(); }
    g.save(); g.translate(540, 1000); g.rotate(-0.4); P.river(g, -900, 900, -90, 180, T, TEAL); g.restore();
    const k = clamp((T - SEG(2)) / 1.0, 0, 1); g.setLineDash([30, 20]); g.beginPath(); const pts = [[180, 560], [900, 520], [960, 1380], [140, 1420]]; const per = 4 * k;
    for (let i = 0; i < 4; i++) { const f = clamp(per - i, 0, 1); if (f <= 0) break; const [a, b] = pts[i], [c, e] = pts[(i + 1) % 4]; if (i === 0) g.moveTo(a, b); g.lineTo(lerp(a, c, f), lerp(b, e, f)); }
    g.lineWidth = 12; g.strokeStyle = WEBY; g.stroke(); g.setLineDash([]);
    bigNum("82", WEBY, "ACRES", pop(T, T_("eightytwo")), 960);
  }],
  [T_("eight"), (t, d, T) => { // "eight houses," — eight cottages pop up one by one along the road, counter 1..8
    valley(T, { town: false, river: false, hy: 1050 }); push(t, d, 540, 1100, 1.0, 1.05, T);
    let n = 0; for (let i = 0; i < 8; i++) { const k = pop(T, T_("eight") + i * 0.07, 0.2); if (k <= 0) continue; n++; const x = 120 + (i % 4) * 280, y = i < 4 ? 1260 : 1620;
      g.save(); g.translate(x, y); g.scale(k, k); P.cottage(g, 0, 0, 0.62, T + i, { col: ["#f2e2c0", "#cfe2f2", "#f2cfc0", "#e2f2c0"][i % 4], roof: [RUST, "#4a5a7a", "#6a4a8a", FOREST][i % 4], smoke: i % 3 === 0 }); g.restore(); }
    bigNum(String(n), WEBY, "HOUSES", pop(T, T_("eight")), 330);
  }],
  [T_("post"), (t, d, T) => { // "a post office," — the little post office with waving flag; the postmistress waves a letter
    valley(T, { town: false, river: false, hy: 1350 }); push(t, d, 540, 1100, 1.0, 1.07, T);
    P.postOffice(g, 430, 1460, 1.3, T);
    ch(860, 1760, 0.85, POSTM, { expr: talk(T, "grin", "talk"), look: -0.5, pose: "cheer" }, -1, T, 5);
    g.save(); g.translate(890, 860 + 10 * Math.sin(T * 6)); g.rotate(0.2 * Math.sin(T * 6)); g.beginPath(); g.rect(-70, -45, 140, 90); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.moveTo(-70, -45); g.lineTo(0, 10); g.lineTo(70, -45); g.stroke(); g.restore();
    screen(); tag("A POST OFFICE", 540, 260, "#fff", pop(T, T_("post")), 110);
  }],
  [T_("river"), (t, d, T) => { // "a river..." — the Van Duzen river under the old truss bridge, a fish jumps
    valley(T, { town: false, river: false, hy: 1000 }); push(t, d, 540, 1150, 1.0, 1.06, T);
    P.river(g, -100, 1180, 1150, 700, T, TEAL); P.trussBridge(g, -40, 1120, 1180, 220);
    const k = ((T - T_("river")) * 0.9) % 1.4; if (k < 1) { g.save(); g.translate(lerp(300, 760, k), 1560 - Math.sin(k * Math.PI) * 380); g.rotate(lerp(-0.8, 0.8, k)); P.herring(g, 0, 0, 1.3, 0, T, 0, "#a8b8c8"); g.restore(); }
    screen(); tag("A RIVER", 540, 260, CYAN, pop(T, T_("river")), 130);
  }],
  [T_("cemetery"), (t, d, T) => { // "...and a cemetery." — dusk hill with tombstones, a crow, a little picket fence
    skyGold(1); push(t, d, 540, 1100, 1.0, 1.08, T); sun(820, 760, 90, "#ffd27a");
    for (let i = 0; i < 5; i++) P.redwood(g, 60 + i * 230, 1250, 600, T, { col: "#1f3a2a" });
    g.beginPath(); g.ellipse(540, 1700, 900, 520, 0, Math.PI, 0); g.fillStyle = "#3a5a3a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.fillRect(-400, 1700, 1900, 600);
    [[280, 1360, -0.08], [520, 1300, 0.05], [760, 1350, 0.1], [400, 1520, 0.02], [660, 1520, -0.06]].forEach(([x, y, r], i) => P.tombstone(g, x, y, 1.1 - (y < 1400 ? 0.2 : 0), r, i % 2 ? "✝" : "RIP"));
    for (let i = 0; i < 12; i++) { g.beginPath(); g.rect(60 + i * 85, 1620, 22, 120); g.fillStyle = CREAM; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke(); } g.fillStyle = CREAM; g.fillRect(50, 1660, 1000, 16);
    bird(830, 1180 + 6 * Math.sin(T * 8), 0.7, T, false);
    screen(); tag("…AND A", 540, 260, "#fff", pop(T, T_("and", 0)), 100); tag("CEMETERY", 540, 400, "#c8b8ff", pop(T, T_("cemetery")), 130);
  }],
  [SEG(3), (t, d, T) => { // "Population: about twenty-five." — townsfolk line up on main street, the sign's POP. counter ticks to 25
    valley(T, { town: true, river: false, hy: 1150 }); push(t, d, 540, 1150, 1.0, 1.06, T);
    const n = Math.round(clamp((T - T_("about")) / 0.7, 0, 1) * 25);
    P.townSign(g, 790, 1000, 0.6, "BRIDGEVILLE", "POP. " + n);
    people(T, [120, 330, 540, 750, 960], 1760, 0.68, [LOGGER, POSTM, KID, GRAMPS, OWNER], ["grin", "relief", "yell", "smirk", "grin"]);
    screen(); tag("POPULATION", 540, 240, "#fff", pop(T, T_("population")), 110); tag("≈ 25", 540, 400, WEBY, pop(T, T_("twentyfive")), 150);
  }],
  [SEG(4), (t, d, T) => { // "The bids kept climbing..." — three bidders at CRTs click like mad (split rows), counter rises
    screen(); g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.04, T);
    const rows = [[BIDA, "#3a8a8a"], [BIDB, "#8a5a8a"], [BIDC, "#8a7a3a"]];
    rows.forEach(([c, bg], i) => { const y0 = 330 + i * 460; g.save(); g.beginPath(); g.rect(0, y0, W, 440); g.clip(); g.fillStyle = bg; g.fillRect(0, y0, W, 440);
      face(300, y0 + 150, 1.05, c, { expr: talk(T + i, "shout", "yell"), look: 0.6 }, 1, T, 40 + i);
      P.crt(g, 760, y0 + 520, 0.62, T, (gg, x, y, w, h) => P.auctionPage(gg, x, y, w, h, T, { thumb: townThumb, bid: "$" + Math.round(lerp(100, 900, clamp((T - SEG(4)) / 2.2, 0, 1)) + i * 37) + ",000" }), { kb: false });
      P.cursorArrow(g, 800, y0 + 250, 0.7, (T * 3 + i * 0.3) % 1); g.restore(); g.lineWidth = 8; g.strokeStyle = P.INK; g.strokeRect(-10, y0, W + 20, 440); });
    screen(); tag("BIDS!", 540, 220, WEBY, pop(T, T_("bids")), 130);
  }],
  [T_("climbing", 1), (t, d, T) => { // "...and climbing." — a price line rockets up a chart, the dollar counter spins up
    screen(); g.fillStyle = "#0e1428"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    g.strokeStyle = "rgba(255,255,255,0.1)"; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 300 + i * 110); g.lineTo(W, 300 + i * 110); g.stroke(); }
    const k = clamp((T - T_("climbing", 1)) / 1.0, 0, 1); g.beginPath(); for (let i = 0; i <= 40; i++) { const f = i / 40; if (f > k) break; const x = 80 + f * 900, y = 1700 - f * f * 1150 - 30 * Math.sin(i * 1.7) * (1 - f); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = 16; g.strokeStyle = BIDG; g.lineJoin = "round"; g.stroke();
    const tipx = 80 + k * 900, tipy = 1700 - k * k * 1150; g.save(); g.translate(tipx, tipy); g.rotate(-0.9); g.font = "120px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🚀", 0, 0); g.restore();
    bigNum("$" + Math.round(lerp(0.9, 1.6, k) * 1000).toLocaleString("en-US") + ",000", BIDG, "", 1, 320);
    screen(); tag("CLIMBING", 540, 1820, WEBY, pop(T, T_("climbing", 1)), 110);
  }],
  [SEG(5), (t, d, T) => { // "The winning bid?" — countdown clock 00:03 → 00:00, a mystery shadow bidder with a ?
    screen(); g.fillStyle = "#2a1a3a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.02, 1.1, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.4; g.beginPath(); g.moveTo(540, 1100); g.arc(540, 1100, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(255,225,74,0.08)"; g.fill(); }
    ch(540, 1840, 1.25, SHADOW, { expr: "smirk", look: 0 }, 1, T, 50); qmark(840, 900, 1.0, T, WEBY);
    const left = Math.max(0, 3 - Math.floor((T - SEG(5)) * 2.2)); g.save(); g.translate(540, 470); g.beginPath(); g.roundRect(-300, -110, 600, 220, 30); g.fillStyle = "#111"; g.fill(); g.lineWidth = 10; g.strokeStyle = REDX; g.stroke();
    g.font = "900 150px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = left ? REDX : WEBY; g.fillText("00:0" + left, 0, 8); g.restore();
    screen(); tag("THE WINNING BID?", 540, 230, "#fff", pop(T, T_("winning")), 100);
  }],
  [T_("one", 0), (t, d, T) => { // "One point seven seven million dollars." — SOLD! stamp on the page + $1,770,000 + confetti
    screen(); g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1050, 1.0, 1.06, T);
    P.auctionPage(g, 60, 700, 960, 900, T, { thumb: townThumb, bid: "$1,770,000", time: "ENDED", btn: "SOLD", sold: (T - T_("dollars")) / 0.25 });
    bigNum("$1.77", BIDG, "MILLION", pop(T, T_("one", 0)), 360); if (T > T_("million", 0)) confetti(T, T_("million", 0), 50);
    if (T > T_("dollars") && T < T_("dollars") + 0.3) shakeAmt = 14;
  }],
  [SEG(6), (t, d, T) => { // "But the winner never paid." — the shadow winner opens an empty wallet, a moth flies out
    screen(); g.fillStyle = "#2a1a3a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.04, 1.1, T);
    face(380, 760, 1.9, SHADOW, { expr: T > T_("never") ? "nervous" : "smirk", look: 0.5 }, 1, T, 50); sweat(560, 700, 1.3, T);
    P.wallet(g, 790, 1380, 1.2, T, clamp((T - T_("never")) / 0.4, 0, 1));
    screen(); tag("THE WINNER…", 540, 230, "#fff", pop(T, T_("winner")), 110);
  }],
  [T_("never"), (t, d, T) => { // "never paid." — NEVER PAID stamp over the listing; chart point 1 crossed out
    screen(); g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1100, 1.0, 1.05, T);
    P.auctionPage(g, 60, 700, 960, 900, T, { thumb: townThumb, bid: "$1,770,000", time: "ENDED", btn: "SOLD?" });
    stamp("NEVER PAID", 540, 1200, (T - T_("paid")) / 0.2, REDX, -0.14, 120);
    chart(1, 1, T, { y: 260, xMark: (T - T_("paid")) / 0.3 });
  }],
  [SEG(7), (t, d, T) => { // "Two years later," — calendar 2002 → 2004
    valley(T, {}); push(t, d, 540, 1000, 1.0, 1.05, T); g.fillStyle = "rgba(20,30,60,0.35)"; screen(); g.fillRect(0, 0, W, H);
    calFlip("2002", "2004", (T - T_("years", 0)) / 0.45, 540, 980, 1.2);
    screen(); tag("2 YEARS LATER", 540, 300, WEBY, pop(T, T_("two", 0)), 110);
  }],
  [T_("sold", 1), (t, d, T) => { // "it sold for just seven hundred thousand." — the L.A. developer shakes the owner's hand; $700,000 tag; chart point 2
    valley(T, { river: false, hy: 1250 }); push(t, d, 540, 1150, 1.0, 1.05, T);
    ch(330, 1800, 0.95, OWNER, { expr: talk(T, "grin", "talk"), look: 0.6, pose: "give" }, 1, T, 6);
    ch(750, 1800, 0.95, DEV, { expr: "grin", look: -0.6, pose: "give" }, -1, T, 7);
    P.priceTag(g, 560, 780, 0.85, T, "$700,000", { col: WEBY });
    chart(2, (T - T_("hundred")) / 0.5, T, { y: 260, xMark: 1 });
    screen(); tag("JUST", 540, 500, "#fff", pop(T, T_("just")), 80);
  }],
  [SEG(8), (t, d, T) => { // "That owner put it right back on eBay." — the developer at his CRT, FOR SALE sign hammered back into the ground
    valley(T, { river: false, hy: 1250 }); push(t, d, 540, 1150, 1.0, 1.06, T);
    P.forSale(g, 760, 1700, 1.1, T, { txt: "FOR SALE", pop: clamp((T - T_("back")) / 0.25, 0, 1) });
    ch(300, 1820, 0.95, DEV, { expr: talk(T, "smirk", "talk"), look: 0.6, pose: "point", pointUp: 0.2 }, 1, T, 7);
    screen(); tag("RIGHT BACK", 540, 300, "#fff", pop(T, T_("right")), 120); tag("ON eBAY", 540, 440, WEBY, pop(T, T_("ebay", 1)), 120);
    if (T > T_("back") + 0.25 && T < T_("back") + 0.45) shakeAmt = 12;
  }],
  [SEG(9), (t, d, T) => { // "In 2006," — calendar 2004 → 2006
    room2002(T); push(t, d, 540, 1000, 1.0, 1.05, T);
    calFlip("2004", "2006", (T - T_("2006")) / 0.45, 540, 950, 1.2);
  }],
  [T_("new"), (t, d, T) => { // "a new buyer paid one point two five million." — a young buyer holds up the house keys; $1.25M; chart point 3
    valley(T, { river: false, hy: 1250 }); push(t, d, 540, 1150, 1.0, 1.06, T);
    ch(540, 1830, 1.05, BUYER, { expr: T > T_("million", 1) ? "yell" : "grin", look: 0, pose: "cheer" }, 1, T, 8);
    g.save(); g.translate(330, 1000 + 10 * Math.sin(T * 5)); g.rotate(0.3 * Math.sin(T * 4)); g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.lineWidth = 14; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = "#e8c040"; g.stroke();
    g.beginPath(); g.rect(30, -12, 110, 24); g.fillStyle = "#e8c040"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(110, 12, 16, 26); g.rect(80, 12, 16, 20); g.fill(); g.stroke(); g.restore(); sparkle(330, 1000, 90, T, "#fff6c2");
    chart(3, (T - T_("paid", 1)) / 0.5, T, { y: 260, xMark: 1 });
    screen(); tag("NEW BUYER", 540, 620, "#fff", pop(T, T_("buyer")), 110); tag("$1.25 MILLION", 540, 760, BIDG, pop(T, T_("million", 1)), 110);
  }],
  [SEG(10), (t, d, T) => { // "A year later?" — calendar 2006 → 2007
    valley(T, { dusk: 1 }); push(t, d, 540, 1000, 1.0, 1.05, T);
    calFlip("2006", "2007", (T - T_("year")) / 0.45, 540, 950, 1.2);
    screen(); tag("A YEAR LATER?", 540, 300, WEBY, pop(T, T_("year")), 110);
  }],
  [T_("for", 1), (t, d, T) => { // "For sale again." — the FOR SALE sign spins back up in front of the town; townsfolk shrug; chart loops
    valley(T, { dusk: 1, river: false, hy: 1250 }); push(t, d, 540, 1150, 1.02, 1.1, T);
    people(T, [140, 940], 1830, 0.8, [LOGGER, POSTM], ["deadpan", "neutral"]);
    g.save(); g.translate(540, 1720); g.scale(Math.cos(clamp((T - T_("for", 1)) / 0.5, 0, 1) * Math.PI * 4), 1); P.forSale(g, -110, 0, 1.25, T, { txt: "FOR SALE", sub: "AGAIN!", pop: 1 }); g.restore();
    chart(4, (T - T_("again")) / 0.4, T, { y: 260, xMark: 1 });
    screen(); tag("AGAIN!", 540, 640, REDX, pop(T, T_("again")) * 1.1, 140);
  }],
  [SEG(11), (t, d, T) => { // "Turns out you can buy a town," — the mouse pointer drags the whole town into a shopping cart
    screen(); g.fillStyle = "#1a3a9a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    g.fillStyle = "rgba(255,255,255,0.06)"; for (let i = 0; i < 20; i++) g.fillRect(0, i * 100, W, 40);
    const k = easeOut(clamp((T - T_("buy", 0)) / 0.8, 0, 1)), tx = lerp(540, 540, k), ty = lerp(700, 1260, k), ts = lerp(0.62, 0.45, k);
    shoppingCart(540, 1560, 1.15, T);
    g.save(); g.beginPath(); g.ellipse(tx, ty, 330 * ts / 0.62, 210 * ts / 0.62, 0, 0, Math.PI * 2); g.fillStyle = "#6ab04a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.clip();
    townThumb(g, tx - 330 * ts / 0.62, ty - 210 * ts / 0.62, 660 * ts / 0.62, 420 * ts / 0.62); g.restore();
    P.cursorArrow(g, tx + 120, ty - 40, 1.3, 0);
    screen(); tag("YOU CAN BUY", 540, 260, "#fff", pop(T, T_("can")), 120); tag("A TOWN…", 540, 410, WEBY, pop(T, T_("town", 2)), 130);
  }],
  [T_("not"), (t, d, T) => { // "but not the people who make it one." — golden dusk main street: the townsfolk together, waving; THE PEOPLE
    valley(T, { dusk: 1, river: false, hy: 1150 }); push(t, d, 540, 1200, 1.0, 1.07, T);
    people(T, [110, 300, 480, 660, 840, 1000], 1800, 0.62, [LOGGER, POSTM, KID, GRAMPS, OWNER, BIDB], ["grin", "relief", "yell", "grin", "relief_open", "grin"]);
    for (let i = 0; i < 3; i++) { const k = (T * 0.4 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; g.translate(260 + i * 280, 1150 - k * 300); g.scale(0.6, 0.6); g.font = "120px sans-serif"; g.textAlign = "center"; g.fillText("❤", 0, 0); g.restore(); }
    screen(); tag("NOT THE PEOPLE", 540, 260, "#fff", pop(T, T_("people")), 110); tag("WHO MAKE IT ONE", 540, 400, BIDG, pop(T, T_("make")), 100);
  }],
  [SEG(12), (t, d, T) => { // ending: the town glowing inside the CRT, the BID NOW button pulses, pointer hovering: WOULD YOU BID? COMMENT ↓
    room2002(T); push(t, d, 540, 1050, 1.0, 1.25, T); screen(); g.fillStyle = "rgba(10,10,40,0.45)"; g.fillRect(0, 0, W, H);
    P.crt(g, 540, 1500, 1.45, T, (gg, x, y, w, h) => P.auctionPage(gg, x, y, w, h, T, { thumb: townThumb, bid: "$???", time: "NOW", btn: Math.floor(T * 3) % 2 ? "BID NOW" : "BID NOW", press: (T * 1.5) % 1 < 0.2 ? 1 : 0 }));
    P.cursorArrow(g, 700 + 40 * Math.sin(T * 4), 1150 + 30 * Math.cos(T * 4), 1.3, (T * 1.5) % 1);
    screen(); tag("WOULD YOU", 540, 250, "#fff", pop(T, T_("would")), 120); tag("BUY A TOWN?", 540, 400, WEBY, pop(T, T_("buy", 1)), 130);
    tag("COMMENT ↓", 540, 1800 + 14 * Math.sin(T * 7), BIDG, back((T - T_("online")) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 110);
  }],
];
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (bid-green accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(sold|entire|american|town|internet|2002|tiny|bridgeville|california|ebay|eightytwo|acres|eight|houses|post|office|river|cemetery|population|twentyfive|bids|climbing|winning|bid|million|dollars|never|paid|seven|hundred|thousand|back|2006|new|buyer|again|people|buy|online)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/\.\.\.$/, "").replace(/[.,:!]$/g, "");
  const pop2 = back((T - w.t0 + 0.03) / 0.12), key = KEY.test(txt.normalize("NFD").replace(/[^A-Za-z0-9]/g, ""));
  g.save(); g.translate(W / 2, H * 0.7); g.rotate(key ? -0.03 : 0); g.scale(0.85 + 0.15 * pop2, 0.85 + 0.15 * pop2);
  let fs = 104; g.font = `900 ${fs}px Montserrat`; const mw = g.measureText(txt.toUpperCase()).width; if (mw > 980) { fs *= 980 / mw; g.font = `900 ${fs}px Montserrat`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText(txt.toUpperCase(), 0, 0);
  g.fillStyle = key ? ACC : "#ffffff"; g.fillText(txt.toUpperCase(), 0, 0); g.restore();
}

// ---------------- frame ----------------
window.SHOT_STARTS = SH;
window.renderFrame = (f) => {
  const T = f / FPS;
  let i = SH.length - 1; while (i > 0 && T < SH[i]) i--;
  const t = T - SH[i], d = (i + 1 < SH.length ? SH[i + 1] : DUR) - SH[i];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); shakeAmt = 0;
  SHOTS[i][1](t, d, T);
  screen();
  const fl = [T_("dollars"), T_("paid", 0), T_("back")].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,8,20,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
