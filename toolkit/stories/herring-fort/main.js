import { Pen, bodyFront } from "./toon.js";
import * as P from "./paint.js";
const { clamp, lerp, ss, easeOut, back, rnd } = P;

export const W = 1080, H = 1920, FPS = 30;
const cv = document.getElementById("c"); cv.width = W; cv.height = H;
const g = cv.getContext("2d");



const blink = (T, seed) => ((T + seed * 0.77) % 3.4) < 0.11;
const talk = (T, a, b, seed = 0) => (Math.floor(T * 7 + seed) % 2 ? a : b);
function ch(x, y, s, o, opts = {}, flip = 1, T = 0, seed = 1) {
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

// « Why Did an Army Hide Behind a Wall of Fish? » — the Battle of the Herrings (Rouvray, 12 Feb 1429) and Sir John Fastolf,
// whose name Shakespeare probably borrowed for Falstaff.
// Structure: MYSTERY QUESTION FIRST (the question is the hook) → the answer as a fast "how it worked" battle → hero-to-punchline
// twist (Patay, June 1429 → Shakespeare) → a balance-scale moral. Palette: illuminated manuscript on a winter plain — straw
// field, lavender dawn sky, ultramarine, vermilion, gold leaf, herring silver. Caption accent: chartreuse. New labels:
// manuscript() (illuminated page with a red drop-cap that writes itself), top-down wagon ring, flip calendar FORWARD,
// stage + playbill, FASTOLF → FALSTAFF letter shuffle, balance scale.
const ULTRA = "#2f4fa8", VERM = "#d8262e", GOLD = "#f2c84a", STRAW = "#d8c48a", PARCH = "#f6edd2", SILVER = "#b8c8d8", LIME = "#c6ff3d", PLUM = "#4a2a4a";
const TERRA = VERM, SUNY = GOLD, COBALT = ULTRA, OLIVE = "#6a8a3a", CYAN = LIME;

// ---------------- cast ----------------
const SK = ["#f5d3b3", "#eec09a", "#f2dcc6", "#d8a47a", "#f0cba8"];
const ENG = (v, x = {}) => ({ jacket: "#f4f1ea", cross: VERM, pants: ["#6a5a4a", "#5a4a5a", "#4a5a4a"][v % 3], boots: "#3a2a22", hat: "kettle", cap: "#aab3be", skin: SK[v % 5], moustache: v % 3 === 1 ? "#5a3a26" : undefined, ...x });
const FR = (v, x = {}) => ({ jacket: ULTRA, fleurs: GOLD, pants: STRAW, boots: "#2a2030", hat: "kettle", cap: "#c9d0d8", plume: v % 3 === 0 ? GOLD : undefined, skin: SK[(v + 2) % 5], moustache: v % 2 ? "#3a2a20" : undefined, ...x });
const SCOT = (v, x = {}) => ({ jacket: "#3a68c8", saltire: "#f4f1ea", pants: "#5a6a3a", boots: "#3a2a22", hat: "hair", hair: ["#c8562a", "#8a4a2a", "#d8783a"][v % 3], beard: ["#c8562a", "#8a4a2a", "#d8783a"][v % 3], skin: SK[(v + 1) % 5], ...x });
const FASTOLF = { ...ENG(1), plume: VERM, cap: "#d9c06a", moustache: "#6a4a30", build: "stout", skin: "#f2ccaa" };
const FASTOLF_SAD = { ...FASTOLF, skin: "#e6d6b8" };
const CLERMONT = { ...FR(0), plume: "#f4f1ea", cap: "#e0c870", moustache: "#2a1a14" };
const SHAKES = { jacket: "#2a2632", pants: "#2a2632", boots: "#1a1416", hat: "bald", hair: "#6a4428", beard: "#6a4428", moustache: "#6a4428", ruff: "#f6f3ea", skin: "#f3d6bc" };
const PRIEST = { jacket: "#6a4a3a", dress: "#5a3e30", pants: "#5a3e30", boots: "#2a1a14", hat: "bald", hair: "#8a6a4a", skin: "#f0cfa8", belt: "#e8dcb4" };
const ACTOR = { ...FASTOLF, jacket: "#f4f1ea", build: "stout", plume: GOLD };
const FOLK = (v) => ({ jacket: ["#7a4a3a", "#4a5a3a", "#5a4a6a", "#8a6a3a"][v % 4], pants: "#3a3030", boots: "#2a1a14", hat: v % 3 ? "hair" : "cap", cap: "#6a3a3a", hair: ["#3a2a20", "#8a5a3a", "#c8a060", "#2a2020"][v % 4], skin: SK[v % 5], beard: v % 4 === 1 ? "#5a3a26" : undefined });

// ---------------- backdrops ----------------
const SKY = (top, bot, horizon = 1250) => { const gr = g.createLinearGradient(0, -300, 0, horizon); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-1500, -1500, 4100, 5000); };
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function birds(T, x0, y0, n = 3) { for (let i = 0; i < n; i++) { const x = x0 + ((T * 60 + i * 140) % 1400) - 200, y = y0 + i * 40 + 10 * Math.sin(T * 3 + i), f = 14 * Math.sin(T * 12 + i * 2);
  g.beginPath(); g.moveTo(x - 22, y - f); g.quadraticCurveTo(x - 10, y - 8, x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y - f); g.lineWidth = 5; g.strokeStyle = P.INK; g.lineCap = "round"; g.stroke(); } }
function tufts(x0, x1, y0, y1, seed, n = 60) { g.strokeStyle = "#a89058"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, rnd(seed, i)), y = lerp(y0, y1, rnd(seed, i + 99)), h = 14 + 16 * rnd(seed, i + 7);
    g.beginPath(); g.moveTo(x - 8, y - h); g.lineTo(x, y); g.lineTo(x + 2, y - h * 1.2); g.moveTo(x, y); g.lineTo(x + 10, y - h * 0.8); g.stroke(); } }
