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


// « Why Did Teachers Protest Calculators? » — April 1986: math teachers from across the US picketed the National Council of Teachers
// of Mathematics meeting in Washington, D.C., against its new position urging "the integration of the calculator into the school
// mathematics program at all grade levels" (Christian Science Monitor, 9 May 1986). The demonstration was led by John Saxon, a retired
// Air Force test pilot turned math teacher/textbook author: "There is a tremendous potential for destruction". Ohio teacher Diane Harvey:
// "I want kids to learn how to walk before they ride around in golf carts all day." Parents objected students would "cheat"
// (Lawrence Journal-World, Sept 1986). March 1994: the new SAT allowed calculators for the first time (Education Week, 1990/1994).
// Structure: PICKET LINE → "FILE THE COMPLAINTS" — every objection pops a protest sign onto a running SIGN BOARD (the device), then the
// SAT reveal flips every sign round to a smiling calculator. Loop: "Which is wild, because…" → frame 0 = the same shouting teacher.
// Palette: 1980s — denim blue, hot magenta, mustard, mint, cream poster board, LED red. Caption accent: NEON MAGENTA.

const MAG = "#ff3fb4", MUST = "#f2b632", DENIM = "#3a5f9a", MINT = "#7fe0b8", CREAM = "#fbf3dc", REDX = "#e0303a", GREEN = "#3fbf5a", LED = "#ff4a3a", GOLD = "#f2c230";
const ACC = MAG, TERRA = MAG, SUNY = MUST, COBALT = DENIM, OLIVE = GREEN, CYAN = MINT;

// MASCOT "TILLY" (channel identity — never change her design)
const TILLY = { jacket: "#1fa3a0", pants: "#2a3550", boots: "#f4f1ea", hat: "tuque", cap: "#ff7a2a", cuff: "#e85d1a", knot: "#ffd23a", hair: "#6a3a1e", longHair: "#6a3a1e", glasses: true, skin: "#f2c8a8", build: "kid" };
function mascotPeek(T, t0, expr = "shock") { const k = clamp((T - t0) / 0.3, 0, 1); if (k <= 0) return; screen();
  const y = lerp(2300, 1960, back(k)); ch(900, y, 0.9, TILLY, { expr, pose: "chin", look: -0.6, noShadow: true }, -1, T, 40); }
