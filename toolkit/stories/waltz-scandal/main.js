import { Pen, bodyFront } from "./toon.js";
import * as P from "./paint.js";
const { clamp, lerp, ss, easeOut, back, rnd } = P;

export const W = 1080, H = 1920, FPS = 30;
const cv = document.getElementById("c"); cv.width = W; cv.height = H;
let g = cv.getContext("2d");
// ---- LIGHTING (Ricks-Clips look): characters/props drawn on an offscreen layer, then toon-shaded (light from the upper left),
// tinted with the background's average colour, and dropped on the scene with a soft shadow so they sit IN the picture ----
const OC = document.createElement("canvas"); OC.width = 1080; OC.height = 1920; const oc = OC.getContext("2d");
let CURBG = null; // "r,g,b" of the current background (set by bgImg)
function shadeLayer(cx, cy, r, lx, ly) { // toon shading in the layer's current coords: lit spot (lx, ly), terminator, core shadow
  oc.globalCompositeOperation = "source-atop";
  const rg = oc.createRadialGradient(lx, ly, r * 0.05, lx + (cx - lx) * 0.25, ly + (cy - ly) * 0.25, r * 1.25);
  rg.addColorStop(0, "rgba(255,246,228,0.30)"); rg.addColorStop(0.38, "rgba(255,246,228,0.0)"); rg.addColorStop(0.55, "rgba(28,16,48,0.0)");
  rg.addColorStop(0.68, "rgba(28,16,48,0.26)"); rg.addColorStop(1, "rgba(28,16,48,0.40)");
  oc.fillStyle = rg; oc.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
  if (CURBG) { oc.fillStyle = `rgba(${CURBG},0.12)`; oc.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6); }
  oc.globalCompositeOperation = "source-over";
}
function dropLayer(blur = 28, ox = 12, oy = 18, a = 0.38) { const g0 = g; g0.save(); g0.setTransform(1, 0, 0, 1, 0, 0);
  g0.shadowColor = `rgba(8,4,18,${a})`; g0.shadowBlur = blur; g0.shadowOffsetX = ox; g0.shadowOffsetY = oy; g0.drawImage(OC, 0, 0); g0.restore(); }
// lit(cx, cy, r, fn): draw any prop through fn() (it may use the global g) with the same shading; (cx, cy, r) = its rough centre/size on screen
function lit(cx, cy, r, fn) { const g0 = g; const M = g0.getTransform(); oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, 1080, 1920); oc.setTransform(M);
  g = oc; try { fn(); } finally { g = g0; } oc.setTransform(1, 0, 0, 1, 0, 0); shadeLayer(cx, cy, r, cx - r * 0.45, cy - r * 0.5); dropLayer(22, 8, 12, 0.32); }



const blink = (T, seed) => ((T + seed * 0.77) % 3.4) < 0.11;
// LIP-SYNC (2026-12-08): mouths follow the voice's loudness (window.AMP, 30 fps, from tools/tts.py) instead of a random flap
const amp = (T) => { const A = window.AMP; if (!A) return Math.floor(T * 7) % 2 ? 0.6 : 0; return A[Math.min(A.length - 1, Math.max(0, Math.round(T * 30)))] || 0; };
const talk = (T, a, b) => (amp(T) > 0.3 ? a : b);
const talk3 = (T, big, mid, closed) => { const v = amp(T); return v > 0.6 ? big : v > 0.22 ? mid : closed; };
let SHOT_T = 9; // time since the current shot started (entrance squash & stretch)
function ch(x, y, s, o, opts = {}, flip = 1, T = 0, seed = 1) {
  if (flip < 0 && o.letter) o = { ...o, letterFlip: !o.letterFlip };
  if (g === oc) { // already inside lit(): draw flat, the layer gets shaded as a whole
    g.save(); g.translate(x, y); g.scale(s * flip, s); g.translate(-300, -975);
    bodyFront(new Pen(g), o, { mode: "stand", seed, blink: blink(T, seed), tilt: 0, ...opts }); g.restore(); return; }
  g.save(); g.translate(x, y);
  if (!opts.noShadow) P.shadow(g, 0, 0, 120 * s, 0.22);
  // MOVEMENT (2026-12-08): entrance squash & stretch on every cut, breathing, a bob on the beats of the speaker's own line, optional spin
  const ke = clamp(SHOT_T / 0.28, 0, 1), sq = 1 - 0.14 * (1 - ke) * Math.cos(ke * Math.PI * 2.2), br = 1 + 0.012 * Math.sin(T * 3.1 + seed);
  const bob = opts.speak ? 22 * amp(T) * s : 0;
  g.translate(0, -bob); if (opts.spin) g.rotate(Math.sin(T * 14) * 0.18 * opts.spin); g.scale(1 / Math.sqrt(sq * br), sq * br);
  const M = g.getTransform(); g.restore();
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, 1080, 1920); oc.setTransform(M); oc.scale(s * flip, s); oc.translate(-300, -975);
  const idle = opts.mode === "march" || opts.mode === "stroll" ? 0 : 0.025 * Math.sin(T * 2.1 + seed * 1.7);
  bodyFront(new Pen(oc), o, { mode: "stand", seed, blink: blink(T, seed), tilt: idle, headTilt: idle * 1.5, ...opts });
  shadeLayer(300, 520, 560, flip > 0 ? 150 : 450, 200); // local coords: body ~600 x 975, light from screen-left
  dropLayer(opts.noShadow ? 34 : 26, 12, 18, 0.36);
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