/** the Beauce plain in February: lavender dawn, straw stubble, bare trees */
function plain(T, hy = 1150, dusk = 0) {
  SKY(dusk ? "#6a4a7a" : "#a8a0d0", dusk ? "#ffb070" : "#f6e4c0", hy); sun(820, hy - 520, 80, dusk ? "#ffd08a" : "#fff4d8");
  P.cloud(g, 140 + T * 14, hy - 700, 1.1); P.cloud(g, 760 - T * 9, hy - 820, 0.8); birds(T, 100, hy - 760, 3);
  P.hills(g, -3000, 4000, hy - 40, 70, "#9a90b8", 1.7, 4000, 0);
  for (let i = 0; i < 7; i++) bareTree(-200 + i * 260 + rnd(i, 3) * 80, hy + 10, 0.5 + rnd(i, 4) * 0.3);
  P.hills(g, -3000, 4000, hy, 50, "#cdb878", 3.3); P.ground(g, -3000, 4000, hy + 40, "#cdb878"); tufts(-600, 1700, hy + 60, hy + 1200, 4, 80);
}
function bareTree(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = "#5a4a5a"; g.lineCap = "round";
  const br = (l, a, w, d) => { if (d > 4) return; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l); g.lineWidth = w; g.stroke(); g.translate(0, -l); br(l * 0.7, -0.45, w * 0.65, d + 1); br(l * 0.7, 0.5, w * 0.65, d + 1); g.restore(); };
  br(120, 0, 16, 0); g.restore(); }
/** Orléans: walls, two round towers, a cathedral spire, French banners */
function orleans(T, x = 540, y = 1100, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, -330); g.lineTo(0, -620); g.lineTo(60, -330); g.closePath(); g.fillStyle = "#c8b8a8"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-110, -340, 220, 200); g.fillStyle = "#d8c8b4"; g.fill(); g.stroke();
  g.beginPath(); g.rect(-480, -220, 960, 220); g.fillStyle = "#e0cfa8"; g.fill(); g.stroke(); P.crenels(g, -480, 480, -220, 34, "#e0cfa8", 5);
  for (const k of [-480, 480]) { P.tower(g, k, 0, 150, 340, "#d8c098"); P.crenels(g, k - 75, k + 75, -340, 30, "#d8c098", 5); }
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -90); g.arc(0, -90, 60, Math.PI, 0); g.lineTo(60, 0); g.closePath(); g.fillStyle = "#2a1c1e"; g.fill(); g.stroke();
  P.standard(g, -480, -340, 200, "france", T, 0.9); P.standard(g, 480, -340, 200, "france", T + 1, 0.9);
  g.restore();
}
function tent(x, y, s, col = "#f4f1ea", T = 0) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-160, 0); g.lineTo(0, -230); g.lineTo(160, 0); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.moveTo(0, -230); g.lineTo(-30, 0); g.lineTo(30, 0); g.closePath(); g.fillStyle = "#3a2a2a"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, -230); g.lineTo(0, -300); g.stroke(); g.beginPath(); g.moveTo(0, -300); g.lineTo(60, -284 + 6 * Math.sin(T * 5)); g.lineTo(0, -268); g.fillStyle = VERM; g.fill(); g.stroke(); g.restore(); }
/** a straight wall of herring "bricks" (side view) from x0 to x1 with top at y */
function fishWall(x0, x1, y, rows, T, s = 0.8) {
  for (let r = rows - 1; r >= 0; r--) for (let x = x0 + (r % 2) * 90 * s; x < x1; x += 180 * s) P.herring(g, x, y + r * 62 * s, s, (r % 2 ? 0.04 : -0.04), T + x * 0.01 + r, 0, r % 3 === 1 ? "#a8bccc" : SILVER);
}
/** wagon fort: a row of carts behind a row of sharpened stakes */
function wagonFort(T, y, s = 0.9, smash = -1, stakes = 1, x0 = -200, n = 6) {
  for (let i = 0; i < n; i++) P.cart(g, x0 + i * 400 * s, y, s, 0, 3, T + i, i % 2 ? 1 : -1, i === smash ? 1 : 0);
  if (stakes > 0) for (let i = 0; i < 14; i++) { const k = clamp(stakes * 14 - i, 0, 1); if (k <= 0) continue; P.stake(g, -120 + i * 95, y + 70 + (i % 2) * 14, s * k, 0.55); }
}

// ---------------- labels ----------------
/** NEW label: illuminated manuscript page; big red drop cap + lines that write themselves */
function manuscript(lines, x, y, k, rot = -0.03, w = 900) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); const s = k < 1 ? lerp(0.6, 1, back(k)) : 1; g.scale(s, s);
  const h = 260 + lines.length * 110; g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(-w / 2 + 16, -h / 2 + 16, w, h);
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = PARCH; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44); g.lineWidth = 12; g.strokeStyle = GOLD; g.stroke(); g.lineWidth = 3; g.strokeStyle = ULTRA; g.stroke();
  for (let i = 0; i < 10; i++) { const xx = -w / 2 + 22 + i * (w - 44) / 9; g.beginPath(); g.arc(xx, -h / 2 + 22, 9, 0, Math.PI * 2); g.fillStyle = i % 2 ? VERM : ULTRA; g.fill(); g.beginPath(); g.arc(xx, h / 2 - 22, 9, 0, Math.PI * 2); g.fill(); }
  const [first, ...rest] = lines; g.textBaseline = "alphabetic";
  lines.forEach(([txt, kk, col], i) => { if (kk <= 0) return; const n = Math.round(txt.length * clamp(kk, 0, 1)); const yy = -h / 2 + 170 + i * 110;
    if (i === 0) { g.beginPath(); g.rect(-w / 2 + 60, yy - 110, 130, 130); g.fillStyle = ULTRA; g.fill(); g.lineWidth = 5; g.strokeStyle = GOLD; g.stroke(); g.fillStyle = VERM; g.font = "900 120px 'Noto Serif CJK SC', serif"; g.textAlign = "center"; g.fillText(txt[0], -w / 2 + 125, yy + 8);
      g.textAlign = "left"; g.font = "italic 700 64px 'Noto Serif CJK SC', serif"; g.fillStyle = col ?? P.INK; g.fillText(txt.slice(1, Math.max(1, n)), -w / 2 + 210, yy); }
    else { g.textAlign = "center"; g.font = "italic 900 84px 'Noto Serif CJK SC', serif"; g.fillStyle = col ?? P.INK; const tw = g.measureText(txt).width; g.textAlign = "left"; g.fillText(txt.slice(0, n), -tw / 2, yy + 40); } });
  void first; void rest; g.restore();
}
/** flip calendar page (month + year) */
function calendar(x, y, s, month, year, col = VERM) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.roundRect(-300, -360, 600, 720, 26); g.fillStyle = PARCH; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-300, -360, 600, 210, [26, 26, 0, 0]); g.fillStyle = col; g.fill(); g.stroke();
  for (const k of [-160, 160]) { g.beginPath(); g.arc(k, -360, 22, 0, Math.PI * 2); g.fillStyle = "#c8c0b0"; g.fill(); g.lineWidth = 5; g.stroke(); }
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 110px Montserrat"; g.fillText(month, 0, -255);
  g.fillStyle = P.INK; g.font = "900 220px Montserrat"; g.fillText(year, 0, 80); g.restore();
}
function hammer(gg, x, y, u, T) { gg.save(); gg.translate(x, y); gg.rotate(-0.6 + 0.7 * Math.abs(Math.sin(T * 6))); gg.beginPath(); gg.rect(-4 * u, -70 * u, 8 * u, 80 * u); gg.fillStyle = "#8a5a2e"; gg.fill(); gg.lineWidth = 2.5 * u; gg.strokeStyle = P.INK; gg.stroke();
  gg.beginPath(); gg.rect(-22 * u, -88 * u, 44 * u, 22 * u); gg.fillStyle = "#6a6f78"; gg.fill(); gg.stroke(); gg.restore(); }
