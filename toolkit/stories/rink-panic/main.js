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
    if (opts.skates) g.translate(0, -36); bodyFront(new Pen(g), o, { mode: "stand", seed, blink: blink(T, seed), tilt: 0, ...opts }); if (opts.skates) skatesLocal(g, o, T); g.restore(); return; }
  g.save(); g.translate(x, y);
  if (!opts.noShadow) P.shadow(g, 0, 0, 120 * s, 0.22);
  // MOVEMENT (2026-12-08): entrance squash & stretch on every cut, breathing, a bob on the beats of the speaker's own line, optional spin
  const ke = clamp(SHOT_T / 0.28, 0, 1), sq = 1 - 0.14 * (1 - ke) * Math.cos(ke * Math.PI * 2.2), br = 1 + 0.012 * Math.sin(T * 3.1 + seed);
  const bob = opts.speak ? 22 * amp(T) * s : 0;
  g.translate(0, -bob); if (opts.spin) g.rotate(Math.sin(T * 14) * 0.18 * opts.spin); g.scale(1 / Math.sqrt(sq * br), sq * br);
  const M = g.getTransform(); g.restore();
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, 1080, 1920); oc.setTransform(M); oc.scale(s * flip, s); oc.translate(-300, -975);
  const idle = opts.mode === "march" || opts.mode === "stroll" ? 0 : 0.025 * Math.sin(T * 2.1 + seed * 1.7);
  if (opts.skates) oc.translate(0, -36);
  bodyFront(new Pen(oc), o, { mode: "stand", seed, blink: blink(T, seed), tilt: idle, headTilt: idle * 1.5, ...opts });
  if (opts.skates) skatesLocal(oc, o, T);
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


// « Why Were Roller Skates Blamed for Divorces? » — the 1880s roller-rink craze (peak 1885). The New York Times (May 18, 1885, via
// American Heritage "1885: one hundred years ago"): "Elopements, betrayals, bigamous marriages, and other social transgressions" were
// traced to rinks; "The rink is too often a place in which good-looking scoundrels do a great deal of harm." Doctors: skating "is
// injurious to young and undeveloped persons of the weaker sex"; one citizen proposed making it illegal for both sexes to occupy rinks
// at the same time. Preachers called rinks "pits of perdition" (Carlisle Weekly Herald, 1885, via National Geographic). Feb 1885: a
// Bucyrus, Ohio heiress eloped with a roller-skating instructor (Cincinnati Commercial, via Cincinnati Magazine). Scientific American,
// April 1885: "considerable inquiry has failed to elicit any facts showing that roller skating, temperately indulged in, does any harm".
// Structure: "RUMOUR MILL → LAB TEST": a snowball of accusations (each one bigger) that one investigator pops at the end; loop:
// "...wrecked was your knees" → frame 0 (the same rolling skate close-up, MARRIAGE WRECKER?!).
// Palette: 1880s gaslit rink — amber light, teal walls, red-white-blue bunting, maple floor. Caption accent: VIOLET. Music: quirky_01.

const VIOLET = "#c59bff", AMBER = "#ffc65a", TEAL = "#2fb3a8", BRICK = "#d8443a", IVORY = "#fff4e0", GOLD = "#ffd27a",
  REDX = "#e0303a", GREEN = "#3fbf5a", CREAM = "#f6eed8", MAPLE = "#e0a860";
const ACC = VIOLET, TERRA = BRICK, SUNY = AMBER, COBALT = TEAL, OLIVE = GREEN, CYAN = VIOLET;

// MASCOT "TILLY" (channel identity — never change her design)
const TILLY = { jacket: "#1fa3a0", pants: "#2a3550", boots: "#f4f1ea", hat: "tuque", cap: "#ff7a2a", cuff: "#e85d1a", knot: "#ffd23a", hair: "#6a3a1e", longHair: "#6a3a1e", glasses: true, skin: "#f2c8a8", build: "kid" };
function mascotPeek(T, t0, expr = "shock") { const k = clamp((T - t0) / 0.3, 0, 1); if (k <= 0) return; screen();
  const y = lerp(2300, 1960, back(k)); ch(900, y, 0.9, TILLY, { expr, pose: "chin", look: -0.6, noShadow: true }, -1, T, 40); }
