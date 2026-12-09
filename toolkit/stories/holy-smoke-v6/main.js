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


// « Why Did a Pope Ban Tobacco… Then Sell It? » — Pope Urban VIII, answering fierce complaints from Seville, banned tobacco use (smoking or
// snuff) in the churches of the diocese of Seville under pain of excommunication (bull usually dated 1642; popular sites say 1624 — so the
// year is NOT spoken). Clergy and faithful were taking snuff before/during Mass (decorum + the mess it left). His successor Innocent X
// banned tobacco inside St Peter's (1650). Alexander VII (elected 1655) made tobacco a state MONOPOLY of the Papal States. Benedict XIII
// removed the excommunication penalty in 1725. Benedict XIV built Rome's first tobacco factory (Trastevere, mid-18th c.); Pius IX a new
// one in 1863. Pope Francis banned cigarette sales in Vatican City in 2018. Sources: CNS/USCCB "Tobacco trails" (C. Glatz, 2023),
// America Magazine (same article), T. Marshall (2008).
// Structure: THE U-TURN METER — a gilded baroque gauge (SIN ↔ FOR SALE) is the running device; each pope moves the needle, the record-
// scratch U-turn at "the Pope's own government" swings it to FOR SALE. Loop ending: the sinner in the pew with the pinch at his nose →
// frame 1. Palette: baroque Seville/Rome — cathedral violet stone, altar gold, papal white + crimson, tobacco brown, Roman ochre.
// Caption accent: SAFFRON.

const GOLD = "#f2c230", CRIM = "#c8202e", SAFF = "#ffb627", VIOLET = "#3a2a52", OCHRE = "#e8b468", TOBAC = "#8a5a2a", REDX = "#e0303a", GREEN = "#3fbf5a", CREAM = "#fbf3dc";
const ACC = SAFF, TERRA = CRIM, SUNY = GOLD, COBALT = VIOLET, OLIVE = GREEN, CYAN = "#8fd3e8";
P.SKIES.seville = ["#3a8ad8", "#8cc8f0", "#ffe8b8"]; P.SKIES.rome = ["#e88a4a", "#ffc080", "#ffe8c0"];

// MASCOT "TILLY" (channel identity, 2026-12-08): a kid time-traveller — orange tuque with yellow pompom, teal jacket, big round glasses,
// brown hair. She reacts in every video (one short line in her own voice, af_sky@1.1, + a corner cameo). Never change her design.
const TILLY = { jacket: "#1fa3a0", pants: "#2a3550", boots: "#f4f1ea", hat: "tuque", cap: "#ff7a2a", cuff: "#e85d1a", knot: "#ffd23a", hair: "#6a3a1e", longHair: "#6a3a1e", glasses: true, skin: "#f2c8a8", build: "kid" };
function mascotPeek(T, t0, expr = "shock") { const k = clamp((T - t0) / 0.3, 0, 1); if (k <= 0) return; const s = screen; s();
  const y = lerp(2300, 1960, back(k)); ch(900, y, 0.9, TILLY, { expr, pose: "chin", look: -0.6, noShadow: true }, -1, T, 40); }
