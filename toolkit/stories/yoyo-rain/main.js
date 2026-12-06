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

// « Why Did Syria Ban Yo-Yos? » — TIME, "SYRIA: No Yo-Yo!" (30 Jan 1933): during a drought, Moslem clerics told the government that the
// yo-yo caused it ("Rain will never fall again in Syria while the wicked play with Yo-Yos"); the premier decreed a ban on yo-yoing throughout
// the Republic with heavy penalties; "According to despatches from Damascus, 'it rained the very next day.'" A yo-yo craze had swept Europe
// for two years (fans incl. Edward, Prince of Wales). Now I Know (Dan Lewis): the clerics said "the up-and-down movement of these infidel tops
// counteracts the prayers of the pious for rain"; the NYT reported the decree "and it rained the very next day".
// Structure: THE YO-YO "EXPERIMENT" — the story told as a lab notebook: STEP 1 PROBLEM (drought) → STEP 2 HYPOTHESIS (yo-yos) → STEP 3
// TEST (ban) → STEP 4 RESULT (rain!) → STEP 5 CONCLUSION (luck); a RAIN GAUGE is the running device (empty → overflowing). Loop ending: the
// last shot (a yo-yo dropped into the BANNED basket) leads back to frame 1.
// Palette: drought ochre + sun-bleached sand + Damascus white/black ablaq stone + turquoise domes, fez red; then storm slate + rain blue.
// Caption accent: POMEGRANATE PINK.

const SAND = "#e8c88a", OCHRE = "#d8a45a", STONE = "#efe2c4", TURQ = "#2f9a8a", FEZ = "#b8222e", STORM = "#4a5470", RAINB = "#5ab8f0", REDX = "#e0303a", NAVYC = "#2a3550";
const POM = "#ff4f7b", ACC = POM;
const TERRA = FEZ, SUNY = "#ffd86a", COBALT = NAVYC, OLIVE = TURQ, CYAN = RAINB;
P.SKIES.drought = ["#f0a850", "#f8d48a", "#fff0c8"]; P.SKIES.storm = ["#1e2438", "#3a4462", "#5a6684"]; P.SKIES.paris = ["#7ab0d8", "#b8d8ec", "#e8f2f6"];