// 1880s cast
const DANDY = { jacket: "#c8402e", pants: "#2a2a3a", boots: "#1a1414", hat: "bowler", cap: "#2a2420", band: "#111", hair: "#3a2414", moustache: "#3a2414", tie: "#1a1414", shirt: "#ffffff", skin: "#f2c8a8" };
const LADY = { jacket: TEAL, dress: "#3ac0b4", pants: "#3ac0b4", boots: "#2a1a14", hat: "picture", cap: "#f4e8d0", band: BRICK, plume: "#ffffff", hair: "#8a4a22", skin: "#f6d4bc" };
const LADY2 = { jacket: "#e8a0b8", dress: "#f2b8c8", pants: "#f2b8c8", boots: "#5a2a3a", hat: "bonnet", hair: "#2a1a10", longHair: "#2a1a10", skin: "#e8b890" };
const HUSBAND = { jacket: "#3a4a6a", pants: "#3a4a6a", boots: "#111", hat: "hair", hair: "#5a3a20", sideburns: "#5a3a20", tie: "#8a1a2a", shirt: "#ffffff", skin: "#f0c0a0" };
const BIGAMIST = { jacket: "#6a4a2a", pants: "#4a3a2a", boots: "#111", hat: "bowler", cap: "#4a3a2a", band: "#111", hair: "#2a1a10", moustache: "#2a1a10", tie: GOLD, shirt: "#ffffff", skin: "#f2c8a8", build: "stout" };
const EDITOR = { jacket: "#2a2a30", pants: "#2a2a30", boots: "#111", hat: "bald", hair: "#d8d8dc", glasses: true, tie: "#ffffff", shirt: "#ffffff", skin: "#f0c8a8", sideburns: "#d8d8dc", build: "stout" };
const PREACHER = { jacket: "#16141c", pants: "#16141c", boots: "#111", hat: "bald", hair: "#e8e8ec", beard: "#e8e8ec", tie: "#ffffff", shirt: "#ffffff", skin: "#f0c0a0" };
const DOCTOR = { jacket: "#4a4a52", pants: "#2a2a30", boots: "#111", hat: "tophat", cap: "#1a1414", hair: "#7a7a80", glasses: true, sideburns: "#7a7a80", tie: "#1a1414", shirt: "#ffffff", skin: "#f2c8a8" };
const CITIZEN = { jacket: "#5a6a3a", pants: "#3a3a2a", boots: "#111", hat: "bowler", cap: "#1a1a1a", band: "#111", hair: "#8a6a4a", moustache: "#8a6a4a", tie: "#1a1414", shirt: "#ffffff", skin: "#f0c8a8", glasses: true };
const HEIRESS = { jacket: "#f4e0a0", dress: "#fff0c0", pants: "#fff0c0", boots: "#c8a860", hat: "picture", cap: "#fff8e8", band: VIOLET, plume: "#ffd0f0", hair: "#e8c070", skin: "#f6d4bc" };
const COACH = { jacket: "#f2f2f2", pants: "#1a2a5a", boots: "#111", hat: "hair", hair: "#1a1410", moustache: "#1a1410", tie: BRICK, shirt: "#ffffff", skin: "#e8b890" };
const FATHER = { jacket: "#2a3a2a", pants: "#2a2a2a", boots: "#111", hat: "bald", hair: "#9a9aa0", beard: "#9a9aa0", tie: GOLD, shirt: "#ffffff", skin: "#f0b8a0", build: "stout" };
const PROF = { jacket: "#e8e8e4", pants: "#3a3a44", boots: "#111", hat: "bald", hair: "#c8c0b8", glasses: true, sideburns: "#c8c0b8", tie: "#2a4a8a", shirt: "#ffffff", skin: "#f2c8a8" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
function glow(x, y, r, col = "255,210,120", a = 0.5) { const rg = g.createRadialGradient(x, y, r * 0.05, x, y, r); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
// roller skates under a front-view character (local body coords, sole y = 975 after the -36 lift): plate + two boxwood wheels per foot
function skatesLocal(c, o, T) { const fxo = o.dress ? 32 : 56; c.save(); c.lineWidth = 5; c.strokeStyle = P.INK;
  for (const sd of [-1, 1]) { const cx = 300 + sd * fxo + sd * 12;
    c.beginPath(); c.roundRect(cx - 34, 976, 68, 12, 4); c.fillStyle = "#5a3a22"; c.fill(); c.stroke();
    for (const wx of [-22, 22]) { c.beginPath(); c.arc(cx + wx, 998, 13, 0, 7); c.fillStyle = MAPLE; c.fill(); c.stroke();
      const a = T * 18 + wx; c.beginPath(); c.moveTo(cx + wx - 9 * Math.cos(a), 998 - 9 * Math.sin(a)); c.lineTo(cx + wx + 9 * Math.cos(a), 998 + 9 * Math.sin(a)); c.lineWidth = 3; c.stroke(); c.lineWidth = 5; } }
  c.restore(); }
// a skater gliding: lean + sway; x, y feet
const skater = (x, y, s, o, opts, flip, T, seed) => ch(x, y, s, o, { skates: true, tilt: (opts.lean ?? 0.12) * flip + 0.04 * Math.sin(T * 3 + seed), ...opts }, flip, T, seed);
// cartoon side-view skate (fallback if the real prop is missing)
function skateToon(x, y, s, rot = 0, T = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth = 7; g.strokeStyle = P.INK; g.lineJoin = "round";
  g.beginPath(); g.roundRect(-170, -40, 340, 34, 10); g.fillStyle = "#7a4a22"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-150, -40); g.lineTo(-120, -150); g.lineTo(60, -150); g.quadraticCurveTo(150, -120, 160, -40); g.closePath(); g.fillStyle = "#4a2a1a"; g.fill(); g.stroke();
  for (const sx of [-80, 30]) { g.fillStyle = "#c89a5a"; g.fillRect(sx, -130, 40, 90); g.strokeRect(sx, -130, 40, 90); }
  for (const wx of [-120, -50, 50, 120]) { g.beginPath(); g.arc(wx, 20, 30, 0, 7); g.fillStyle = MAPLE; g.fill(); g.stroke(); const a = T * 16 + wx; g.beginPath(); g.moveTo(wx - 22 * Math.cos(a), 20 - 22 * Math.sin(a)); g.lineTo(wx + 22 * Math.cos(a), 20 + 22 * Math.sin(a)); g.stroke(); }
  g.restore(); }
function skate(x, y, h, rot = 0, T = 0) { if (PRI.skate && PRI.skate.naturalWidth) propImg("skate", x, y + 4 * Math.sin(T * 30), h, { rot }); else skateToon(x, y, h / 360, rot, T); }
// gold ring that snaps in two (k 0..1 = split)
function ring(x, y, h, k, T) { const im = PRI.ring; g.save(); g.translate(x, y); g.rotate(0.2 * Math.sin(T * 3));
  for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd < 0 ? -h : 0, -h, h, 2 * h); g.clip(); g.translate(sd * 60 * k, 30 * k * (sd > 0 ? 1 : -0.5)); g.rotate(sd * 0.5 * k);
    if (im && im.naturalWidth) propImg("ring", 0, 0, h, { shadow: false }); else { g.beginPath(); g.ellipse(0, 0, h * 0.42, h * 0.32, 0, 0, 7); g.lineWidth = h * 0.12; g.strokeStyle = GOLD; g.stroke(); }
    g.restore(); }
  if (k > 0) { g.save(); g.strokeStyle = "#fff"; g.lineWidth = 8; g.globalAlpha = clamp(1 - k, 0, 1); for (let i = 0; i < 6; i++) { const a = i * 1.05; g.beginPath(); g.moveTo(40 * Math.cos(a), 40 * Math.sin(a)); g.lineTo(140 * Math.cos(a) * (0.6 + k), 140 * Math.sin(a) * (0.6 + k)); g.stroke(); } g.restore(); }
  g.restore(); }