const POPE = { jacket: CRIM, dress: "#fbf6ea", pants: "#fbf6ea", boots: CRIM, hat: "mitre", cap: "#fbf6ea", band: GOLD, hair: "#5a4030", moustache: "#5a4030", beard: "#5a4030", skin: "#f0c8a8", build: "stout" };
const POPE2 = { ...POPE, jacket: "#a8182a", hair: "#9a9aa0", moustache: "#9a9aa0", beard: "#9a9aa0", skin: "#e8b898", build: "adult" };
const POPE3 = { ...POPE, jacket: "#d02a3a", cap: "#fff4dc", hair: "#e0e0e0", moustache: undefined, beard: undefined, skin: "#f2d0b4", glasses: true, build: "adult" };
const SNIFF = { jacket: "#2a2230", pants: "#2a2230", boots: "#1a1410", hat: "hair", hair: "#2a1a14", moustache: "#2a1a14", ruff: true, skin: "#e8b890" };
const LADY = { jacket: "#6a1e3a", dress: "#6a1e3a", pants: "#6a1e3a", boots: "#1a1410", hat: "hair", hair: "#1a1218", longHair: "#1a1218", skin: "#f0c8a8" };
const CANON = { jacket: "#1e1c24", dress: "#1e1c24", pants: "#1e1c24", boots: "#111", hat: "hair", hair: "#6a6a70", collar: true, skin: "#e8c0a0", build: "stout" };
const CLERK = { jacket: "#3a4a8a", pants: "#2a2a3a", boots: "#1a1410", hat: "tricorne", cap: "#22202a", band: GOLD, hair: "#f4f0e8", skin: "#f0c8a8", tie: "#ffffff", shirt: "#ffffff" };
const WORKER = { jacket: "#8a5a3a", pants: "#4a3a2a", boots: "#2a1a10", hat: "cap", cap: "#6a2a2a", skin: "#d8a478" };
const SHOP = { jacket: "#2a3a5a", pants: "#2a2a34", boots: "#111", hat: "hair", hair: "#3a2a20", tie: CRIM, shirt: "#ffffff", glasses: true, skin: "#f0c8a8" };
const SHADOW = { ...CLERK, jacket: "#15151c", pants: "#15151c", hair: "#15151c", cap: "#15151c", band: "#15151c", tie: "#15151c", shirt: "#15151c", skin: "#15151c", boots: "#15151c" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
function skyS(key = "seville") { screen(); P.sky(g, W, H, key, 0.72); }
function cath(T, o = {}) { screen(); P.cathedral(g, W, H, T, o); }
function pews(ys) { for (const y of ys) P.pew(g, -40, W + 40, y); }
// the running device: a gilded baroque gauge. v = -1 (SIN) .. +1 (FOR SALE)
function meter(x, y, s, v, k = 1, T = 0) { if (k <= 0) return; screen(); g.save(); g.translate(x, y); const z = s * back(clamp(k, 0, 1)); g.scale(z, z);
  g.beginPath(); g.arc(0, 0, 190, Math.PI, 0); g.lineTo(190, 40); g.lineTo(-190, 40); g.closePath(); g.fillStyle = "#3a2a20"; g.fill(); g.lineWidth = 16; g.strokeStyle = GOLD; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  for (const [a0, a1, c] of [[Math.PI, Math.PI * 1.5, REDX], [Math.PI * 1.5, Math.PI * 2, GREEN]]) { g.beginPath(); g.arc(0, 0, 150, a0, a1); g.lineWidth = 34; g.strokeStyle = c; g.stroke(); }
  g.font = "900 38px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("SIN", -95, -40); g.fillText("SALE", 95, -40);
  const a = -Math.PI / 2 + v * 1.25 + 0.04 * Math.sin(T * 9); g.save(); g.rotate(a); g.beginPath(); g.moveTo(-10, 0); g.lineTo(0, -140); g.lineTo(10, 0); g.closePath(); g.fillStyle = "#fbf3dc"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.restore();
  g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); g.lineWidth = 5; g.stroke(); g.restore(); }
// papal bull: parchment + lead seal on red cord
function bull(x, y, s, k, lines, T) { if (k <= 0) return; g.save(); g.translate(x, y); const z = s * (k < 1 ? lerp(1.8, 1, easeOut(k)) : 1); g.scale(z, z); g.rotate(-0.04); g.globalAlpha = clamp(k * 3, 0, 1);
  g.beginPath(); g.rect(-300, -380, 600, 700); g.fillStyle = "#f4e6c0"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = CRIM; g.font = "900 120px 'Noto Serif', Georgia, serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("D", -260, -280);
  g.fillStyle = "#3a1e10"; g.font = "900 62px 'Noto Serif', Georgia, serif"; g.textAlign = "center"; lines.forEach((l, i) => g.fillText(l, 20, -190 + i * 95));
  g.strokeStyle = "rgba(58,30,16,0.4)"; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-250, 120 + i * 40); g.lineTo(250, 120 + i * 40); g.stroke(); }
  g.beginPath(); g.moveTo(-30, 320); g.lineTo(0, 400); g.lineTo(30, 320); g.lineWidth = 10; g.strokeStyle = CRIM; g.stroke();
  g.beginPath(); g.arc(0, 430, 52, 0, Math.PI * 2); g.fillStyle = "#9a9aa4"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); P.papalKeys(g, 0, 430, 0.22);
  g.restore(); }
