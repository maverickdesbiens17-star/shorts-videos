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


// « Why Did England Ban Hot Cross Buns? » — In 1592, under Elizabeth I, the London Clerk of the Markets issued a decree forbidding the
// sale of spiced buns and other spiced breads except at burials, on Good Friday, or at Christmas; offenders forfeited the forbidden
// product to the poor (Wikipedia "Hot cross bun"; A London Miscellany "Ban the Bun", 2021: "too special to be eaten any other day";
// production moved "underground into domestic kitchens"). Further attempts to suppress them under James I. Folk beliefs: a bun baked
// on Good Friday would not go mouldy for a year, hung in the kitchen it protected against fire, on a voyage against shipwreck.
// Today: The Widow's Son pub, Bromley-by-Bow (London) hangs a net of old buns; every Good Friday a sailor adds a new one (Spitalfields
// Life; RNRMC "Good Friday Tradition: Sailors and The Widow's Bun").
// Structure: COUNTDOWN OF THE LAW'S 3 LOOPHOLES — the 1592 decree scroll gets three holes punched in it ("loopholes") and each
// exception is seen THROUGH its hole (#3 Christmas, #2 Good Friday, #1 funeral), then the why (magic beliefs), the secret home bakers,
// the pub that still hangs buns, moral, comment question.
// Palette: Elizabethan London — whitewashed plaster + oak beams, glossy bun brown, candle gold, holly green, russet, slate funeral greys.
// Caption accent: TEAL.

const OAK = "#3a2620", PLASTER = "#f2e6c8", BUNB = "#c8783a", CANDLE = "#ffd88a", HOLLY = "#2f6a3a", RUSSET = "#a8462a", SLATE = "#5a5a68", REDX = "#e0303a", PARCH = "#f3e3b8", WAX = "#b8202a";
const TEAL = "#3fd0c9", ACC = TEAL;
const TERRA = RUSSET, SUNY = CANDLE, COBALT = "#3a5a8a", OLIVE = HOLLY, CYAN = TEAL;