// red-white-blue bunting swag across the top
function bunting(y, T, n = 7) { g.save(); g.lineWidth = 5; g.strokeStyle = P.INK; const cols = [BRICK, "#ffffff", "#2a4a9a"];
  for (let i = 0; i < n; i++) { const x0 = -80 + i * (1240 / n), x1 = x0 + 1240 / n, sag = 70 + 6 * Math.sin(T * 2 + i);
    g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); g.lineTo(x1, y - 4); g.quadraticCurveTo((x0 + x1) / 2, y + sag * 1.2, x0, y - 4); g.closePath(); g.fillStyle = cols[i % 3]; g.fill(); g.stroke(); }
  g.restore(); }
// gilt wedding portrait of a couple; crack 0..1
function portrait(x, y, s, crack, T) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-300, -380, 600, 760); g.fillStyle = "#e8dcc0"; g.fill(); g.restore();
  g.save(); g.beginPath(); g.rect(x - 300 * s, y - 380 * s, 600 * s, 760 * s); g.clip();
  const sp = 40 * crack; ch(x - 120 * s - sp, y + 520 * s, 0.75 * s, HUSBAND, { expr: crack > 0.3 ? "shock" : "smile", look: 0.4, noShadow: true }, 1, T, 61); ch(x + 120 * s + sp, y + 520 * s, 0.75 * s, { ...LADY, hat: "hair", longHair: "#8a4a22", hair: "#8a4a22" }, { expr: crack > 0.3 ? "stern" : "smile", look: -0.4, noShadow: true }, -1, T, 62);
  g.restore(); g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = "round";
  g.lineWidth = 46; g.strokeStyle = "#c8962a"; g.strokeRect(-300, -380, 600, 760); g.lineWidth = 8; g.strokeStyle = P.INK; g.strokeRect(-326, -406, 652, 812); g.strokeRect(-274, -354, 548, 708);
  if (crack > 0) { g.beginPath(); const pts = [[10, -400], [-30, -250], [40, -120], [-20, 20], [30, 160], [-10, 400]]; const n = Math.ceil(pts.length * clamp(crack, 0, 1));
    pts.slice(0, n).forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.lineWidth = 14; g.strokeStyle = "#111"; g.stroke(); g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); }
  g.restore(); }
// newspaper "THE NEW-YORK TIMES", May 18, 1885 (x, y) centre, 640 x 860 at s = 1
function nyt(x, y, s, head = "", hk = 1, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-320, -430, 640, 860); g.fillStyle = "#f2ead6"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = "#1a1414"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 52px 'DejaVu Serif', serif"; g.fillText("The New-York Times", 0, -355);
  g.fillRect(-290, -305, 580, 6); g.font = "700 28px 'DejaVu Serif', serif"; g.fillText("NEW YORK, MONDAY, MAY 18, 1885", 0, -278); g.fillRect(-290, -254, 580, 3);
  if (head) { g.save(); const k = clamp(hk, 0, 1.3); g.translate(0, -165); g.scale(k, k); g.font = "900 70px 'DejaVu Serif', serif"; g.fillStyle = BRICK; head.split("\n").forEach((l, i, a) => g.fillText(l, 0, (i - (a.length - 1) / 2) * 80)); g.restore(); }
  g.fillStyle = "rgba(26,20,20,0.55)"; for (let c = 0; c < 2; c++) for (let l = 0; l < 12; l++) g.fillRect(-290 + c * 300, -40 + l * 34, 270 - ((l * 7 + c * 3) % 5) * 22, 12);
  g.beginPath(); g.rect(-130, 120, 260, 190); g.fillStyle = "#e4dac2"; g.fill(); g.lineWidth = 4; g.stroke();
  g.save(); g.translate(0, 260); g.lineWidth = 6; g.strokeStyle = "#3a3030"; for (const wx of [-60, -20, 20, 60]) { g.beginPath(); g.arc(wx, 20, 14, 0, 7); g.stroke(); } g.fillStyle = "#3a3030"; g.fillRect(-80, -10, 160, 14); g.restore();
  g.restore(); }
// cartoon flames rising from the rink floor ("pits of perdition")
function hellfire(T, y, k = 1, n = 9) { for (let i = 0; i < n; i++) { const x = 60 + i * (960 / (n - 1)); P.flame(g, x, y + 20 * Math.sin(i * 2), k * (180 + 90 * Math.sin(T * 7 + i * 1.7)), T + i); }
  glow(540, y - 100, 700, "255,120,40", 0.35 * k); }
function hearts(T, x, y, n = 4) { for (let i = 0; i < n; i++) { const k = (T * 0.6 + i / n) % 1; tag("♥", x - 150 + i * 100, y - k * 400, "#ff6a8a", Math.sin(k * Math.PI), 80); } }
function stars(x, y, r, T) { for (let i = 0; i < 4; i++) { const a = T * 5 + i * 1.57; tag("★", x + r * Math.cos(a), y + r * 0.35 * Math.sin(a), GOLD, 1, 60); } }
// magnifying glass
function magnifier(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 10; g.strokeStyle = P.INK;
  g.save(); g.translate(70, 70); g.rotate(0.8); g.beginPath(); g.roundRect(-18, 0, 36, 160, 12); g.fillStyle = "#7a4a22"; g.fill(); g.stroke(); g.restore();
  g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fillStyle = "rgba(200,240,255,0.25)"; g.fill(); g.lineWidth = 18; g.strokeStyle = "#c8962a"; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.arc(-30, -30, 40, 3.6, 4.6); g.lineWidth = 10; g.strokeStyle = "rgba(255,255,255,0.8)"; g.stroke(); g.restore(); }