const BOY = { jacket: "#f2ead8", pants: "#6a5a44", boots: "#5a3a24", hat: "hair", hair: "#1e1410", skin: "#d8a478", build: "kid" };
const GIRL = { jacket: "#3a8aa0", dress: "#3a8aa0", pants: "#3a8aa0", boots: "#5a3a24", hat: "hair", hair: "#2a1a10", longHair: "#2a1a10", skin: "#e0b088", build: "kid" };
const BOY2 = { jacket: "#c8783a", pants: "#3a3a4a", boots: "#3a2a1a", hat: "fez", cap: FEZ, skin: "#c89068", build: "kid" };
const COP = { jacket: NAVYC, pants: NAVYC, boots: "#111", hat: "fez", cap: "#9a1a24", moustache: "#1a1410", skin: "#d0a074", build: "stout", tie: "#1a1a2a", shirt: "#e8e4dc" };
const SHEIKH = { jacket: "#6a5a3a", dress: "#6a5a3a", pants: "#6a5a3a", boots: "#3a2a1a", hat: "turban", cap: "#f6f2e8", knot: "#a8323a", beard: "#e8e4dc", moustache: "#e8e4dc", skin: "#d8a878" };
const SHEIKH2 = { jacket: "#2f5a4a", dress: "#2f5a4a", pants: "#2f5a4a", boots: "#2a1a14", hat: "turban", cap: "#f2ead8", knot: "#2f5a4a", beard: "#4a3a2a", moustache: "#4a3a2a", skin: "#c89a70" };
const PREMIER = { jacket: "#2a2a34", pants: "#2a2a34", boots: "#111", hat: "fez", cap: FEZ, moustache: "#2a2420", glasses: true, tie: "#7a1a24", shirt: "#ffffff", skin: "#e0b088", build: "stout" };
const FARMER = { jacket: "#8a7a5a", pants: "#5a4a3a", boots: "#4a3a2a", hat: "turban", cap: "#e8dcc4", knot: "#8a3a2a", beard: "#5a4a3a", skin: "#b88058" };
const PRINCE = { jacket: "#3a4a7a", pants: "#3a4a7a", boots: "#1a1a1a", hat: "crown", cap: "#f2c230", hair: "#e8c070", tie: "#c8323a", shirt: "#fff", skin: "#f4d2b8" };
const EU1 = { jacket: "#6a4a3a", pants: "#3a3a3a", boots: "#1a1a1a", hat: "fedora", cap: "#4a3a2a", band: "#1a1a1a", tie: "#2a6a9a", shirt: "#fff", skin: "#f0c8a8" };
const EU2 = { jacket: "#c84a6a", dress: "#c84a6a", pants: "#c84a6a", boots: "#2a1a14", hat: "hair", hair: "#e0b050", longHair: "#e0b050", skin: "#f4d2b8" };
const EU3 = { jacket: "#2a5a3a", pants: "#e8dcc0", boots: "#3a2a1a", hat: "boater", cap: "#f0d890", band: "#c8323a", tie: "#c8323a", shirt: "#fff", skin: "#e8b890" };
const EU4 = { jacket: "#3a3a4a", pants: "#3a3a4a", boots: "#111", hat: "bowler", cap: "#1f1c22", moustache: "#8a5a3a", skin: "#f0c8a8" };
const MODERN = { jacket: "#3a7ad8", pants: "#2a2a3a", boots: "#e8e8e8", hat: "cap", cap: "#d8323a", skin: "#c89a70" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
// a yo-yo hanging from an outstretched hand, bobbing up and down (held callback for pose "give"/"point")
const yoHeld = (T, r = 13, L = 70, o = {}) => (gg, x, y, u) => { const k = o.still ? 0.9 : 0.55 + 0.45 * Math.abs(Math.sin(T * 3.2 + (o.ph ?? 0)));
  P.yoyo(gg, x, y + 8 * u + L * u * k, r * u, { str: [x, y], spin: T * 14, col: o.col ?? FEZ, rim: o.rim ?? SUNY, expr: o.expr ?? null }); };
function skyS(key = "drought") { screen(); P.sky(g, W, H, key, 0.72); }
function heat(T) { screen(); g.fillStyle = "rgba(255,200,120,0.10)"; for (let i = 0; i < 6; i++) g.fillRect(0, 300 + i * 220 + 10 * Math.sin(T * 5 + i), W, 8); }
function town(T, o = {}) { skyS(o.sky ?? "drought"); if (o.sun !== false) sun(o.sx ?? 830, o.sy ?? 300, 90, "#fff4c0"); P.damascus(g, o.y ?? 1330, T, { dusk: o.dusk ?? 0 }); P.ground(g, -300, 1400, o.y ?? 1330, o.ground ?? "#e0c08a"); }
function desert(T, o = {}) { skyS(o.sky ?? "drought"); if (o.sun !== false) sun(o.sx ?? 780, o.sy ?? 330, o.sr ?? 110, "#fff6c8"); P.crackedEarth(g, o.y ?? 1150, T, { dry: o.dry ?? 1, shimmer: o.shimmer ?? true }); }
function people(T, xs, y, s, list, exprs, opts = {}) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900, ...(typeof opts === "function" ? opts(i) : opts) }, x > 540 ? -1 : 1, T, 30 + i * 7)); }
function rain(T, n = 90, a = 0.6) { screen(); g.strokeStyle = `rgba(200,225,255,${a})`; g.lineWidth = 5; for (let i = 0; i < n; i++) { const x = (rnd(i, 1) * 1300 + T * 260) % 1300 - 100, y = (rnd(i, 2) * 2100 + T * 2000) % 2100 - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 26, y + 80); g.stroke(); } }
function splashes(T, y0 = 1500, n = 10) { g.strokeStyle = "rgba(220,240,255,0.8)"; g.lineWidth = 4; for (let i = 0; i < n; i++) { const f = (T * 2.2 + rnd(i, 3)) % 1, x = rnd(i, 4) * W, y = y0 + rnd(i, 5) * 400; g.beginPath(); g.ellipse(x, y, 10 + 40 * f, 4 + 12 * f, 0, 0, Math.PI * 2); g.globalAlpha = 1 - f; g.stroke(); g.globalAlpha = 1; } }
function lightning(T, t0, per = 1.3) { const f = (T - t0) % per; if (T < t0 || f > 0.16) return; screen(); g.fillStyle = `rgba(230,240,255,${0.5 * (1 - f / 0.16)})`; g.fillRect(0, 0, W, H);
  g.beginPath(); g.moveTo(700, 0); g.lineTo(640, 260); g.lineTo(720, 270); g.lineTo(610, 560); g.lineWidth = 16; g.strokeStyle = "#fffbe0"; g.stroke(); }
// STEP pill (the "experiment" running device)
function step(n, label, k) { if (k <= 0) return; screen(); g.save(); g.translate(540, 175); const s = back(k); g.scale(s, s);
  g.beginPath(); g.roundRect(-400, -62, 800, 124, 62); g.fillStyle = "#fbf6e8"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-400, -62, 300, 124, [62, 0, 0, 62]); g.fillStyle = POM; g.fill(); g.stroke();
  g.font = "900 54px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(`STEP ${n}`, -250, 4);
  g.fillStyle = P.INK; g.font = "900 62px Montserrat"; g.fillText(label, 150, 4); g.restore(); }
// lab notebook page (graph paper, red margin) with handwritten lines; lines = [[text, colour, t0]], strike = index crossed out
function notebook(T, lines, strike = -1, kx = 0) { screen(); g.fillStyle = "#3a2a22"; g.fillRect(0, 0, W, H);
  g.save(); g.translate(540, 980); g.rotate(-0.03); g.beginPath(); g.rect(-440, -620, 880, 1240); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.save(); g.clip(); g.strokeStyle = "rgba(90,140,200,0.25)"; g.lineWidth = 2; for (let x = -440; x < 440; x += 44) { g.beginPath(); g.moveTo(x, -620); g.lineTo(x, 620); g.stroke(); } for (let y = -620; y < 620; y += 44) { g.beginPath(); g.moveTo(-440, y); g.lineTo(440, y); g.stroke(); }
  g.strokeStyle = "rgba(220,60,60,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-340, -620); g.lineTo(-340, 620); g.stroke(); g.restore();
  g.fillStyle = P.INK; g.font = "900 70px Montserrat"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("THE YO-YO", -300, -520); g.fillText("EXPERIMENT", -300, -440);
  lines.forEach(([txt, col, t0], i) => { const k = clamp((T - t0) / 0.45, 0, 1); if (k <= 0) return; const y = -300 + i * 150;
    g.save(); g.beginPath(); g.rect(-320, y - 70, 700 * k + 20, 140); g.clip(); g.font = "italic 900 64px 'Noto Serif', Georgia, serif"; g.fillStyle = col; g.fillText(txt, -300, y); g.restore();
    if (i === strike) { const ks = clamp((T - t0 - 0.6) / 0.25, 0, 1); if (ks > 0) { g.beginPath(); g.moveTo(-310, y); g.lineTo(-310 + 680 * ks, y - 10); g.lineWidth = 14; g.strokeStyle = REDX; g.stroke(); } } });
  g.restore(); }