// « Why Was the Waltz Called Indecent? » — July 1816: the waltz was danced at the English court (a ball given by the Prince Regent).
// The Times (16 July 1816): "We remark with pain that the indecent foreign dance called the Waltz was introduced (we believe, for the
// first time) at the English Court on Friday last... the voluptuous intertwining of the limbs, and close compressure of the bodies...
// we feel it a duty to warn every parent against exposing his daughter to so foul a contagion"; it blamed "some worthless and ignorant
// French dancing-master" (text: wist.info/other/46366; Merriam-Webster "Your Grandparents' Dirty Dancing"). The novelty: the closed
// hold, the gentleman's hand on the lady's waist. Today the waltz is the polite dance of weddings and grandparents.
// Structure: "CHARGE SHEET" — the dance is put on trial like a suspect: crime → evidence (quote) → witness (mother) → accomplice
// (French dancing master) → verdict flipped by today; loop: "This dance." → frame 0 (the same spinning couple, INDECENT?!).
// Palette: Regency candlelight gold + powder blue + blush pink, crimson court. Caption accent: PEACH. Music: synthesized Viennese waltz (3/4).

const PEACH = "#ffb38a", GOLD = "#ffd27a", POWDER = "#9cc7e8", BLUSH = "#f4a8b8", CRIMSON = "#c42a3c", IVORY = "#fff4e0",
  REDX = "#e0303a", GREEN = "#3fbf5a", CREAM = "#f6eed8", TOXIC = "#9be05a";
const ACC = PEACH, TERRA = CRIMSON, SUNY = GOLD, COBALT = POWDER, OLIVE = GREEN, CYAN = BLUSH;

// MASCOT "TILLY" (channel identity — never change her design)
const TILLY = { jacket: "#1fa3a0", pants: "#2a3550", boots: "#f4f1ea", hat: "tuque", cap: "#ff7a2a", cuff: "#e85d1a", knot: "#ffd23a", hair: "#6a3a1e", longHair: "#6a3a1e", glasses: true, skin: "#f2c8a8", build: "kid" };
function mascotPeek(T, t0, expr = "shock") { const k = clamp((T - t0) / 0.3, 0, 1); if (k <= 0) return; screen();
  const y = lerp(2300, 1960, back(k)); ch(900, y, 0.9, TILLY, { expr, pose: "chin", look: -0.6, noShadow: true }, -1, T, 40); }
// Regency cast
const BEAU = { jacket: "#1f2f5a", pants: "#f0e6d0", boots: "#1a1414", hat: "hair", hair: "#4a2a16", tie: "#ffffff", shirt: "#ffffff", skin: "#f2c8a8", sideburns: "#4a2a16" };
const BELLE = { jacket: BLUSH, dress: "#f7d6e0", pants: "#f7d6e0", boots: "#c88aa0", hat: "hair", hair: "#a8642a", longHair: "#a8642a", skin: "#f6d4bc" };
const BEAU2 = { jacket: "#5a1f2a", pants: "#f0e6d0", boots: "#1a1414", hat: "hair", hair: "#1a1410", tie: "#ffffff", shirt: "#ffffff", skin: "#e8b890" };
const BELLE2 = { jacket: POWDER, dress: "#cfe4f4", pants: "#cfe4f4", boots: "#7a9ab8", hat: "hair", hair: "#e0b060", longHair: "#e0b060", skin: "#f4d0b8" };
const PRINCE = { jacket: "#8a1a2a", pants: "#f0e6d0", boots: "#1a1414", hat: "crown", cap: GOLD, hair: "#7a4a2a", tie: "#ffffff", shirt: "#ffffff", skin: "#f0b8a0", build: "stout", sash: "#3a6ac8", sideburns: "#7a4a2a" };
const EDITOR = { jacket: "#2a2a30", pants: "#2a2a30", boots: "#111", hat: "bald", hair: "#d8d8dc", glasses: true, tie: "#ffffff", shirt: "#ffffff", skin: "#f0c8a8", sideburns: "#d8d8dc", build: "stout" };
const MAMA = { jacket: "#6a3a8a", dress: "#7a4a9a", pants: "#7a4a9a", boots: "#2a1a14", hat: "bonnet", hair: "#5a3a20", longHair: "#5a3a20", skin: "#f2c8a8", build: "stout" };
const PAPA = { jacket: "#3a5a3a", pants: "#e8dcc0", boots: "#1a1414", hat: "bald", hair: "#8a6a4a", tie: "#ffffff", shirt: "#ffffff", skin: "#f0c0a0", sideburns: "#8a6a4a", glasses: true };
const DAUGHTER = { jacket: "#f4e8a8", dress: "#fff4d0", pants: "#fff4d0", boots: "#c8a860", hat: "hair", hair: "#5a3a20", longHair: "#5a3a20", skin: "#f6d4bc" };
const FRENCH = { jacket: "#3a7a6a", pants: "#f0e6d0", boots: "#1a1414", hat: "hair", hair: "#1a1410", tie: "#ffffff", shirt: "#ffffff", skin: "#f0c8a8", moustache: "#1a1410" };
const GRANDPA = { jacket: "#2a2a34", pants: "#2a2a34", boots: "#111", hat: "bald", hair: "#e8e8ec", tie: "#c42a3c", shirt: "#ffffff", skin: "#f0c8a8", glasses: true };
const GRANDMA = { jacket: "#9ab8d8", dress: "#9ab8d8", pants: "#9ab8d8", boots: "#6a7a9a", hat: "hair", hair: "#e8e8ec", skin: "#f2c8a8", glasses: true };