// speech-free shrug sign: "?" over hands
function divider(x, y0, y1) { g.save(); g.lineWidth = 16; g.strokeStyle = P.INK; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.lineWidth = 9; g.strokeStyle = BRICK; g.setLineDash([30, 22]); g.stroke(); g.restore();
  for (const yy of [y0, y1]) { g.beginPath(); g.arc(x, yy, 22, 0, 7); g.fillStyle = GOLD; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); } }

// Scientific American weekly (cartoon cover: masthead, date, engraving of a skate), (x, y) centre, 640 x 860 at s = 1
function mag(x, y, s, rot = 0, T = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = "round";
  g.beginPath(); g.rect(-320, -430, 640, 860); g.fillStyle = "#efe6cc"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = "#1a1414"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 64px 'DejaVu Serif', serif"; g.fillText("SCIENTIFIC", 0, -360); g.fillText("AMERICAN", 0, -290);
  g.fillRect(-290, -245, 580, 5); g.font = "700 28px 'DejaVu Serif', serif"; g.fillText("NEW YORK, APRIL 18, 1885", 0, -218); g.fillRect(-290, -195, 580, 3);
  g.beginPath(); g.rect(-260, -170, 520, 380); g.fillStyle = "#e4dac2"; g.fill(); g.lineWidth = 4; g.stroke(); g.restore();
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.rect(-256, -166, 512, 372); g.clip(); g.filter = "grayscale(1) contrast(1.3)"; skateToon(0, 60, 1.0, 0, 0); g.filter = "none"; g.restore();
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = "rgba(26,20,20,0.55)"; for (let c = 0; c < 2; c++) for (let l = 0; l < 5; l++) g.fillRect(-290 + c * 300, 250 + l * 34, 270 - ((l * 7 + c * 3) % 5) * 22, 12); g.restore(); }
function plaster(x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth = 5; g.strokeStyle = P.INK;
  for (const r of [0, Math.PI / 2]) { g.save(); g.rotate(r); g.beginPath(); g.roundRect(-55, -18, 110, 36, 14); g.fillStyle = "#f2c89a"; g.fill(); g.stroke(); g.restore(); } g.restore(); }
// the hook / loop frame: low close-up of a roller skate rolling straight at the camera, a wedding ring snapping, shock text
function hook(t, d, T, endPop) {
  bgImg("rinklow", t, d, { z0: 1.12, z1: 1.18, blur: 3, pan: 3 });
  cam(540, 1000, 1.04 + 0.03 * Math.sin(T * 1.9), 0.04 * Math.sin(T * 2.6), T);
  glow(540, 1050, 760, "255,200,110", 0.4); speedLines(T, 12, "rgba(255,236,200,0.6)", 1);
  lit(540, 1150, 380, () => skate(540 + 50 * Math.sin(T * 2.3), 1150, 560, -0.08 + 0.06 * Math.sin(T * 5), T));
  ring(830, 620, 230, 0.5 + 0.5 * Math.sin(T * 3.1), T); sparkle(240, 760, 120, T, GOLD);
  screen(); const k = endPop !== undefined ? pop(T, endPop) : 1;
  tag("MARRIAGE", 540, 200, "#fff", k * (1 + 0.03 * Math.sin(T * 7)), 140); tag("WRECKER?!", 540, 360, VIOLET, k * (1 + 0.04 * Math.sin(T * 7 + 1)), 150);
}

