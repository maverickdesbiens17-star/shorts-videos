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


// « Why Did Kids Burn Their Comic Books? » — 1948: schoolchildren in Spencer, West Virginia collected ~2,000 comic books for weeks and
// burned them in a schoolyard bonfire (600 pupils, PTA-backed; Mental Floss 2024, MTSU First Amendment Encyclopedia). Psychiatrist
// Fredric Wertham (Saturday Review, May 1948) called comics "the marijuana of the nursery" and blamed them for juvenile delinquency
// (Seduction of the Innocent, 1954). 1954: televised U.S. Senate Subcommittee on Juvenile Delinquency hearings on comics; the industry
// then wrote its own Comics Code (1954), which banned the words "horror" and "terror" in titles. 2012-13: Carol Tilley (U. of Illinois),
// reading Wertham's papers opened in 2010, showed he "revised children's ages, distorted their quotes" and turned ONE 15-year-old
// (Carlisle) into five different boys aged 13-15 (Information & Culture 47.4; Illinois News Bureau 11 Feb 2013).
// Structure: "THE PROOF" setup → payoff — the doctor waves a PROOF folder (running device), the folder follows him to the Senate, the
// researcher opens the real files, the folder gets a FAKE stamp; loop: "But the fire was real." → frame 0 = the same burning comic.
// Palette: night bonfire orange + pulp-comic primaries (yellow, red, cyan halftone) vs. cold archive blue. Caption accent: ELECTRIC BLUE.

const ELEC = "#45a8ff", FIRE = "#ff7a1a", EMBER = "#ffcf4a", PULPY = "#ffd21f", PULPR = "#e8323a", PULPC = "#3fc4f0", NIGHT = "#1a1430",
  REDX = "#e0303a", GREEN = "#3fbf5a", CREAM = "#f6eed8", MANILA = "#e8c77a";
const ACC = ELEC, TERRA = FIRE, SUNY = PULPY, COBALT = ELEC, OLIVE = GREEN, CYAN = PULPC;

// MASCOT "TILLY" (channel identity — never change her design)
const TILLY = { jacket: "#1fa3a0", pants: "#2a3550", boots: "#f4f1ea", hat: "tuque", cap: "#ff7a2a", cuff: "#e85d1a", knot: "#ffd23a", hair: "#6a3a1e", longHair: "#6a3a1e", glasses: true, skin: "#f2c8a8", build: "kid" };
function mascotPeek(T, t0, expr = "shock") { const k = clamp((T - t0) / 0.3, 0, 1); if (k <= 0) return; screen();
  const y = lerp(2300, 1960, back(k)); ch(900, y, 0.9, TILLY, { expr, pose: "chin", look: -0.6, noShadow: true }, -1, T, 40); }