const pop = (T, w, d = 0.25) => back((T - w) / d);
function glow(x, y, r, col = "255,210,120", a = 0.5) { const rg = g.createRadialGradient(x, y, r * 0.05, x, y, r); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
// white kid glove (the scandalous hand); (x, y) palm centre, s scale, rot
function glove(x, y, s, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = P.INK;
  for (let i = 0; i < 4; i++) { g.save(); g.translate(-36 + i * 24, -40); g.rotate(-0.15 + i * 0.1); g.beginPath(); g.roundRect(-12, -70 + Math.abs(i - 1.5) * 10, 24, 80, 12); g.fillStyle = "#fbfaf4"; g.fill(); g.stroke(); g.restore(); }
  g.save(); g.translate(-62, 10); g.rotate(-0.9); g.beginPath(); g.roundRect(-12, -55, 24, 62, 12); g.fillStyle = "#fbfaf4"; g.fill(); g.stroke(); g.restore();
  g.beginPath(); g.ellipse(0, 10, 58, 52, 0, 0, 7); g.fillStyle = "#fbfaf4"; g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-46, 50, 92, 70, 10); g.fillStyle = "#1f2f5a"; g.fill(); g.stroke(); g.fillStyle = "#fff"; g.fillRect(-46, 46, 92, 14); g.strokeRect(-46, 46, 92, 14);
  g.strokeStyle = "rgba(36,23,38,0.35)"; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-20 + i * 20, -10); g.lineTo(-20 + i * 20, 30); g.stroke(); }
  g.restore(); }
// swirl arcs around a spinning pair
function swirl(x, y, r, T, col = "rgba(255,240,210,0.85)", n = 5) { g.save(); g.lineCap = "round"; for (let i = 0; i < n; i++) { const a = T * 5 + i * 1.25, rr = r * (0.85 + 0.15 * Math.sin(i * 3));
  g.beginPath(); g.ellipse(x, y, rr, rr * 0.32, 0, a, a + 0.9); g.lineWidth = 14; g.strokeStyle = "rgba(36,23,38,0.6)"; g.stroke(); g.lineWidth = 8; g.strokeStyle = col; g.stroke(); } g.restore(); }
function notes(T, x, y, n = 6, col = GOLD) { g.save(); for (let i = 0; i < n; i++) { const k = (T * 0.5 + i / n) % 1, px = x + 300 * Math.sin(i * 2.4 + T * 0.8) , py = y - k * 700;
  g.globalAlpha = Math.sin(k * Math.PI); g.font = "900 90px 'DejaVu Sans'"; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = P.INK; g.strokeText(i % 2 ? "♪" : "♫", px, py); g.fillStyle = col; g.fillText(i % 2 ? "♪" : "♫", px, py); } g.restore(); }