// a big cartoon hand pinching snuff (thumb + index), powder falling
function pinchHand(x, y, s, T, k = 1, col = "#f0c8a8") { g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-70, 60, 140, 260); g.fillStyle = "#2a2230"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.ellipse(0, 70, 92, 26, 0, 0, Math.PI * 2); g.fillStyle = "#fbf6ea"; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 80, 90, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-30, -110, 24, 70, -0.15, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(36, -88, 22, 56, 0.6, 0, Math.PI * 2); g.fill(); g.stroke();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(70 + i * 6, -10 + i * 34, 30, 18, 0.2, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.arc(-4, -170, 26, 0, Math.PI * 2); g.fillStyle = TOBAC; g.fill(); g.lineWidth = 5; g.stroke();
  for (let i = 0; i < 8; i++) { const f = (T * 0.8 + i / 8) % 1; g.beginPath(); g.arc(-4 + 30 * Math.sin(i * 2.1), -150 + f * 300, 5, 0, Math.PI * 2); g.globalAlpha = 1 - f; g.fillStyle = TOBAC; g.fill(); } g.globalAlpha = 1;
  g.restore(); }
function coins(T, t0, n = 14) { screen(); for (let i = 0; i < n; i++) { const f = (T - t0) * (0.5 + rnd(i, 1) * 0.4) + rnd(i, 2) * 0.3; if (f < 0) continue; const y = -80 + (f % 1.2) * 1900, x = 80 + rnd(i, 3) * 920; propImg("coin", x, y, 96, { sx: Math.cos(T * 6 + i), rot: 0.3 * Math.sin(T * 3 + i), shadow: false }); } }
function counter(y = 1500, col = "#6a3e22") { g.beginPath(); g.rect(-20, y, W + 40, 500); g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = P.shadeHex(col, 1.2); g.fillRect(-20, y, W + 40, 34); g.strokeRect(-20, y, W + 40, 34); }
function shelves(T, o = {}) { screen(); g.fillStyle = o.wall ?? "#e8d4a8"; g.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) { const y = 360 + r * 300; g.fillStyle = "#7a4a2a"; g.fillRect(40, y, W - 80, 24); g.lineWidth = 5; g.strokeStyle = P.INK; g.strokeRect(40, y, W - 80, 24);
  for (let i = 0; i < 6; i++) { const x = 120 + i * 170; if (o.packs) P.cigPack(g, x, y - 80, 0.5, { col: [CRIM, "#2a5a9a", "#3a8a4a"][(i + r) % 3] }); else { g.beginPath(); g.roundRect(x - 50, y - 170, 100, 170, 12); g.fillStyle = ["#b8823a", "#8a5a2a", "#a86a3a"][(i + r) % 3]; g.fill(); g.stroke(); g.fillStyle = CREAM; g.fillRect(x - 36, y - 120, 72, 50); g.strokeRect(x - 36, y - 120, 72, 50); } } } }
function scratch(T, t0) { const f = T - t0; if (f < 0 || f > 0.35) return; screen(); g.save(); g.globalAlpha = 0.5 * (1 - f / 0.35); g.fillStyle = "#fff"; for (let i = 0; i < 12; i++) g.fillRect(0, rnd(i, Math.floor(T * 30)) * H, W, 8); g.restore(); }