function decree(x, y, k, T) { if (k <= 0) return; const s = k < 1 ? lerp(1.8, 1, easeOut(k)) : 1; g.save(); g.translate(x, y); g.rotate(-0.04); g.scale(s, s); g.globalAlpha = clamp(k * 3, 0, 1);
  g.beginPath(); g.rect(-360, -460, 720, 920); g.fillStyle = "#f6ecd2"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.strokeStyle = TURQ; g.lineWidth = 10; g.strokeRect(-325, -425, 650, 850);
  g.fillStyle = "#3a2010"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 62px Montserrat"; g.fillText("DECREE", 0, -330);
  g.font = "700 40px 'Noto Serif', Georgia, serif"; g.fillText("Syrian Republic · 1933", 0, -255);
  P.yoyo(g, 0, -60, 120, { spin: 0.4, col: FEZ, rim: SUNY }); bigX(0, -60, 150, 1);
  g.font = "italic 700 50px 'Noto Serif', Georgia, serif"; g.fillText("Yo-yoing is forbidden", 0, 160); g.fillText("throughout the Republic.", 0, 225);
  g.strokeStyle = "rgba(60,30,15,0.35)"; g.lineWidth = 4; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(-260, 300 + i * 50); g.lineTo(260 - i * 90, 300 + i * 50); g.stroke(); }
  g.beginPath(); g.arc(230, 340, 60, 0, Math.PI * 2); g.fillStyle = "#b8202a"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.restore(); }