const CLERK = { jacket: "#7a1f2a", pants: "#2a2028", boots: "#1a1414", hat: "tudor", cap: "#1c1820", plume: "#f4f0e6", band: "#e8c040", ruff: "#f6f2e8", beard: "#4a2a1a", moustache: "#4a2a1a", skin: "#f0c8a8", build: "stout" };
const BAKER = { jacket: "#f2ead8", pants: "#6a5a4a", boots: "#3a2a1a", hat: "baker", cap: "#fbf8f0", moustache: "#a85a2a", hair: "#a85a2a", skin: "#e8b890", build: "stout" };
const WIFE = { jacket: "#3a6a4a", dress: "#3a6a4a", pants: "#3a6a4a", boots: "#2a1a14", hat: "coif", cap: "#f6f2e8", hair: "#8a4a2a", skin: "#f2cfb0" };
const SELLER = { jacket: RUSSET, dress: RUSSET, pants: RUSSET, boots: "#2a1a14", hat: "coif", cap: "#f2eee0", hair: "#2a1a10", skin: "#c89a70" };
const MOURN1 = { jacket: "#26222c", pants: "#26222c", boots: "#111", hat: "tudor", cap: "#16141a", plume: false, band: "#555", ruff: "#e8e4dc", skin: "#f0c8a8", beard: "#7a7a7a" };
const MOURN2 = { jacket: "#2e2a34", dress: "#2e2a34", pants: "#2e2a34", boots: "#111", hat: "coif", cap: "#d8d4cc", hair: "#3a2a1a", skin: "#e8c0a0" };
const MOURN3 = { jacket: "#24202a", pants: "#24202a", boots: "#111", hat: "hair", hair: "#a86a3a", skin: "#f2d2b8", ruff: "#e8e4dc" };
const BEG1 = { jacket: "#8a7a5a", pants: "#6a5a44", boots: "#4a3a2a", hat: "hair", hair: "#5a3a1a", skin: "#e0b088" };
const BEG2 = { jacket: "#7a6a6a", dress: "#7a6a6a", pants: "#7a6a6a", boots: "#4a3a2a", hat: "coif", cap: "#cfc6b0", hair: "#8a8a8a", skin: "#c89a70" };
const BEG3 = { jacket: "#9a8a5a", pants: "#5a4a3a", boots: "#4a3a2a", hat: "hair", hair: "#c8a050", skin: "#f2d2b8", build: "kid" };
const FEAST1 = { jacket: "#2f5a8a", pants: "#2a2a3a", boots: "#2a1a14", hat: "tudor", cap: "#2f2a6a", plume: "#e8c040", ruff: "#fff", moustache: "#8a4a2a", skin: "#f0c8a8" };
const FEAST2 = { jacket: "#c8a040", dress: "#c8a040", pants: "#c8a040", boots: "#2a1a14", hat: "coif", cap: "#fff", hair: "#d8a040", skin: "#f2d2b8" };
const FEAST3 = { jacket: HOLLY, pants: "#3a2a1a", boots: "#2a1a14", hat: "hair", hair: "#2a1a10", beard: "#2a1a10", skin: "#8a5a3a", ruff: "#fff" };
const TAR = { jacket: "#3a4a6a", pants: "#c8b890", boots: "#3a2a1a", hat: "tuque", cap: "#b8323a", cuff: "#8a2a2a", knot: "#b8323a", beard: "#6a4a2a", skin: "#d8a080" };
const NAVY = { jacket: "#1a2238", pants: "#1a2238", boots: "#111", hat: "sailor", cap: "#ffffff", band: "#16161c", shirt: "#ffffff", tie: "#111111", skin: "#c89a70" };
const NAN = { jacket: "#2a2430", dress: "#2a2430", pants: "#2a2430", boots: "#111", hat: "coif", cap: "#f2eee6", hair: "#d8d8d8", skin: "#f0c8a8", ruff: "#e8e4dc" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
const bunHeld = (expr = null, r = 8) => (gg, x, y, u) => P.bun(gg, x, y - r * u * 0.3, r * u, 0, { expr });
function skyLon(key = "day") { screen(); P.sky(g, W, H, key, 0.75); }
function street(T, o = {}) { skyLon(o.sky ?? "day"); if (!o.night) { P.cloud(g, 160 + (T * 12) % 300, 260, 1.1, "#fff8ec"); P.cloud(g, 700 - (T * 8) % 200, 180, 0.8, "#fff8ec"); }
  P.tudorStreet(g, o.y ?? 1350, T, { dusk: o.dusk ?? 0, seed: o.seed ?? 2 }); }
function people(T, xs, y, s, list, exprs, opts = {}) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900, ...(typeof opts === "function" ? opts(i) : opts) }, x > 540 ? -1 : 1, T, 30 + i * 7)); }
// the 1592 decree: parchment scroll with rolled ends, wax seal; holes = number of punched "loopholes" (0..3), hk = hole pop progress
const HOLES = [[-250, 120], [0, 230], [250, 120]];
function decree(x, y, k, s = 1, holes = 0, T = 0) {
  if (k <= 0) return; const un = clamp(k, 0, 1);
  g.save(); g.translate(x, y); g.scale(s, s); const hw = 420, hh = 380 * easeOut(un) + 20;
  g.beginPath(); g.rect(-hw, -hh, hw * 2, hh * 2); g.fillStyle = PARCH; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.save(); g.beginPath(); g.rect(-hw, -hh, hw * 2, hh * 2); g.clip();
  g.fillStyle = "rgba(160,110,50,0.12)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(-hw + rnd(i, 1) * 2 * hw, -hh + rnd(i, 2) * 2 * hh, 20 + rnd(i, 3) * 40, 0, Math.PI * 2); g.fill(); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#3a2010";
  g.font = "900 64px 'Noto Serif', Georgia, serif"; g.fillText("BY ORDER", 0, -280);
  g.font = "700 44px 'Noto Serif', Georgia, serif"; g.fillText("London · 1592", 0, -205);
  g.font = "italic 700 50px 'Noto Serif', Georgia, serif"; g.fillText("No spiced buns", 0, -110); g.fillText("shall be sold…", 0, -45);
  g.strokeStyle = "rgba(60,30,15,0.35)"; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-330, 40 + i * 70); g.lineTo(330 - (i % 2) * 80, 40 + i * 70); g.stroke(); }
  for (let i = 0; i < holes; i++) { const [hx, hy] = HOLES[i]; const hk = clamp(holes - i, 0, 1); if (hk <= 0) continue; const r = 95 * back(hk);
    g.beginPath(); for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2, q = r * (j % 2 ? 0.86 : 1.06); g.lineTo(hx + Math.cos(a) * q, hy + Math.sin(a) * q); } g.closePath();
    const lg = g.createRadialGradient(hx, hy, 5, hx, hy, r); lg.addColorStop(0, "#fff8d0"); lg.addColorStop(1, "#ffc860"); g.fillStyle = lg; g.fill(); g.lineWidth = 6; g.strokeStyle = "#6a4020"; g.stroke();
    tag(String(3 - i), hx, hy, "#fff", 1, 90); }
  g.restore();
  for (const sy of [-hh, hh]) { g.beginPath(); g.roundRect(-hw - 30, sy - 26, hw * 2 + 60, 52, 26); g.fillStyle = "#e2c88a"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
  if (un > 0.6) { g.beginPath(); g.arc(300, hh - 70, 54, 0, Math.PI * 2); g.fillStyle = WAX; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#e8606a"; g.font = "900 48px 'Noto Serif', Georgia, serif"; g.fillText("ER", 300, hh - 66); }
  g.restore();
}
function badge(n, k, label) { if (k <= 0) return; screen(); g.save(); g.translate(540, 210); g.scale(back(k), back(k));
  g.beginPath(); g.roundRect(-330, -70, 660, 140, 70); g.fillStyle = "#1c1820"; g.fill(); g.lineWidth = 8; g.strokeStyle = TEAL; g.stroke();
  g.beginPath(); g.arc(-245, -12, 26, 0, Math.PI * 2); g.moveTo(-258, 6); g.lineTo(-268, 44); g.lineTo(-222, 44); g.lineTo(-232, 6); g.fillStyle = TEAL; g.fill();
  g.font = "900 70px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(`LOOPHOLE #${n}`, 40, 4); g.restore();
  if (label) tag(label, 540, 380, TEAL, k, 120); }
// circular iris from a scroll hole into the scene (k 0..1)
function iris(k, fn, cx = 540, cy = 960) { if (k >= 1) { fn(); return; } g.save(); screen(); g.beginPath(); g.arc(cx, cy, 60 + 1400 * ss(k), 0, Math.PI * 2); g.clip(); fn(); g.restore(); }
function tudorHall(T) { screen(); g.fillStyle = "#5a3a26"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#6a4630" : "#5e3e2a"; g.fillRect(i * 190 - 30, 300, 170, 900); } g.fillStyle = OAK; g.fillRect(0, 260, W, 60); g.fillRect(0, 1180, W, 40);
  for (let i = 0; i < 8; i++) P.holly(g, 60 + i * 140, 300 + 10 * Math.sin(T * 2 + i), 0.9, i * 0.7);
  g.beginPath(); g.rect(380, 420, 320, 380); g.fillStyle = "#1c2a4a"; g.fill(); g.lineWidth = 8; g.strokeStyle = OAK; g.stroke(); g.beginPath(); g.moveTo(540, 420); g.lineTo(540, 800); g.moveTo(380, 610); g.lineTo(700, 610); g.stroke();
  P.snowfall ? (g.save(), g.beginPath(), g.rect(380, 420, 320, 380), g.clip(), P.snowfall(g, T, 0.4, 20), g.restore()) : 0; }
function table(y, col = "#7a4a2a") { g.beginPath(); g.rect(-40, y, W + 80, 60); g.fillStyle = col; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = P.shadeHex(col, 0.75); g.fillRect(-40, y + 60, W + 80, 600); }
function calGrid(T, t0) { const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  days.forEach((d, i) => { const col = i % 4, row = Math.floor(i / 4), x = 210 + col * 220 + (row ? 110 : 0), y = 620 + row * 330, k = pop(T, t0 + i * 0.09, 0.2); if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.roundRect(-90, -120, 180, 240, 16); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
    g.fillStyle = "#c8323a"; g.fillRect(-90, -120, 180, 60); g.strokeRect(-90, -120, 180, 60); g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(d, 0, -90);
    P.bun(g, 0, 30, 50, T, {}); g.restore(); bigX(x, y + 20, 80, (T - t0 - 0.25 - i * 0.09) / 0.2); }); }
function lightning(T, t0) { const f = (T - t0) % 1.1; if (f < 0 || f > 0.16) return; screen(); g.fillStyle = `rgba(230,240,255,${0.55 * (1 - f / 0.16)})`; g.fillRect(0, 0, W, H);
  g.beginPath(); g.moveTo(760, 0); g.lineTo(700, 240); g.lineTo(770, 250); g.lineTo(680, 520); g.lineWidth = 14; g.strokeStyle = "#fffbe0"; g.stroke(); }
function rain(T, n = 70) { screen(); g.strokeStyle = "rgba(200,220,255,0.55)"; g.lineWidth = 4; for (let i = 0; i < n; i++) { const x = (rnd(i, 1) * 1300 + T * 300) % 1300 - 100, y = (rnd(i, 2) * 2100 + T * 1900) % 2100 - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 30, y + 70); g.stroke(); } }
function aroma(x, y, T, col = "rgba(255,240,210,0.8)") { g.strokeStyle = col; g.lineWidth = 9; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 12; k++) { const yy = y - k * 22, xx = x + (i - 1) * 50 + 18 * Math.sin(k * 0.8 - T * 5 + i); k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
function rope(y, T) { for (const x of [200, 880]) { g.beginPath(); g.rect(x - 16, y - 260, 32, 260); g.fillStyle = "#d8a840"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(x, y - 270, 26, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.moveTo(200, y - 220); g.quadraticCurveTo(540, y - 120 + 8 * Math.sin(T * 3), 880, y - 220); g.lineWidth = 22; g.strokeStyle = "#a8202a"; g.stroke(); }
function pedestal(x, y, T) { g.beginPath(); g.rect(x - 110, y - 300, 220, 300); g.fillStyle = "#e8e0d0"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(x - 140, y - 330, 280, 40); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(x, y - 345, 150, 40, 0, 0, Math.PI * 2); g.fillStyle = "#7a1f4a"; g.fill(); g.stroke(); }
function hands(T, t0, n = 6, y = 1500) { for (let i = 0; i < n; i++) { const k = clamp((T - t0 - i * 0.05) / 0.4, 0, 1), x = 120 + i * 170, yy = y + 300 - 260 * easeOut(k) + 15 * Math.sin(T * 8 + i);
  g.save(); g.translate(x, yy); g.rotate((540 - x) / 1500); g.beginPath(); g.rect(-40, 0, 80, 400); g.fillStyle = ["#7a1f2a", "#3a6a4a", RUSSET, "#2f5a8a", "#c8a040", "#5a4a6a"][i % 6]; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.ellipse(0, -20, 46, 52, 0, 0, Math.PI * 2); g.fillStyle = ["#f0c8a8", "#c89a70", "#e8b890", "#8a5a3a", "#f2d2b8", "#d8a080"][i % 6]; g.fill(); g.stroke();
  for (let f = -1; f <= 2; f++) { g.beginPath(); g.ellipse(f * 22 - 6, -70, 11, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke(); } g.restore(); } }

const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: a hot cross bun behind prison bars, sweating — "BUNS… BANNED?!"
    street(T, { sky: "golden" }); push(t, d, 540, 1000, 1.08, 1.16, T);
    screen(); g.fillStyle = "rgba(30,20,20,0.45)"; g.fillRect(0, 0, W, H);
    P.bun(g, 540, 1000, 300, T, { expr: "scared", look: 0.4 + 0.3 * Math.sin(T * 3) }); sweat(820, 760, 1.6, T); sweat(260, 800, 1.3, T + 0.4);
    for (let i = 0; i < 6; i++) { const x = 140 + i * 160; g.beginPath(); g.rect(x - 20, 560, 40, 820); g.fillStyle = "#5a5a68"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#9a9aac"; g.fillRect(x - 12, 570, 8, 800); }
    for (const y of [560, 1360]) { g.beginPath(); g.rect(80, y - 25, 920, 50); g.fillStyle = "#5a5a68"; g.fill(); g.stroke(); }
    screen(); tag("HOT CROSS BUNS", 540, 230, "#fff", 1, 112); tag("BANNED?!", 540, 390, REDX, 1 + 0.05 * Math.sin(T * 7), 160);
  }],
  [T_("banned"), (t, d, T) => { // "banned hot cross buns" — extreme close-up: the bun's face, a red X slashes across it
    skyLon("golden"); push(t, d, 540, 960, 1.0, 1.1, T);
    P.bun(g, 540, 1000, 420, T, { expr: "shock", look: -0.2 }); sweat(900, 700, 1.9, T);
    screen(); bigX(540, 980, 300, (T - T_("buns", 0)) / 0.25); stamp("ILLEGAL", 540, 330, (T - T_("buns", 0) - 0.1) / 0.25, REDX, -0.1, 130);
  }],
  [T_("except"), (t, d, T) => { // "except at funerals." — a funeral procession; a smiling bun rides on the coffin
    skyLon("dusk"); P.churchyard(g, 1300, T, { ring: 1, x: 820 }); push(t, d, 540, 1050, 1.0, 1.07, T);
    const px = 380 + t * 60; people(T, [px - 260, px + 260], 1560, 0.95, [MOURN1, MOURN2], ["deadpan", "nervous"]);
    P.coffin(g, px, 1050, 1.25, T, { bun: "happy" });
    people(T, [px - 120, px + 130], 1640, 1.0, [MOURN3, MOURN1], ["grin", "deadpan"]);
    screen(); tag("EXCEPT…", 540, 230, "#fff", pop(T, T_("except")), 120); tag("AT FUNERALS!", 540, 390, TEAL, pop(T, T_("funerals")), 130);
  }],
  [SEG(1), (t, d, T) => { // "In 1592, London's…" — an Elizabethan London street; 1592 pops
    street(T, { seed: 5 }); push(t, d, 540, 980, 1.0, 1.06, T);
    ch(300 + t * 90, 1620, 0.9, SELLER, { expr: "grin", mode: "stroll", phase: T * 1.4, look: 0.4 }, 1, T, 3);
    ch(820, 1640, 0.95, FEAST1, { expr: "talk", look: -0.5 }, -1, T, 6);
    screen(); bigNum("1592", CANDLE, null, pop(T, T_("1592")), 260); tag("LONDON", 540, 430, "#fff", pop(T, T_("londons")), 120);
  }],
  [T_("market"), (t, d, T) => { // "market clerk" — close-up: the Clerk of the Markets in ruff and bonnet, stern
    street(T, { seed: 7 }); P.marketStall(g, 820, 1420, 1.0, T); push(t, d, 520, 900, 1.0, 1.06, T);
    face(470, 640, 2.2, CLERK, { expr: talk(T, "stern", "talk"), look: 0.3 }, 1, T, 4);
    screen(); tag("CLERK OF THE MARKETS", 540, 230, CANDLE, pop(T, T_("clerk")), 70);
  }],
  [T_("outlawed"), (t, d, T) => { // "outlawed" — the decree unrolls, the wax seal slams
    screen(); g.fillStyle = "#5a3a26"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    decree(540, 900, (T - T_("outlawed")) / 0.35, 1.05, 0, T);
    if (T > T_("outlawed") + 0.35 && T < T_("outlawed") + 0.5) shakeAmt = 14;
    screen(); stamp("OUTLAWED", 540, 1560, (T - T_("outlawed") - 0.3) / 0.25, REDX, -0.1, 120);
  }],
  [T_("spiced"), (t, d, T) => { // "spiced buns." — the baker gasps over his tray of frightened buns
    street(T, { seed: 9 }); push(t, d, 540, 980, 1.02, 1.08, T);
    ch(540, 1800, 1.35, BAKER, { expr: "shock", look: 0 }, 1, T, 8); sweat(720, 600, 1.4, T);
    g.beginPath(); g.roundRect(240, 1060, 600, 60, 20); g.fillStyle = "#8a5a34"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
    for (let i = 0; i < 5; i++) P.bun(g, 300 + i * 120, 1020 - (i % 2) * 20, 62, T, { expr: i % 2 ? "scared" : "shock", look: (i - 2) * 0.3 });
    screen(); tag("SPICED BUNS", 540, 300, BUNB, pop(T, T_("spiced")), 120);
  }],
  [SEG(2), (t, d, T) => { // "But the law had three loopholes." — three holes punch through the decree, light shining through
    screen(); g.fillStyle = "#4a2e20"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    const h0 = T_("three", 0); const holes = clamp((T - h0 + 0.1) / 0.18, 0, 3);
    decree(540, 900, 1, 1.05, holes, T); if (holes > 0 && holes < 3 && (holes % 1) < 0.25) shakeAmt = 8;
    screen(); tag("3 LOOPHOLES", 540, 1590, TEAL, pop(T, T_("loopholes")), 130);
  }],
  [SEG(3), (t, d, T) => { // "Number three: Christmas." — through hole #3: a candle-lit Tudor Christmas feast
    const k = clamp(t / 0.45, 0, 1);
    screen(); g.fillStyle = "#4a2e20"; g.fillRect(0, 0, W, H); if (k < 1) { cam(540, 900, 1 + 2 * k); decree(540, 900, 1, 1.05, 3, T); }
    iris(k, () => { tudorHall(T); push(t, d, 540, 1000, 1.0, 1.05, T);
      people(T, [200, 540, 880], 1500, 1.0, [FEAST1, FEAST2, FEAST3], ["laugh", "grin", "yell"], (i) => ({ pose: "cheer" }));
      table(1180, "#7a4a2a"); for (let i = 0; i < 5; i++) P.bun(g, 150 + i * 195, 1150, 70, T, { expr: i === 2 ? "happy" : null }); P.candle(g, 250, 1180, 120, T); P.candle(g, 830, 1180, 120, T + 0.7); }, 540, 1020);
    badge(3, (T - SEG(3) - 0.2) / 0.3, null); tag("CHRISTMAS", 540, 390, "#fff", pop(T, T_("christmas")), 140);
  }],
  [SEG(4), (t, d, T) => { // "Number two: Good Friday." — a street seller calls "hot cross buns!" with a basket on a spring morning
    street(T, { seed: 11 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(540, 1780, 1.3, SELLER, { expr: talk(T, "shout", "grin"), look: 0 }, 1, T, 9);
    g.save(); g.translate(540, 715); g.beginPath(); g.ellipse(0, 0, 230, 60, 0, 0, Math.PI * 2); g.fillStyle = "#c89a5a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.restore();
    for (let i = 0; i < 5; i++) P.bun(g, 380 + i * 80, 675 - (i % 2) * 26, 52, T, { bounce: 1 });
    screen(); badge(2, (T - SEG(4) - 0.15) / 0.3, null); tag("GOOD FRIDAY", 540, 390, "#fff", pop(T, T_("good", 0)), 130);
  }],
  [SEG(5), (t, d, T) => { // "Number one: a funeral." — the churchyard, bell tolling, mourners each holding a bun
    skyLon("dusk"); P.churchyard(g, 1300, T, { ring: 1, x: 860 }); push(t, d, 540, 1100, 1.0, 1.08, T);
    people(T, [190, 450, 720, 960], 1700, 1.0, [MOURN1, MOURN2, MOURN3, MOURN2], ["deadpan", "nervous", "grin", "deadpan"], (i) => ({ pose: "hold", held: bunHeld(i === 2 ? "happy" : null, 15) }));
    screen(); badge(1, (T - SEG(5) - 0.15) / 0.3, null); tag("A FUNERAL", 540, 390, "#fff", pop(T, T_("funeral", 0)), 130);
  }],
  [SEG(6), (t, d, T) => { // "Any other day," — a baker sells a bun; the clerk looms up behind, angry
    street(T, { seed: 3 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    const k = easeOut((T - T_("day", 0)) / 0.4); ch(540, 1600 + 200 * (1 - k), 1.05, CLERK, { expr: "stern", look: 0 }, 1, T, 7); if (k > 0.5) angry(660, 600, 1.4, T);
    ch(230, 1760, 1.15, BAKER, { expr: "grin", pose: "give", held: bunHeld(null, 7), look: 0.5 }, 1, T, 2);
    ch(860, 1760, 1.1, FEAST2, { expr: "grin", pose: "give", look: -0.5 }, -1, T, 5);
    screen(); calPage(540, 300, T, "ANY DAY");
  }],
  [T_("went"), (t, d, T) => { // "your buns went…" — the clerk snatches the tray; buns tumble through the air
    street(T, { seed: 3 }); push(t, d, 540, 1000, 1.04, 1.1, T);
    ch(250, 1740, 1.15, BAKER, { expr: "shock", look: 0.5 }, 1, T, 2); sweat(380, 700, 1.3, T);
    ch(760, 1740, 1.2, CLERK, { expr: "shout", pose: "cheer", look: -0.4 }, -1, T, 7);
    for (let i = 0; i < 5; i++) { const a = t * 2.2 + i; P.bun(g, 560 + Math.cos(a) * (120 + i * 30), 560 + Math.sin(a * 1.3) * 90 - i * 40, 50, T, { expr: "shock", rot: a }); }
    screen(); tag("CONFISCATED!", 540, 300, REDX, pop(T, T_("went")), 120);
  }],
  [T_("poor"), (t, d, T) => { // "to the poor." — the clerk hands the buns to cheering poor folk
    street(T, { seed: 13 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(240, 1760, 1.1, CLERK, { expr: "smile", pose: "give", held: bunHeld("happy", 8), look: 0.5 }, 1, T, 7);
    people(T, [560, 760, 960], 1780, 1.0, [BEG1, BEG2, BEG3], ["laugh", "relief", "yell"], (i) => ({ pose: "cheer" }));
    for (let i = 0; i < 4; i++) { const k = ((T * 0.9 + i * 0.25) % 1); P.bun(g, 420 + k * 500, 900 - Math.sin(k * Math.PI) * 300 + i * 30, 44, T, { rot: k * 6 }); }
    screen(); tag("TO THE POOR", 540, 300, TEAL, pop(T, T_("poor")), 130);
  }],
  [SEG(7), (t, d, T) => { // "Officials said…" — the clerk, nose in the air, smug
    street(T, { seed: 15 }); push(t, d, 540, 880, 1.0, 1.05, T);
    face(540, 640, 2.2, CLERK, { expr: talk(T, "smirk", "talk"), look: -0.4, headTilt: -0.08 }, 1, T, 4);
    screen(); tag("“TOO SPECIAL…”", 540, 240, CANDLE, pop(T, T_("too")), 110);
  }],
  [T_("special", 0), (t, d, T) => { // "too special" — a bun on a velvet cushion on a pedestal, sparkling
    tudorHall(T); push(t, d, 540, 1000, 1.0, 1.08, T);
    pedestal(540, 1450, T); P.bun(g, 540, 1020, 170, T, { expr: "smug", glow: 0.5 }); sparkle(540, 980, 230, T);
    screen(); tag("TOO SPECIAL", 540, 260, CANDLE, pop(T, T_("special", 0)), 130);
  }],
  [T_("ordinary"), (t, d, T) => { // "for ordinary days." — a week of days, each crossed out
    screen(); g.fillStyle = PARCH; g.fillRect(0, 0, W, H); push(t, d, 540, 900, 1.0, 1.05, T);
    calGrid(T, T_("ordinary"));
    screen(); tag("ORDINARY DAYS", 540, 300, "#fff", pop(T, T_("ordinary")), 110);
  }],
  [SEG(8), (t, d, T) => { // "And people believed…" — Londoners gaze up in awe at a glowing, floating bun
    street(T, { sky: "dusk", dusk: 0.6, seed: 17 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    people(T, [170, 420, 670, 920], 1760, 1.0, [SELLER, FEAST1, BEG2, FEAST3], ["shock", "gulp", "shock", "talk"], { lookUp: 1 });
    P.bun(g, 540, 640 + 20 * Math.sin(T * 2.5), 150, T, { glow: 1, expr: "happy" });
    screen(); tag("MAGIC?!", 540, 250, TEAL, pop(T, T_("magic")), 150);
  }],
  [T_("magic"), (t, d, T) => { // "magic." — close-up: the glowing bun winks, sparkles everywhere
    skyLon("night"); P.stars(g, T, 90, 1900); push(t, d, 540, 960, 1.0, 1.12, T);
    P.bun(g, 540, 960, 330, T, { glow: 1, expr: "wink" }); sparkle(540, 960, 380, T); sparkle(540, 960, 260, T + 1);
    screen(); tag("MAGIC!", 540, 260, TEAL, 1 + 0.05 * Math.sin(T * 8), 160);
  }],
  [SEG(9), (t, d, T) => { // "A Good Friday bun never went moldy," — plain bread turns green, the Good Friday bun stays fresh
    screen(); g.fillStyle = "#e8d6b0"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const m = clamp((T - SEG(9) - 0.3) / 1.2, 0, 1);
    table(1250, "#8a5a34"); P.bun(g, 290, 1120, 150, T, { mold: m, expr: m > 0.5 ? "sleep" : null, old: 0.15 * m }); P.bun(g, 790, 1120, 150, T, { expr: "smug", glow: 0.35 });
    tag("REGULAR", 290, 870, "#fff", 1, 70); tag("GOOD FRIDAY", 790, 870, TEAL, 1, 70);
    screen(); calPage(540, 320, T, m < 0.5 ? "DAY 1" : "1 YEAR"); check(790, 1500, 80, (T - T_("moldy")) / 0.3); bigX(290, 1500, 80, (T - T_("moldy")) / 0.3);
  }],
  [T_("stopped"), (t, d, T) => { // "stopped kitchen fires," — a bun hangs from the beam; the hearth fire flares… and dies down
    screen(); g.fillStyle = "#4a3022"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    const f = t < 0.5 ? 1 + t : Math.max(0.25, 1.5 - (t - 0.5) * 2.2);
    P.hearth(g, 640, 1500, 1.4, T, 230 * f); g.fillStyle = OAK; g.fillRect(-40, 250, W + 80, 70);
    g.beginPath(); g.moveTo(300, 320); g.lineTo(300, 470); g.lineWidth = 6; g.strokeStyle = "#c8b080"; g.stroke(); P.bun(g, 300, 540, 90, T, { expr: "smug", glow: 0.5, rot: 0.1 * Math.sin(T * 2) });
    ch(170, 1820, 1.05, WIFE, { expr: f > 1 ? "shock" : "relief", look: 0.6 }, 1, T, 3);
    screen(); tag("NO FIRES", 540, 230, "#fff", pop(T, T_("fires")), 130);
  }],
  [T_("saved"), (t, d, T) => { // "and saved sailors from shipwrecks." — a galleon in a storm, a glowing bun nailed to the mast
    skyLon("night"); push(t, d, 540, 1000, 1.0, 1.08, T); shakeAmt = 6;
    P.tallShip(g, 520, 1250, 1.0, T * 2.2, { sail: "#e8dcc0", hull: "#4a2a1a", stripe: "#d8a840", flag: "#c8323a" });
    P.bun(g, 520, 600, 70, T, { glow: 1, expr: "happy" });
    P.ocean(g, 1260, T * 1.6, ["#2a4a6e", "#203e5e", "#18324e", "#10263e"], -1500, 2600, 2.6);
    rain(T); lightning(T, T_("saved") + 0.3);
    screen(); tag("NO SHIPWRECKS", 540, 230, TEAL, pop(T, T_("shipwrecks")), 110);
  }],
  [T_("shipwrecks") + 0.25, (t, d, T) => { // "…shipwrecks." — a sailor in a Monmouth cap hugs his bun, rain pouring
    skyLon("night"); push(t, d, 540, 900, 1.0, 1.08, T);
    face(540, 650, 2.1, TAR, { expr: "relief", look: 0, pose: "hold", held: bunHeld("happy", 18) }, 1, T, 5);
    rain(T); screen(); tag("SAVED!", 540, 240, "#fff", pop(T, T_("shipwrecks") + 0.25), 140);
  }],
  [SEG(10), (t, d, T) => { // "So Londoners simply baked them…" — night kitchen: a woman pulls buns from her oven, shushing
    screen(); g.fillStyle = "#2a1a14"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.bakeOven(g, 700, 1450, 1.3, T, 1);
    ch(270, 1800, 1.2, WIFE, { expr: T > T_("secret") ? "whistle" : "grin", pose: "point", pointUp: 0.9, look: 0.3 }, 1, T, 3);
    for (let i = 0; i < 3; i++) P.bun(g, 560 + i * 140, 1230 - 10 * Math.sin(T * 3 + i), 60, T, { expr: "sleep" });
    screen(); tag("SHHH!", 540, 260, TEAL, pop(T, T_("secret")), 150);
  }],
  [T_("secret"), (t, d, T) => { // "in secret" — outside at night: the clerk prowls past with a lantern, sniffing the air
    street(T, { sky: "night", night: true, dusk: 1, seed: 19 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    const x = 900 - t * 260; ch(x, 1740, 1.15, CLERK, { expr: "deadpan", look: -0.4 }, -1, T, 7);
    P.lantern ? P.lantern(g, x - 190, 1180, 50, Math.sin(T * 4) * 0.2) : 0;
    aroma(250, 1000, T); qmark(x, 620, 0.7, T, CANDLE);
    screen(); tag("IN SECRET", 540, 250, "#fff", pop(T, T_("secret")), 130);
  }],
  [T_("home"), (t, d, T) => { // "at home." — the house at night, chimney smoke curling, a bun silhouette in the lit window
    skyLon("night"); P.stars(g, T, 80, 1100); push(t, d, 540, 1050, 1.0, 1.08, T);
    sun(840, 300, 70, "#f6f2d8");
    P.cottage(g, 540, 1450, 2.3, T, { col: PLASTER, roof: "#6a3a2a", lit: 1, door: "#5a3424" }); aroma(700, 600, T);
    P.ground(g, -300, 1400, 1450, "#2a3a2a");
    screen(); tag("AT HOME", 540, 250, CANDLE, pop(T, T_("home")), 140);
  }],
  [SEG(11), (t, d, T) => { // "Today," — modern London night lights + TODAY stamp
    skyLon("dusk"); push(t, d, 540, 1000, 1.0, 1.06, T);
    for (let i = 0; i < 9; i++) { const x = i * 130, h = 300 + 400 * rnd(i, 4); g.beginPath(); g.rect(x, 1350 - h, 110, h); g.fillStyle = "#2a2a44"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke();
      for (let w = 0; w < 6; w++) { g.fillStyle = rnd(i * 9 + w, 5) > 0.4 ? "#ffd88a" : "#3a3a5a"; g.fillRect(x + 20 + (w % 2) * 40, 1350 - h + 30 + Math.floor(w / 2) * 70, 26, 40); } }
    P.ground(g, -300, 1400, 1350, "#3a3a44");
    screen(); stamp("TODAY", 540, 700, (T - SEG(11)) / 0.25, TEAL, -0.08, 170);
  }],
  [T_("pub"), (t, d, T) => { // "a London pub still hangs…" — a dark pub; a net of old blackened buns hangs from the beam
    screen(); P.pubInterior(g, W, H, T, { ceilY: 330 }); push(t, d, 540, 900, 1.0, 1.07, T);
    P.bunNet(g, 540, 330, 1.5, 9, T);
    screen(); tag("A LONDON PUB", 540, 1580, CANDLE, pop(T, T_("pub")), 110);
  }],
  [T_("new"), (t, d, T) => { // "a new bun every Good Friday." — a sailor adds a fresh, smiling bun to the net
    screen(); P.pubInterior(g, W, H, T, { ceilY: 300 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    const k = easeOut((T - T_("new")) / 0.6);
    P.bunNet(g, 380, 300, 1.2, 9, T, k > 0.95 ? 0 : -1);
    ch(780, 1900, 1.35, NAVY, { expr: "grin", pose: "point", pointUp: 0.95, look: -0.5 }, -1, T, 4);
    if (k < 0.95) P.bun(g, lerp(700, 380, k), lerp(560, 480, k), 50, T, { expr: "happy" });
    screen(); tag("EVERY GOOD FRIDAY", 540, 230, TEAL, pop(T, T_("good", 2)), 96);
  }],
  [SEG(12), (t, d, T) => { // "Ban something special," — a bun on display behind a velvet rope, BANNED sign
    tudorHall(T); push(t, d, 540, 1000, 1.0, 1.05, T);
    pedestal(540, 1500, T); P.bun(g, 540, 1080, 160, T, { expr: "smug" }); rope(1500, T);
    stamp("BANNED", 540, 700, (T - T_("ban")) / 0.25, REDX, -0.12, 130);
  }],
  [T_("people", 1), (t, d, T) => { // "and people only want it more." — dozens of hands lunge for the bun
    tudorHall(T); push(t, d, 540, 1000, 1.03, 1.1, T);
    pedestal(540, 1500, T); P.bun(g, 540, 1080, 160, T, { expr: "shock" }); rope(1500, T); hands(T, T_("people", 1), 6, 1350);
    screen(); tag("WANT IT MORE!", 540, 300, TEAL, pop(T, T_("want")), 130);
  }],
  [SEG(13), (t, d, T) => { // ENDING: dusk churchyard; an old mourner slips a bun out from her sleeve and grins
    skyLon("dusk"); P.churchyard(g, 1300, T, { ring: 0.4, x: 840, lit: 1 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(540, 1900, 1.5, NAN, { expr: T > T_("bun", 2) ? "smirk" : "nervous", look: 0.2, pose: "point", pointUp: 0.55, held: bunHeld("happy", 22) }, 1, T, 30);
    screen(); tag("WOULD YOU", 540, 230, "#fff", pop(T, T_("would")), 120); tag("SNEAK ONE IN?", 540, 380, TEAL, pop(T, T_("sneak")), 120);
    tag("COMMENT ↓", 540, 1790 + 14 * Math.sin(T * 7), CANDLE, back((T - T_("funeral", 1)) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 110);
  }],
];
const SH = SHOTS.map((s) => s[0]);
function calPage(x, y, T, txt) { g.save(); g.translate(x, y); g.rotate(0.04 * Math.sin(T * 2)); g.beginPath(); g.roundRect(-230, -110, 460, 220, 18); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = "#c8323a"; g.fillRect(-230, -110, 460, 60); g.strokeRect(-230, -110, 460, 60); g.font = "900 84px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#241726"; g.fillText(txt, 0, 34); g.restore(); }

// ---------------- captions (teal accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(banned|ban|hot|cross|buns|bun|funerals|funeral|1592|londons|london|clerk|outlawed|spiced|three|loopholes|christmas|good|friday|two|one|poor|special|ordinary|magic|moldy|fires|shipwrecks|secret|home|today|pub|new|more|sneak)$/i;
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
  const fl = [T_("outlawed") + 0.35, T_("three", 0), T_("went")].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(40,20,10,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