function chicken(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 120, 80, -0.2, 0, Math.PI * 2); g.fillStyle = "#c8782a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.ellipse(-30, -20, 50, 24, -0.3, 0, Math.PI * 2); g.fillStyle = "#e8a050"; g.fill();
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(80 * k, 40); g.lineTo(130 * k, 110); g.lineWidth = 18; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = "#f6efe0"; g.stroke(); g.beginPath(); g.arc(135 * k, 115, 16, 0, Math.PI * 2); g.fillStyle = "#f6efe0"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); }
  g.restore(); }
function scale(x, y, s, tilt, T) { // balance scale, tilt > 0 = left pan down
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-160, 600); g.lineTo(160, 600); g.lineTo(40, 540); g.lineTo(-40, 540); g.closePath(); g.fillStyle = GOLD; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-18, -20, 36, 560); g.fillStyle = GOLD; g.fill(); g.stroke();
  g.save(); g.rotate(-tilt * 0.35 + 0.02 * Math.sin(T * 2)); g.beginPath(); g.rect(-380, -24, 760, 28); g.fillStyle = GOLD; g.fill(); g.stroke(); g.restore();
  const pans = [];
  for (const k of [-1, 1]) { const a = -tilt * 0.35 + 0.02 * Math.sin(T * 2), px = k * 370 * Math.cos(a), py = k * 370 * Math.sin(a);
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - 120, py + 260); g.moveTo(px, py); g.lineTo(px + 120, py + 260); g.lineWidth = 4; g.stroke();
    g.beginPath(); g.ellipse(px, py + 270, 150, 36, 0, 0, Math.PI); g.closePath(); g.fillStyle = GOLD; g.fill(); g.lineWidth = 7; g.stroke(); pans.push([x + px * s, y + (py + 250) * s]); }
  g.restore(); return pans;
}

const pop = (T, w, d = 0.25) => back((T - w) / d);
const field = (T, hy = 1150) => plain(T, hy);