// a waltzing couple turning around a pivot (cx, cy = feet); ang = turn angle; the far one is drawn first and smaller
function couple(cx, cy, s, ang, T, A = BEAU, B = BELLE, o = {}) {
  const r = 120 * s, pa = [[A, ang, 1], [B, ang + Math.PI, 2]].map(([c, a, id]) => ({ c, x: cx + r * Math.cos(a), d: Math.sin(a), id }));
  pa.sort((p, q) => p.d - q.d);
  for (const p of pa) { const other = pa.find((q) => q !== p), f = other.x > p.x ? 1 : -1, k = 1 + 0.06 * p.d;
    ch(p.x, cy - 20 * s * p.d + Math.abs(Math.sin(T * 6.3 + p.id)) * -10 * s, s * k, p.c, { expr: o.expr ?? "smile", pose: "give", pointUp: 0.05, look: 0.5 * f, noShadow: true }, f, T, 7 + p.id); }
  if (o.glove !== false) { const man = pa.find((p) => p.id === 1), lady = pa.find((p) => p.id === 2); if (man.d > -0.2 || lady.d < 0.8) glove(lady.x + (man.x > lady.x ? 70 : -70) * s, cy - 560 * s, 0.55 * s, man.x > lady.x ? -0.5 : 0.5); }
}
// newspaper "THE TIMES" (masthead, date, headline that can pop), (x, y) centre, 640 x 860 at s = 1
function times(x, y, s, head = "INDECENT!", hk = 1, rot = 0, T = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-320, -430, 640, 860); g.fillStyle = "#f2ead6"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = "#1a1414"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 96px 'DejaVu Serif', serif"; g.fillText("THE TIMES", 0, -350);
  g.fillRect(-290, -290, 580, 6); g.font = "700 30px 'DejaVu Serif', serif"; g.fillText("LONDON, TUESDAY, JULY 16, 1816", 0, -262); g.fillRect(-290, -238, 580, 3);
  g.save(); const k = clamp(hk, 0, 1.3); g.translate(0, -150); g.scale(k, k); g.font = "900 92px 'DejaVu Serif', serif"; g.fillStyle = CRIMSON; g.fillText(head, 0, 0); g.restore();
  g.fillStyle = "rgba(26,20,20,0.55)"; for (let c = 0; c < 2; c++) for (let l = 0; l < 13; l++) g.fillRect(-290 + c * 300, -60 + l * 34, 270 - ((l * 7 + c * 3) % 5) * 22, 12);
  g.beginPath(); g.rect(-120, 110, 240, 200); g.fillStyle = "#e4dac2"; g.fill(); g.lineWidth = 4; g.stroke(); // tiny engraving of a couple
  g.save(); g.translate(0, 300); g.scale(0.16, 0.16); g.lineWidth = 30; for (const [dx, c] of [[-120, "#3a3030"], [120, "#8a7070"]]) { g.beginPath(); g.ellipse(dx, -900, 120, 120, 0, 0, 7); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(dx - 160, 0); g.lineTo(dx, -760); g.lineTo(dx + 160, 0); g.closePath(); g.fill(); } g.restore();
  g.restore(); }
// quill pen scratching
function quill(x, y, s, T) { g.save(); g.translate(x + 10 * Math.sin(T * 22), y + 6 * Math.cos(T * 19)); g.rotate(-0.6); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = P.INK;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-60, -160, 10, -330); g.quadraticCurveTo(60, -170, 0, 0); g.fillStyle = "#fbf7ee"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(10, -330); g.stroke(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, 40); g.lineTo(6, 0); g.fillStyle = "#1a1414"; g.fill(); g.restore(); }
// lady's folding fan (fluttering)
function fan(x, y, s, T, col = "#f4d0e0", rot = 0) { g.save(); g.translate(x, y); g.rotate(rot + 0.2 * Math.sin(T * 18)); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = P.INK;
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 150, -Math.PI * 0.95, -Math.PI * 0.05); g.closePath(); g.fillStyle = col; g.fill(); g.stroke();
  for (let i = 1; i < 8; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.9 / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(150 * Math.cos(a), 150 * Math.sin(a)); g.lineWidth = 3; g.stroke(); } g.restore(); }
// "foul contagion": a green haze with waltz notes and 1-2-3 numbers spreading
function contagion(T, t0, x, y) { const k = clamp((T - t0) / 0.8, 0, 1); for (let i = 0; i < 9; i++) { const a = i * 0.7 + T * 0.6, rr = 80 + 380 * k * (0.6 + 0.4 * Math.sin(i * 2.1));
  P.puff(g, x + rr * Math.cos(a), y + rr * 0.7 * Math.sin(a), 90 + 60 * k, 0.45 * k, "#a8e07a"); }
  g.save(); g.globalAlpha = k; g.font = "900 110px Montserrat"; g.textAlign = "center"; g.lineWidth = 16; g.strokeStyle = P.INK;
  ["1", "2", "3"].forEach((n, i) => { const a = T * 1.5 + i * 2.1; const px = x + 280 * Math.cos(a), py = y + 200 * Math.sin(a); g.strokeText(n, px, py); g.fillStyle = TOXIC; g.fillText(n, px, py); }); g.restore(); }
// candle chandelier (cartoon) hanging from the top
function chandelier(x, y, s, T) { g.save(); g.translate(x, y + 8 * Math.sin(T * 1.3)); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = P.INK; g.beginPath(); g.moveTo(0, -400); g.lineTo(0, 0); g.stroke();
  glow(0, 0, 260, "255,220,140", 0.5); g.beginPath(); g.ellipse(0, 20, 160, 40, 0, 0, 7); g.fillStyle = GOLD; g.fill(); g.stroke();
  for (let i = 0; i < 5; i++) { const cx = -140 + i * 70; g.fillStyle = IVORY; g.fillRect(cx - 9, -50, 18, 60); g.strokeRect(cx - 9, -50, 18, 60); P.flame(g, cx, -50, 50 + 8 * Math.sin(T * 9 + i), T + i);
    g.beginPath(); g.moveTo(cx, 60); g.lineTo(cx, 110); g.stroke(); g.beginPath(); g.ellipse(cx, 120, 10, 16, 0, 0, 7); g.fillStyle = "rgba(220,240,255,0.9)"; g.fill(); g.stroke(); }
  g.restore(); }