// ---- realistic backgrounds (Ricks-Clips look): pre-rendered 3D-style images in web/bg/, slow independent parallax ----
const BGK = ["nave","altar","table","shop_dark","palace","doors","stpeters","tobshop","factory_ext","factory_int","modern_shop","night_blue"];
const BGI = {}; const bgLoad = Promise.all(BGK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "bg/" + k + ".jpg"; BGI[k] = im; })));
const BGAVG = {}; function bgAvg(k) { if (BGAVG[k] !== undefined) return BGAVG[k]; const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d");
  try { x.drawImage(BGI[k], 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; BGAVG[k] = `${d[0]},${d[1]},${d[2]}`; } catch (e) { BGAVG[k] = null; } return BGAVG[k]; }
function bgImg(k, t, d, o = {}) { screen(); const im = BGI[k]; CURBG = bgAvg(k); const kk = clamp(t / Math.max(d, 0.1), 0, 1); const z = lerp(o.z0 ?? 1.0, o.z1 ?? 1.05, kk) * (o.s ?? 1);
  const dx = (o.pan ?? 0.5) * (kk - 0.5) * 50; g.save(); if (o.blur) g.filter = `blur(${o.blur}px)`; const w = 1188 * z, h = 2112 * z;
  g.drawImage(im, 540 - w / 2 + dx + (o.x ?? 0), 960 - h / 2 + (o.y ?? 0), w, h); g.restore();
  if (o.dark) { g.fillStyle = `rgba(12,8,22,${o.dark})`; g.fillRect(0, 0, W, H); }
  const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = fl; g.fillRect(0, 0, W, H); }

// ---- REALISTIC PROPS (owner, 2026-12-08): cut-out 3D-style object images from tools/props.py in web/props/ ----
const PRK = ["snuffbox", "leaf", "cigpack", "cashbox", "coin"]; const PRI = {};
const prLoad = Promise.all(PRK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "props/" + k + ".png"; PRI[k] = im; })));
// propImg(k, x, y, h, {rot, sx, ctx, shadow}): draw prop k centred on (x, y), h px tall, soft contact shadow; ctx defaults to the global g
function propImg(k, x, y, h, o = {}) { const im = PRI[k]; if (!im || !im.width) return; const c = o.ctx || g; const w = h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, 1);
  if (o.shadow !== false) { c.shadowColor = "rgba(8,4,18,0.45)"; c.shadowBlur = h * 0.08; c.shadowOffsetX = h * 0.03; c.shadowOffsetY = h * 0.05; }
  c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