// ---------------- shots: [start, fn(t in shot, shot length, global T)] ----------------
const SHOTS = [
  [0, (t, d, T) => { // "Why did English soldiers hide..." — frame 1: English soldiers peeking over a WALL OF FISH, big text
    plain(T, 1100); push(t, d, 540, 1050, 1.04, 1.14, T);
    const peek = [[220, 1.1, 2], [540, 1.25, 4], [860, 1.1, 5]];
    for (const [x, s, v] of peek) { g.save(); g.beginPath(); g.rect(-500, -500, 2200, 1330 + 0); g.clip(); face(x, 700 + 20 * Math.sin(T * 3 + v), s, ENG(v), { expr: v === 4 ? talk(T, "nervous", "gulp") : "nervous", look: v === 2 ? 0.6 : v === 5 ? -0.6 : 0 }, 1, T, v); g.restore(); }
    fishWall(-80, 1200, 900, 9, T, 0.95);
    sweat(650, 640, 1.2, T); sweat(350, 680, 1.0, T + 0.4);
    screen(); tag("A WALL", 540, 200, "#fff", 1, 130); tag("OF FISH?!", 540, 350, LIME, 1 + 0.04 * Math.sin(T * 6), 140);
  }],
  [T_("wall", 0), (t, d, T) => { // "behind a wall of fish" — close-up: one soldier between giant herrings, a herring winks at him
    plain(T, 1000); push(t, d, 540, 960, 1.1, 1.2, T);
    face(540, 760, 1.5, ENG(4), { expr: T > T_("fish", 0) ? "shock" : "nervous", look: 0 }, 1, T, 4);
    P.herring(g, 230, 1180, 2.6, -0.08, T, 0); P.herring(g, 860, 1240, 2.6, 0.1, T + 1, T > T_("fish", 0) + 0.2 ? 1 : 0);
    fishWall(-200, 1300, 1400, 6, T, 1.3);
    screen(); tag("WHY?", 540, 230, LIME, pop(T, T_("why")) * 1.4, 150);
  }],
  [SEG(1), (t, d, T) => { // "It was Lent, fourteen twenty-nine." — a priest holds up a fish in front of a church door; LENT 1429
    SKY("#a8a0d0", "#f6e4c0", 1200); push(t, d, 540, 1000, 1.0, 1.07, T);
    g.fillStyle = "#d8c8a8"; g.fillRect(-200, 200, 1500, 1200); for (let r = 0; r < 18; r++) for (let c = 0; c < 10; c++) { g.beginPath(); g.rect(-200 + c * 160 + (r % 2) * 80, 200 + r * 66, 160, 66); g.lineWidth = 3; g.strokeStyle = "#b8a888"; g.stroke(); }
    g.beginPath(); g.moveTo(260, 1400); g.lineTo(260, 760); g.arc(540, 760, 280, Math.PI, 0); g.lineTo(820, 1400); g.closePath(); g.fillStyle = "#5a3a22"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
    P.ground(g, -3000, 4000, 1400, "#a89878");
    face(540, 900, 1.3, PRIEST, { expr: talk(T, "talk", "smile"), look: 0.3 }, 1, T, 21); P.herring(g, 760, 1180 + 10 * Math.sin(T * 3), 1.5, -0.5, T);
    screen(); stamp("LENT", 540, 230, (t - 0.05) / 0.2, VERM, -0.08, 140); tag("1429", 540, 400, GOLD, pop(T, T_("fourteen")) * 1.2, 130);
  }],
  [T_("no", 0), (t, d, T) => { // "No meat for the army" — a soldier's roast chicken gets a giant red X
    plain(T, 1150); push(t, d, 540, 1050, 1.0, 1.08, T);
    face(540, 760, 1.25, ENG(1), { expr: T > T_("meat") + 0.3 ? "pained" : "grin", look: 0 }, 1, T, 1);
    g.beginPath(); g.rect(-100, 1300, 1300, 60); g.fillStyle = "#8a5a2e"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#5a3a1e"; g.fillRect(-100, 1360, 1300, 600);
    chicken(540, 1200, 1.3); bigX(540, 1200, 230, clamp((T - T_("meat")) / 0.35, 0, 1));
    screen(); tag("NO MEAT!", 540, 230, VERM, pop(T, T_("no", 0)) * 1.3, 130);
  }],
  [T_("army"), (t, d, T) => { // "the army besieging Orleans" — English tents in front of the walls of Orléans
    plain(T, 1150); push(t, d, 540, 1000, 1.0, 1.07, T);
    orleans(T, 540, 1140, 0.95);
    for (let i = 0; i < 4; i++) tent(120 + i * 280, 1420 + (i % 2) * 40, 0.8, i % 2 ? "#f4f1ea" : "#efe0c8", T + i);
    for (let i = 0; i < 4; i++) ch(180 + i * 240, 1800, 0.6, ENG(i + 6), { expr: "stern", look: 0, rifle: false }, i < 2 ? 1 : -1, T, 30 + i);
    screen(); tag("ORLÉANS", 540, 230, "#fff", pop(T, T_("orleans")) * 1.2, 120); tag("UNDER SIEGE", 540, 370, GOLD, pop(T, T_("besieging")), 84);
  }],
  [SEG(2), (t, d, T) => { // "So Paris sent" — Paris skyline, carts rolling out of the gate
    SKY("#a8a0d0", "#f6e4c0", 1100); push(t, d, 540, 1000, 1.0, 1.06, T);
    for (const [x, h] of [[300, 420], [430, 420]]) { P.tower(g, x, 1000, 110, h, "#d8ccb8"); }
    g.beginPath(); g.rect(250, 820, 230, 180); g.fillStyle = "#e0d4c0"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.moveTo(560, 1000); g.lineTo(560, 760); g.lineTo(700, 640); g.lineTo(840, 760); g.lineTo(840, 1000); g.closePath(); g.fillStyle = "#e8dcc4"; g.fill(); g.stroke();
    P.wallGate(g, -200, 1300, 1150, 200, 540, 1, "#d8c8a8");
    P.ground(g, -3000, 4000, 1150, "#cdb878");
    const x = lerp(560, 1250, clamp(t / d, 0, 1)); P.cart(g, x, 1500, 0.9, -t * 0.8, 3, T, 1); P.cart(g, x - 470, 1560, 0.9, -t * 0.8, 3, T + 1, 1);
    P.standard(g, 540, 940, 160, "george", T, 0.8);
    screen(); tag("PARIS", 540, 230, "#fff", pop(T, T_("paris")) * 1.3, 130);
  }],
  [T_("three"), (t, d, T) => { // "three hundred carts of herring" — an endless convoy on the road, counter 300
    plain(T, 900); push(t, d, 540, 1100, 1.0, 1.06, T);
    g.beginPath(); g.moveTo(-200, 1300); g.quadraticCurveTo(540, 1050, 1300, 980); g.lineTo(1300, 1060); g.quadraticCurveTo(540, 1180, -200, 1500); g.closePath(); g.fillStyle = "#b8a070"; g.fill();
    const off = (t * 120) % 230;
    for (let i = 8; i >= 0; i--) { const k = i / 8, s = lerp(0.95, 0.22, k); P.cart(g, lerp(80, 1160, k) - off * s, lerp(1580, 1010, Math.pow(k, 0.7)), s, -t * 0.8, 3, T + i, 1); }
    bigNum(Math.round(lerp(1, 300, easeOut(clamp((T - T_("three")) / 1.2, 0, 1)))), GOLD, "CARTS OF HERRING", back((t - 0.02) / 0.25), 330);
  }],
  [SEG(3), (t, d, T) => { // "Four thousand French and Scots" — French knights + Scots on the horizon, 4,000
    plain(T, 1000); push(t, d, 540, 1050, 1.0, 1.06, T);
    for (let r = 2; r >= 0; r--) { const s = 0.36 + r * 0.14, y = 1260 + r * 230; for (let i = 0; i < 7 - r; i++) { const v = r * 7 + i, x = 60 + i * (1000 / (6 - r)) + (r % 2) * 40;
      if (i % 3 === 1) P.standard(g, x + 60 * s, y - 520 * s, 900 * s, i % 2 ? "france" : "scot", T + v, s * 1.6);
      ch(x, y, s, (v % 3 === 2) ? SCOT(v) : FR(v), { expr: "stern", mode: "march", phase: T * 1.6 + v * 0.3 }, -1, T, 40 + v); } }
    bigNum(Math.round(lerp(100, 4000, easeOut(clamp((T - T_("four", 0)) / 1.0, 0, 1)))), ULTRA, T > T_("scots", 0) ? "FRENCH + SCOTS" : "FRENCH", back((t - 0.02) / 0.25), 330);
  }],
  [T_("ambushed"), (t, d, T) => { // "ambushed the convoy" — a French knight and a Scot burst in shouting; AMBUSH!
    plain(T, 1100); push(t, d, 540, 960, 1.08, 1.18, T); shakeAmt = t < 0.5 ? 14 : 4;
    face(330, 820, 1.15, CLERMONT, { expr: talk(T, "shout", "yell"), look: 0.5 }, 1, T, 50);
    face(770, 860, 1.15, SCOT(1), { expr: talk(T, "yell", "shout2", 1), look: -0.5 }, -1, T, 51);
    speedLines(T, 10, "rgba(255,255,255,0.6)");
    screen(); stamp("AMBUSH!", 540, 260, (T - T_("ambushed") + 0.02) / 0.2, VERM, -0.1, 140);
  }],
  [SEG(4), (t, d, T) => { // "Sixteen hundred English" — small red army vs big blue one (race bars)
    plain(T, 1100); push(t, d, 540, 1050, 1.0, 1.06, T);
    for (let i = 0; i < 5; i++) ch(140 + i * 200, 1700 + (i % 2) * 40, 0.7, ENG(i + 10), { expr: i === 2 ? "nervous" : "stern", look: 0 }, 1, T, 60 + i);
    const k = easeOut(clamp(t / 0.8, 0, 1));
    for (const [i, n, col, lab] of [[0, 1600, VERM, "ENGLISH 1,600"], [1, 4000, ULTRA, "FRENCH + SCOTS 4,000"]]) { const y = 560 + i * 250, w = 900 * (n / 4000) * k;
      g.beginPath(); g.roundRect(90, y - 55, Math.max(20, w), 110, 20); g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); tag(lab, 540, y - 95, "#fff", 1, 62); }
    screen(); tag("OUTNUMBERED", 540, 230, GOLD, pop(T, T_("sixteen")) * 1.1, 110);
  }],
  [T_("circled"), (t, d, T) => { // "circled the fish carts" — TOP-DOWN: the carts roll from a line into a ring, soldiers inside
    screen(); g.fillStyle = "#cdb878"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T); tufts(-200, 1300, 0, 2000, 9, 120);
    const k = ss(clamp((T - T_("circled")) / 1.3, 0, 1)), N = 10;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, lx = 100 + i * 95, ly = 300 + i * 40, rx = 540 + Math.cos(a) * 380, ry = 1000 + Math.sin(a) * 420;
      const x = lerp(lx, rx, k), y = lerp(ly, ry, k), rot = lerp(0.4, a + Math.PI / 2, k);
      g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.rect(-95, -45, 190, 90); g.fillStyle = "#9a6a38"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
      for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(-58 + j * 58, 0, 26, 0, Math.PI * 2); g.fillStyle = "#c89058"; g.fill(); g.lineWidth = 4; g.stroke(); P.herring(g, -58 + j * 58, 0, 0.22, j, T); }
      for (const w of [-1, 1]) { g.beginPath(); g.rect(-30, w * 45 - 8, 60, 16); g.fillStyle = "#5a3a1e"; g.fill(); g.lineWidth = 3; g.stroke(); } g.restore(); }
    for (let i = 0; i < 9; i++) { const a = rnd(i, 2) * Math.PI * 2, r = rnd(i, 3) * 220 * k + (1 - k) * 900; const x = 540 + Math.cos(a) * r, y = 1000 + Math.sin(a) * r * 1.1;
      g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fillStyle = "#aab3be"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = "#c9d0d8"; g.fill(); }
    screen(); tag("A FORT OF FISH CARTS", 540, 230, LIME, pop(T, T_("fish", 1)), 84);
  }],
  [T_("sharp"), (t, d, T) => { // "behind sharp stakes" — soldiers hammer sharpened stakes in front of the carts
    plain(T, 1050); push(t, d, 540, 1100, 1.0, 1.07, T);
    wagonFort(T, 1350, 0.85, -1, 0);
    ch(300, 1820, 0.8, ENG(3), { expr: "stern", pose: "hold", held: (gg, x, y, u) => hammer(gg, x, y, u, T) }, 1, T, 70);
    ch(800, 1820, 0.8, ENG(8), { expr: "grin", pose: "hold", held: (gg, x, y, u) => hammer(gg, x, y, u, T + 0.4) }, -1, T, 71);
    for (let i = 0; i < 11; i++) { const k = clamp((T - T_("sharp") - i * 0.08) / 0.15, 0, 1); if (k > 0) P.stake(g, -20 + i * 110, 1520 + (i % 2) * 20 + 60 * (1 - k), 1.0, 0.5); }
    screen(); tag("SHARP STAKES", 540, 230, GOLD, pop(T, T_("stakes")) * 1.05, 100);
  }],
  [SEG(5), (t, d, T) => { // "French cannons began" — a bombard fires, smoke, shake
    plain(T, 1150); push(t, d, 540, 1100, 1.0, 1.08, T);
    const f = clamp((T - T_("cannons", 0) - 0.1) / 0.9, 0, 1); if (f > 0 && f < 0.3) shakeAmt = 20;
    P.bombard(g, 460, 1500, 1.5, f > 0 && f < 1 ? f : 0);
    ch(160, 1800, 0.75, FR(5), { expr: f > 0 ? "shock" : "stern", look: 1, pose: "point", pointUp: 0.1 }, 1, T, 80);
    screen(); tag("BOOM!", 620, 760, "#fff", f > 0 ? back(f / 0.15) * 1.4 : 0, 140); tag("CANNONS", 540, 230, GOLD, pop(T, T_("cannons", 0)) * 1.1, 110);
  }],
  [T_("smashing"), (t, d, T) => { // "smashing the carts" — a cart's barrel bursts, herrings fly, a soldier ducks
    plain(T, 1050); push(t, d, 540, 1100, 1.0, 1.1, T);
    const k = clamp((T - T_("smashing") - 0.15) / 1.0, 0, 1); if (k > 0 && k < 0.25) shakeAmt = 22;
    wagonFort(T, 1380, 0.9, -1, 1, 140, 3);
    g.save(); g.translate(540, 1270); P.barrel(g, 0, 0, 1.2, 3, T, k > 0 ? Math.min(1, k * 1.3) : 0); g.restore();
    if (k > 0 && k < 0.4) P.burst(g, 540, 1100, 60, 360, k / 0.4, "#ffd24a");
    face(840, 1500, 0.9, ENG(9), { expr: k > 0 ? "gulp" : "nervous", look: -1 }, -1, T, 81); sweat(970, 1400, 1.1, T);
    screen(); tag("CRASH!", 540, 230, VERM, k > 0 ? back(k / 0.15) * 1.3 : 0, 140);
  }],
  [SEG(6), (t, d, T) => { // "Then four hundred Scots charged too early" — Scots charging with speed lines, 400
    plain(T, 1050); push(t, d, 540, 1050, 1.0, 1.06, T);
    const run = (t * 300) % 400;
    for (let r = 1; r >= 0; r--) for (let i = 0; i < 5; i++) { const v = r * 5 + i, s = 0.55 + r * 0.2; ch(-200 + i * 330 + run + r * 140, 1500 + r * 300, s, SCOT(v), { expr: talk(T, "yell", "shout", v), mode: "march", phase: T * 3 + v }, 1, T, 90 + v); }
    speedLines(T, 12, "rgba(255,255,255,0.6)", -1);
    bigNum(Math.round(lerp(10, 400, easeOut(clamp((T - T_("four", 1)) / 0.7, 0, 1)))), "#3a68c8", "SCOTS CHARGE!", back((t - 0.02) / 0.25), 320);
  }],
  [T_("too"), (t, d, T) => { // "too early" — the French commander shouts WAIT!, angry vein
    plain(T, 1100); push(t, d, 540, 900, 1.1, 1.2, T);
    face(540, 820, 1.55, CLERMONT, { expr: talk(T, "shout2", "yell"), look: 0.3, pose: "cheer" }, 1, T, 50);
    angry(760, 560, 1.4, T); sweat(320, 640, 1.2, T);
    screen(); stamp("TOO EARLY!", 540, 250, (T - T_("too") + 0.02) / 0.2, VERM, -0.08, 120);
  }],
  [T_("cannons", 1), (t, d, T) => { // "so the cannons stopped" — the gunner freezes: Scots in his line of fire
    plain(T, 1150); push(t, d, 540, 1100, 1.0, 1.07, T);
    P.bombard(g, 360, 1500, 1.2, 0);
    ch(760, 1800, 0.8, FR(7), { expr: "gulp", look: -1, pose: "cheer" }, -1, T, 82);
    for (let i = 0; i < 3; i++) ch(700 + i * 160 + (t * 200) % 200, 1250, 0.38, SCOT(i), { expr: "yell", mode: "march", phase: T * 3 + i }, 1, T, 95 + i);
    const k = clamp((T - T_("stopped")) / 0.3, 0, 1);
    screen(); stamp("CEASE FIRE", 540, 250, (T - T_("stopped") + 0.02) / 0.2, ULTRA, -0.08, 110); bigX(560, 1360, 130, k);
  }],
  [SEG(7), (t, d, T) => { // "English archers did the rest." — longbowmen behind the carts loose a volley; arrows across the sky
    plain(T, 1250); push(t, d, 540, 1050, 1.0, 1.08, T);
    for (let i = 0; i < 4; i++) { const x = 140 + i * 260, dr = clamp(0.5 + 0.5 * Math.sin(T * 5 + i), 0, 1);
      ch(x, 1700, 0.75, ENG(i + 12), { expr: "stern", look: 1, pose: "hold" }, 1, T, 100 + i); P.longbow(g, x + 80, 1330, 0.68, dr); }
    wagonFort(T, 1820, 0.8, -1, 1, -100, 4);
    for (let i = 0; i < 14; i++) { const k = ((T - SEG(7)) * 0.9 + rnd(i, 1)) % 1, x = lerp(200, 1300, k) + rnd(i, 2) * 200, y = 900 - 600 * Math.sin(k * Math.PI) + rnd(i, 3) * 200; P.arrowFly(g, x, y, -Math.cos(k * Math.PI) * 0.9, 0.8); }
    screen(); tag("ARCHERS", 540, 230, LIME, pop(T, T_("archers")) * 1.3, 130);
  }],
  [SEG(8), (t, d, T) => { // "Hundreds fell." — dropped French banners, helmets and arrows in the stubble (no gore)
    plain(T, 1100, 1); push(t, d, 540, 1100, 1.0, 1.07, T);
    for (let i = 0; i < 9; i++) { const x = 100 + i * 115 + rnd(i, 1) * 40, y = 1350 + rnd(i, 2) * 400; P.arrowFly(g, x, y, -1.2 - rnd(i, 3) * 0.3, 0.7); }
    P.standard(g, 260, 1600, 500, "france", T, 0.9, 0.8); P.standard(g, 760, 1700, 500, "scot", T + 1, 0.9, -0.7);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(200 + i * 230, 1500 + (i % 2) * 220, 60, 40, 0.3 * i, Math.PI, 0); g.fillStyle = "#aab3be"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
    bigNum("~500", "#fff", "FRENCH + SCOTS FELL", back((t - 0.02) / 0.25), 330);
  }],
  [T_("history"), (t, d, T) => { // "History calls it the Battle of the Herrings." — the chronicle page writes itself
    screen(); g.fillStyle = PLUM; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.3; g.beginPath(); g.moveTo(540, 900); g.arc(540, 900, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(242,200,74,0.12)"; g.fill(); }
    manuscript([["History calls it", clamp((T - T_("history")) / 0.6, 0, 1)], ["THE BATTLE", clamp((T - T_("battle")) / 0.4, 0, 1), ULTRA], ["OF THE HERRINGS", clamp((T - T_("herrings")) / 0.5, 0, 1), VERM]], 540, 900, back((t + 0.05) / 0.25), -0.03, 940);
    P.herring(g, 540, 1420, 1.6, -0.05, T, T > T_("herrings") + 0.5 ? 1 : 0);
    sparkle(540, 900, 470, T, GOLD);
  }],
  [SEG(9), (t, d, T) => { // "But four months later," — calendar pages flip FORWARD Feb → June 1429
    screen(); g.fillStyle = "#3a2a3a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const MONTHS = ["FEB", "MAR", "APR", "MAY", "JUN"], kf = clamp((T - SEG(9)) / Math.max(0.6, T_("later") - SEG(9) + 0.2), 0, 1), idx = Math.min(4, Math.floor(kf * 4.999));
    if (idx < 4) for (let j = 0; j < 3; j++) { const k = ((T * 4 + j / 3) % 1); g.save(); g.translate(540 - k * 700, 920 - k * 500); g.rotate(-k * 3); g.globalAlpha = 1 - k; calendar(0, 0, 0.7, MONTHS[Math.max(0, idx)], "1429"); g.restore(); }
    calendar(540, 940, 1.0, MONTHS[idx], "1429");
    screen(); tag("4 MONTHS LATER ▶▶", 540, 230, GOLD, back((t - 0.02) / 0.2), 84);
  }],
  [T_("hero"), (t, d, T) => { // "the hero, John Fastolf," — Fastolf with a laurel and a herring trophy, cheered
    plain(T, 1100); push(t, d, 540, 1000, 1.02, 1.1, T);
    face(540, 860, 1.4, FASTOLF, { expr: "grin", look: 0 }, 1, T, 110); P.herring(g, 780, 1180, 1.4, -0.6, T);
    laurel(540, 640 + 6 * Math.sin(T * 2), 1.5, T); sparkle(540, 760, 300, T, GOLD);
    screen(); tag("THE HERO:", 540, 220, "#fff", pop(T, T_("hero")), 90); tag("SIR JOHN FASTOLF", 540, 350, LIME, pop(T, T_("john")), 96);
  }],
  [T_("accused"), (t, d, T) => { // "was accused of running away" — pointing fingers, COWARD? stamp, sweating Fastolf
    screen(); g.fillStyle = "#4a3a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.05, 1.14, T);
    face(540, 900, 1.35, FASTOLF_SAD, { expr: talk(T, "gulp", "nervous"), look: 0 }, 1, T, 110); sweat(760, 700, 1.4, T); sweat(320, 740, 1.2, T + 0.5);
    ch(60, 1950, 0.9, ENG(14, { plume: "#f4f1ea" }), { expr: "shout", look: 1, pose: "point", pointUp: 0.3 }, 1, T, 120);
    ch(1020, 1950, 0.9, ENG(15, { plume: GOLD }), { expr: "yell", look: -1, pose: "point", pointUp: 0.3 }, -1, T, 121);
    screen(); stamp("COWARD?", 540, 260, (T - T_("accused") - 0.2) / 0.2, VERM, -0.1, 140);
  }],
  [T_("running"), (t, d, T) => { // "running away" — Fastolf on horseback galloping off; PATAY, JUNE 1429
    plain(T, 1150); push(t, d, 540, 1100, 1.0, 1.06, T);
    const x = lerp(300, 820, clamp(t / d, 0, 1)), ph = T * 2.2;
    g.save(); g.translate(x, 1700); P.horse(g, 0, 0, 1.6, ph, "#6a4a3a", 1); const by = -8 * Math.abs(Math.sin(ph * Math.PI * 2)) * 1.6; g.restore();
    ch(x + 10, 1700 - 300 + by, 0.7, FASTOLF, { expr: "nervous", mode: "sit", look: 1 }, 1, T, 110);
    speedLines(T, 10, "rgba(255,255,255,0.6)", -1); P.puff(g, x - 360, 1680, 80, 0.6); P.puff(g, x - 470, 1660, 60, 0.4);
    screen(); tag("PATAY, JUNE 1429", 540, 230, "#fff", back((t - 0.02) / 0.25), 90);
  }],
  [SEG(10), (t, d, T) => { // "Shakespeare made him a coward," — Shakespeare (ruff) writing with a quill; HENRY VI
    screen(); g.fillStyle = "#3a2a22"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.02, 1.1, T);
    g.fillStyle = "#6a4a30"; g.fillRect(-200, 200, 1500, 1200); for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-200 + i * 180, 200); g.lineTo(-200 + i * 180, 1400); g.lineWidth = 5; g.strokeStyle = "#4a3020"; g.stroke(); }
    g.beginPath(); g.rect(640, 380, 320, 420); g.fillStyle = "#c8d8e8"; g.fill(); g.lineWidth = 12; g.strokeStyle = "#3a2418"; g.stroke(); g.beginPath(); g.moveTo(800, 380); g.lineTo(800, 800); g.moveTo(640, 590); g.lineTo(960, 590); g.stroke();
    face(380, 900, 1.25, SHAKES, { expr: talk(T, "smirk", "talk"), look: 0.6, pose: "chin" }, 1, T, 130);
    g.beginPath(); g.rect(-100, 1500, 1300, 50); g.fillStyle = "#5a321e"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#3a2014"; g.fillRect(-100, 1550, 1300, 600);
    g.save(); g.translate(780, 1470); g.rotate(-0.05); g.beginPath(); g.rect(-180, -110, 360, 220); g.fillStyle = PARCH; g.fill(); g.lineWidth = 6; g.stroke();
    g.fillStyle = P.INK; g.font = "italic 700 40px 'Noto Serif CJK SC', serif"; g.textAlign = "center"; g.fillText("Henry VI", 0, -40); g.fillStyle = VERM; g.fillText("Fastolfe: a coward", 0, 30, 320); g.restore();
    quill(930, 1450, 0.5, T, true);
    screen(); tag("SHAKESPEARE", 540, 230, LIME, pop(T, T_("shakespeare")) * 1.1, 110);
  }],
  [T_("coward"), (t, d, T) => { // "a coward" — on stage: the actor-Fastolf trembles, the crowd laughs
    screen(); g.fillStyle = "#1e1418"; g.fillRect(0, 0, W, H); push(t, d, 540, 1050, 1.0, 1.08, T);
    g.fillStyle = "#3a2a3a"; g.fillRect(-200, 200, 1500, 1200);
    ch(540 + 8 * Math.sin(T * 40), 1450, 0.95, ACTOR, { expr: "pained", look: 0, pose: "cheer" }, 1, T, 140); sweat(700, 700, 1.3, T);
    g.beginPath(); g.rect(-100, 1440, 1300, 60); g.fillStyle = "#8a5a2e"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#5a3a1e"; g.fillRect(-100, 1500, 1300, 120);
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(540 + k * 700, 150); g.lineTo(540 + k * 330, 150); g.quadraticCurveTo(540 + k * 380, 800, 540 + k * 300, 1440); g.lineTo(540 + k * 700, 1440); g.closePath(); g.fillStyle = "#a8202a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(540 + k * (330 + i * 90), 160); g.quadraticCurveTo(540 + k * (380 + i * 90), 800, 540 + k * (300 + i * 90), 1430); g.lineWidth = 4; g.strokeStyle = "#78141c"; g.stroke(); } }
    g.beginPath(); g.rect(-100, 100, 1300, 90); g.fillStyle = "#78141c"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    for (let i = 0; i < 5; i++) face(110 + i * 215, 1760 + (i % 2) * 30, 0.62, FOLK(i), { expr: talk(T, "laugh", "grin", i) }, i < 2 ? 1 : -1, T, 150 + i);
    screen(); stamp("COWARD!", 540, 300, (T - T_("coward") + 0.02) / 0.2, GOLD, -0.08, 130);
  }],
  [T_("probably"), (t, d, T) => { // "and probably named Falstaff after him." — FASTOLF letters reshuffle into FALSTAFF; jolly Falstaff
    screen(); g.fillStyle = PLUM; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.05, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - T * 0.3; g.beginPath(); g.moveTo(540, 1000); g.arc(540, 1000, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(198,255,61,0.08)"; g.fill(); }
    const A = "FASTOLF", B = "FALSTAFF", k = ss(clamp((T - T_("falstaff") + 0.1) / 0.8, 0, 1)), used = Array(A.length).fill(false);
    g.font = "900 140px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    const ax = (i) => 540 + (i - (A.length - 1) / 2) * 128, bx = (i) => 540 + (i - (B.length - 1) / 2) * 120;
    B.split("").forEach((ch2, j) => { let src = -1; for (let i = 0; i < A.length; i++) if (!used[i] && A[i] === ch2) { src = i; used[i] = true; break; }
      const x = src >= 0 ? lerp(ax(src), bx(j), k) : bx(j), y = src >= 0 ? lerp(420, 560, k) - 120 * Math.sin(k * Math.PI) * (j % 2 ? 1 : -0.5) : 560, al = src >= 0 ? 1 : k;
      g.globalAlpha = al; g.lineWidth = 20; g.strokeStyle = "#111"; g.strokeText(ch2, x, y); g.fillStyle = src >= 0 ? "#fff" : LIME; g.fillText(ch2, x, y); g.globalAlpha = 1; });
    used.forEach((u2, i) => { if (!u2) { g.globalAlpha = 1 - k; g.lineWidth = 20; g.strokeStyle = "#111"; g.strokeText(A[i], ax(i), 420); g.fillStyle = "#fff"; g.fillText(A[i], ax(i), 420); g.globalAlpha = 1; } });
    face(540, 1000, 1.15, { ...FASTOLF, jacket: "#c8782a", cross: undefined, belt: "#5a3a1e", hat: "bald", hair: "#d8d4cc", beard: "#e8e4dc", moustache: "#e8e4dc" }, { expr: talk(T, "laugh", "grin"), pose: "hold", held: (gg, x, y, u) => { gg.beginPath(); gg.moveTo(x - 14 * u, y - 40 * u); gg.lineTo(x + 14 * u, y - 40 * u); gg.lineTo(x + 8 * u, y); gg.lineTo(x - 8 * u, y); gg.closePath(); gg.fillStyle = GOLD; gg.fill(); gg.lineWidth = 2.5 * u; gg.strokeStyle = P.INK; gg.stroke(); } }, 1, T, 160);
    screen(); tag("PROBABLY", 540, 230, GOLD, pop(T, T_("probably")), 80);
  }],
  [SEG(11), (t, d, T) => { // "One bad day can outlive a great one." — balance scale: 1 BAD DAY outweighs a herring victory
    screen(); g.fillStyle = "#2a2a4a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    const tilt = ss(clamp((T - T_("outlive")) / 0.8, 0, 1));
    const [L, R] = scale(540, 760, 0.95, tilt, T);
    g.save(); g.translate(L[0], L[1] - 40); g.beginPath(); g.roundRect(-110, -90, 220, 110, 16); g.fillStyle = "#3a3a42"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#fff"; g.font = "900 38px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1 BAD DAY", 0, -35); g.restore();
    P.herring(g, R[0], R[1] - 40, 0.9, -0.1, T); laurel(R[0], R[1] - 40, 0.5, T);
    tag("ONE BAD DAY", 540, 260, VERM, pop(T, T_("bad")), 100); tag("> A GREAT ONE", 540, 400, GOLD, pop(T, T_("great")), 100);
  }],
  [SEG(12), (t, d, T) => { // ending: dusk, the English peek over the herring wall again; one herring winks; COMMENT
    plain(T, 1100, 1); push(t, d, 540, 1050, 1.0, 1.06, T);
    for (const [x, s, v] of [[300, 0.9, 2], [780, 0.9, 5]]) { g.save(); g.beginPath(); g.rect(-500, -500, 2200, 1330); g.clip(); face(x, 780 + 15 * Math.sin(T * 3 + v), s, ENG(v), { expr: v === 2 ? "grin" : "smirk", look: v === 2 ? 0.5 : -0.5 }, 1, T, v); g.restore(); }
    fishWall(-80, 1200, 900, 9, T, 0.95);
    P.herring(g, 540, 1460, 1.8, 0, T, Math.sin(T * 3) > 0.6 ? 1 : 0); P.standard(g, 1000, 900, 400, "george", T, 0.8);
    screen(); tag("WOULD YOU?", 540, 220, LIME, back((t - 0.1) / 0.25), 120); tag("COMMENT ↓", 540, 370, "#fff", back((t - 0.5) / 0.3), 84);
  }],
];
function angry(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s * (1 + 0.1 * Math.sin(T * 14)), s * (1 + 0.1 * Math.sin(T * 14))); g.strokeStyle = "#e0352b"; g.lineWidth = 9; g.lineCap = "round";
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a * 8, b * 26); g.quadraticCurveTo(a * 8, b * 8, a * 26, b * 8); g.stroke(); }); g.restore(); }
function quill(x, y, s, T, writing = true) { g.save(); g.translate(x + (writing ? 18 * Math.sin(T * 14) : 0), y + (writing ? 6 * Math.cos(T * 9) : 0)); g.rotate(-0.6); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-40, -150, 10, -300); g.quadraticCurveTo(50, -150, 0, 0); g.fillStyle = "#f6f2ea"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.restore(); }
function laurel(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); for (const k of [-1, 1]) for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + k * (0.3 + i * 0.32);
  g.save(); g.translate(Math.cos(a) * 120, Math.sin(a) * 120 - 40); g.rotate(a + (k > 0 ? 0 : Math.PI)); g.beginPath(); g.ellipse(0, 0, 34, 14, 0.5 * k, 0, Math.PI * 2); g.fillStyle = i % 2 ? "#6a9a3a" : "#8aba4a"; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke(); g.restore(); }
  g.restore(); void T; }