const TEACH = { jacket: MAG, dress: "#3a5f9a", pants: "#3a5f9a", boots: "#2a1a14", hat: "hair", hair: "#8a4a22", longHair: "#8a4a22", glasses: true, skin: "#f2c8a8" };
const TEACH2 = { jacket: "#e8d8a8", pants: "#5a4a3a", boots: "#2a1a14", hat: "hair", hair: "#3a2a1e", moustache: "#3a2a1e", tie: "#a8323a", shirt: "#ffffff", skin: "#e8b890", build: "stout" };
const TEACH3 = { jacket: MUST, dress: "#6a3a5a", pants: "#6a3a5a", boots: "#2a1a14", hat: "hair", hair: "#e8d8b0", longHair: "#e8d8b0", skin: "#f0c8a8" };
const TEACH4 = { jacket: "#2f8a6a", pants: "#2a2a3a", boots: "#1a1410", hat: "hair", hair: "#1a1410", glasses: true, skin: "#8a5a3a", tie: MUST, shirt: "#ffffff" };
const LEADER = { jacket: "#3a3a48", pants: "#2a2a34", boots: "#111", hat: "bald", hair: "#c8c8cc", glasses: true, tie: REDX, shirt: "#ffffff", skin: "#f0c0a0", build: "stout" };
const PILOT = { jacket: "#6a7a4a", pants: "#6a7a4a", boots: "#1a1410", hat: "flight", cap: "#f4f4f0", visor: "#2a2a34", stripe: REDX, skin: "#f0c0a0" };
const SPEAK = { jacket: "#2a3a6a", pants: "#2a2a3a", boots: "#111", hat: "hair", hair: "#5a4030", tie: MUST, shirt: "#ffffff", glasses: true, skin: "#f0c8a8" };
const KID = { jacket: "#e85a3a", pants: DENIM, boots: "#f4f1ea", hat: "hair", hair: "#3a2a1e", skin: "#f2c8a8", build: "kid" };
const KID2 = { jacket: MINT, pants: "#5a3a6a", boots: "#f4f1ea", hat: "hair", hair: "#f0d080", longHair: "#f0d080", skin: "#f4d0b8", build: "kid" };
const KID3 = { jacket: MUST, pants: "#2a3a5a", boots: "#f4f1ea", hat: "cap", cap: DENIM, skin: "#8a5a3a", build: "kid" };
const MOM = { jacket: "#c8506a", dress: "#c8506a", pants: "#c8506a", boots: "#2a1a14", hat: "hair", hair: "#5a3020", longHair: "#5a3020", skin: "#f0c8a8" };
const DAD = { jacket: "#8a6a4a", pants: "#4a4a5a", boots: "#2a1a14", hat: "hair", hair: "#4a3020", moustache: "#4a3020", skin: "#f0c0a0" };
const TEEN = { jacket: MAG, pants: DENIM, boots: "#f4f1ea", hat: "hair", hair: "#2a1a14", skin: "#d8a478" };
const SHADOW = { ...LEADER, jacket: "#15151c", pants: "#15151c", hair: "#15151c", tie: "#15151c", shirt: "#15151c", skin: "#15151c", boots: "#15151c" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
// cream poster-board picket sign on a wooden stick; (x, y) = centre of the board; draw BEFORE the marcher so the stick sits behind
function sign(x, y, s, lines, rot = 0, o = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-14, 60, 28, 420); g.fillStyle = "#b8864a"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-190, -130, 380, 230); g.fillStyle = o.col ?? CREAM; g.fill(); g.lineWidth = 9; g.stroke();
  if (o.calc) { propImg("calc", -95, -15, 180, { shadow: false }); noSignAt(-95, -15, 88); lines.forEach((l, i) => { g.fillStyle = REDX; g.font = "900 42px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(l, 100, -55 + i * 56); }); }
  else { const fs = o.fs ?? 64; g.font = `900 ${fs}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((l, i) => { g.fillStyle = i === lines.length - 1 && lines.length > 1 ? REDX : "#1a1a22"; g.fillText(l, 0, -15 + (i - (lines.length - 1) / 2) * fs * 1.05); }); }
  g.restore(); }
function noSignAt(x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = r * 0.2; g.strokeStyle = REDX; g.stroke();
  g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); g.stroke(); g.restore(); }
// cartoon index finger pressing down (k 0..1 press)
function finger(x, y, s, k = 0, col = "#f2c8a8") { g.save(); g.translate(x, y + 40 * k * s); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-70, -520, 150, 260); g.fillStyle = MAG; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.ellipse(0, -230, 90, 80, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-28, -230, 56, 220, 28); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -30, 18, 12, 0, 0, Math.PI * 2); g.fillStyle = "#ffe8e0"; g.fill(); g.restore(); }
// LED display read-out on top of the calculator image (screen-space box)
function ledText(x, y, w, h, txt, T) { g.save(); g.fillStyle = "#1a0a08"; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 10); g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.shadowColor = LED; g.shadowBlur = 18; g.fillStyle = LED; g.font = `700 ${h * 0.72}px 'DejaVu Sans Mono', monospace`; g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(txt, x + w / 2 - 18, y + 4); g.restore(); }
// cartoon eyes on an object (the calculator's "face")
function eyes(x, y, s, expr = "shock", T = 0) { g.save(); g.translate(x, y); g.scale(s, s); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 48, 0, 34, expr === "deadpan" ? 14 : 40, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.arc(sx * 48 + 6 * Math.sin(T * 3), expr === "deadpan" ? 2 : 6, 13, 0, Math.PI * 2); g.fillStyle = P.INK; g.fill(); } g.restore(); }
function cartImg(x, y, h, T, flip = 1) { propImg("golfcart", x, y + 4 * Math.sin(T * 18), h, { sx: flip }); }
function calCard(x, y, s, from, to, k) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.roundRect(-230, -250, 460, 480, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = REDX; g.beginPath(); g.roundRect(-230, -250, 460, 110, [26, 26, 0, 0]); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("YEAR", 0, -195);
  const n = Math.round(lerp(from, to, ss(clamp(k, 0, 1)))); g.fillStyle = "#1a1a22"; g.font = "900 170px Montserrat"; g.fillText(String(n), 0, 20); g.restore(); }

// the hook / loop frame: teacher marching straight at camera, shouting, sign with the crossed-out calculator, shock text
function hook(t, d, T, z0, z1, endPop) {
  bgImg("hotel", t, d, { z0: 1.1, z1: 1.16, blur: 3 }); push(t, d, 540, 900, z0, z1, T);
  const hop = Math.abs(Math.sin(T * 6)) * 16;
  sign(700, 640 - hop * 0.6, 0.95, ["NO!", "NOT IN", "CLASS"], 0.1 + 0.04 * Math.sin(T * 5), { calc: true });
  ch(470, 1980 - hop, 1.6, TEACH, { expr: (T < 0.15 || T > DUR - 0.3) ? "shout" : talk(T, "shout", "shout2"), pose: "cheer", look: 0.15 }, 1, T, 3); angry(640, 700 - hop, 1.3, T);
  screen(); const k = endPop ? pop(T, endPop) : 1;
  tag("TEACHERS VS", 540, 180, "#fff", k, 100); tag("CALCULATORS?!", 540, 320, MAG, k * (1 + 0.04 * Math.sin(T * 7)), 110);
}
function marchers(T, y, s, list, signs, spd = 1) { list.forEach((o, i) => { const x = 140 + i * 270 + 20 * Math.sin(T * 2 + i), hop = Math.abs(Math.sin(T * 6 * spd + i * 1.7)) * 20;
  sign(x + 40, y - 980 * s - hop, 0.6 * s / 0.8, signs[i % signs.length], 0.08 * Math.sin(T * 3 + i)); ch(x, y - hop, s, o, { expr: talk(T + i * 0.13, "shout", "yell"), pose: "cheer", look: 0.1 }, i % 2 ? -1 : 1, T, 10 + i); }); }

const SHOTS = [
  [0, (t, d, T) => hook(t, d, T, 1.22, 1.3, 0)],
  [T_("marched") - 0.05, (t, d, T) => { // "marched" — the picket line in front of the convention hotel
    bgImg("hotel", t, d, { z0: 1.0, z1: 1.07 }); push(t, d, 540, 1100, 1.0, 1.08, T);
    marchers(T, 1820, 0.78, [TEACH2, TEACH3, TEACH4, TEACH], [["BRAINS", "FIRST!"], ["NO", "BUTTONS!"], ["PENCILS", "ONLY!"], ["THINK!", "DON'T PUSH"]]);
    screen(); stamp("APRIL 1986", 540, 230, (T - T_("marched")) / 0.2, REDX, -0.06, 96); tag("WASHINGTON, D.C.", 540, 380, "#fff", pop(T, T_("marched") + 0.3), 80);
  }],
  [T_("calculators", 0) - 0.05, (t, d, T) => { // "against calculators." — the calculator itself, terrified, shaking
    bgImg("desk", t, d, { blur: 5, z0: 1.1, z1: 1.16 }); push(t, d, 540, 960, 1.04, 1.12, T); shakeAmt = 6;
    lit(540, 1000, 380, () => propImg("calc", 540 + 6 * Math.sin(T * 40), 1000, 760, { rot: -0.04 })); eyes(540, 700, 1.1, "shock", T); sweat(820, 620, 1.3, T);
    screen(); tag("CALCULATORS?!", 540, 250, MAG, 1, 124);
  }],
  [SEG(1), (t, d, T) => { // "Picket signs." — signs pop up one after another
    bgImg("hotel", t, d, { blur: 4, z0: 1.15, z1: 1.2 }); push(t, d, 540, 960, 1.02, 1.1, T);
    [[260, 620, ["MATH", "BY HAND!"]], [800, 560, ["NO", "BUTTONS!"]], [540, 980, ["BRAINS", "FIRST!"]]].forEach(([x, y, l], i) => { const k = clamp((T - SEG(1) - i * 0.18) / 0.22, 0, 1); if (k > 0) sign(x, y + (1 - back(k)) * 900, 1.05, l, [-0.1, 0.1, -0.03][i]); });
    screen(); tag("PICKET SIGNS", 540, 200, "#fff", pop(T, SEG(1)), 110);
  }],
  [T_("chants") - 0.05, (t, d, T) => { // "Chants." — close row of shouting teachers, fists up
    bgImg("capitol", t, d, { blur: 2, z0: 1.05, z1: 1.12 }); push(t, d, 540, 1000, 1.06, 1.14, T);
    [[220, TEACH3], [540, TEACH2], [860, TEACH4]].forEach(([x, o], i) => { const hop = Math.abs(Math.sin(T * 7 + i)) * 26; ch(x, 1900 - hop, 1.15, o, { expr: talk(T + i * 0.1, "yell", "shout"), pose: "cheer", look: (540 - x) / 900 }, x > 540 ? -1 : 1, T, 20 + i); });
    screen(); tag("CHANTS!", 540, 220, MAG, pop(T, T_("chants")), 140);
  }],
  [T_("stop") - 0.05, (t, d, T) => { // "All to stop one tiny button." — giant finger pressing the = key
    bgImg("desk", t, d, { blur: 6, z0: 1.2, z1: 1.26 }); push(t, d, 540, 1000, 1.1, 1.22, T);
    lit(540, 1150, 420, () => propImg("calc", 540, 1150, 980)); const pk = clamp(Math.sin((T - T_("button")) * 9) * 2, 0, 1) * (T > T_("button") ? 1 : 0);
    finger(560, 1330, 0.9, pk); ledText(360, 925, 300, 90, T > T_("button") + 0.1 ? "= ?" : "2+2", T);
    screen(); tag("ONE TINY", 540, 200, "#fff", pop(T, T_("tiny")), 120); tag("BUTTON", 540, 340, MAG, pop(T, T_("button")), 140);
  }],
  [SEG(2), (t, d, T) => { // "And their leader?" — mystery silhouette in the ballroom
    bgImg("ballroom", t, d, { blur: 2, dark: 0.25 }); push(t, d, 540, 1000, 1.02, 1.12, T);
    g.save(); const rg = g.createRadialGradient(540, 1150, 60, 540, 1150, 600); rg.addColorStop(0, "rgba(255,200,240,0.7)"); rg.addColorStop(1, "rgba(255,200,240,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.restore();
    ch(540, 1720, 1.3, SHADOW, { expr: "neutral", look: 0 }, 1, T, 8); qmark(540, 430, 1.2, T, MAG);
    screen(); tag("THEIR LEADER?", 540, 1660, "#fff", pop(T, T_("leader")), 120);
  }],
  [T_("retired") - 0.05, (t, d, T) => { // "A retired Air Force test pilot." — pilot in front of a jet, speed lines
    bgImg("airfield", t, d, { z0: 1.0, z1: 1.1 }); push(t, d, 540, 1000, 1.0, 1.1, T); speedLines(T, 8, "rgba(255,255,255,0.55)", 1);
    ch(300, 1880, 1.25, PILOT, { expr: "grin", pose: "point", pointUp: 0.2, look: 0.5 }, 1, T, 6);
    screen(); tag("AIR FORCE", 540, 210, "#fff", pop(T, T_("air")), 120); tag("TEST PILOT!", 540, 360, MAG, pop(T, T_("test", 0)), 130);
  }],
  [SEG(3), (t, d, T) => { // "Their national council wanted calculators…" — speaker at the conference podium
    bgImg("ballroom", t, d, { z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.1, T);
    ch(540, 1500, 1.05, SPEAK, { expr: talk(T, "talk", "smile"), pose: "give", look: 0.1, held: (gg, x, y, u) => propImg("calc", x, y - 50 * u, 110 * u, { ctx: gg, shadow: false }) }, 1, T, 9);
    g.beginPath(); g.moveTo(380, 1400); g.lineTo(700, 1400); g.lineTo(670, 1900); g.lineTo(410, 1900); g.closePath(); g.fillStyle = "#6a3a22"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    screen(); tag("THE NATIONAL", 540, 200, "#fff", pop(T, T_("national")), 104); tag("MATH COUNCIL", 540, 330, MAG, pop(T, T_("council")), 114);
  }],
  [T_("every", 0) - 0.05, (t, d, T) => { // "in every grade" — grade numbers pop on the chalkboard, each with a calculator
    bgImg("classroom", t, d, { z0: 1.05, z1: 1.12 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    for (let i = 0; i < 12; i++) { const k = clamp((T - T_("every", 0) - i * 0.06) / 0.18, 0, 1); if (k <= 0) continue; const x = 170 + (i % 4) * 250, y = 560 + Math.floor(i / 4) * 300;
      g.save(); g.translate(x, y); g.scale(back(k), back(k)); propImg("calc", 0, 30, 220, { shadow: false }); g.restore(); tag(String(i + 1), x, y - 110, MUST, back(k), 80); }
    screen(); tag("EVERY GRADE", 540, 200, MAG, pop(T, T_("grade")), 120);
  }],
  [T_("even", 0) - 0.05, (t, d, T) => { // "even for little kids." — tiny kids hugging giant calculators
    bgImg("classroom", t, d, { blur: 2, z0: 1.1, z1: 1.16 }); push(t, d, 540, 1100, 1.04, 1.12, T);
    [[230, KID], [540, KID2], [850, KID3]].forEach(([x, o], i) => { const hop = Math.abs(Math.sin(T * 6 + i * 2)) * 30;
      ch(x, 1680 - hop, 0.95, o, { expr: "grin", pose: "cheer", look: (540 - x) / 900 }, x > 540 ? -1 : 1, T, 30 + i); propImg("calc", x, 905 - hop, 260, { rot: 0.1 * Math.sin(T * 4 + i) }); });
    screen(); tag("EVEN LITTLE KIDS!", 540, 230, MAG, pop(T, T_("little")), 104);
  }],
  [SEG(4) - 0.05, (t, d, T) => { // TEACHER: "Learn to walk first!" — close-up, wagging finger
    bgImg("classroom", t, d, { blur: 6, z0: 1.15, z1: 1.2 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 660, 2.0, TEACH, { expr: talk3(T, "shout", "talk", "stern"), pose: "point", pointUp: 0.6, look: 0, speak: 1 }, 1, T, 3); angry(790, 430, 1.3, T);
    screen(); tag('"WALK FIRST!"', 540, 220, "#fff", pop(T, T_("walk")), 124);
  }],
  [T_("then", 0) - 0.05, (t, d, T) => { // "THEN the golf cart!" — kid zooming past in a golf cart (= the calculator)
    bgImg("golf", t, d, { z0: 1.0, z1: 1.06 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    const k = clamp((T - T_("then", 0)) / 1.2, 0, 1), x = lerp(1250, -150, k); speedLines(T, 6, "rgba(255,255,255,0.6)", -1);
    ch(x + 150, 1640, 0.8, KID, { expr: "grin", pose: "cheer", look: -0.5, noShadow: true }, -1, T, 30); cartImg(x, 1620, 520, T, 1); propImg("calc", x + 150, 1090, 190, { rot: -0.2 });
    screen(); tag('"THEN THE', 540, 200, "#fff", pop(T, T_("then", 0)), 104); tag('GOLF CART!"', 540, 330, MAG, pop(T, T_("golf")), 120);
  }],
  [SEG(5), (t, d, T) => { // "The test pilot warned…" — the leader at the protest, megaphone-style shouting
    bgImg("capitol", t, d, { blur: 5, z0: 1.12, z1: 1.18 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 680, 2.0, LEADER, { expr: talk(T, "shout", "stern"), pose: "point", pointUp: 0.3, look: 0.1 }, 1, T, 5); angry(800, 430, 1.4, T);
    screen(); tag("THE TEST PILOT", 540, 200, "#fff", pop(T, SEG(5)), 104); tag("WARNED…", 540, 330, MAG, pop(T, T_("warned")), 120);
  }],
  [T_("tremendous") - 0.05, (t, d, T) => { // "tremendous potential for destruction" — explosion behind the calculator
    bgImg("capitol", t, d, { blur: 4, dark: 0.35, z0: 1.2, z1: 1.26 }); push(t, d, 540, 960, 1.0, 1.08, T);
    const k = clamp((T - T_("destruction", 0)) / 0.5, 0, 1); if (k > 0) { P.burst(g, 540, 1000, 120, 700, k, "#ffb040", 14); P.burst(g, 540, 1000, 60, 420, k, "#fff3b0", 10); shakeAmt = 12 * (1 - k); }
    lit(540, 1000, 300, () => propImg("calc", 540, 1000 - 60 * Math.sin(k * Math.PI), 620, { rot: 0.5 * k })); eyes(540, 780 - 60 * Math.sin(k * Math.PI), 0.9, "shock", T);
    screen(); tag("TREMENDOUS", 540, 210, "#fff", pop(T, T_("tremendous")), 110); stamp("DESTRUCTION!", 540, 1680, (T - T_("destruction", 0)) / 0.2, REDX, -0.06, 104);
  }],
  [SEG(6), (t, d, T) => { // "Destruction. From a calculator." — the joke: a tiny calculator alone on a desk, deadpan; Tilly peeks
    bgImg("desk", t, d, { blur: 2, z0: 1.0, z1: 1.04 }); push(t, d, 540, 1100, 1.0, 1.06, T);
    lit(540, 1150, 200, () => propImg("calc", 540, 1150, 360)); eyes(540, 1010, 0.55, "deadpan", T); ledText(470, 1065, 130, 45, "0", T);
    P.cricket(g, 800, 1330, 0.7, T); mascotPeek(T, T_("from") - 0.1, "deadpan");
    screen(); tag("DESTRUCTION…", 540, 220, "#fff", pop(T, SEG(6)), 110); tag("FROM THIS?", 540, 360, MAG, pop(T, T_("from")), 124);
  }],
  [SEG(7), (t, d, T) => { // "Parents feared kids would just cheat." — kitchen table, parents in panic, kid hiding a calculator
    bgImg("kitchen", t, d, { z0: 1.0, z1: 1.07 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    ch(250, 1880, 1.05, MOM, { expr: "nervous", pose: "cheek", look: 0.5 }, 1, T, 50); sweat(160, 900, 1.1, T);
    ch(830, 1880, 1.05, DAD, { expr: "shock", pose: "point", pointUp: 0.1, look: -0.5 }, -1, T, 51);
    ch(540, 1920, 0.8, KID, { expr: "smirk", look: 0.2, pose: "give", held: (gg, x, y, u) => propImg("calc", x, y - 30 * u, 90 * u, { ctx: gg, shadow: false }) }, 1, T, 30);
    screen(); tag("PARENTS:", 540, 200, "#fff", pop(T, SEG(7)), 110); stamp("CHEATING!", 540, 360, (T - T_("cheat")) / 0.2, REDX, -0.06, 110);
  }],
  [SEG(8), (t, d, T) => { // "Then, eight years later," — tear-off year card 1986 → 1994
    bgImg("examhall", t, d, { blur: 6, dark: 0.2, z0: 1.15, z1: 1.2 }); push(t, d, 540, 960, 1.0, 1.08, T);
    calCard(540, 900, 1.3, 1986, 1994, (T - T_("eight")) / 0.9);
    screen(); tag("8 YEARS LATER", 540, 230, MAG, pop(T, T_("eight")), 110);
  }],
  [T_("sat") - 0.05, (t, d, T) => { // "the SAT let every student bring one." — exam hall, every desk gets a calculator
    bgImg("examhall", t, d, { z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    [[220, KID3], [540, TEEN], [860, KID2]].forEach(([x, o], i) => { const hop = T > T_("bring") ? Math.abs(Math.sin(T * 7 + i)) * 26 : 0;
      ch(x, 1800 - hop, 1.0, o, { expr: T > T_("bring") ? "grin" : "nervous", pose: T > T_("bring") ? "cheer" : "hold", look: 0.1, held: (gg, xx, yy, u) => propImg("calc", xx, yy - 40 * u, 100 * u, { ctx: gg, shadow: false }) }, x > 540 ? -1 : 1, T, 60 + i); });
    if (T > T_("bring")) confetti(T, T_("bring"), 40);
    screen(); tag("THE SAT", 540, 200, "#fff", pop(T, T_("sat")), 130); tag("1994", 540, 340, MUST, pop(T, T_("sat") + 0.15), 110); check(880, 340, 70, (T - T_("bring")) / 0.3);
    tag("CALCULATORS OK!", 540, 1650, MAG, pop(T, T_("bring")), 96);
  }],
  [SEG(9) - 0.05, (t, d, T) => { // TILLY: "Wait. What?" — mascot close-up at the twist
    bgImg("examhall", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 700, 2.0, TILLY, { expr: "shock", look: 0, speak: 1 }, 1, T, 40); sweat(330, 640, 1.4, T);
    screen(); tag("WAIT.", 540, 230, "#fff", pop(T, T_("wait")), 130); tag("WHAT?!", 540, 380, MAG, pop(T, T_("what")), 150);
  }],
  [SEG(10), (t, d, T) => { // "So today you need one for the test." — a calculator on the exam desk, REQUIRED
    bgImg("desk", t, d, { blur: 3, z0: 1.05, z1: 1.12 }); push(t, d, 540, 1050, 1.02, 1.1, T);
    lit(540, 1100, 360, () => propImg("calc", 540, 1100, 700)); eyes(540, 830, 0.9, "deadpan", T); sparkle(540, 1000, 380, T, MUST);
    screen(); tag("TODAY", 540, 200, "#fff", pop(T, T_("today")), 120); stamp("REQUIRED", 540, 360, (T - T_("need")) / 0.2, GREEN, -0.08, 110);
  }],
  [T_("which") - 0.05, (t, d, T) => { // LOOP: "Which is wild, because…" → frame 0 (same teacher, same sign)
    hook(t, d, T, 1.16, 1.22, T_("because") + 0.1);
    screen(); tag("WHICH IS WILD…", 540, 1660, "#fff", clamp(1 - (T - T_("because") - 0.05) / 0.12, 0, 1) * pop(T, T_("which")), 96);
  }],
];

// ---- realistic backgrounds (Ricks-Clips look): pre-rendered 3D-style images in web/bg/, slow independent parallax ----
const BGK = ["hotel","capitol","classroom","ballroom","airfield","golf","kitchen","examhall","desk"];
const BGI = {}; const bgLoad = Promise.all(BGK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "bg/" + k + ".jpg"; BGI[k] = im; })));
const BGAVG = {}; function bgAvg(k) { if (BGAVG[k] !== undefined) return BGAVG[k]; const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d");
  try { x.drawImage(BGI[k], 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; BGAVG[k] = `${d[0]},${d[1]},${d[2]}`; } catch (e) { BGAVG[k] = null; } return BGAVG[k]; }
function bgImg(k, t, d, o = {}) { screen(); const im = BGI[k]; CURBG = bgAvg(k); const kk = clamp(t / Math.max(d, 0.1), 0, 1); const z = lerp(o.z0 ?? 1.0, o.z1 ?? 1.05, kk) * (o.s ?? 1);
  const dx = (o.pan ?? 0.5) * (kk - 0.5) * 50; g.save(); if (o.blur) g.filter = `blur(${o.blur}px)`; const w = 1188 * z, h = 2112 * z;
  if (im && im.naturalWidth) g.drawImage(im, 540 - w / 2 + dx + (o.x ?? 0), 960 - h / 2 + (o.y ?? 0), w, h); else { g.fillStyle = "#3a5f9a"; g.fillRect(0, 0, W, H); } g.restore();
  if (o.dark) { g.fillStyle = `rgba(12,8,22,${o.dark})`; g.fillRect(0, 0, W, H); }
  const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = fl; g.fillRect(0, 0, W, H); }

// ---- REALISTIC PROPS (owner, 2026-12-08): cut-out 3D-style object images from tools/props.py in web/props/ ----
const PRK = ["calc", "golfcart", "pencil"]; const PRI = {};
const prLoad = Promise.all(PRK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "props/" + k + ".png"; PRI[k] = im; })));
// propImg(k, x, y, h, {rot, sx, ctx, shadow}): draw prop k centred on (x, y), h px tall, soft contact shadow; ctx defaults to the global g
function propImg(k, x, y, h, o = {}) { const im = PRI[k]; if (!im || !im.width) return; const c = o.ctx || g; const w = h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, 1);
  if (o.shadow !== false) { c.shadowColor = "rgba(8,4,18,0.45)"; c.shadowBlur = h * 0.08; c.shadowOffsetX = h * 0.03; c.shadowOffsetY = h * 0.05; }
  c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (neon magenta accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(teachers|marched|calculators|calculator|chants|button|leader|pilot|council|grade|kids|walk|golf|cart|destruction|cheat|eight|sat|one|what|need|wild)$/i;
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
  const fl = [T_("destruction", 0) + 0.05, T_("bring") + 0.02].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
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