const SHOTS = [
  [0, (t, d, T) => hook(t, d, T)],
  [T_("blamed", 0) - 0.08, (t, d, T) => { // "were once blamed" — the 1885 rink: couples gliding arm in arm
    bgImg("rink", t, d, { z0: 1.02, z1: 1.08 }); push(t, d, 540, 1000, 1.0, 1.08, T); bunting(150, T);
    skater(900 - 260 * t, 1760, 0.95, DANDY, { expr: "grin", look: -0.4, pose: "give" }, -1, T, 3); skater(1060 - 260 * t, 1800, 0.95, LADY, { expr: "smile", look: -0.4, pose: "give" }, -1, T, 4);
    skater(150 + 200 * t, 1880, 1.05, HUSBAND, { expr: "grin", look: 0.4, pose: "cheer" }, 1, T, 5);
    screen(); stamp("1885", 820, 520, (t - 0.1) / 0.2, BRICK, 0.1, 110); tag("BLAMED!", 540, 240, VIOLET, pop(T, T_("blamed", 0)), 140);
  }],
  [T_("marriages") - 0.12, (t, d, T) => { // "for wrecking marriages." — wedding portrait cracking down the middle, ring snapping
    bgImg("parlor", t, d, { blur: 5, z0: 1.12, z1: 1.18, dark: 0.1 }); push(t, d, 540, 960, 1.02, 1.1, T);
    const k = clamp((T - T_("marriages")) / 0.35, 0, 1); lit(540, 760, 420, () => portrait(540, 760, 1.0, k, T));
    ring(540, 1520, 200, k, T); if (k > 0 && k < 0.5) shakeAmt = 10;
    screen(); tag("WRECKED", 540, 200, REDX, pop(T, T_("wrecking")), 130); tag("MARRIAGES!", 540, 330, "#fff", pop(T, T_("marriages")), 120);
  }],
  [SEG(1) - 0.04, (t, d, T) => { // "Elopements!" — a couple zooming out of the rink hand in hand, hearts trailing
    bgImg("rink", t, d, { z0: 1.06, z1: 1.14, pan: 3, blur: 2 }); push(t, d, 540, 1000, 1.02, 1.1, T); speedLines(T, 10, "rgba(255,240,210,0.6)", -1);
    const x = lerp(250, 760, t / d); skater(x - 150, 1820, 1.15, COACH, { expr: "grin", look: 0.6, pose: "give", lean: 0.25 }, 1, T, 7); skater(x + 120, 1800, 1.1, LADY2, { expr: "laugh", look: 0.6, pose: "give", lean: 0.25 }, 1, T, 8);
    hearts(T, x, 900); screen(); tag("ELOPEMENTS!", 540, 230, VIOLET, pop(T, SEG(1)), 130);
  }],
  [T_("betrayals") - 0.08, (t, d, T) => { // "Betrayals!" — husband close-up, gasping; his wife skating with a dandy behind him
    bgImg("rink", t, d, { blur: 5, z0: 1.12, z1: 1.18 }); push(t, d, 540, 900, 1.04, 1.12, T);
    skater(780 - 120 * t, 1350, 0.6, DANDY, { expr: "smirk", look: -0.4, pose: "give" }, -1, T, 3); skater(900 - 120 * t, 1370, 0.6, LADY, { expr: "grin", look: -0.4, pose: "give" }, -1, T, 4);
    face(320, 560, 1.7, HUSBAND, { expr: "shock", look: 0.6 }, 1, T, 5); sweat(130, 520, 1.3, T);
    screen(); tag("BETRAYALS!", 540, 210, REDX, pop(T, T_("betrayals")), 130);
  }],
  [T_("secret") - 0.08, (t, d, T) => { // "Even secret second wives!" — a stout bigamist between two glaring wives
    bgImg("rink", t, d, { z0: 1.04, z1: 1.1, dark: 0.1 }); push(t, d, 540, 1000, 1.0, 1.08, T); bunting(120, T);
    skater(540, 1780, 1.15, BIGAMIST, { expr: "gulp", look: Math.sin(T * 6) * 0.7 }, 1, T, 9); sweat(400, 900, 1.2, T); sweat(690, 860, 1.0, T + 0.4);
    skater(200, 1830, 1.05, LADY, { expr: "stern", look: 0.6, pose: "point" }, 1, T, 10); skater(880, 1830, 1.05, LADY2, { expr: "stern", look: -0.6, pose: "point" }, -1, T, 11);
    angry(250, 700, 1.1, T); angry(830, 700, 1.1, T + 0.3);
    screen(); tag("SECRET", 540, 220, "#fff", pop(T, T_("secret")), 120); tag("SECOND WIVES!", 540, 360, VIOLET, pop(T, T_("wives")), 120); stamp("WIFE #1", 220, 560, (T - T_("second")) / 0.2, BRICK, -0.12, 60); stamp("WIFE #2", 860, 560, (T - T_("wives")) / 0.2, BRICK, 0.12, 60);
  }],
  [SEG(2) - 0.04, (t, d, T) => { // "The New York Times blamed it all" — editor close-up in the newsroom, typing furiously
    bgImg("times", t, d, { blur: 4, z0: 1.1, z1: 1.16 }); push(t, d, 540, 950, 1.02, 1.1, T); glow(540, 900, 700, "255,200,120", 0.35);
    face(540, 520, 1.8, EDITOR, { expr: T > T_("blamed", 1) - 0.05 ? "shout" : "stern", look: 0 }, 1, T, 70); sweat(300, 520, 1.2, T);
    lit(540, 1420, 320, () => nyt(540, 1450 + 6 * Math.sin(T * 14), 0.6, "", 0, 0.05 * Math.sin(T * 9)));
    screen(); tag("NEW YORK TIMES", 540, 200, "#fff", pop(T, T_("new")), 110); stamp("MAY 1885", 820, 360, (t - 0.25) / 0.2, BRICK, 0.1, 70);
  }],
  [T_("blamed", 1) - 0.06, (t, d, T) => { // "blamed it all" — classic spinning front page: ELOPEMENTS! BETRAYALS!
    bgImg("times", t, d, { blur: 7, z0: 1.18, z1: 1.24, dark: 0.2 }); push(t, d, 540, 960, 1.02, 1.1, T);
    const k = clamp(t / 0.4, 0, 1); glow(540, 900, 760, "255,220,150", 0.45);
    lit(540, 900, 450, () => nyt(540, 900, lerp(0.2, 1.15, easeOut(k)), "ELOPEMENTS!\nBETRAYALS!", 1, (1 - easeOut(k)) * 9));
    screen(); tag("BLAMED IT ALL", 540, 230, "#fff", pop(T, T_("blamed", 1) + 0.2), 110);
  }],
  [T_("skating", 0) - 0.08, (t, d, T) => { // "on the skating rink." — headline slams down over the rink: BLAME THE RINK!
    bgImg("rink", t, d, { z0: 1.0, z1: 1.06, dark: 0.15 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    skater(250 + 120 * t, 1850, 0.8, DANDY, { expr: "grin", look: 0.4, pose: "cheer" }, 1, T, 3); skater(820 - 120 * t, 1850, 0.8, LADY, { expr: "smile", look: -0.4 }, -1, T, 4);
    const k = clamp(t / 0.25, 0, 1); lit(540, 820, 420, () => nyt(540, lerp(-500, 820, easeOut(k)), 0.95, "BLAME\nTHE RINK!", pop(T, T_("rink", 0)), lerp(0.6, -0.04, easeOut(k))));
    if (k >= 1 && t < 0.45) shakeAmt = 8;
  }],
  [SEG(3) - 0.05, (t, d, T) => { // PREACHER: "These rinks are pits of perdition!" — pulpit close-up, fist up, shouting
    bgImg("church", t, d, { blur: 5, z0: 1.14, z1: 1.2 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 540, 1.95, PREACHER, { expr: talk3(T, "yell", "talk", "stern"), look: 0, speak: 1, pose: "cheer" }, 1, T, 71); angry(800, 360, 1.4, T);
    if (T > T_("pits")) shakeAmt = 7;
    screen(); tag('"THESE RINKS', 540, 200, "#fff", pop(T, SEG(3)), 100); tag("ARE PITS", 540, 330, AMBER, pop(T, T_("pits")), 110);
  }],
  [T_("perdition") - 0.1, (t, d, T) => { // "of perdition!" — the rink floor bursts into cartoon hellfire, skaters panicking
    bgImg("rink", t, d, { z0: 1.06, z1: 1.12, dark: 0.3 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    skater(300, 1700 - 30 * Math.abs(Math.sin(T * 9)), 0.95, DANDY, { expr: "shock", look: 0.4, pose: "cheer", spin: 0.5 }, 1, T, 3); skater(780, 1720 - 30 * Math.abs(Math.sin(T * 9 + 1)), 0.95, LADY, { expr: "shock", look: -0.4, pose: "cheer", spin: 0.5 }, -1, T, 4);
    hellfire(T, 1900, clamp(t / 0.3, 0, 1)); shakeAmt = 6;
    screen(); tag('PERDITION!"', 540, 240, "#ff8a3a", pop(T, T_("perdition")), 130);
  }],
  [SEG(4) - 0.04, (t, d, T) => { // "Doctors warned skates were dangerous" — doctor pointing at a skate on his desk, DANGER label
    bgImg("doctor", t, d, { z0: 1.04, z1: 1.1, blur: 2 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(330, 1780, 1.15, DOCTOR, { expr: talk(T, "shout", "stern"), look: 0.6, pose: "point" }, 1, T, 72);
    lit(790, 1300, 260, () => skate(790, 1300, 300, 0.1 * Math.sin(T * 4), T)); noSign(790, 1290, 230, (T - T_("dangerous")) / 0.25);
    screen(); tag("DOCTORS", 540, 210, "#fff", pop(T, SEG(4)), 120); tag("WARNED!", 540, 350, AMBER, pop(T, T_("warned")), 120); 
  }],
  [T_("dangerous") - 0.08, (t, d, T) => { // "dangerous" — the skate as a menace: close-up, red no-sign, warning flash
    bgImg("doctor", t, d, { blur: 6, z0: 1.16, z1: 1.22, dark: 0.15 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    glow(540, 1000, 700, "255,80,60", 0.3 + 0.15 * Math.sin(T * 12));
    lit(540, 1000, 380, () => skate(540, 1000, 520, -0.1 + 0.05 * Math.sin(T * 6), T)); noSign(540, 980, 360, (T - T_("dangerous") - 0.1) / 0.25);
    screen(); tag("DANGEROUS!", 540, 260, REDX, pop(T, T_("dangerous")), 130);
  }],
  [T_("weaker") - 0.1, (t, d, T) => { // "for the weaker sex." — a lady skates past the doctor, perfectly fine, smirking
    bgImg("rink", t, d, { z0: 1.02, z1: 1.08, pan: 3 }); push(t, d, 540, 1000, 1.0, 1.08, T); bunting(140, T);
    ch(220, 1860, 1.0, DOCTOR, { expr: "shock", look: 0.6, pose: "cheek" }, 1, T, 72);
    skater(lerp(1000, 640, easeOut(clamp(t / 0.6, 0, 1))), 1800, 1.15, LADY, { expr: "smirk", look: -0.5, pose: "cheer", lean: -0.15 }, -1, T, 4); sparkle(640, 800, 160, T, VIOLET);
    screen(); tag('"THE WEAKER SEX"', 540, 230, VIOLET, pop(T, T_("weaker")), 100);
  }],
  [SEG(5) - 0.04, (t, d, T) => { // "One man wanted men and women" — a citizen at the town-hall bench, finger raised
    bgImg("hall", t, d, { z0: 1.04, z1: 1.1, blur: 2 }); push(t, d, 540, 980, 1.0, 1.08, T);
    face(540, 560, 1.7, CITIZEN, { expr: talk(T, "shout", "stern"), look: 0, pose: "point", pointUp: 0.9 }, 1, T, 73);
    screen(); tag("ONE MAN", 540, 210, "#fff", pop(T, SEG(5)), 130); mascotPeek(T, SEG(5) + 0.3, "dazed");
  }],
  [T_("men") - 0.06, (t, d, T) => { // "men and women" — a gent and a lady face to face, MEN | WOMEN
    bgImg("rink", t, d, { blur: 5, z0: 1.12, z1: 1.18 }); push(t, d, 540, 950, 1.02, 1.1, T);
    face(280, 640, 1.3, DANDY, { expr: "grin", look: 0.7 }, 1, T, 3); face(800, 660, 1.3, LADY, { expr: "smile", look: -0.7 }, -1, T, 4); hearts(T, 540, 900, 3);
    screen(); tag("MEN", 280, 230, TEAL, pop(T, T_("men")), 120); tag("WOMEN", 800, 230, VIOLET, pop(T, T_("women")), 120);
  }],
  [T_("banned") - 0.1, (t, d, T) => { // "banned from skating together." — rink split by a rope: men left, women right, a couple crossed out
    bgImg("rink", t, d, { z0: 1.0, z1: 1.06 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    skater(170, 1860, 0.85, DANDY, { expr: "pained", look: 0.5 }, 1, T, 3); skater(360, 1800, 0.8, HUSBAND, { expr: "pained", look: 0.5 }, 1, T, 5);
    skater(720, 1800, 0.8, LADY2, { expr: "pained", look: -0.5 }, -1, T, 8); skater(910, 1860, 0.85, LADY, { expr: "pained", look: -0.5 }, -1, T, 4);
    divider(540, 900, 1900); noSign(540, 640, 170, (T - T_("together")) / 0.25);
    screen(); tag("BANNED", 540, 220, REDX, pop(T, T_("banned")), 140); tag("TOGETHER!", 540, 380, "#fff", pop(T, T_("together")), 110);
  }],
  [SEG(6) - 0.04, (t, d, T) => { // "Then an Ohio heiress" — rich heiress in her parlor, jewels sparkling, OHIO
    bgImg("parlor", t, d, { z0: 1.04, z1: 1.1 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(540, 1830, 1.25, HEIRESS, { expr: "smile", look: 0.2, pose: "chin" }, 1, T, 74); sparkle(540, 760, 230, T, GOLD);
    screen(); bigNum("OHIO", AMBER, "", pop(T, T_("ohio")), 260); tag("HEIRESS $$$", 540, 450, VIOLET, pop(T, T_("heiress")), 100);
  }],
  [T_("eloped") - 0.1, (t, d, T) => { // "eloped" — the heiress and a man skating to a night train, hand in hand
    bgImg("station", t, d, { z0: 1.04, z1: 1.12, pan: 3 }); push(t, d, 540, 1000, 1.0, 1.08, T); speedLines(T, 8, "rgba(255,240,210,0.5)", -1);
    const x = lerp(260, 640, t / d); skater(x - 130, 1840, 1.0, COACH, { expr: "grin", look: 0.6, pose: "give", lean: 0.25 }, 1, T, 75); skater(x + 120, 1830, 1.0, HEIRESS, { expr: "laugh", look: 0.6, pose: "give", lean: 0.25 }, 1, T, 74);
    hearts(T, x, 1000); screen(); tag("ELOPED!", 540, 230, VIOLET, pop(T, T_("eloped")), 140); stamp("FEB 1885", 800, 420, (t - 0.2) / 0.2, BRICK, 0.1, 70);
  }],
  [T_("instructor") - 0.12, (t, d, T) => { // "with her skating instructor." — the instructor close-up: smug moustache, whistle, skates on his shoulder
    bgImg("rink", t, d, { blur: 5, z0: 1.12, z1: 1.18 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 560, 1.75, COACH, { expr: "smirk", look: 0.1, pose: "chin" }, 1, T, 75); sparkle(810, 420, 110, T);
    lit(250, 1180, 160, () => skate(250, 1180, 190, -0.4, T));
    screen(); tag("SKATING INSTRUCTOR", 540, 220, AMBER, pop(T, T_("instructor")), 84);
  }],
  [SEG(7) - 0.05, (t, d, T) => { // FATHER: "My daughter? And the SKATE MAN?!" — bearded father close-up, purple with rage
    bgImg("parlor", t, d, { blur: 5, z0: 1.15, z1: 1.2 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 560, 1.95, FATHER, { expr: talk3(T, "shout2", "talk", "stern"), look: 0, speak: 1 }, 1, T, 76); angry(800, 380, 1.4, T); sweat(290, 480, 1.2, T);
    if (T > T_("skate")) shakeAmt = 10;
    screen(); tag('"MY DAUGHTER?', 540, 200, "#fff", pop(T, SEG(7)), 100); tag('THE SKATE MAN?!"', 540, 1660, REDX, pop(T, T_("skate")), 104);
  }],
  [SEG(8) - 0.04, (t, d, T) => { // "So Scientific American" — the magazine's lab, professor rolling up his sleeves
    bgImg("lab", t, d, { z0: 1.04, z1: 1.1 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(400, 1830, 1.2, PROF, { expr: "stern", look: 0.5, pose: "chin" }, 1, T, 77); lit(790, 1250, 260, () => mag(790, 1250 + 6 * Math.sin(T * 3), 0.62, 0.05 * Math.sin(T * 2), T));
    screen(); tag("SCIENTIFIC", 540, 220, "#fff", pop(T, T_("scientific")), 120); tag("AMERICAN", 540, 360, TEAL, pop(T, T_("american")), 120); stamp("APRIL 1885", 760, 540, (t - 0.3) / 0.2, BRICK, 0.1, 64);
  }],
  [T_("looking") - 0.08, (t, d, T) => { // "went looking for the damage." — giant magnifier sweeping over a skate, professor squinting
    bgImg("lab", t, d, { blur: 4, z0: 1.12, z1: 1.18 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    face(300, 520, 1.35, PROF, { expr: "deadpan", look: 0.7 }, 1, T, 77);
    lit(620, 1250, 300, () => skate(620, 1250, 360, 0, 0)); magnifier(620 + 200 * Math.sin(T * 2.5), 1150, 1.3, T);
    qmark(860, 760, 0.8, T, VIOLET);
    screen(); tag("LOOKING FOR", 540, 200, "#fff", pop(T, T_("looking")), 110); tag("THE DAMAGE...", 540, 340, VIOLET, pop(T, T_("damage")), 110);
  }],
  [SEG(9) - 0.05, (t, d, T) => { // TILLY: "And? Anything?" — mascot close-up leaning in
    bgImg("lab", t, d, { blur: 6, z0: 1.15, z1: 1.22 }); push(t, d, 540, 900, 1.04, 1.12, T);
    face(540, 80, 2.4, TILLY, { expr: talk3(T, "shock", "talk", "nervous"), look: 0, speak: 1, pose: "chin" }, 1, T, 40);
    screen(); tag("AND?", 540, 200, "#fff", pop(T, SEG(9)), 120); tag("ANYTHING?", 540, 340, VIOLET, pop(T, T_("anything")), 130);
  }],
  [SEG(10) - 0.04, (t, d, T) => { // "Nothing." — professor shrugs over his report: HARM FOUND 0
    bgImg("lab", t, d, { z0: 1.06, z1: 1.12 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(540, 1830, 1.25, PROF, { expr: "deadpan", look: 0, pose: "cheer" }, 1, T, 77);
    screen(); bigNum("0", GREEN, "HARM FOUND", pop(T, SEG(10)), 380); stamp("NOTHING.", 540, 640, (T - SEG(10)) / 0.2, GREEN, -0.08, 100);
  }],
  [T_("only") - 0.08, (t, d, T) => { // "The only thing skates ever wrecked" — a skater wobbling wildly, arms windmilling
    bgImg("rink", t, d, { z0: 1.04, z1: 1.1, pan: 3 }); push(t, d, 540, 1000, 1.0, 1.08, T); bunting(140, T);
    skater(540 + 90 * Math.sin(T * 7), 1800, 1.3, DANDY, { expr: "nervous", look: Math.sin(T * 9) * 0.6, pose: "cheer", lean: 0, tilt: 0.25 * Math.sin(T * 8) }, 1, T, 3); sweat(400, 900, 1.3, T);
    screen(); tag("THE ONLY THING", 540, 220, "#fff", pop(T, T_("only")), 100); tag("THEY WRECKED...", 540, 360, VIOLET, pop(T, T_("wrecked")), 100);
  }],
  [T_("your") - 0.06, (t, d, T) => { // "was your knees." — he crashes onto his knees, stars spinning, the skate rolls away (→ hook)
    bgImg("rinklow", t, d, { z0: 1.06, z1: 1.12, blur: 2 }); push(t, d, 540, 1000, 1.02, 1.1, T);
    const k = clamp(t / 0.25, 0, 1); ch(480, lerp(1600, 1900, easeOut(k)), lerp(1.3, 1.0, easeOut(k)), DANDY, { expr: k < 1 ? "shock" : "pained", look: 0, mode: k < 1 ? "fall" : "sit", tilt: k < 1 ? 0.4 : 0.08 * Math.sin(T * 9), pose: k < 1 ? "cheer" : "cheek" }, 1, T, 3); if (k >= 1 && t < 0.45) shakeAmt = 14;
    stars(480, 1000 + 400 * clamp(t / 0.25, 0, 1), 140, T); lit(820, 1500, 200, () => skate(lerp(700, 1000, t / d), 1560, 240, t * 4, T));
    if (k >= 1) { plaster(425, 1840, 0.8, 0.5); plaster(555, 1840, 0.8, -0.5); }
    screen(); tag("YOUR KNEES.", 540, 260, AMBER, pop(T, T_("knees")), 130);
  }],
  [DUR - 0.3, (t, d, T) => hook(t, d, T, DUR - 0.2)], // LOOP back to frame 0
];
// ---- realistic backgrounds (Ricks-Clips look): pre-rendered 3D-style images in web/bg/, slow independent parallax ----
const BGK = ["rink", "rinklow", "times", "church", "doctor", "hall", "station", "parlor", "lab"];
const BGI = {}; const bgLoad = Promise.all(BGK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "bg/" + k + ".jpg"; BGI[k] = im; })));
const BGAVG = {}; function bgAvg(k) { if (BGAVG[k] !== undefined) return BGAVG[k]; const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d");
  try { x.drawImage(BGI[k], 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; BGAVG[k] = `${d[0]},${d[1]},${d[2]}`; } catch (e) { BGAVG[k] = null; } return BGAVG[k]; }
function bgImg(k, t, d, o = {}) { screen(); const im = BGI[k]; CURBG = bgAvg(k); const kk = clamp(t / Math.max(d, 0.1), 0, 1); const z = lerp(o.z0 ?? 1.0, o.z1 ?? 1.05, kk) * (o.s ?? 1);
  const dx = (o.pan ?? 0.5) * (kk - 0.5) * 50; g.save(); if (o.blur) g.filter = `blur(${o.blur}px)`; const w = 1188 * z, h = 2112 * z;
  if (im && im.naturalWidth) g.drawImage(im, 540 - w / 2 + dx + (o.x ?? 0), 960 - h / 2 + (o.y ?? 0), w, h); else { g.fillStyle = "#2a2440"; g.fillRect(0, 0, W, H); } g.restore();
  if (o.dark) { g.fillStyle = `rgba(12,8,22,${o.dark})`; g.fillRect(0, 0, W, H); }
  const fl = g.createLinearGradient(0, H * 0.72, 0, H); fl.addColorStop(0, "rgba(0,0,0,0)"); fl.addColorStop(1, "rgba(0,0,0,0.28)"); g.fillStyle = fl; g.fillRect(0, 0, W, H); }

// ---- REALISTIC PROPS (owner, 2026-12-08): cut-out 3D-style object images from tools/props.py in web/props/ ----
const PRK = ["skate", "ring"]; const PRI = {};
const prLoad = Promise.all(PRK.map((k) => new Promise((r) => { const im = new Image(); im.onload = r; im.onerror = r; im.src = "props/" + k + ".png"; PRI[k] = im; })));
// propImg(k, x, y, h, {rot, sx, ctx, shadow}): draw prop k centred on (x, y), h px tall, soft contact shadow; ctx defaults to the global g
function propImg(k, x, y, h, o = {}) { const im = PRI[k]; if (!im || !im.width) return; const c = o.ctx || g; const w = h * im.width / im.height;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, 1);
  if (o.shadow !== false) { c.shadowColor = "rgba(8,4,18,0.45)"; c.shadowBlur = h * 0.08; c.shadowOffsetX = h * 0.03; c.shadowOffsetY = h * 0.05; }
  c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (violet accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(roller|skates|blamed|wrecking|marriages|elopements|betrayals|secret|wives|times|rink|rinks|pits|perdition|doctors|dangerous|weaker|banned|together|ohio|heiress|eloped|instructor|daughter|skate|scientific|american|damage|nothing|wrecked|knees)$/i;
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
  const fl = [T_("marriages") + 0.05, T_("perdition") - 0.02, T_("skate") + 0.02].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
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