void field;
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (chartreuse accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(why|wall|fish|lent|fourteen|twentynine|meat|orleans|paris|three|hundred|carts|herring|four|thousand|french|scots|ambushed|sixteen|english|circled|sharp|stakes|cannons|smashing|charged|early|stopped|archers|hundreds|battle|herrings|months|hero|john|fastolf|accused|running|shakespeare|coward|falstaff|bad|outlive|great|fight)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/[.,:?]$/g, (m) => (m === "?" ? "?" : ""));
  const pop2 = back((T - w.t0 + 0.03) / 0.12), key = KEY.test(txt.normalize("NFD").replace(/[^A-Za-z0-9]/g, ""));
  g.save(); g.translate(W / 2, H * 0.7); g.rotate(key ? -0.03 : 0); g.scale(0.85 + 0.15 * pop2, 0.85 + 0.15 * pop2);
  let fs = 104; g.font = `900 ${fs}px Montserrat`; const mw = g.measureText(txt.toUpperCase()).width; if (mw > 980) { fs *= 980 / mw; g.font = `900 ${fs}px Montserrat`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText(txt.toUpperCase(), 0, 0);
  g.fillStyle = key ? LIME : "#ffffff"; g.fillText(txt.toUpperCase(), 0, 0); g.restore();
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
  const fl = [T_("ambushed"), T_("smashing")].map((s) => clamp(1 - Math.abs(T - s - 0.15) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.7})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(30,20,40,0.32)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