// 1948 kids
const BOY = { jacket: "#c8402a", pants: "#3a4a6a", boots: "#3a2a1e", hat: "cap", cap: "#2a4a8a", skin: "#f2c8a8", build: "kid" };
const BOY2 = { jacket: "#e8c060", pants: "#5a4a3a", boots: "#2a1a14", hat: "hair", hair: "#e0b060", skin: "#f4d0b8", build: "kid" };
const GIRL = { jacket: "#3a8a6a", dress: "#3a8a6a", pants: "#3a8a6a", boots: "#2a1a14", hat: "hair", hair: "#7a3a1a", longHair: "#7a3a1a", skin: "#f2c8a8", build: "kid" };
const BOY3 = { jacket: "#5a6ab8", pants: "#2a2a3a", boots: "#1a1410", hat: "hair", hair: "#1a1410", skin: "#8a5a3a", build: "kid" };
const DOC = { jacket: "#3a3a46", pants: "#2a2a34", boots: "#111", hat: "bald", hair: "#d8d8dc", glasses: true, tie: "#8a2a3a", shirt: "#ffffff", skin: "#f0c8a8", moustache: "#c8c8cc", build: "stout" };
const SEN1 = { jacket: "#2a3446", pants: "#2a2a34", boots: "#111", hat: "hair", hair: "#c8c8cc", glasses: true, tie: "#3a5a9a", shirt: "#ffffff", skin: "#f0c0a0" };
const SEN2 = { jacket: "#4a3a2e", pants: "#2a2a34", boots: "#111", hat: "bald", hair: "#5a4030", tie: "#a8323a", shirt: "#ffffff", skin: "#e8b890", build: "stout" };
const SEN3 = { jacket: "#3a4a3a", pants: "#2a2a34", boots: "#111", hat: "hair", hair: "#2a1a14", tie: "#d8a83a", shirt: "#ffffff", skin: "#f2c8a8" };
const PUB = { jacket: "#e8e0d0", pants: "#3a3a46", boots: "#111", hat: "hair", hair: "#1a1410", glasses: true, tie: PULPR, shirt: "#ffffff", skin: "#f0c8a8", build: "stout" };
const RES = { jacket: "#8a4a6a", dress: "#3a4a6a", pants: "#3a4a6a", boots: "#2a1a14", hat: "hair", hair: "#3a2414", longHair: "#3a2414", glasses: true, skin: "#f2c8a8" };
const MOM = { jacket: "#d86a8a", dress: "#d86a8a", pants: "#d86a8a", boots: "#2a1a14", hat: "hair", hair: "#e0b060", longHair: "#e0b060", skin: "#f4d0b8" };
const DAD = { jacket: "#6a5a4a", pants: "#3a3a4a", boots: "#2a1a14", hat: "hair", hair: "#4a3020", skin: "#f0c0a0", tie: "#3a5a9a", shirt: "#ffffff" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
const COVERS = [["SPOOKY", "TALES", PULPY, "#6a3aa8"], ["CRIME", "CRASH!", PULPR, PULPY], ["SPACE", "ACE", PULPC, PULPR], ["JUNGLE", "JILL", GREEN, PULPY], ["HORROR", "HOUSE", "#9a2ab8", "#7fe0b8"]];
// pulp comic book cover (original art, invented titles); (x, y) centre, 300 x 420 at s = 1; o.burn 0..1 eats it from the bottom with fire
function comic(x, y, s, i, rot = 0, T = 0, o = {}) { const [t1, t2, c1, c2] = COVERS[i % COVERS.length]; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const burnY = 210 - 470 * clamp(o.burn ?? 0, 0, 1);
  g.save(); if (o.burn) { g.beginPath(); g.moveTo(-170, -230); g.lineTo(170, -230); for (let k = 0; k <= 12; k++) g.lineTo(170 - k * 340 / 12, burnY + 22 * Math.sin(k * 2.3 + T * 6) + (k % 2 ? 14 : -10)); g.closePath(); g.clip(); }
  g.beginPath(); g.rect(-150, -210, 300, 420); g.fillStyle = c1; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  // halftone dots
  g.fillStyle = "rgba(255,255,255,0.18)"; for (let yy = -190; yy < 200; yy += 22) for (let xx = -140; xx < 150; xx += 22) { g.beginPath(); g.arc(xx + (yy % 44 ? 11 : 0), yy, 4, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.rect(-130, -95, 260, 285); g.fillStyle = c2; g.fill(); g.lineWidth = 5; g.stroke();
  // cover art: a ghost / car / rocket / leaf / skull-ish house, simple shapes
  g.save(); g.translate(0, 60); g.lineWidth = 6; g.strokeStyle = P.INK;
  if (i % 5 === 0) { g.beginPath(); g.moveTo(-60, 90); g.lineTo(-60, -20); g.arc(0, -20, 60, Math.PI, 0); g.lineTo(60, 90); for (let k = 0; k < 4; k++) g.lineTo(60 - 30 * (k + 1), 90 - (k % 2 ? 0 : 24)); g.closePath(); g.fillStyle = "#f4f4f4"; g.fill(); g.stroke();
    g.fillStyle = P.INK; g.beginPath(); g.ellipse(-22, -20, 10, 16, 0, 0, 7); g.ellipse(22, -20, 10, 16, 0, 0, 7); g.fill(); }
  else if (i % 5 === 1) { g.beginPath(); g.roundRect(-100, 0, 200, 60, 14); g.fillStyle = "#2a2a34"; g.fill(); g.stroke(); g.beginPath(); g.roundRect(-60, -40, 110, 50, 10); g.fill(); g.stroke();
    for (const wx of [-60, 60]) { g.beginPath(); g.arc(wx, 66, 24, 0, 7); g.fillStyle = "#111"; g.fill(); g.stroke(); } g.fillStyle = PULPY; g.font = "900 40px Montserrat"; g.textAlign = "center"; g.fillText("BANG!", 0, -60); }
  else if (i % 5 === 2) { g.rotate(0.5); g.beginPath(); g.moveTo(0, -110); g.quadraticCurveTo(45, -40, 40, 60); g.lineTo(-40, 60); g.quadraticCurveTo(-45, -40, 0, -110); g.fillStyle = "#e8e8f0"; g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -20, 18, 0, 7); g.fillStyle = PULPC; g.fill(); g.stroke(); P.flame(g, 0, 60, -70, T); }
  else if (i % 5 === 3) { for (let k = 0; k < 5; k++) { g.save(); g.rotate(-1 + k * 0.5); g.beginPath(); g.ellipse(0, -60, 26, 70, 0, 0, 7); g.fillStyle = "#2f8a3a"; g.fill(); g.stroke(); g.restore(); } }
  else { g.beginPath(); g.moveTo(-90, 90); g.lineTo(-90, -10); g.lineTo(0, -90); g.lineTo(90, -10); g.lineTo(90, 90); g.closePath(); g.fillStyle = "#3a2a4a"; g.fill(); g.stroke();
    g.fillStyle = PULPY; g.fillRect(-50, 0, 30, 34); g.fillRect(20, 0, 30, 34); g.fillStyle = P.INK; g.beginPath(); g.arc(0, -120, 30, 0, 7); g.fillStyle = "#f4f4f4"; g.fill(); g.stroke(); }
  g.restore();
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (!o.noTitle) { g.font = "900 60px Montserrat"; g.lineWidth = 12; g.strokeStyle = P.INK; g.strokeText(t1, 0, -168); g.fillStyle = "#fff"; g.fillText(t1, 0, -168);
    g.font = "900 44px Montserrat"; g.strokeText(t2, 0, -118); g.fillStyle = c2; g.fillText(t2, 0, -118); }
  g.beginPath(); g.arc(98, -64, 24, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = P.INK; g.font = "900 22px Montserrat"; g.fillText("10¢", 98, -63);
  g.restore();
  if (o.burn) { // charred edge + flames along it
    g.lineWidth = 16; g.strokeStyle = "#1a0e08"; g.beginPath(); for (let k = 0; k <= 12; k++) g.lineTo(150 - k * 300 / 12, burnY + 22 * Math.sin(k * 2.3 + T * 6) + (k % 2 ? 14 : -10)); g.stroke();
    for (let k = 0; k < 6; k++) P.flame(g, -125 + k * 50, burnY + 10, 90 + 50 * rnd(k, 3) + 30 * Math.sin(T * 9 + k), T + k); }
  g.restore(); }
// glowing embers drifting up (screen space)
function embers(T, n = 40, a = 1) { screen(); for (let i = 0; i < n; i++) { const k = (T * (0.25 + rnd(i, 1) * 0.3) + rnd(i, 2)) % 1, x = rnd(i, 3) * W + 60 * Math.sin(T * 1.5 + i), y = H + 40 - k * (H + 120), r = 3 + rnd(i, 4) * 6;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgba(255,${150 + Math.floor(rnd(i, 5) * 90)},60,${a * (1 - k)})`; g.fill(); } }
function glow(x, y, r, col = "255,140,40", a = 0.55) { const rg = g.createRadialGradient(x, y, r * 0.05, x, y, r); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
function bonfire(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); glow(0, -200, 700, "255,130,30", 0.5);
  for (let k = 0; k < 7; k++) { g.save(); g.rotate(-0.6 + k * 0.2); g.beginPath(); g.roundRect(-160, -18, 320, 36, 16); g.fillStyle = "#5a3418"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.restore(); }
  for (let k = 0; k < 5; k++) comic(-120 + k * 60, -40 - (k % 2) * 30, 0.32, k, -0.5 + k * 0.25, T, { burn: 0.3 + 0.1 * k });
  P.flame(g, -60, 0, 300, T); P.flame(g, 70, 0, 340, T + 1); P.flame(g, 0, 0, 460, T + 2); g.restore(); }
// manila case folder with a big title ("PROOF"); o.stamp text + k; o.open
function folder(x, y, s, title = "PROOF", o = {}) { g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.moveTo(-200, -140); g.lineTo(-200, -170); g.lineTo(-60, -170); g.lineTo(-40, -140); g.closePath(); g.fillStyle = "#d8b060"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-200, -140, 400, 280); g.fillStyle = MANILA; g.fill(); g.stroke();
  g.fillStyle = "#3a2a1a"; g.font = "900 92px 'DejaVu Sans Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(title, 0, -20);
  g.font = "700 30px 'DejaVu Sans Mono', monospace"; g.fillText(o.sub ?? "CASE FILES", 0, 70);
  g.restore(); if (o.stamp && o.k > 0) stamp(o.stamp, x, y - 10 * s, o.k, REDX, -0.18, 110 * s); }
// typed file card: label line + value that gets crossed out and corrected
function fileCard(x, y, s, T, t0) { g.save(); g.translate(x, y); g.rotate(-0.04); g.scale(s, s);
  g.beginPath(); g.rect(-330, -220, 660, 440); g.fillStyle = "#f4ecd4"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.strokeStyle = "rgba(90,120,200,0.35)"; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-310, -130 + k * 66); g.lineTo(310, -130 + k * 66); g.stroke(); }
  g.fillStyle = "#2a2a34"; g.font = "700 50px 'DejaVu Sans Mono', monospace"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("PATIENT: BOY", -290, -165); g.fillText("AGE:", -290, -10); g.fillText("SAID:", -290, 110);
  g.font = "900 110px 'DejaVu Sans Mono', monospace"; g.fillText("15", -110, -10);
  const k = clamp((T - t0) / 0.3, 0, 1); if (k > 0) { g.strokeStyle = REDX; g.lineWidth = 14; g.beginPath(); g.moveTo(-120, -10); g.lineTo(-120 + 160 * k, -10); g.stroke(); }
  if (T > t0 + 0.3) { g.fillStyle = REDX; g.font = "900 120px 'Comic Neue', 'DejaVu Sans', sans-serif"; g.save(); g.translate(150, -20); g.rotate(-0.15); g.scale(back((T - t0 - 0.3) / 0.25), back((T - t0 - 0.3) / 0.25)); g.fillText("13", -60, 0); g.restore(); }
  g.fillStyle = "#2a2a34"; g.font = "700 44px 'DejaVu Sans Mono', monospace"; g.fillText('"I like war', -120, 110); g.fillText(' comics."', -120, 166);
  g.restore(); }
// scrambling quote: letters lift and twist into a new order
function twistQuote(x, y, T, t0, words = ["COMICS", "MADE", "ME", "DO", "IT"]) { screen(); const k = clamp((T - t0) / 0.8, 0, 1);
  g.save(); g.translate(x, y); g.beginPath(); g.roundRect(-460, -200, 920, 400, 30); g.fillStyle = "rgba(246,238,216,0.95)"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  const orig = ["I", "LIKE", "WAR", "COMICS"]; const src = k < 0.5 ? orig : words, kk = k < 0.5 ? k * 2 : (k - 0.5) * 2;
  g.font = "900 78px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; let xx = -400; const tw = src.map((w) => g.measureText(w + " ").width), tot = tw.reduce((a, b) => a + b, 0); xx = -tot / 2;
  src.forEach((w, i) => { const cx = xx + tw[i] / 2; xx += tw[i]; const lift = Math.sin(kk * Math.PI) * 120 * (i % 2 ? 1 : -1), rot = Math.sin(kk * Math.PI) * (i % 2 ? 0.7 : -0.7);
    g.save(); g.translate(cx, lift); g.rotate(rot); g.fillStyle = k < 0.5 ? "#2a2a34" : REDX; g.fillText(w, 0, 0); g.restore(); });
  g.restore(); }
function calCard(x, y, s, from, to, k) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.roundRect(-230, -250, 460, 480, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = ELEC; g.beginPath(); g.roundRect(-230, -250, 460, 110, [26, 26, 0, 0]); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("YEAR", 0, -195);
  const n = Math.round(lerp(from, to, ss(clamp(k, 0, 1)))); g.fillStyle = "#1a1a22"; g.font = "900 170px Montserrat"; g.fillText(String(n), 0, 20); g.restore(); }
// tiny TV picture: the Senate bench drawn small inside a screen box (x, y, w, h)
function tvPicture(x, y, w, h, T) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const im = BGI.senate; if (im && im.naturalWidth) g.drawImage(im, x - w * 0.1, y - h * 0.4, w * 1.2, w * 1.2 * 2112 / 1188);
  g.translate(x + w / 2, y + h * 0.95); g.scale(w / 900, w / 900); comic(0, -300, 0.9, 4, 0.05 * Math.sin(T * 3), T);
  g.restore(); g.save(); g.globalAlpha = 0.25; for (let yy = y; yy < y + h; yy += 6) { g.fillStyle = "#000"; g.fillRect(x, yy, w, 2); } g.globalAlpha = 0.18 + 0.06 * Math.sin(T * 30); g.fillStyle = "#cfe8ff"; g.fillRect(x, y, w, h); g.restore(); }

// the hook / loop frame: close-up of a comic book burning, a 1948 kid lit by the fire behind it, shock text
function hook(t, d, T, z0, z1, endPop) {
  bgImg("fire", t, d, { z0: 1.12, z1: 1.18, blur: 5 }); push(t, d, 540, 960, z0, z1, T);
  glow(540, 1150, 900, "255,120,30", 0.35);
  face(330, 330, 1.75, BOY, { expr: "shock", look: 0.5 }, 1, T, 3);
  const bob = 10 * Math.sin(T * 3);
  lit(720, 900, 320, () => comic(720, 900 + bob, 1.45, 1, 0.16 + 0.03 * Math.sin(T * 2), T, { burn: 0.26 + 0.04 * Math.sin(T * 1.7) }));
  embers(T, 46); screen(); const k = endPop ? pop(T, endPop) : 1;
  tag("KIDS BURNED", 540, 190, "#fff", k, 108); tag("THEIR COMICS?!", 540, 330, FIRE, k * (1 + 0.04 * Math.sin(T * 7)), 112);
}

const SHOTS = [
  [0, (t, d, T) => hook(t, d, T, 1.18, 1.26, 0)],
  [T_("books") - 0.05, (t, d, T) => { // "comic books on fire" — kids tossing comics into the schoolyard bonfire
    bgImg("schoolyard", t, d, { z0: 1.02, z1: 1.08, dark: 0.15 }); push(t, d, 540, 1100, 1.0, 1.08, T);
    bonfire(540, 1560, 0.95, T);
    [[160, BOY2, 1], [920, GIRL, -1]].forEach(([x, o, f], i) => { const th = ((T * 0.9 + i * 0.5) % 1); ch(x, 1900, 1.3, o, { expr: "grin", pose: "give", look: 0.4 * f }, f, T, 10 + i);
      const px = lerp(x + 230 * f, 540, th), py = 900 - 420 * Math.sin(th * Math.PI) + th * 400; comic(px, py, 0.4, i + 2, th * 6 * f, T); });
    embers(T, 30); screen(); tag("ON FIRE!", 540, 220, FIRE, pop(T, T_("fire", 0)), 140);
  }],
  [SEG(1), (t, d, T) => { // "Two thousand comics," — comics raining onto a pile, counter
    bgImg("newsstand", t, d, { blur: 3, z0: 1.08, z1: 1.14 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    for (let i = 0; i < 26; i++) { const t0 = SEG(1) + i * 0.045, k = clamp((T - t0) / 0.4, 0, 1); if (k <= 0) continue; const tx = 200 + rnd(i, 1) * 680, ty = 1180 - Math.floor(i / 6) * 70 + rnd(i, 2) * 40;
      comic(tx, lerp(-300, ty, easeOut(k)), 0.55, i, (rnd(i, 3) - 0.5) * 1.2 + (1 - k) * 3, T); }
    const n = Math.round(2000 * ss(clamp((T - SEG(1)) / 1.0, 0, 1))); bigNum(n, PULPY, "COMICS", pop(T, SEG(1)), 330);
    stamp("SPENCER, W.VA. · 1948", 540, 1650, (T - T_("thousand") + 0.3) / 0.2, REDX, -0.05, 70);
  }],
  [T_("giant") - 0.05, (t, d, T) => { // "one giant bonfire." — wide bonfire at dusk, kids cheering around
    bgImg("schoolyard", t, d, { z0: 1.0, z1: 1.06, dark: 0.3 }); push(t, d, 540, 1000, 1.08, 1.0, T); shakeAmt = 4;
    bonfire(540, 1500, 1.35, T);
    [[120, BOY], [330, BOY3], [750, GIRL], [960, BOY2]].forEach(([x, o], i) => { const hop = Math.abs(Math.sin(T * 7 + i * 1.3)) * 28; ch(x, 1920 - hop, 1.1, o, { expr: "grin", pose: "cheer", look: (540 - x) / 700 }, x > 540 ? -1 : 1, T, 20 + i); });
    embers(T, 50); screen(); tag("ONE GIANT", 540, 200, "#fff", pop(T, T_("giant")), 120); tag("BONFIRE", 540, 340, FIRE, pop(T, T_("bonfire")), 140);
  }],
  [SEG(2), (t, d, T) => { // "A famous doctor called comics…" — the doctor in his office holding up a comic, pointing
    bgImg("office", t, d, { z0: 1.0, z1: 1.07 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(640, 1820, 1.25, DOC, { expr: talk(T, "talk", "stern"), pose: "point", pointUp: 0.5, look: -0.3 }, -1, T, 5);
    lit(220, 760, 200, () => comic(220, 760 + 10 * Math.sin(T * 3), 0.75, 0, -0.15, T));
    screen(); tag("A FAMOUS", 540, 200, "#fff", pop(T, T_("famous")), 110); tag("DOCTOR", 540, 340, ELEC, pop(T, T_("doctor", 0)), 140); stamp("1948", 860, 640, (T - T_("called")) / 0.2, REDX, 0.1, 90);
  }],
  [T_("marijuana") - 0.08, (t, d, T) => { // "the marijuana of the nursery." — comic in a baby cradle wrapped in green haze, warning
    bgImg("livingroom", t, d, { blur: 5, z0: 1.12, z1: 1.18 }); push(t, d, 540, 1000, 1.04, 1.12, T);
    glow(540, 980, 520, "120,220,120", 0.45);
    comic(540, 1000 + 12 * Math.sin(T * 2), 0.8, 4, 0.1 * Math.sin(T * 2), T); lit(540, 1150, 400, () => { P.cradle(g, 540, 1300, 1.3, { T }); });
    for (let i = 0; i < 6; i++) { const k = (T * 0.4 + i / 6) % 1; P.puff(g, 540 + 160 * Math.sin(i * 2 + T), 900 - k * 500, 60 + 60 * k, 0.4 * (1 - k), "#a8e0a0"); }
    screen(); tag('"THE MARIJUANA', 540, 200, "#fff", pop(T, T_("marijuana")), 96); tag('OF THE NURSERY"', 540, 330, GREEN, pop(T, T_("nursery")), 100);
  }],
  [SEG(3) - 0.05, (t, d, T) => { // DOCTOR: "Comics make criminals. I have proof!" — close-up, waving the PROOF folder
    bgImg("office", t, d, { blur: 6, z0: 1.15, z1: 1.2 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(560, 620, 2.0, DOC, { expr: talk3(T, "shout", "talk", "stern"), look: 0, speak: 1 }, 1, T, 5); angry(780, 400, 1.3, T);
    const k = clamp((T - T_("proof", 0) + 0.15) / 0.3, 0, 1); if (k > 0) folder(lerp(1300, 820, back(k)), 1060 + 14 * Math.sin(T * 8), 0.95, "PROOF", { rot: -0.12 });
    screen(); tag('"COMICS MAKE', 540, 200, "#fff", pop(T, SEG(3)), 100); tag('CRIMINALS!"', 540, 330, REDX, pop(T, T_("criminals")), 112);
    tag('"I HAVE PROOF!"', 540, 1660, ELEC, pop(T, T_("proof", 0)), 100);
  }],
  [SEG(4), (t, d, T) => { // "So the Senate put comics on trial." — Senate bench, comic on the witness table at a microphone
    bgImg("senate", t, d, { z0: 1.0, z1: 1.07 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    [[200, SEN1], [540, SEN2], [880, SEN3]].forEach(([x, o], i) => ch(x, 1330, 0.95, o, { expr: i === 1 ? talk(T, "talk", "stern") : "stern", look: 0.1 * (i - 1), pose: i === 1 ? "point" : undefined, pointUp: 0.1 }, x > 540 ? -1 : 1, T, 30 + i));
    g.beginPath(); g.rect(20, 1120, 1040, 230); g.fillStyle = "#6a3a1e"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    lit(400, 1660, 260, () => { comic(400, 1660 + 6 * Math.sin(T * 30), 0.9, 4, 0.04 * Math.sin(T * 20), T); }); sweat(560, 1500, 1.1, T);
    g.save(); g.translate(640, 1720); g.lineWidth = 7; g.strokeStyle = P.INK; g.fillStyle = "#c8ccd4"; g.beginPath(); g.rect(-8, -200, 16, 200); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -240, 44, 60, 0.3, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#555"; for (let k = -2; k <= 2; k++) { g.fillRect(-28, -250 + k * 16, 56, 5); } g.beginPath(); g.ellipse(0, 0, 70, 18, 0, 0, 7); g.fillStyle = "#9aa0aa"; g.fill(); g.stroke(); g.restore();
    screen(); tag("THE U.S. SENATE", 540, 200, "#fff", pop(T, T_("senate")), 104); tag("1954", 540, 340, PULPY, pop(T, T_("senate") + 0.15), 110);
  }],
  [T_("trial") - 0.05, (t, d, T) => { // "on trial." — gavel slam, comic sweating in the witness chair
    bgImg("senate", t, d, { blur: 5, z0: 1.15, z1: 1.2 }); push(t, d, 540, 960, 1.06, 1.14, T);
    const sk = clamp((T - T_("trial")) / 0.25, 0, 1); shakeAmt = sk > 0.6 && sk < 1 ? 14 : 0;
    lit(540, 1000, 380, () => comic(540, 1000, 1.5, 4, 0.04 * Math.sin(T * 25), T)); sweat(820, 640, 1.5, T); sweat(260, 700, 1.2, T + 0.4);
    stamp("ON TRIAL", 540, 330, sk, REDX, -0.08, 130);
  }],
  [T_("live") - 0.05, (t, d, T) => { // "On live TV." — 1950s family glued to the TV showing the hearing
    bgImg("livingroom", t, d, { z0: 1.0, z1: 1.06 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    lit(540, 900, 330, () => propImg("tv", 540, 900, 640)); const im = PRI.tv; if (im && im.width) { const h = 640, w = h * im.width / im.height; tvPicture(540 - w * 0.32, 900 - h * 0.36, w * 0.5, h * 0.42, T); }
    ch(250, 1900, 0.95, DAD, { expr: "shock", look: 0.4, pose: "cheek" }, 1, T, 50); ch(820, 1900, 0.95, MOM, { expr: "shock", look: -0.4, pose: "cheek" }, -1, T, 51);
    ch(540, 1930, 1.0, BOY, { expr: "nervous", look: 0 }, 1, T, 52);
    screen(); tag("ON LIVE TV!", 540, 220, ELEC, pop(T, T_("live")), 130); tag("●  LIVE", 860, 380, REDX, 0.6 + 0.4 * (Math.floor(T * 3) % 2), 60);
  }],
  [SEG(5), (t, d, T) => { // "Terrified publishers…" — publisher at his drawing table, sweating, comics everywhere
    bgImg("studio", t, d, { z0: 1.02, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T); shakeAmt = 3;
    face(540, 700, 1.85, PUB, { expr: "nervous", look: 0.2, pose: "cheek" }, 1, T, 60); sweat(330, 620, 1.4, T); sweat(760, 560, 1.2, T + 0.5);
    comic(170, 1080, 0.6, 2, -0.3, T); comic(910, 1040, 0.6, 0, 0.25, T);
    screen(); tag("TERRIFIED", 540, 200, "#fff", pop(T, SEG(5)), 120); tag("PUBLISHERS", 540, 340, ELEC, pop(T, T_("publishers")), 120);
    mascotPeek(T, T_("publishers") + 0.2, "shock");
  }],
  [T_("banned") - 0.05, (t, d, T) => { // "even banned the word horror from comic titles." — HORROR crossed out on a cover
    bgImg("studio", t, d, { blur: 5, z0: 1.15, z1: 1.2 }); push(t, d, 540, 1000, 1.04, 1.12, T);
    lit(540, 1000, 420, () => comic(540, 1000, 1.9, 4, -0.05, T)); stamp("COMICS CODE", 540, 1640, (T - T_("banned")) / 0.2, ELEC, -0.05, 96);
    bigX(540, 680, 260, (T - T_("horror")) / 0.35); if (T > T_("titles") - 0.1) tag('NO "HORROR"!', 540, 300, REDX, pop(T, T_("titles") - 0.1), 120);
    screen(); tag("BANNED!", 540, 180, "#fff", pop(T, T_("banned")), 110);
  }],
  [SEG(6), (t, d, T) => { // "Then, decades later," — year card 1954 → 2012 in the archive
    bgImg("archive", t, d, { blur: 6, dark: 0.15, z0: 1.15, z1: 1.2 }); push(t, d, 540, 960, 1.0, 1.08, T);
    calCard(540, 920, 1.3, 1954, 2012, (T - T_("decades")) / 0.9);
    screen(); tag("DECADES LATER", 540, 230, ELEC, pop(T, T_("decades")), 110);
  }],
  [T_("researcher") - 0.05, (t, d, T) => { // "a researcher" — researcher walking into the archive with a flashlight glow
    bgImg("archive", t, d, { z0: 1.0, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.1, T);
    glow(520, 1100, 520, "200,220,255", 0.35);
    ch(520, 1840, 1.15, RES, { expr: "smirk", pose: "point", pointUp: 0.3, look: 0.4 }, 1, T, 70);
    screen(); tag("A RESEARCHER", 540, 200, "#fff", pop(T, T_("researcher")), 110); stamp("2012", 540, 340, (T - T_("researcher") - 0.2) / 0.2, ELEC, -0.06, 100);
  }],
  [T_("opened") - 0.05, (t, d, T) => { // "opened the doctor's secret files." — archive box bursts open, papers fly, glow
    bgImg("files", t, d, { blur: 3, z0: 1.05, z1: 1.12 }); push(t, d, 540, 1000, 1.02, 1.12, T);
    const k = clamp((T - T_("opened")) / 0.4, 0, 1); glow(540, 980, 600 * k + 50, "255,240,180", 0.6 * k);
    lit(540, 1060, 360, () => { g.save(); g.translate(540, 1100); g.lineWidth = 9; g.strokeStyle = P.INK; g.lineJoin = "round";
      g.beginPath(); g.moveTo(-260, -120); g.lineTo(260, -120); g.lineTo(240, 200); g.lineTo(-240, 200); g.closePath(); g.fillStyle = "#9a9a9e"; g.fill(); g.stroke();
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#f4ecd4" : "#e8c77a"; g.fillRect(-220 + i * 85, -150 - (i % 3) * 14, 70, 60); g.strokeRect(-220 + i * 85, -150 - (i % 3) * 14, 70, 60); }
      g.beginPath(); g.moveTo(-260, -120); g.lineTo(260, -120); g.lineTo(250, -60); g.lineTo(-250, -60); g.closePath(); g.fillStyle = "#b4b4b8"; g.fill(); g.stroke();
      g.fillStyle = "#fff"; g.fillRect(-90, 10, 180, 90); g.strokeRect(-90, 10, 180, 90); g.fillStyle = "#2a2a34"; g.font = "700 30px 'DejaVu Sans Mono', monospace"; g.textAlign = "center"; g.fillText("BOX 12", 0, 50); g.fillText("CASES", 0, 84);
      const lk = clamp((T - T_("opened")) / 0.35, 0, 1); g.save(); g.translate(60 + 300 * lk, -150 - 420 * Math.sin(lk * 1.6)); g.rotate(0.9 * lk); g.beginPath(); g.rect(-280, -40, 560, 70); g.fillStyle = "#a8a8ac"; g.fill(); g.stroke(); g.restore();
      g.restore(); });
    for (let i = 0; i < 8; i++) { const kk = clamp((T - T_("opened") - i * 0.07) / 0.9, 0, 1); if (kk <= 0) continue; g.save(); g.translate(540 + (i - 3.5) * 120 * kk, 900 - 520 * Math.sin(kk * 1.4) ); g.rotate((i - 3.5) * 0.3 * kk + T);
      g.fillStyle = "#f4ecd4"; g.fillRect(-60, -80, 120, 160); g.lineWidth = 4; g.strokeStyle = P.INK; g.strokeRect(-60, -80, 120, 160); g.fillStyle = "#666"; for (let l = 0; l < 5; l++) g.fillRect(-45, -60 + l * 26, 90, 6); g.restore(); }
    screen(); stamp("SECRET FILES", 540, 1660, (T - T_("secret")) / 0.2, REDX, -0.06, 110);
  }],
  [SEG(7), (t, d, T) => { // "He'd changed ages," — patient card AGE 15 → 13
    bgImg("files", t, d, { blur: 6, z0: 1.15, z1: 1.2 }); push(t, d, 540, 960, 1.02, 1.1, T);
    fileCard(540, 900, 1.25, T, T_("ages") - 0.1);
    screen(); tag("CHANGED AGES", 540, 230, ELEC, pop(T, T_("changed")), 110);
  }],
  [T_("twisted") - 0.05, (t, d, T) => { // "twisted words," — the quote's words lift, spin and rearrange
    bgImg("files", t, d, { blur: 7, dark: 0.2, z0: 1.2, z1: 1.26 }); push(t, d, 540, 960, 1.0, 1.06, T);
    twistQuote(540, 900, T, T_("twisted"));
    screen(); tag("TWISTED WORDS", 540, 230, REDX, pop(T, T_("twisted")), 110);
  }],
  [T_("turned") - 0.05, (t, d, T) => { // "and turned one boy into five." — one boy splits into five copies
    bgImg("archive", t, d, { blur: 4, z0: 1.1, z1: 1.16 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    const k = clamp((T - T_("five", 0) + 0.1) / 0.45, 0, 1);
    const xs = [540, 320, 760, 130, 950]; for (let i = 4; i >= 0; i--) { if (i > 0 && k <= 0) continue; const x = lerp(540, xs[i], back(k)), s = i === 0 ? 1.05 : lerp(1.05, 0.85, k);
      ch(x, 1640 - (i > 2 ? 60 : i > 0 ? 30 : 0) * k, s * 0.95, BOY, { expr: i === 0 ? "neutral" : ["grin", "shock", "smirk", "nervous"][i - 1], look: (540 - x) / 900 }, x > 540 ? -1 : 1, T, 80 + i); }
    screen(); tag("ONE BOY", 540, 200, "#fff", pop(T, T_("one", 1)), 120); tag("= FIVE BOYS?!", 540, 340, ELEC, pop(T, T_("five", 0)), 120);
  }],
  [SEG(8) - 0.05, (t, d, T) => { // TILLY: "Wait. One boy... into FIVE?" — mascot close-up, five little kid heads orbit
    bgImg("archive", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 170, 2.0, TILLY, { expr: talk3(T, "shock", "talk", "shock"), look: 0, speak: 1 }, 1, T, 40); sweat(330, 640, 1.4, T);
    screen(); tag("WAIT.", 540, 200, "#fff", pop(T, T_("wait")), 120); tag("FIVE?!", 540, 340, ELEC, pop(T, T_("five", 1)), 150);
  }],
  [SEG(9), (t, d, T) => { // "His proof was fake." — the doctor sweats as FAKE is stamped on his PROOF folder
    bgImg("office", t, d, { blur: 6, dark: 0.2, z0: 1.18, z1: 1.24 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(560, 600, 1.9, DOC, { expr: T > T_("fake") ? "gulp" : "nervous", look: 0.3 }, 1, T, 5); sweat(330, 520, 1.4, T); sweat(780, 470, 1.2, T + 0.4);
    folder(540, 1060, 1.15, "PROOF", { rot: -0.05, stamp: "FAKE", k: (T - T_("fake")) / 0.2 });
    screen(); tag("HIS PROOF?", 540, 200, "#fff", pop(T, SEG(9)), 120);
  }],
  [T_("but") - 0.05, (t, d, T) => { // LOOP: "But the fire was real." → frame 0 (same burning comic, same boy)
    hook(t, d, T, 1.12, 1.18, DUR - 0.25);
    screen(); const kk = clamp(1 - (T - (DUR - 0.3)) / 0.12, 0, 1); tag("THE FIRE", 540, 1640, "#fff", kk * pop(T, T_("fire", 1)), 100); tag("WAS REAL.", 540, 1760, FIRE, kk * pop(T, T_("real")), 110);
  }],
];
// ---- realistic backgrounds (Ricks-Clips look): pre-rendered 3D-style images in web/bg/, slow independent parallax ----
const BGK = ["fire","schoolyard","office","senate","livingroom","studio","archive","files","newsstand"];
const BGI = {}; const bgLoad = Promise.all(BGK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "bg/" + k + ".jpg"; BGI[k] = im; })));
const BGAVG = {}; function bgAvg(k) { if (BGAVG[k] !== undefined) return BGAVG[k]; const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d");
  try { x.drawImage(BGI[k], 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; BGAVG[k] = `${d[0]},${d[1]},${d[2]}`; } catch (e) { BGAVG[k] = null; } return BGAVG[k]; }
function bgImg(k, t, d, o = {}) { screen(); const im = BGI[k]; CURBG = bgAvg(k); const kk = clamp(t / Math.max(d, 0.1), 0, 1); const z = lerp(o.z0 ?? 1.0, o.z1 ?? 1.05, kk) * (o.s ?? 1);
  const dx = (o.pan ?? 0.5) * (kk - 0.5) * 50; g.save(); if (o.blur) g.filter = `blur(${o.blur}px)`; const w = 1188 * z, h = 2112 * z;
  if (im && im.naturalWidth) g.drawImage(im, 540 - w / 2 + dx + (o.x ?? 0), 960 - h / 2 + (o.y ?? 0), w, h); else { g.fillStyle = "#2a2440"; g.fillRect(0, 0, W, H); } g.restore();
  if (o.dark) { g.fillStyle = `rgba(12,8,22,${o.dark})`; g.fillRect(0, 0, W, H); }
  const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = fl; g.fillRect(0, 0, W, H); }

// ---- REALISTIC PROPS (owner, 2026-12-08): cut-out 3D-style object images from tools/props.py in web/props/ ----
const PRK = ["tv", "camera", "mic", "box"]; const PRI = {};
const prLoad = Promise.all(PRK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "props/" + k + ".png"; PRI[k] = im; })));
// propImg(k, x, y, h, {rot, sx, ctx, shadow}): draw prop k centred on (x, y), h px tall, soft contact shadow; ctx defaults to the global g
function propImg(k, x, y, h, o = {}) { const im = PRI[k]; if (!im || !im.width) return; const c = o.ctx || g; const w = h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, 1);
  if (o.shadow !== false) { c.shadowColor = "rgba(8,4,18,0.45)"; c.shadowBlur = h * 0.08; c.shadowOffsetX = h * 0.03; c.shadowOffsetY = h * 0.05; }
  c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (electric blue accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(kids|fire|comic|comics|thousand|bonfire|doctor|marijuana|nursery|criminals|proof|senate|trial|tv|terrified|horror|banned|decades|researcher|secret|files|ages|twisted|five|fake|real)$/i;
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
  const fl = [T_("trial") + 0.05, T_("opened") + 0.1, T_("fake") + 0.02].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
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