// the hook / loop frame: close-up of the waltzing couple, his gloved hand on her waist, shock text, camera turning with them
function hook(t, d, T, endPop) {
  bgImg("ballroom", t, d, { z0: 1.16, z1: 1.2, blur: 5, pan: 2 }); const roll = 0.05 * Math.sin(T * 2.2);
  cam(540, 1000, 1.05 + 0.02 * Math.sin(T * 1.7), roll, T);
  glow(540, 900, 800, "255,210,130", 0.35);
  const ang = Math.PI * 0.12 + 0.35 * Math.sin(T * 2.2);
  const xl = 330 + 40 * Math.sin(T * 2.2), xr = 760 + 40 * Math.sin(T * 2.2);
  face(xr, 540, 1.6, BEAU, { expr: "smile", look: -0.6, pose: "give" }, -1, T, 3);
  face(xl, 600, 1.55, BELLE, { expr: "grin", look: 0.6 }, 1, T, 4);
  glove(xl + 170, 1130 + 10 * Math.sin(T * 4), 1.4, -0.35);
  swirl(540, 1100, 560, T); notes(T, 540, 1500, 4);
  screen(); const k = endPop !== undefined ? pop(T, endPop) : 1;
  tag("INDECENT?!", 540, 210, PEACH, k * (1 + 0.04 * Math.sin(T * 7)), 140);
}