function ribs(x, y, s) { g.strokeStyle = "rgba(60,30,10,0.6)"; g.lineWidth = 6 * s; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 60 * s + i * 40 * s, y, 60 * s, -0.4 * Math.PI, 0.1 * Math.PI); g.stroke(); } }
function prayerSparks(T, x, y, kill = -1) { for (let i = 0; i < 9; i++) { const f = (T * 0.45 + i / 9) % 1, px = x + 120 * Math.sin(i * 2.1 + f * 3), py = y - f * 800;
  if (kill > 0 && py < kill) { P.puff(g, px, kill, 26 * (1 - f) + 10, f * 6, "rgba(255,255,255,0.7)"); continue; }
  g.save(); g.globalAlpha = 1 - f * 0.5; const gr = g.createRadialGradient(px, py, 4, px, py, 46); gr.addColorStop(0, "rgba(255,250,210,1)"); gr.addColorStop(1, "rgba(255,220,120,0)"); g.fillStyle = gr; g.beginPath(); g.arc(px, py, 46, 0, Math.PI * 2); g.fill(); g.font = "900 44px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("🙏", px, py); g.restore(); } }
function arrowsUD(x, y, T) { const o = 30 * Math.sin(T * 6); for (const [d, yy] of [[-1, y - 330 + o], [1, y + 330 + o]]) { g.save(); g.translate(x, yy); g.scale(1, d);
  g.beginPath(); g.moveTo(0, -90); g.lineTo(70, 0); g.lineTo(28, 0); g.lineTo(28, 80); g.lineTo(-28, 80); g.lineTo(-28, 0); g.lineTo(-70, 0); g.closePath(); g.fillStyle = POM; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.restore(); } }
function noSign(x, y, r, k) { if (k <= 0) return; g.save(); g.translate(x, y); const s = back(k); g.scale(s, s); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke();
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.7); g.lineTo(r * 0.7, r * 0.7); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke(); g.restore(); }
const yoBasket = (n = 7) => (gg, x, top, w) => { for (let i = 0; i < n; i++) P.yoyo(gg, x - w * 0.36 + (i % 4) * w * 0.24 + (i > 3 ? w * 0.12 : 0), top - 10 - (i > 3 ? 40 : 0), w * 0.1, { spin: i, col: [FEZ, "#2f7ad8", "#3fae5a", SUNY, "#9a4ad8"][i % 5], rim: i % 2 ? "#fff" : SUNY }); };

const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: a fez-wearing policeman holds up a confiscated yo-yo under a NO sign, cracked earth + blazing sun — "YO-YOS BANNED?!"
    desert(T, { y: 1250 }); push(t, d, 540, 1000, 1.08, 1.16, T);
    ch(790, 1900, 1.3, COP, { expr: "stern", pose: "point", pointUp: 0.5, look: -0.5 }, -1, T, 3);
    P.yoyo(g, 330, 860 + 30 * Math.sin(T * 5), 150, { spin: T * 10, col: FEZ, rim: SUNY, expr: "scared", look: Math.sin(T * 3), str: [330, 520] }); noSign(330, 860, 230, 1); sweat(520, 700, 1.4, T);
    screen(); tag("YO-YOS", 540, 220, "#fff", 1, 150); tag("BANNED?!", 540, 380, POM, 1 + 0.05 * Math.sin(T * 7), 150);
  }],
  [T_("country"), (t, d, T) => { // "A whole country" — Damascus skyline, a giant red BANNED stamp slams over the whole city
    town(T); push(t, d, 540, 1000, 1.0, 1.07, T);
    for (let i = 0; i < 5; i++) P.yoyo(g, 150 + i * 190, 560 + 40 * Math.sin(T * 3 + i), 50, { spin: T * 8 + i, col: [FEZ, "#2f7ad8", "#3fae5a", SUNY, "#9a4ad8"][i], rim: "#fff" });
    screen(); tag("A WHOLE COUNTRY", 540, 240, "#fff", pop(T, T_("whole")), 90);
    stamp("BANNED", 540, 760, (T - T_("banned", 0)) / 0.22, REDX, -0.12, 150); if (Math.abs(T - T_("banned", 0) - 0.2) < 0.06) shakeAmt = 16;
  }],
  [T_("yoyos", 0), (t, d, T) => { // "yo-yos…" — close-up: a boy gasps as a hand snatches his yo-yo away
    town(T, { sun: false }); push(t, d, 540, 900, 1.0, 1.1, T);
    face(520, 640, 2.1, BOY, { expr: "shock", look: 0.4 }, 1, T, 5); sweat(760, 560, 1.5, T);
    const k = easeOut(t / 0.7); const hx = lerp(700, 930, k), hy = lerp(980, 700, k); P.yoyo(g, hx - 40, hy + 200, 80, { spin: T * 12, col: FEZ, rim: SUNY, str: [hx, hy], expr: "scared" });
    g.save(); g.translate(hx + 30, hy - 20); g.rotate(-0.6); g.beginPath(); g.roundRect(0, -45, 260, 90, 30); g.fillStyle = NAVYC; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.ellipse(-10, 0, 55, 48, 0, 0, Math.PI * 2); g.fillStyle = "#d0a074"; g.fill(); g.stroke(); g.restore();
    screen(); tag("SNATCHED!", 540, 250, POM, pop(T, T_("yoyos", 0) + 0.15), 130);
  }],
  [T_("make"), (t, d, T) => { // "to make it rain." — a lone yo-yo spins under a dark rain cloud over cracked earth; "TO MAKE IT RAIN?!"
    desert(T, { sun: false, y: 1300, sky: "golden" }); push(t, d, 540, 960, 1.0, 1.08, T);
    P.cloud(g, 300 + 20 * Math.sin(T), 640, 2.4, STORM); for (let i = 0; i < 8; i++) { const f = (T * 1.8 + i / 8) % 1; g.beginPath(); g.moveTo(330 + i * 35, 740 + f * 260); g.lineTo(322 + i * 35, 770 + f * 260); g.lineWidth = 7; g.strokeStyle = RAINB; g.stroke(); }
    P.yoyo(g, 560, 1000 + 120 * Math.sin(T * 4), 110, { spin: T * 16, col: FEZ, rim: SUNY, str: [560, 760], expr: "happy" });
    screen(); tag("TO MAKE IT", 540, 230, "#fff", pop(T, T_("make")), 110); tag("RAIN?!", 540, 390, RAINB, pop(T, T_("rain", 0)), 150);
  }],
  [SEG(1), (t, d, T) => { // "Get caught spinning one?" — a boy secretly yo-yos in a narrow alley, a policeman peeks round the corner
    town(T, { sun: false, sky: "golden" }); push(t, d, 540, 1050, 1.0, 1.07, T);
    g.fillStyle = "#cdb48a"; g.fillRect(-20, 0, 230, H); g.fillRect(870, 0, 230, H); g.lineWidth = 6; g.strokeStyle = P.INK; g.strokeRect(-20, -10, 230, H + 20); g.strokeRect(870, -10, 230, H + 20);
    ch(470, 1760, 1.2, BOY2, { expr: T > T_("caught") ? "nervous" : "grin", pose: "point", pointUp: 0.85, held: yoHeld(T, 18, 55), look: 0.3 }, 1, T, 6);
    const k = easeOut((T - T_("caught")) / 0.4); g.save(); g.beginPath(); g.rect(870, 0, 400, H); g.clip(); ch(1130 - 170 * k, 1800, 1.25, COP, { expr: "stern", look: -0.8 }, -1, T, 3); g.restore();
    if (k > 0.5) qmark(820, 620, 0.6, T, POM);
    screen(); tag("GET CAUGHT?", 540, 230, "#fff", pop(T, T_("caught")), 120);
  }],
  [T_("heavy"), (t, d, T) => { // "Heavy penalties." — the policeman shouts, a huge fine scroll + gavel-like slam
    town(T, { sun: false }); push(t, d, 540, 880, 1.02, 1.1, T);
    face(540, 650, 2.2, COP, { expr: talk(T, "shout", "shout2"), look: 0, pose: "point", pointUp: 0.4 }, 1, T, 3); angry(760, 470, 1.5, T);
    screen(); stamp("HEAVY PENALTIES", 540, 300, (T - T_("heavy")) / 0.22, REDX, -0.08, 96); if (Math.abs(T - T_("penalties")) < 0.06) shakeAmt = 12;
  }],
  [SEG(2), (t, d, T) => { // "And the weirdest part…" — an empty rain gauge on cracked earth, a big question mark
    desert(T, { y: 1300 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    P.rainGauge(g, 540, 1350, 620, 0, T); qmark(800, 700, 1.0, T, POM);
    screen(); tag("THE WEIRDEST", 540, 230, "#fff", pop(T, T_("weirdest")), 120); tag("PART…", 540, 380, POM, pop(T, T_("part")), 120);
  }],
  [T_("seemed"), (t, d, T) => { // "it seemed to work." — rain suddenly pours, the gauge fills; "IT WORKED?!" (open loop)
    skyS("storm"); P.stormClouds(g, T, 1, 230, STORM); P.crackedEarth(g, 1300, T, { dry: 0.5, col: "#b88a4a" }); push(t, d, 540, 1000, 1.0, 1.09, T);
    P.rainGauge(g, 540, 1350, 620, clamp((T - T_("seemed")) / 1.6, 0, 1) * 0.8, T); rain(T); splashes(T, 1330);
    lightning(T, T_("seemed") + 0.15, 1.4);
    screen(); tag("IT WORKED?!", 540, 380, RAINB, pop(T, T_("work")), 140);
  }],
  [SEG(3), (t, d, T) => { // "A yo-yo craze was sweeping the world." — 1930s Europeans in hats all yo-yoing on a street
    skyS("paris"); P.cloud(g, 200 + T * 10, 300, 1.2); P.city ? 0 : 0; push(t, d, 540, 1050, 1.0, 1.06, T);
    for (let i = 0; i < 8; i++) { const x = i * 140 - 20, h = 360 + 180 * rnd(i, 3); g.beginPath(); g.rect(x, 1330 - h, 130, h); g.fillStyle = ["#c8a088", "#a8b8c8", "#d8c8a0", "#b89a8a"][i % 4]; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke();
      for (let w = 0; w < 4; w++) { g.fillStyle = "#4a6a8a"; g.fillRect(x + 22 + (w % 2) * 52, 1330 - h + 40 + Math.floor(w / 2) * 110, 34, 60); } }
    P.ground(g, -300, 1400, 1330, "#a8a098");
    people(T, [150, 400, 680, 930], 1760, 1.0, [EU1, EU2, EU3, EU4], ["grin", "laugh", "whistle", "grin"], (i) => ({ pose: "give", held: yoHeld(T, 22, 80, { ph: i * 0.8, col: [FEZ, "#2f7ad8", "#3fae5a", SUNY][i] }) }));
    screen(); tag("YO-YO CRAZE", 540, 260, POM, pop(T, T_("craze")), 130);
  }],
  [T_("world"), (t, d, T) => { // "…the world." — a spinning globe ringed by orbiting yo-yos
    skyS("night"); P.stars(g, T, 120, 1900); push(t, d, 540, 960, 1.0, 1.08, T);
    P.globe(g, 540, 960, 330, T * 1.5);
    for (let i = 0; i < 8; i++) { const a = T * 1.6 + i * Math.PI / 4, x = 540 + Math.cos(a) * 450, y = 960 + Math.sin(a) * 160; if (Math.sin(a) < 0) continue; P.yoyo(g, x, y, 45, { spin: T * 10, col: [FEZ, "#2f7ad8", "#3fae5a", SUNY][i % 4], rim: "#fff" }); }
    screen(); tag("THE WHOLE WORLD", 540, 330, "#fff", pop(T, T_("world")), 92);
  }],
  [T_("even"), (t, d, T) => { // "Even Britain's prince played." — a young prince in a crown yo-yos in front of a clock tower
    skyS("paris"); P.cloud(g, 700 - T * 10, 260, 1.0); P.clockTower(g, 820, 1450, 0.85, T * 3, "#d8b878"); P.ground(g, -300, 1400, 1380, "#6a9a5a"); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(420, 1800, 1.3, PRINCE, { expr: T > T_("played") ? "laugh" : "grin", pose: "give", held: yoHeld(T, 16, 70, { col: "#2f7ad8" }), look: 0.3 }, 1, T, 8);
    sparkle(420, 560, 140, T, SUNY);
    screen(); tag("BRITAIN'S", 540, 230, "#fff", pop(T, T_("britains")), 110); tag("PRINCE!", 540, 370, SUNY, pop(T, T_("prince")), 140);
  }],
  [T_("played"), (t, d, T) => { // "played." — close-up: the prince grins, yo-yo whizzing past his face
    skyS("paris"); push(t, d, 540, 900, 1.0, 1.08, T);
    face(560, 640, 2.1, PRINCE, { expr: "laugh", look: -0.3 }, 1, T, 8);
    P.yoyo(g, 220, 900 + 300 * Math.sin(T * 5), 90, { spin: T * 18, col: "#2f7ad8", rim: "#fff", str: [220, 300], blur: 1 });
    screen(); tag("HE PLAYED TOO!", 540, 250, POM, pop(T, T_("played")), 110);
  }],
  [SEG(4), (t, d, T) => { // "Then it reached Syria," — a yo-yo flies in over Damascus; kids cheer; SYRIA pops
    town(T); push(t, d, 540, 1050, 1.0, 1.07, T);
    const k = easeOut((T - SEG(4)) / 0.8); P.yoyo(g, lerp(-100, 540, k), lerp(300, 720, k) + 20 * Math.sin(T * 4), 90, { spin: T * 14, col: FEZ, rim: SUNY, expr: "happy" });
    people(T, [200, 540, 880], 1780, 1.05, [BOY, GIRL, BOY2], ["laugh", "yell", "grin"], { pose: "cheer" });
    screen(); tag("SYRIA", 540, 260, POM, pop(T, T_("syria")), 150); step(1, "PROBLEM", (T - T_("drought") - 0.1) / 0.3);
  }],
  [T_("brutal"), (t, d, T) => { // "right in a brutal drought." — a giant blazing sun, heat shimmer, cracked fields
    desert(T, { sx: 540, sy: 560, sr: 220, y: 1150 }); heat(T); push(t, d, 540, 960, 1.0, 1.1, T);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + T * 0.4; g.beginPath(); g.moveTo(540 + Math.cos(a) * 270, 560 + Math.sin(a) * 270); g.lineTo(540 + Math.cos(a) * 380, 560 + Math.sin(a) * 380); g.lineWidth = 18; g.strokeStyle = "#ffcf5a"; g.stroke(); }
    screen(); tag("DROUGHT", 540, 1000, "#fff", pop(T, T_("drought")), 160); step(1, "PROBLEM", 1);
  }],
  [SEG(5), (t, d, T) => { // "Fields cracked." — cracks spread across a field, close to the ground, a dead plant
    skyS("drought"); push(t, d, 540, 1000, 1.0, 1.08, T); const k = clamp((T - SEG(5)) / 0.8, 0.3, 1);
    P.crackedEarth(g, 900, T, { dry: k, shimmer: true });
    g.strokeStyle = "#8a6a3a"; g.lineWidth = 10; g.lineCap = "round"; for (const [x, y] of [[300, 1250], [760, 1400]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 90, x - 40, y - 140); g.moveTo(x + 4, y - 60); g.quadraticCurveTo(x + 50, y - 90, x + 60, y - 60); g.stroke(); }
    screen(); step(1, "PROBLEM", 1); tag("FIELDS CRACKED", 540, 420, OCHRE, pop(T, T_("fields")), 110);
  }],
  [T_("cattle"), (t, d, T) => { // "Cattle starved." — a skinny ox with ribs showing, a sad farmer in a head-wrap
    desert(T, { y: 1200 }); push(t, d, 540, 1050, 1.0, 1.07, T);
    P.ox(g, 640, 1450, 1.4, T * 0.6, "#a88a6a"); ribs(650, 1170, 1.4);
    ch(210, 1780, 1.1, FARMER, { expr: "pained", look: 0.6 }, 1, T, 4); sweat(330, 640, 1.2, T);
    screen(); step(1, "PROBLEM", 1); tag("CATTLE STARVED", 540, 420, "#fff", pop(T, T_("cattle")), 110);
  }],
  [SEG(6), (t, d, T) => { // "Religious leaders had a theory:" — two turbaned clerics confer before the mosque; STEP 2 HYPOTHESIS
    town(T, { sky: "golden", sx: 220 }); push(t, d, 540, 1050, 1.0, 1.07, T);
    ch(300, 1800, 1.2, SHEIKH, { expr: talk(T, "talk", "stern"), look: 0.6 }, 1, T, 9);
    ch(780, 1800, 1.2, SHEIKH2, { expr: "deadpan", look: -0.6, pose: "chin" }, -1, T, 11);
    screen(); step(2, "HYPOTHESIS", (T - T_("theory") + 0.1) / 0.3); tag("RELIGIOUS LEADERS", 540, 380, "#fff", pop(T, T_("religious")), 90);
  }],
  [T_("theory"), (t, d, T) => { // "a theory:" — close-up: the elder cleric raises a finger, eyes narrowed
    town(T, { sky: "golden", sun: false }); push(t, d, 540, 880, 1.0, 1.08, T);
    face(540, 650, 2.15, SHEIKH, { expr: "smirk", pose: "point", pointUp: 1, look: 0.2 }, 1, T, 9);
    screen(); step(2, "HYPOTHESIS", 1); qmark(860, 500, 0.7, T, POM);
  }],
  [T_("upanddown"), (t, d, T) => { // "the up-and-down spinning" — a giant yo-yo zips up and down between two big arrows
    screen(); g.fillStyle = "#2a1e2a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    const y = 860 + 300 * Math.sin(T * 5); P.yoyo(g, 540, y, 140, { spin: T * 20, col: FEZ, rim: SUNY, str: [540, 0], blur: 1, dir: Math.cos(T * 5) > 0 ? -1 : 1, expr: "smirk" === 0 ? null : "happy" }); arrowsUD(230, 860, T); arrowsUD(850, 860, T + 0.5);
    screen(); step(2, "HYPOTHESIS", 1); tag("UP & DOWN", 540, 1560, POM, pop(T, T_("upanddown")), 130);
  }],
  [T_("cancelling"), (t, d, T) => { // "was cancelling their prayers for rain." — prayer sparkles rise from the minaret and pop against a yo-yo "ceiling"
    town(T, { sky: "golden", sun: false }); push(t, d, 540, 1000, 1.0, 1.07, T);
    prayerSparks(T, 540, 1100, 560);
    for (let i = 0; i < 3; i++) P.yoyo(g, 240 + i * 300, 480 + 60 * Math.sin(T * 5 + i * 2), 70, { spin: T * 14, col: [FEZ, "#2f7ad8", "#3fae5a"][i], rim: "#fff", str: [240 + i * 300, 0] });
    P.cloud(g, 420 + 40 * Math.sin(T), 300, 1.2 * (1 - clamp((T - T_("rain", 1)) / 0.5, 0, 1)) + 0.01, STORM);
    screen(); step(2, "HYPOTHESIS", 1); tag("PRAYERS", 540, 1560, "#fff", pop(T, T_("prayers")), 110); tag("BLOCKED!", 540, 1700, REDX, pop(T, T_("prayers") + 0.3), 120);
  }],
  [SEG(7), (t, d, T) => { // "In January 1933," — calendar page over the city; STEP 3 TEST
    town(T, { sx: 860 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    calPage(540, 520, T, "JANUARY");
    screen(); step(3, "THE TEST", (T - SEG(7)) / 0.3); bigNum("1933", SUNY, null, pop(T, T_("1933")), 860);
  }],
  [T_("government"), (t, d, T) => { // "the government" — the premier in fez and spectacles at his desk, pen raised
    screen(); g.fillStyle = "#5a3a2e"; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#6a4636" : "#62402f"; g.fillRect(i * 190 - 30, 0, 170, 1300); }
    g.beginPath(); g.roundRect(390, 330, 300, 380, [150, 150, 0, 0]); g.fillStyle = "#4aa8c8"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); sun(600, 450, 40, "#fff4c0");
    push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(540, 1720, 1.25, PREMIER, { expr: "stern", pose: "point", pointUp: 0.6, look: 0 }, 1, T, 12);
    g.beginPath(); g.rect(-40, 1300, W + 80, 70); g.fillStyle = "#7a4a2a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#5a341e"; g.fillRect(-40, 1370, W + 80, 700);
    g.beginPath(); g.rect(380, 1265, 320, 40); g.fillStyle = "#f6ecd2"; g.fill(); g.lineWidth = 5; g.stroke();
    screen(); step(3, "THE TEST", 1); tag("THE GOVERNMENT", 540, 380, "#fff", pop(T, T_("government")), 110);
  }],
  [T_("banned", 1), (t, d, T) => { // "banned yo-yos" — the decree slams down: a yo-yo crossed out, red wax seal
    screen(); g.fillStyle = "#3a2a22"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    decree(540, 900, (T - T_("banned", 1)) / 0.3, T); if (Math.abs(T - T_("banned", 1) - 0.3) < 0.07) shakeAmt = 14;
    screen(); step(3, "THE TEST", 1); stamp("BANNED", 540, 1560, (T - T_("yoyos", 1)) / 0.22, REDX, -0.1, 130);
  }],
  [T_("nationwide"), (t, d, T) => { // "nationwide." — police fill a basket with confiscated yo-yos while a kid sulks
    town(T, { sx: 900 }); push(t, d, 540, 1050, 1.0, 1.07, T);
    ch(300, 1780, 1.15, COP, { expr: "stern", look: 0.5 }, 1, T, 3);
    P.basket(g, 660, 1800, 340, { fill: yoBasket(8), label: "BANNED" });
    ch(930, 1800, 1.0, GIRL, { expr: "pained", look: -0.6 }, -1, T, 14);
    for (let i = 0; i < 2; i++) { const f = ((T * 1.2) + i * 0.5) % 1; P.yoyo(g, lerp(380, 660, f), lerp(1000, 1580, f) - Math.sin(f * Math.PI) * 300, 34, { spin: T * 10, col: i ? "#2f7ad8" : SUNY, rim: "#fff" }); }
    screen(); step(3, "THE TEST", 1); tag("NATIONWIDE", 540, 380, POM, pop(T, T_("nationwide")), 130);
  }],
  [SEG(8), (t, d, T) => { // "And reports from Damascus said" — a newspaper spins in: DAMASCUS headline; STEP 4 RESULT
    town(T, { sun: false, sky: "golden" }); push(t, d, 540, 1000, 1.0, 1.06, T);
    const k = clamp((T - SEG(8)) / 0.5, 0, 1); g.save(); g.translate(540, 900); g.rotate((1 - k) * 6); g.scale(Math.max(0.02, k), Math.max(0.02, k)); P.newspaper(g, 0, 0, 800, -0.04, "IT RAINED!", "YO-YO BAN", "DAMASCUS"); g.restore();
    screen(); step(4, "RESULT", (T - SEG(8) - 0.2) / 0.3); tag("DAMASCUS", 540, 1580, "#fff", pop(T, T_("damascus")), 130);
  }],
  [T_("rained"), (t, d, T) => { // "it rained" — storm clouds roll over Damascus, lightning, rain; clerics throw up their arms
    skyS("storm"); P.stormClouds(g, T, clamp((T - T_("rained") + 0.3) / 0.8, 0, 1), 220, STORM); P.damascus(g, 1330, T, { dusk: 0.5 }); P.ground(g, -300, 1400, 1330, "#8a7a6a"); push(t, d, 540, 1050, 1.0, 1.08, T);
    lightning(T, T_("rained") + 0.1, 1.2);
    people(T, [230, 540, 850], 1800, 1.05, [SHEIKH, BOY, SHEIKH2], ["yell", "laugh", "shock"], { pose: "cheer" });
    rain(T, 110, 0.7); splashes(T, 1600, 8);
    screen(); step(4, "RESULT", 1); tag("IT RAINED!", 540, 380, RAINB, pop(T, T_("rained")), 150);
  }],
  [T_("next"), (t, d, T) => { // "the very next day." — calendar flips to NEXT DAY; the rain gauge overflows; check mark
    skyS("storm"); P.stormClouds(g, T, 1, 220, STORM); P.crackedEarth(g, 1350, T, { dry: 0.2, col: "#8a6a44", shimmer: false }); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.rainGauge(g, 760, 1400, 600, clamp(0.5 + (T - T_("next")) / 1.0, 0, 1.05), T); rain(T, 90, 0.6);
    calPage(320, 700, T, T > T_("day") ? "NEXT DAY" : "BAN DAY"); check(760, 640, 90, (T - T_("day") - 0.1) / 0.3);
    screen(); step(4, "RESULT", 1);
  }],
  [SEG(9), (t, d, T) => { // "Pure luck…" — lab notebook: "YO-YOS STOP RAIN" crossed out, "PURE LUCK" written; a die rolls
    notebook(T, [["Drought", P.INK, SEG(9) - 2], ["Yo-yos stop rain", REDX, SEG(9) - 2], ["Ban → rain", "#2a6ad8", SEG(9) - 2], ["Pure luck!", POM, T_("luck", 0)]], 1);
    push(t, d, 540, 960, 1.0, 1.05, T); const k = easeOut((T - SEG(9)) / 0.7);
    P.die(g, lerp(1200, 800, k), 1450, 170, k < 1 ? 1 + Math.floor(T * 12) % 6 : 6, (1 - k) * 9);
    screen(); step(5, "CONCLUSION", (T - SEG(9)) / 0.3);
  }],
  [T_("superstitions"), (t, d, T) => { // "but luck is how superstitions stay alive." — today: a fan in a cap crosses fingers, lucky charms float
    skyS("day"); P.cloud(g, 200 + T * 20, 300, 1.2); push(t, d, 540, 1000, 1.0, 1.07, T);
    g.fillStyle = "#3a8a4a"; g.fillRect(0, 1300, W, 700);
    ch(540, 1950, 1.2, MODERN, { expr: "nervous", pose: "cheer", look: 0 }, 1, T, 16); sweat(690, 860, 1.3, T);
    const items = ["🍀", "🧿", "🤞", "🐈‍⬛"]; g.font = "130px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    items.forEach((e, i) => { const a = T * 1.2 + i * Math.PI / 2; g.fillText(e, 540 + Math.cos(a) * 400, 660 + Math.sin(a) * 110); });
    screen(); step(5, "CONCLUSION", 1); tag("SUPERSTITIONS", 540, 340, "#fff", pop(T, T_("superstitions")), 104); tag("STAY ALIVE", 540, 1560, POM, pop(T, T_("alive")), 120);
  }],
  [SEG(10), (t, d, T) => { // ENDING (loops to frame 1): a girl in the rain-washed street hesitates, yo-yo held over the BANNED basket
    town(T, { sky: "golden", sun: false, dusk: 0.3 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    P.basket(g, 760, 1840, 330, { fill: yoBasket(6), label: "BANNED" });
    ch(330, 1450, 0.95, GIRL, { expr: T > T_("given") ? "nervous" : "pained", pose: "give", held: yoHeld(T, 26, 30, { expr: "scared" }), look: 0.5 }, 1, T, 14);
    screen(); tag("WOULD YOU", 540, 230, "#fff", pop(T, T_("would")), 120); tag("GIVE IT UP?", 540, 380, POM, pop(T, T_("given")), 130);
    tag("COMMENT ↓", 540, 1180 + 14 * Math.sin(T * 7), SUNY, back((T - T_("yoyo", 1)) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 100);
  }],
];
const SH = SHOTS.map((s) => s[0]);
function calPage(x, y, T, txt) { g.save(); g.translate(x, y); g.rotate(0.04 * Math.sin(T * 2)); g.beginPath(); g.roundRect(-230, -110, 460, 220, 18); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = "#c8323a"; g.fillRect(-230, -110, 460, 60); g.strokeRect(-230, -110, 460, 60); g.font = "900 84px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#241726"; g.fillText(txt, 0, 34); g.restore(); }

// ---------------- captions (pomegranate accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(country|banned|yoyos|yoyo|rain|rained|caught|heavy|penalties|weirdest|work|craze|world|prince|syria|drought|cracked|cattle|starved|theory|upanddown|cancelling|prayers|january|1933|government|nationwide|damascus|next|luck|superstitions|alive)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/\.\.\.$/, "").replace(/[.,:!?]$/g, "");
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
  const fl = [T_("banned", 0) + 0.2, T_("banned", 1) + 0.3, T_("rained") + 0.1].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(50,25,10,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