// RETENTION UPGRADE remake (2026-12-08 test): 25.6 s, frame 0 = close-up in action with the shock text, ends on the twist and loops
// straight back into frame 0 ("…even though back then, / one pinch of snuff could get you excommunicated.").
function hook(t, d, T, z0, z1, sneezeK, ending) { // the loop frame: sniffer mid-sneeze in the pew, Pope looming + pointing, shock text
  bgImg("nave", t, d, { z0: 1.12, z1: 1.18, blur: 1.5 }); push(t, d, 560, 930, z0, z1, T);
  ch(400, 1830, 1.25, SNIFF, { expr: sneezeK > 0.05 ? "pained" : "nervous", look: -0.6, pose: "cheek" }, 1, T, 3);
  P.snuffCloud(g, 470, 1000, 0.45, T, 0.6 + 0.3 * Math.sin(T * 2));
  if (sneezeK <= 0.05) sweat(300, 820, 1.1, T);
  ch(860, 1700, 1.3, POPE, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.15, look: -0.9 }, -1, T, 5); angry(960, 560, 1.3, T);
  if (sneezeK > 0) { P.sneeze(g, 500, 1060, 0.75, sneezeK, 1, "ACHOO!"); shakeAmt = sneezeK > 0.5 ? 8 : 0; }
  screen(); const k = ending ? pop(T, ending) : 1;
  tag("EXCOMMUNICATED", 540, 190, "#fff", k, 96); tag("FOR SNUFF?!", 540, 335, SAFF, k * (1 + 0.05 * Math.sin(T * 7)), 130);
}
const SHOTS = [
  [0, (t, d, T) => hook(t, d, T, 1.32, 1.4, 0.75 + 0.15 * Math.sin(T * 5), 0)],
  [T_("snuff", 0), (t, d, T) => { // "of snuff" — giant pinch rising out of a gilt snuff box
    bgImg("table", t, d, { z0: 1.05, z1: 1.12 }); push(t, d, 540, 1000, 1.05, 1.15, T);
    propImg("snuffbox", 540, 1250, 520); pinchHand(540, 820 - 80 * clamp((T - T_("snuff", 0)) / 0.5, 0, 1), 1.3, T);
    screen(); tag("ONE PINCH", 540, 260, SAFF, 1, 140);
  }],
  [T_("excommunicated") - 0.05, (t, d, T) => { // "excommunicated" — Pope roaring close-up + red stamp
    bgImg("altar", t, d, { blur: 5, z1: 1.1 }); push(t, d, 540, 900, 1.04, 1.14, T);
    face(540, 640, 2.1, POPE, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.5, look: 0 }, 1, T, 5); angry(780, 420, 1.5, T);
    screen(); stamp("EXCOMMUNICATED!", 540, 1640, (T - T_("excommunicated") - 0.1) / 0.2, REDX, -0.08, 92);
  }],
  [SEG(1), (t, d, T) => { // "People sniffed it" — the whole row sniffing, bobbing
    bgImg("nave", t, d, { blur: 2 }); push(t, d, 540, 1100, 1.02, 1.1, T);
    [[200, SNIFF], [450, LADY], [700, CANON], [930, SNIFF]].forEach(([x, o], i) => { const hop = Math.max(0, Math.sin(T * 9 + i * 1.3)) * 18; ch(x, 1760 - hop, 0.95, o, { expr: ((T * 2 + i) % 2) < 1 ? "whistle" : "gulp", look: 0.2, pose: "cheek" }, i % 2 ? -1 : 1, T, 10 + i); P.snuffCloud(g, x + 50, 1040 - hop, 0.4, T + i, 0.5 + 0.4 * Math.abs(Math.sin(T * 3 + i))); });
    screen(); tag("SNIFF!", 540, 260, SAFF, pop(T, T_("sniffed")), 140);
  }],
  [T_("middle") - 0.05, (t, d, T) => { // "in the middle of Mass" — priest raises the host as snuff drifts across
    bgImg("altar", t, d, { blur: 1.5, z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.06, 1.14, T);
    ch(540, 1420, 1.0, CANON, { expr: "stern", pose: "cheer", look: 0 }, 1, T, 7);
    g.beginPath(); g.arc(540, 640 - 10 * Math.sin(T * 3), 30, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke();
    P.snuffCloud(g, 300 + t * 200, 1100, 1.0, T, 0.8);
    screen(); tag("DURING MASS!", 540, 230, SAFF, pop(T, T_("mass")), 120);
  }],
  [SEG(2), (t, d, T) => { // PRIEST: "Bless you." (1) — deadpan priest close-up, a sneeze spray flies in from the left
    bgImg("altar", t, d, { blur: 5, z1: 1.1 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 660, 2.0, CANON, { expr: talk3(T, "talk", "talk", "deadpan"), look: -0.4, speak: 1 }, 1, T, 7);
    const k = clamp((T - SEG(2)) / 0.35, 0, 1); if (k < 1) P.sneeze(g, 60, 720, 1.0, Math.min(1, k * 1.6), 1, "ACHOO!");
    screen(); tag('"BLESS YOU."', 540, 230, "#fff", pop(T, T_("bless", 0)), 120);
  }],
  [T_("bless", 1) - 0.1, (t, d, T) => { // (2) the whole row sneezes in a chain; the mascot peeks in from the corner, pinching her nose
    bgImg("nave", t, d, { blur: 2, z0: 1.08, z1: 1.15 }); push(t, d, 540, 1100, 1.04, 1.12, T); const k0 = T_("bless", 1) - 0.1;
    [[200, SNIFF], [450, LADY], [700, SNIFF], [930, LADY]].forEach(([x, o], i) => { const k = clamp((T - k0 - i * 0.12) / 0.22, 0, 1); ch(x, 1760, 0.95, o, { expr: k > 0 && k < 1 ? "pained" : k >= 1 ? "dazed" : "nervous", look: 0.2 }, i % 2 ? -1 : 1, T, 10 + i);
      if (k > 0) { P.sneeze(g, x + (i % 2 ? -40 : 40), 1000, 0.55, Math.min(1, k * 1.4), i % 2 ? -1 : 1, ""); if (k < 0.3) shakeAmt = 8; } });
    mascotPeek(T, k0 + 0.2, "nervous");
    screen(); tag('"BLESS YOU."', 540, 230, "#fff", pop(T, T_("bless", 1)), 120);
  }],
  [T_("bless", 2) - 0.08, (t, d, T) => { // (3) priest covered in brown snuff, losing it: "BLESS YOU!"
    bgImg("altar", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 860, 1.1, 1.2, T); shakeAmt = t < 0.25 ? 10 : 0;
    face(540, 640, 2.2, CANON, { expr: talk3(T, "shout", "shout2", "stern"), look: 0, speak: 1 }, 1, T, 7); angry(800, 420, 1.6, T);
    P.snuffCloud(g, 300, 500, 1.1, T, 0.9); P.snuffCloud(g, 800, 760, 0.9, T + 1, 0.8);
    screen(); tag('"BLESS YOU!!"', 540, 230, SAFF, pop(T, T_("bless", 2)), 130);
  }],
  [SEG(3), (t, d, T) => { // "But wait till you see who sold it next." — mystery seller silhouette
    bgImg("shop_dark", t, d, { blur: 1.5, dark: 0.15 }); push(t, d, 540, 1000, 1.02, 1.12, T);
    g.save(); const rg = g.createRadialGradient(540, 1100, 60, 540, 1100, 560); rg.addColorStop(0, "rgba(255,210,140,0.75)"); rg.addColorStop(1, "rgba(255,210,140,0)"); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.restore();
    ch(540, 1650, 1.25, SHADOW, { expr: "neutral", look: 0, pose: "give", held: (gg, x, y, u) => propImg("leaf", x, y - 30 * u, 70 * u, { ctx: gg, rot: 0.4, shadow: false }) }, 1, T, 8); qmark(540, 420, 1.2, T, SAFF);
    screen(); tag("WHO SOLD IT?", 540, 1700, "#fff", pop(T, T_("sold", 0)), 120);
  }],
  [T_("sold", 0) - 0.05, (t, d, T) => { // "who sold it next." — cash box spilling coins
    bgImg("shop_dark", t, d, { blur: 6, z0: 1.2, z1: 1.28 }); push(t, d, 540, 1000, 1.04, 1.14, T);
    propImg("cashbox", 540, 1050, 560);
    coins(T, T_("sold", 0) - 0.3, 12); propImg("leaf", 840, 720, 300, { rot: 0.5 });
    screen(); tag("SOLD BY…", 540, 230, "#fff", 1, 130); qmark(540, 450, 1.0, T, SAFF);
  }],
  [SEG(4), (t, d, T) => { // POPE: "Tobacco in church?" — Pope close-up, furious, snuff box and leaf on the altar in front of him
    bgImg("altar", t, d, { blur: 4, z1: 1.1 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 640, 2.0, POPE, { expr: talk3(T, "shout", "shout2", "stern"), pose: "point", pointUp: 0.3, look: 0.2, speak: 1 }, 1, T, 5); angry(780, 420, 1.4, T);
    propImg("leaf", 300, 1620, 330, { rot: -0.5 }); propImg("snuffbox", 780, 1660, 300);
    screen(); tag('"IN CHURCH?!"', 540, 230, SAFF, pop(T, T_("church", 0)), 120);
  }],
  [T_("youre") - 0.05, (t, d, T) => { // "You're out!" — the sniffer is booted out of the cathedral
    bgImg("doors", t, d, { z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    const k = clamp((T - T_("youre")) / 0.4, 0, 1);
    ch(lerp(540, 300, easeOut(k)), 1850 - 160 * Math.sin(k * Math.PI), 1.2, SNIFF, { expr: "shock", pose: "cheer", look: 0.4, spin: 1 }, 1, T, 3); speedLines(T, 6, "rgba(255,255,255,0.6)", 1);
    if (Math.abs(T - T_("out") - 0.25) < 0.07) shakeAmt = 18;
    screen(); stamp("YOU'RE OUT!", 540, 300, (T - T_("out")) / 0.2, REDX, -0.08, 110);
  }],
  [SEG(5), (t, d, T) => { // "The next pope banned it" — next pope + no-snuff sign
    bgImg("palace", t, d, { blur: 1.5 }); push(t, d, 540, 1000, 1.0, 1.1, T);
    ch(330, 1820, 1.25, POPE2, { expr: talk(T, "talk", "stern"), pose: "point", pointUp: 0.4, look: 0.7 }, 1, T, 6);
    noSign(780, 800, 170, pop(T, T_("banned", 0))); propImg("snuffbox", 780, 812, 150, { shadow: false });
    screen(); tag("THE NEXT POPE", 540, 230, "#fff", pop(T, T_("next", 1)), 110); meter(820, 1690, 0.8, -1, 1, T);
  }],
  [T_("saint") - 0.05, (t, d, T) => { // "in Saint Peter's too" — basilica with a NO sign
    bgImg("stpeters", t, d, { z0: 1.0, z1: 1.1 }); push(t, d, 540, 1000, 1.0, 1.1, T);
    noSign(540, 1120, 120, pop(T, T_("peters")));
    screen(); tag("SAINT PETER'S", 540, 260, SAFF, pop(T, T_("saint")), 120); tag("TOO!", 540, 1650, "#fff", pop(T, T_("too")), 140);
  }],
  [SEG(6), (t, d, T) => { // "Then the Pope's own government" — record scratch U-TURN
    bgImg("night_blue", t, d, { blur: 3, dark: 0.25 }); push(t, d, 540, 960, 1.0, 1.08, T); scratch(T, SEG(6));
    const k = clamp((T - SEG(6) - 0.2) / 0.7, 0, 1); meter(540, 900, 1.9, lerp(-1, 1, Math.min(1, back(k))), 1, T);
    screen(); tag("U-TURN!", 540, 260, SAFF, pop(T, SEG(6) + 0.1), 150); tag("THE POPE'S OWN", 540, 1600, "#fff", pop(T, T_("popes")), 100); tag("GOVERNMENT", 540, 1730, SAFF, pop(T, T_("government")), 110);
  }],
  [T_("started") - 0.05, (t, d, T) => { // "started selling it" — papal clerk sells tobacco, coins rain
    bgImg("tobshop", t, d, { blur: 1.5 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    P.papalKeys(g, 540, 200, 0.6);
    ch(540, 1660, 1.2, CLERK, { expr: "grin", pose: "give", held: (gg, x, y, u) => propImg("leaf", x, y - 40 * u, 90 * u, { ctx: gg, rot: 0.6, shadow: false }) }, 1, T, 9);
    coins(T, T_("selling"), 10);
    screen(); tag("SELLING", 540, 300, SAFF, pop(T, T_("selling")), 150); tag("TOBACCO!", 540, 460, "#fff", pop(T, T_("selling") + 0.2), 120);
  }],
  [SEG(7) - 0.05, (t, d, T) => { // MASCOT: "Wait. What?" — Tilly the time-traveller pops up in the tobacco shop, jaw on the floor
    bgImg("tobshop", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 700, 2.0, TILLY, { expr: talk3(T, "shock", "shock", "shock"), look: 0, speak: 1 }, 1, T, 40); sweat(330, 640, 1.4, T);
    screen(); tag("WAIT.", 540, 230, "#fff", pop(T, T_("wait", 1)), 130); tag("WHAT?!", 540, 380, SAFF, pop(T, T_("what")), 150);
  }],
  [SEG(8), (t, d, T) => { // "Another pope" — a new, smiling pope close-up
    bgImg("palace", t, d, { blur: 5, z1: 1.1 }); push(t, d, 540, 900, 1.04, 1.14, T); sparkle(540, 500, 300, T, GOLD);
    face(540, 760, 2.0, POPE3, { expr: talk(T, "smile", "smile_closed"), look: 0 }, 1, T, 11);
    screen(); tag("ANOTHER POPE", 540, 200, SAFF, pop(T, T_("another")), 110); meter(840, 1700, 0.75, 0.5, 1, T);
  }],
  [T_("dropped") - 0.05, (t, d, T) => { // "dropped the punishment" — bull torn in two, word crossed out
    bgImg("palace", t, d, { blur: 4, dark: 0.2, z0: 1.1, z1: 1.16 }); push(t, d, 540, 960, 1.0, 1.06, T);
    const k = clamp((T - T_("dropped")) / 0.7, 0, 1);
    for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd < 0 ? -2000 : 540, -2000, 2540, 5000); g.clip(); g.translate(sd * 160 * k, 500 * k * k); g.rotate(sd * 0.3 * k); bull(540, 820, 1.0, 1, ["NO TOBACCO", "IN CHURCH!", "— THE POPE"], T); g.restore(); }
    screen(); tag("PUNISHMENT", 540, 1720, "#fff", pop(T, T_("punishment")), 110); bigX(540, 1720, 160, (T - T_("punishment") - 0.25) / 0.35);
    if (Math.abs(T - T_("dropped") - 0.05) < 0.06) shakeAmt = 10;
  }],
  [T_("rome") - 0.05, (t, d, T) => { // "and Rome built a papal tobacco factory" — factory street, workers marching with leaves
    bgImg("factory_ext", t, d, { z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.1, T);
    for (let i = 0; i < 3; i++) { const x = ((T * 160 + i * 380) % 1400) - 200; ch(x, 1880, 0.75, WORKER, { expr: "grin", pose: "cheer", mode: "march", held: (gg, xx, yy, u) => propImg("leaf", xx, yy - 30 * u, 80 * u, { ctx: gg, rot: 0.3, shadow: false }) }, 1, T, 20 + i); }
    screen(); tag("ROME", 540, 210, "#fff", pop(T, T_("rome")), 120); tag("PAPAL FACTORY", 540, 350, SAFF, pop(T, T_("papal")), 104); meter(880, 1690, 0.7, 1, 1, T);
  }],
  [T_("factory") - 0.05, (t, d, T) => { // "factory." — inside, workers dancing with leaves, snuff dust
    bgImg("factory_int", t, d, { blur: 1.5, z0: 1.04, z1: 1.12 }); push(t, d, 540, 1000, 1.04, 1.14, T);
    const hop = (i) => Math.max(0, Math.sin(T * 8 + i * 2)) * 30;
    ch(380, 1880 - hop(0), 1.05, WORKER, { expr: "grin", pose: "give", held: (gg, x, y, u) => propImg("leaf", x, y - 30 * u, 90 * u, { ctx: gg, rot: 0.5, shadow: false }) }, 1, T, 20); ch(760, 1880 - hop(1), 1.05, WORKER, { expr: "smile_closed", pose: "cheer", look: -0.4 }, -1, T, 21);
    P.snuffCloud(g, 540, 1100, 1.0, T, 0.7);
    screen(); tag("PAPAL SNUFF", 540, 230, SAFF, 1, 120); coins(T, T_("factory"), 6);
  }],
  [SEG(9), (t, d, T) => { // "The Vatican sold cigarettes" — modern Vatican shop
    bgImg("modern_shop", t, d, { blur: 1.5 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    P.papalKeys(g, 900, 1180, 0.4);
    ch(400, 1900, 1.35, SHOP, { expr: talk(T, "talk", "smile"), pose: "give", held: (gg, x, y, u) => propImg("cigpack", x, y - 30 * u, 70 * u, { ctx: gg, shadow: false }) }, 1, T, 12);
    if (T > T_("sold", 1)) coins(T, T_("sold", 1), 6);
    screen(); tag("THE VATICAN", 540, 230, SAFF, pop(T, T_("vatican")), 110); tag("SOLD CIGARETTES", 540, 370, "#fff", pop(T, T_("sold", 1)), 88);
  }],
  [T_("cigarettes") - 0.05, (t, d, T) => { // "cigarettes" — close-up: a pack slid across, coins
    bgImg("modern_shop", t, d, { blur: 6, z0: 1.25, z1: 1.33 }); push(t, d, 540, 1050, 1.25, 1.36, T); { const px = lerp(760, 540, easeOut(clamp(t / 0.4, 0, 1))); propImg("cigpack", px, 1100, 520, { rot: -0.05 }); } coins(T, T_("cigarettes") - 0.2, 8);
    screen(); tag("CIGARETTES!", 540, 260, SAFF, pop(T, T_("cigarettes")), 120);
  }],
  [T_("until") - 0.05, (t, d, T) => { // "until 2018," — giant 2018
    bgImg("modern_shop", t, d, { blur: 9, dark: 0.45, z0: 1.3, z1: 1.36 }); push(t, d, 540, 1000, 1.0, 1.12, T);
    propImg("cigpack", 540, 1080, 700); sparkle(540, 1050, 360, T, GOLD);
    bigNum("2018!", SAFF, "UNTIL", pop(T, T_("2018")), 330);
  }],
  [SEG(10), (t, d, T) => { // LOOP: "even though back then…" → frame 0
    const end = DUR, ks = clamp((T - (end - 0.32)) / 0.32, 0, 1) * 0.75;
    hook(t, d, T, 1.24, 1.32, ks, T_("then", 1) + 0.05);
    if (ks <= 0) pinchHand(330, 1080 - 60 * clamp(t / d, 0, 1), 0.7, T);
    screen(); tag("BACK THEN…", 540, 1620, "#fff", clamp(1 - (T - T_("then", 1) - 0.1) / 0.15, 0, 1) * pop(T, SEG(10)), 110);
  }],
];


const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (saffron accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(pope|excommunicated|pinch|tobacco|snuff|mass|bless|sold|church|out|banned|saint|peters|government|selling|what|punishment|rome|papal|factory|vatican|cigarettes|2018)$/i;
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
  const fl = [T_("out") + 0.25, T_("dropped") + 0.05].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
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