const SHOTS = [
  [0, (t, d, T) => hook(t, d, T)],
  [T_("newspaper") - 0.05, (t, d, T) => { // "A London newspaper" — The Times slams onto a London street at dusk
    bgImg("street", t, d, { z0: 1.02, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    const k = clamp(t / 0.3, 0, 1); lit(540, 950, 400, () => times(540, lerp(-600, 950, easeOut(k)), 1.0, "", 0, lerp(0.8, -0.05, easeOut(k)), T));
    screen(); tag("LONDON", 540, 200, "#fff", pop(T, T_("london") + 0.1), 130); stamp("1816", 860, 1500, (t - 0.25) / 0.2, CRIMSON, 0.12, 90);
  }],
  [T_("indecent") - 0.1, (t, d, T) => { // "called this dance indecent." — headline INDECENT! in red over the dancing couple
    bgImg("ballroom", t, d, { z0: 1.0, z1: 1.06, dark: 0.1 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    couple(540, 1700, 1.0, T * 3.2, T); swirl(540, 1250, 380, T);
    lit(540, 520, 300, () => times(540, 520, 0.62, "INDECENT!", pop(T, T_("indecent")), -0.04, T));
    screen(); shakeAmt = 0;
  }],
  [SEG(1), (t, d, T) => { // "The crime?" — couple frozen mid-turn under a spotlight, question marks
    bgImg("ballroom", t, d, { blur: 4, z0: 1.1, z1: 1.15, dark: 0.35 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    glow(540, 1200, 700, "255,240,200", 0.45); couple(540, 1780, 1.05, Math.PI * 0.1 + 0.05 * Math.sin(T * 3), T, BEAU, BELLE, { expr: "nervous", glove: false });
    qmark(200, 700, 1.1, T, PEACH); qmark(880, 640, 0.9, T + 1, PEACH);
    screen(); tag("THE CRIME?", 540, 220, "#fff", pop(T, SEG(1)), 130);
  }],
  [T_("hand") - 0.05, (t, d, T) => { // "His hand." — zoom on the white glove sliding in
    bgImg("ballroom", t, d, { blur: 7, z0: 1.2, z1: 1.26 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    const k = clamp(t / 0.35, 0, 1); glow(540, 950, 520, "255,240,200", 0.5);
    lit(540, 950, 300, () => glove(lerp(1300, 560, easeOut(k)), 980, 3.0, lerp(-1.2, -0.3, easeOut(k)))); sparkle(760, 700, 120, T);
    screen(); tag("HIS HAND.", 540, 260, "#fff", pop(T, T_("hand")), 140);
  }],
  [T_("waist") - 0.12, (t, d, T) => { // "On her waist." — glove lands on her waist, the ballroom gasps behind fans
    bgImg("ballroom", t, d, { blur: 3, z0: 1.08, z1: 1.14 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    [[140, BELLE2], [940, MAMA]].forEach(([x, o], i) => { face(x, 660, 1.0, o, { expr: "shock", look: (540 - x) / 600 }, x > 540 ? -1 : 1, T, 30 + i); fan(x + (x > 540 ? -120 : 120), 1000, 0.9, T + i, i ? "#c8a8e8" : "#cfe4f4", x > 540 ? 0.4 : -0.4); });
    face(540, 600, 1.45, BELLE, { expr: "shock", look: 0 }, 1, T, 4);
    const k = clamp((T - T_("waist") + 0.05) / 0.2, 0, 1); glove(lerp(900, 680, back(k)), 1120, 1.6, -0.5);
    if (k >= 1) { g.save(); g.strokeStyle = REDX; g.lineWidth = 14; g.beginPath(); g.ellipse(680, 1120, 210, 170, 0, 0, 7 * clamp((T - T_("waist") - 0.15) / 0.25, 0, 1)); g.stroke(); g.restore(); }
    screen(); tag("ON HER WAIST!", 540, 220, PEACH, pop(T, T_("waist")), 120);
  }],
  [SEG(2), (t, d, T) => { // "It was 1816," — Georgian London street, big year stamp
    bgImg("street", t, d, { z0: 1.06, z1: 1.12 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(260 + 40 * t, 1850, 1.0, { ...BEAU2, hat: "tophat", cap: "#1a1414" }, { expr: "grin", look: 0.4, mode: "stroll", phase: T * 1.6 }, 1, T, 90); ch(820 - 40 * t, 1850, 1.0, { ...BELLE2, hat: "bonnet" }, { expr: "smile", look: -0.4, mode: "stroll", phase: T * 1.6 }, -1, T, 91);
    bigNum("1816", GOLD, "LONDON, ENGLAND", pop(T, SEG(2) + 0.25), 560);
  }],
  [T_("waltz", 0) - 0.08, (t, d, T) => { // "and the waltz" — the couple whirls onto an empty ballroom floor, notes
    bgImg("ballroom", t, d, { z0: 1.0, z1: 1.07 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    chandelier(540, 260, 1.0, T); couple(540, 1760, 1.05, T * 4.2, T); swirl(540, 1300, 420, T); notes(T, 540, 1500, 5);
    screen(); tag("THE WALTZ", 540, 640, PEACH, pop(T, T_("waltz", 0)), 130); tag("1-2-3, 1-2-3", 540, 780, "#fff", pop(T, T_("waltz", 0) + 0.3), 70);
  }],
  [T_("royal") - 0.08, (t, d, T) => { // "had just reached the royal court." — Prince Regent on his throne, courtiers waltzing
    bgImg("court", t, d, { z0: 1.0, z1: 1.06 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(540, 1560, 0.95, PRINCE, { expr: "grin", look: 0.2, pose: "cheer" }, 1, T, 60);
    couple(230, 1840, 0.8, T * 3.6, T, BEAU2, BELLE2, { glove: false }); couple(850, 1840, 0.8, T * 3.6 + 2, T, BEAU, BELLE, { glove: false });
    screen(); tag("THE ROYAL COURT", 540, 220, GOLD, pop(T, T_("royal")), 96); sparkle(540, 520, 160, T);
  }],
  [SEG(3), (t, d, T) => { // "The Times was horrified." — editor at the press reading, horrified close-up
    bgImg("press", t, d, { blur: 4, z0: 1.1, z1: 1.16 }); push(t, d, 540, 950, 1.02, 1.1, T); glow(540, 900, 700, "255,200,120", 0.35);
    face(540, 520, 1.9, EDITOR, { expr: T > T_("horrified") - 0.1 ? "shock" : "stern", look: 0 }, 1, T, 70); sweat(300, 520, 1.3, T); sweat(780, 470, 1.1, T + 0.5);
    lit(540, 1350, 300, () => times(540, 1420, 0.6, "", 0, 0.06 * Math.sin(T * 20), T));
    screen(); tag("THE TIMES", 540, 200, "#fff", pop(T, SEG(3)), 120); tag("HORRIFIED!", 540, 340, PEACH, pop(T, T_("horrified")), 130);
  }],
  [T_("voluptuous") - 0.08, (t, d, T) => { // "Voluptuous intertwining of the limbs!" — quill scratching the quote, dancers tangling
    bgImg("press", t, d, { blur: 6, dark: 0.15, z0: 1.18, z1: 1.24 }); push(t, d, 540, 960, 1.02, 1.08, T);
    g.save(); g.translate(540, 700); g.rotate(-0.03); g.beginPath(); g.roundRect(-470, -300, 940, 600, 24); g.fillStyle = "#f2ead6"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
    g.fillStyle = "#2a1a14"; g.font = "italic 700 92px 'DejaVu Serif', serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const lines = ['"Voluptuous', 'intertwining', 'of the limbs!"'], ws = [T_("voluptuous"), T_("intertwining"), T_("limbs")];
    lines.forEach((l, i) => { const k = clamp((T - ws[i] + 0.05) / 0.35, 0, 1); if (k <= 0) return; g.save(); g.beginPath(); g.rect(-460, -260 + i * 170, 920 * k, 170); g.clip(); g.fillText(l, 0, -170 + i * 170); g.restore(); });
    g.restore(); const qi = T < ws[1] ? 0 : T < ws[2] ? 1 : 2, qk = clamp((T - ws[qi] + 0.05) / 0.35, 0, 1); quill(540 - 420 + 840 * qk, 540 + qi * 170, 0.9, T);
    couple(540, 1880, 0.75, T * 7, T, BEAU, BELLE, { expr: "grin" }); speedLines(T, 8, "rgba(255,240,210,0.5)");
    screen(); tag("— THE TIMES, 1816", 640, 1080, GOLD, pop(T, T_("intertwining")), 56);
  }],
  [SEG(4) - 0.05, (t, d, T) => { // MAMA: "My daughter? Spinning? With a MAN?!" — close-up, fan snapping, angry vein
    bgImg("drawing", t, d, { blur: 5, z0: 1.15, z1: 1.2 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 560, 2.0, MAMA, { expr: talk3(T, "shout", "talk", "stern"), look: 0, speak: 1 }, 1, T, 31); angry(790, 380, 1.4, T);
    fan(200, 1300, 1.3, T * 1.6, "#c8a8e8", -0.3); if (T > T_("man")) { shakeAmt = 8; }
    screen(); tag('"MY DAUGHTER?', 540, 200, "#fff", pop(T, SEG(4)), 100); tag("SPINNING?", 540, 330, PEACH, pop(T, T_("spinning")), 110);
    tag('WITH A MAN?!"', 540, 1640, REDX, pop(T, T_("man")), 120);
  }],
  [SEG(5), (t, d, T) => { // "It warned every parent" — mother and father reading The Times, aghast
    bgImg("drawing", t, d, { z0: 1.0, z1: 1.06 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(300, 1840, 1.1, PAPA, { expr: "shock", look: 0.4, pose: "cheek" }, 1, T, 50); ch(780, 1840, 1.1, MAMA, { expr: "shock", look: -0.4, pose: "cheek" }, -1, T, 31);
    lit(540, 1150, 260, () => times(540, 1150 + 8 * Math.sin(T * 14), 0.5, "WARNING!", 1, 0.03 * Math.sin(T * 9), T));
    screen(); tag("EVERY PARENT", 540, 220, "#fff", pop(T, T_("every")), 120); tag("WARNED!", 540, 360, PEACH, pop(T, T_("warned")), 120); mascotPeek(T, T_("parent") + 0.3, "shock");
  }],
  [T_("daughters") - 0.08, (t, d, T) => { // "to keep their daughters away" — the daughter yanked away from the ballroom door
    bgImg("drawing", t, d, { blur: 2, z0: 1.06, z1: 1.12 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    const k = clamp((T - T_("away")) / 0.4, 0, 1);
    ch(lerp(660, 420, easeOut(k)), 1850, 1.05, DAUGHTER, { expr: "pained", look: 0.6, pose: "give", spin: 0.4 }, 1, T, 52);
    ch(lerp(320, 200, easeOut(k)), 1860, 1.1, MAMA, { expr: "stern", look: 0.5, pose: "give" }, 1, T, 31);
    notes(T, 900, 1200, 3, GOLD);
    screen(); tag("KEEP DAUGHTERS", 540, 220, "#fff", pop(T, T_("daughters")), 110); tag("AWAY!", 540, 360, REDX, pop(T, T_("away")), 140);
  }],
  [T_("foul") - 0.08, (t, d, T) => { // "from this foul contagion." — green waltz haze spreading over the couple, numbers 1-2-3 orbiting
    bgImg("ballroom", t, d, { z0: 1.06, z1: 1.12, dark: 0.25 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    couple(540, 1760, 1.0, T * 3.5, T, BEAU, BELLE, { expr: "grin", glove: false }); contagion(T, T_("foul") - 0.05, 540, 1150);
    screen(); stamp("FOUL CONTAGION", 540, 330, (T - T_("contagion")) / 0.2, "#4a9a2a", -0.06, 96); tag("☣", 540, 540, TOXIC, pop(T, T_("foul")), 150);
  }],
  [SEG(6), (t, d, T) => { // "It even blamed some worthless French dancing master." — twirling dancing master with his pocket violin
    bgImg("school", t, d, { z0: 1.02, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    const sp = T > T_("worthless") ? 0 : 1;
    ch(540, 1820, 1.25, FRENCH, { expr: T > T_("worthless") ? "gulp" : "smirk", look: 0.2 * Math.sin(T * 3), pose: "cheer", spin: sp * 0.6 }, Math.sin(T * 6 * sp) > 0 || !sp ? 1 : -1, T, 80);
    notes(T, 540, 1400, 4, POWDER);
    screen(); tag("FRENCH", 540, 200, "#fff", pop(T, T_("french")), 130); tag("DANCING MASTER", 540, 340, PEACH, pop(T, T_("dancing")), 100);
    stamp("WORTHLESS", 540, 1680, (T - T_("worthless")) / 0.2, REDX, -0.1, 100); if (T > T_("master")) tag('"PFF."', 830, 760, "#fff", pop(T, T_("master") + 0.1), 70);
  }],
  [SEG(7) - 0.05, (t, d, T) => { // TILLY: "Wait. THE waltz?" — mascot close-up in the ballroom
    bgImg("ballroom", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 170, 2.0, TILLY, { expr: talk3(T, "shock", "talk", "shock"), look: 0, speak: 1 }, 1, T, 40); sweat(330, 640, 1.4, T);
    screen(); tag("WAIT.", 540, 200, "#fff", pop(T, T_("wait")), 120); tag("THE WALTZ?!", 540, 340, PEACH, pop(T, T_("waltz", 1)), 130);
  }],
  [SEG(8), (t, d, T) => { // "Yep. Today, grandparents dance it" — grandparents slow-waltzing under fairy lights
    bgImg("wedding", t, d, { z0: 1.02, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    couple(540, 1840, 1.3, Math.PI * 0.1 + 0.6 * Math.sin(T * 1.2), T, GRANDPA, GRANDMA, { expr: "smile", glove: false });
    for (let i = 0; i < 4; i++) { const k = (T * 0.4 + i / 4) % 1; tag("♥", 300 + i * 160, 1100 - k * 500, "#ff7a9a", Math.sin(k * Math.PI), 80); }
    screen(); tag("TODAY", 540, 200, "#fff", pop(T, T_("today")), 120); tag("GRANDPARENTS", 540, 340, PEACH, pop(T, T_("grandparents")), 110);
  }],
  [T_("weddings") - 0.08, (t, d, T) => { // "at weddings." — wedding cake, confetti, everyone cheering the old couple
    bgImg("wedding", t, d, { blur: 3, z0: 1.1, z1: 1.16 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    couple(540, 1860, 1.35, Math.PI * 0.1 + 0.5 * Math.sin(T * 1.4), T, GRANDPA, GRANDMA, { expr: "smile", glove: false });
    confetti(T, T_("weddings"), 50); screen(); tag("AT WEDDINGS", 540, 220, GOLD, pop(T, T_("weddings")), 120);
  }],
  [T_("this", 2) - 0.08, (t, d, T) => { // LOOP: "This dance." → frame 0 (same couple close-up, INDECENT?! returns)
    hook(t, d, T, DUR - 0.2);
    screen(); const kk = clamp(1 - (T - (DUR - 0.25)) / 0.12, 0, 1); tag("THIS DANCE.", 540, 1640, "#fff", kk * pop(T, T_("this", 2)), 110);
  }],
];
// ---- realistic backgrounds (Ricks-Clips look): pre-rendered 3D-style images in web/bg/, slow independent parallax ----
const BGK = ["ballroom", "court", "press", "drawing", "school", "wedding", "street"];
const BGI = {}; const bgLoad = Promise.all(BGK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "bg/" + k + ".jpg"; BGI[k] = im; })));
const BGAVG = {}; function bgAvg(k) { if (BGAVG[k] !== undefined) return BGAVG[k]; const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d");
  try { x.drawImage(BGI[k], 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; BGAVG[k] = `${d[0]},${d[1]},${d[2]}`; } catch (e) { BGAVG[k] = null; } return BGAVG[k]; }
function bgImg(k, t, d, o = {}) { screen(); const im = BGI[k]; CURBG = bgAvg(k); const kk = clamp(t / Math.max(d, 0.1), 0, 1); const z = lerp(o.z0 ?? 1.0, o.z1 ?? 1.05, kk) * (o.s ?? 1);
  const dx = (o.pan ?? 0.5) * (kk - 0.5) * 50; g.save(); if (o.blur) g.filter = `blur(${o.blur}px)`; const w = 1188 * z, h = 2112 * z;
  if (im && im.naturalWidth) g.drawImage(im, 540 - w / 2 + dx + (o.x ?? 0), 960 - h / 2 + (o.y ?? 0), w, h); else { g.fillStyle = "#2a2440"; g.fillRect(0, 0, W, H); } g.restore();
  if (o.dark) { g.fillStyle = `rgba(12,8,22,${o.dark})`; g.fillRect(0, 0, W, H); }
  const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = fl; g.fillRect(0, 0, W, H); }

// ---- REALISTIC PROPS (owner, 2026-12-08): cut-out 3D-style object images from tools/props.py in web/props/ ----
const PRK = []; const PRI = {};
const prLoad = Promise.all(PRK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "props/" + k + ".png"; PRI[k] = im; })));
// propImg(k, x, y, h, {rot, sx, ctx, shadow}): draw prop k centred on (x, y), h px tall, soft contact shadow; ctx defaults to the global g
function propImg(k, x, y, h, o = {}) { const im = PRI[k]; if (!im || !im.width) return; const c = o.ctx || g; const w = h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, 1);
  if (o.shadow !== false) { c.shadowColor = "rgba(8,4,18,0.45)"; c.shadowBlur = h * 0.08; c.shadowOffsetX = h * 0.03; c.shadowOffsetY = h * 0.05; }
  c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (peach accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(london|newspaper|dance|indecent|crime|hand|waist|1816|waltz|royal|court|times|horrified|voluptuous|intertwining|limbs|daughter|spinning|man|parent|daughters|foul|contagion|worthless|french|dancing|master|grandparents|weddings)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/\.\.\.$/, "").replace(/[.,:!?]$/g, "").replace(/[.,:!?]$/g, "");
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
  const t = T - SH[i], d = (i + 1 < SH.length ? SH[i + 1] : DUR) - SH[i]; SHOT_T = t;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); shakeAmt = 0; CURBG = null;
  SHOTS[i][1](t, d, T);
  screen();
  const fl = [T_("indecent") - 0.02, T_("waist") + 0.05, T_("man") + 0.02].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(30,20,40,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
Promise.all([bgLoad, prLoad]).then(() => { window.ready = true; });
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function people(T, xs, y, s, list, exprs, opts = {}) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900, ...(typeof opts === "function" ? opts(i) : opts) }, x > 540 ? -1 : 1, T, 30 + i * 7)); }
function noSign(x, y, r, k) { if (k <= 0) return; g.save(); g.translate(x, y); const s = back(k); g.scale(s, s); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke();
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.7); g.lineTo(r * 0.7, r * 0.7); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke(); g.restore(); }
