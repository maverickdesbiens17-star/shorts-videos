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

// « Why Did America Hide Radios in Fake Poop? » — Vietnam War spy droppings, TWO AGENCIES / TWO VERSIONS:
// CIA seismic intrusion detector disguised as tiger droppings (CIA Museum: 10.3 cm, vibrations of people/vehicles up to 300 m,
// coded radio impulses) vs the military-intelligence T-1151 "Doo" transmitter (c. 1970: dog/monkey dropping, peat-moss crust,
// planted by Special Forces teams days or weeks ahead as a homing beacon for aircraft, also a rescue beacon for downed pilots).
// Structure: "two agencies, two versions" — hook on the absurd gadget, version A (CIA/tiger), version B (military/dog-monkey),
// mechanism + missions, VS recap, one-line lesson. Palette: Vietnam night jungle (deep teal-navy, jungle green) + olive drab
// + manila dossiers + classified red + phosphor-green radio. Caption accent: hazard yellow. Running label: dossier() file folder.
const NIGHT = "#0c1c26", OLIVE = "#5f6b3a", MANILA = "#e8cf8f", REDST = "#d8323a", PHOS = "#5aff96", KHAKI = "#c8b47a", HAZ = "#ffd23f", MOSS = "#6a8a3a", CREAM = "#f6f0dc";
const TERRA = REDST, SUNY = HAZ, COBALT = "#2a4a8a", CYAN = PHOS;

// ---------------- cast ----------------
const TECH = { jacket: "#f2f0ea", tie: "#24345a", pants: "#5a5a66", boots: "#2a2220", hat: "hair", hair: "#2a2220", glasses: true, skin: "#f2dcc6" };
const AGENT = { jacket: "#3a3e48", tie: "#8a1e2e", shirt: true, pants: "#3a3e48", boots: "#1a1416", hat: "fedora", cap: "#4a4a50", band: "#1a1a1a", skin: "#f0cba8" };
const BRASS = { jacket: OLIVE, tie: "#3a3a2a", pants: OLIVE, boots: "#2a2016", hat: "hair", hair: "#8a6a4a", moustache: "#6a4a30", skin: "#eec09a", build: "stout" };
const GREEN = { jacket: "#4f5a32", pants: "#4f5a32", boots: "#1f1a14", hat: "boonie", cap: "#5f6b3a", skin: "#d8a47a" };
const GREEN2 = { ...GREEN, cap: "#4a5530", skin: "#f0cba8" };
const RADIO = { jacket: OLIVE, pants: OLIVE, boots: "#2a2016", hat: "hair", hair: "#3a2a20", skin: "#c98f62" };
const PILOT = { jacket: "#7a8060", pants: "#7a8060", boots: "#2a2016", hat: "flight", cap: "#e8e6dc", visor: "#2a3440", skin: "#f2dcc6" };
const WALKER = { jacket: "#4a5a3a", pants: "#3a4a30", boots: "#2a2016", hat: "safari", cap: "#5a6a3a", band: "#3a4a2a", skin: "#e4b48a" };
const VIEW = { jacket: "#e8a020", pants: "#3a4a6a", boots: "#2a2220", hat: "hair", hair: "#6a4428", skin: "#f0cba8" };

// ---------------- backdrops ----------------
const SKY = (top, bot, horizon = 1250) => { const gr = g.createLinearGradient(0, -300, 0, horizon); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-1500, -1500, 4100, 5000); };
function moon(x, y, r) { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 3); gr.addColorStop(0, "rgba(220,240,255,0.35)"); gr.addColorStop(1, "rgba(220,240,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "#eef4e8"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(x - r * 0.3, y + r * 0.2, r * 0.18, 0, Math.PI * 2); g.fillStyle = "#d4dccc"; g.fill(); }
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function fireflies(T, n = 14, y0 = 700, y1 = 1500) { for (let i = 0; i < n; i++) { const x = (rnd(i, 7) * 1200 + T * 20 * (rnd(i, 8) - 0.5)) % 1200 - 60, y = lerp(y0, y1, rnd(i, 9)) + 30 * Math.sin(T * 1.3 + i), a = 0.4 + 0.6 * Math.abs(Math.sin(T * 2 + i));
  const gr = g.createRadialGradient(x, y, 1, x, y, 22); gr.addColorStop(0, `rgba(220,255,140,${a})`); gr.addColorStop(1, "rgba(220,255,140,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill(); } }
/** night jungle trail: moonlit teal sky, stars, dark leaf walls, dirt trail; dusk=1 → dawn gold */
function jungleNight(T, hy = 1300, dawn = 0) {
  if (dawn) { SKY("#f2a65a", "#ffe0a0", hy); sun(760, hy - 520, 90, "#fff0c0"); }
  else { SKY("#081422", "#1f4a4a", hy); P.stars(g, T, 80, hy - 400, 3); moon(800, 330, 62); }
  P.jungle(g, hy - 120, T, dawn ? ["#3a5a2a", "#4a6a2e", "#5a7a34"] : ["#0f2a22", "#163a2a", "#1d4a30"], 1.1);
  P.ground(g, -3000, 4000, hy, dawn ? "#5a6a2a" : "#162a1c");
  g.fillStyle = dawn ? "#9a7a4a" : "#3a3024"; g.beginPath(); g.moveTo(380, hy); g.lineTo(700, hy); g.lineTo(1300, 2200); g.lineTo(-200, 2200); g.closePath(); g.fill();
  if (!dawn) fireflies(T, 12, hy - 600, hy + 200);
}
/** misty green day jungle */
function jungleDay(T, hy = 1350) {
  SKY("#9fd6b0", "#eef2c8", hy); sun(820, 380, 70, "#fff8d8"); P.cloud(g, 200 + T * 10, 300, 0.8);
  P.jungle(g, hy - 260, T, ["#5a9a5a", "#3f8a4a", "#2f7a3e"], 1.0);
  g.fillStyle = "rgba(235,245,225,0.35)"; g.fillRect(-1500, hy - 500, 4100, 300);
  P.ground(g, -3000, 4000, hy, "#4f7a32"); g.fillStyle = "#8a6a3e"; g.beginPath(); g.moveTo(-500, hy + 120); g.quadraticCurveTo(540, hy + 40, 1600, hy + 160); g.lineTo(1600, hy + 340); g.quadraticCurveTo(540, hy + 220, -500, hy + 300); g.closePath(); g.fill();
}
/** 1960s gadget lab: pale green walls, pegboard, chalkboard sketch, steel bench */
function lab(T, board = "TIGER SCAT  v1") {
  screen(); g.fillStyle = "#cfe0d4"; g.fillRect(0, 0, W, H); g.fillStyle = "#b8ccbe"; g.fillRect(0, 1180, W, 30);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(60 + c * 40, 320 + r * 40, 5, 0, Math.PI * 2); g.fillStyle = "#9ab0a0"; g.fill(); }
  g.beginPath(); g.rect(40, 290, 260, 380); g.lineWidth = 6; g.strokeStyle = "#8a9a8e"; g.stroke();
  g.save(); g.translate(120, 420); g.rotate(0.6); g.fillStyle = "#6a6a72"; g.fillRect(-10, -90, 20, 150); g.restore(); g.save(); g.translate(220, 480); g.rotate(-0.3); g.fillStyle = "#c8323a"; g.fillRect(-8, -60, 16, 120); g.restore();
  g.beginPath(); g.rect(380, 250, 640, 420); g.fillStyle = "#24382e"; g.fill(); g.lineWidth = 16; g.strokeStyle = "#8a6a3a"; g.stroke();
  g.strokeStyle = "rgba(240,240,230,0.85)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.ellipse(620, 470, 150, 50, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(700, 420); g.lineTo(720, 330); g.stroke();
  g.beginPath(); g.moveTo(780, 470); g.lineTo(900, 400); g.stroke(); g.fillStyle = "rgba(240,240,230,0.85)"; g.font = "900 40px Georgia, serif"; g.textAlign = "center"; g.fillText(board, 700, 610); g.fillText("ANT.", 930, 395);
  g.fillStyle = "#8a8f98"; g.fillRect(0, 1420, W, 40); g.fillStyle = "#5a5e66"; g.fillRect(0, 1460, W, 500); g.lineWidth = 6; g.strokeStyle = P.INK; g.strokeRect(-10, 1420, W + 20, 40);
  const sw = 0.06 * Math.sin(T * 1.5); g.save(); g.translate(880, 0); g.rotate(sw); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 160); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.moveTo(-60, 230); g.lineTo(0, 160); g.lineTo(60, 230); g.closePath(); g.fillStyle = "#3f6a5a"; g.fill(); g.stroke(); g.restore();
}
/** sandbagged listening post at night: dark olive wall, hanging bulb, map */
function bunker(T) {
  screen(); g.fillStyle = "#26301e"; g.fillRect(0, 0, W, H); const sw = 0.08 * Math.sin(T * 1.7);
  g.save(); g.translate(540, 0); g.rotate(sw); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 300); g.lineWidth = 4; g.strokeStyle = "#111"; g.stroke(); const gr = g.createRadialGradient(0, 330, 10, 0, 330, 700); gr.addColorStop(0, "rgba(255,230,150,0.45)"); gr.addColorStop(1, "rgba(255,230,150,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 330, 700, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(0, 330, 26, 0, Math.PI * 2); g.fillStyle = "#fff4c0"; g.fill(); g.lineWidth = 4; g.stroke(); g.restore();
  g.beginPath(); g.rect(640, 420, 360, 260); g.fillStyle = MANILA; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.strokeStyle = "#5a8a5a"; g.lineWidth = 5; g.beginPath(); g.moveTo(760, 430); g.bezierCurveTo(700, 520, 820, 560, 780, 670); g.stroke(); P.INK && (g.fillStyle = REDST); g.beginPath(); g.arc(790, 560, 10, 0, Math.PI * 2); g.fill();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { g.beginPath(); g.ellipse(c * 170 + (r % 2) * 85 - 20, 1560 + r * 90, 95, 50, 0, 0, Math.PI * 2); g.fillStyle = r % 2 ? "#8a7a52" : "#9a8a5e"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); }
}
function museum(T) { screen(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#14141c"); gr.addColorStop(1, "#2a2430"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (const x of [300, 780]) { g.beginPath(); g.moveTo(x - 40, 0); g.lineTo(x + 40, 0); g.lineTo(x + 260, 1500); g.lineTo(x - 260, 1500); g.closePath(); g.fillStyle = "rgba(255,240,200,0.10)"; g.fill(); }
  g.fillStyle = "#3a3440"; g.fillRect(0, 1500, W, 420); }
function pedestal(x, y, w, label) { g.beginPath(); g.rect(x - w / 2, y, w, 400); g.fillStyle = "#e8e4dc"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(x - w / 2 - 20, y - 20, w + 40, 30); g.fillStyle = "#f6f2ea"; g.fill(); g.stroke();
  if (label) { g.fillStyle = "#2a2430"; g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x, y + 80); } }
function glassCase(x, y, w, h) { g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = "rgba(200,230,255,0.12)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "rgba(220,240,255,0.7)"; g.stroke(); g.beginPath(); g.moveTo(x - w / 2 + 30, y - h + 30); g.lineTo(x - w / 2 + 90, y - h + 120); g.lineWidth = 8; g.stroke(); }
function boot(x, y, s, a, k = 1) { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.globalAlpha = clamp(k, 0, 1); g.fillStyle = "rgba(10,10,10,0.55)";
  g.beginPath(); g.ellipse(0, -30, 34, 52, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(0, 50, 28, 30, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.restore(); }
function ripples(x, y, T, col = HAZ, n = 3, r = 260) { g.save(); for (let i = 0; i < n; i++) { const k = (T * 1.4 + i / n) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(x, y, 40 + k * r, (40 + k * r) * 0.22, 0, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = col; g.stroke(); } g.restore(); }
function leavesFront(T, y = 1900, col = "#0e2418") { for (let i = 0; i < 7; i++) P.leaf(g, -60 + i * 190, y + 40 * (i % 2), 380 + 60 * (i % 3), (i - 3) * 0.25, col, T); }

// ---------------- labels ----------------
/** NEW running label: manila case-file folder with a typed title + red stamp (TOP SECRET / CLASSIFIED) */
function dossier(x, y, k, title, sub = "", stampTxt = "TOP SECRET", rot = -0.04, w = 640) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot + (1 - clamp(k, 0, 1)) * 0.5); const s = k < 1 ? lerp(0.3, 1, back(clamp(k, 0, 1))) : 1; g.scale(s, s); const h = w * 0.62;
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(-w / 2 + 16, -h / 2 + 16, w, h);
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(-w / 2 + w * 0.36, -h / 2); g.lineTo(-w / 2 + w * 0.4, -h / 2 - 50); g.lineTo(-w / 2 + w * 0.08, -h / 2 - 50); g.closePath(); g.fillStyle = "#d8bd78"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = MANILA; g.fill(); g.stroke();
  g.fillStyle = "#3a2a1a"; g.font = "700 30px 'Courier New', monospace"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("FILE No. " + (title.length * 37 + 1151), -w / 2 + w * 0.1, -h / 2 - 22);
  g.font = `900 ${Math.min(96, (w * 0.82) / Math.max(4, title.length) * 1.6)}px 'Courier New', monospace`; g.textAlign = "center"; g.fillStyle = "#1a1410"; g.fillText(title, 0, -h * 0.12);
  if (sub) { g.font = "700 40px 'Courier New', monospace"; g.fillText(sub, 0, h * 0.08); }
  g.save(); g.translate(0, h * 0.3); g.rotate(-0.12); g.font = "900 64px Montserrat"; const tw = g.measureText(stampTxt).width + 50; g.lineWidth = 9; g.strokeStyle = REDST; g.strokeRect(-tw / 2, -46, tw, 92); g.fillStyle = REDST; g.textAlign = "center"; g.fillText(stampTxt, 0, 4); g.restore();
  g.restore();
}
const pop = (T, w, d = 0.25) => back((T - w) / d);
function vsBadge(x, y, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(clamp(k, 0, 1.2), clamp(k, 0, 1.2)); g.rotate(-0.1); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 90 : 130; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = HAZ; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.font = "900 110px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.fillText("VS", 0, 6); g.restore(); }
function crosshair(x, y, r, k, T) { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate((1 - clamp(k, 0, 1)) * 2); const rr = r * lerp(2, 1, easeOut(clamp(k, 0, 1)));
  g.lineWidth = 16; g.strokeStyle = P.INK; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); g.lineWidth = 9; g.strokeStyle = REDST; g.stroke();
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(rr * 0.5, 0); g.lineTo(rr * 1.3, 0); g.lineWidth = 16; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = REDST; g.stroke(); }
  g.beginPath(); g.arc(0, 0, 10 + 4 * Math.sin(T * 12), 0, Math.PI * 2); g.fillStyle = REDST; g.fill(); g.restore(); }
function morse(txt, x, y, k, col = PHOS, size = 90) { if (k <= 0) return; const n = Math.round(txt.length * clamp(k, 0, 1)); tag(txt.slice(0, n), x, y, col, 1, size); }
function calendar(x, y, k, T, n) { g.save(); g.translate(x, y); g.rotate(-0.05); g.beginPath(); g.roundRect(-280, -330, 560, 660, 24); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-280, -330, 560, 180, [24, 24, 0, 0]); g.fillStyle = OLIVE; g.fill(); g.stroke(); g.fillStyle = "#fff"; g.font = "900 90px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WEEK", 0, -240);
  g.fillStyle = P.INK; g.font = "900 300px Montserrat"; g.fillText(String(n), 0, 60);
  const f = k; if (k > 0 && k < 1) { g.save(); g.beginPath(); g.rect(-280, -150, 560, 480); g.clip(); g.translate(0, -150); g.scale(1, Math.cos(f * Math.PI)); g.fillStyle = "#e8e0c8"; g.fillRect(-280, 0, 560, 480); g.restore(); } g.restore(); void k; }

// ---------------- shots: [start, fn(t in shot, shot length, global T)] ----------------
const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: a pile of poop on a moonlit jungle trail sprouts a blinking antenna; TOP SECRET; "FAKE POOP?!"
    jungleNight(T, 1350); push(t, d, 540, 1150, 1.08, 1.18, T);
    P.dropping(g, 540, 1420, 2.3, "tiger", T, { antenna: clamp((t - 0.25) / 0.4, 0, 1), shine: 1 });
    if (t > 0.6) P.radioRings(g, 540 + 60 * 2.3, 1420 - (66 + 170) * 2.3, T, PHOS, 3, 260);
    leavesFront(T, 1950);
    screen(); tag("SPY GADGET", 540, 210, "#fff", 1, 110); tag("FAKE POOP?!", 540, 350, HAZ, 1 + 0.04 * Math.sin(T * 6), 140);
    stamp("TOP SECRET", 540, 1640, (t - 0.15) / 0.2, REDST, -0.1, 100);
  }],
  [T_("vietnam", 0), (t, d, T) => { // "in Vietnam" — wide jungle at dusk, a helicopter thumps across; VIETNAM WAR
    jungleDay(T, 1350); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.heli(g, lerp(-300, 1300, (T - T_("vietnam", 0)) / 1.6), 520, 0.75, T, {});
    screen(); tag("VIETNAM", 540, 1560, HAZ, pop(T, T_("vietnam", 0)) * 1.2, 130); tag("1960s", 540, 1700, "#fff", pop(T, T_("vietnam", 0) + 0.15), 90);
  }],
  [T_("fake", 0), (t, d, T) => { // "was fake poop." — close-up: the dropping winks, sparkles; stamp FAKE!
    screen(); g.fillStyle = "#1a3a2a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.4; g.beginPath(); g.moveTo(540, 1000); g.arc(540, 1000, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(255,210,63,0.10)"; g.fill(); }
    P.dropping(g, 540, 1240, 3.0, "tiger", T, { eyes: t > 0.4 ? "wink" : "open", shine: 1 }); sparkle(540, 960, 330, T, HAZ);
    screen(); stamp("FAKE!", 540, 360, (T - T_("fake", 0) - 0.15) / 0.2, REDST, -0.12, 160);
  }],
  [SEG(1), (t, d, T) => { // "The CIA made theirs" — CIA lab: a tech in a lab coat proudly lifts his creation; CIA dossier
    lab(T, "TIGER SCAT v1"); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(330, 1640, 1.0, TECH, { expr: talk(T, "grin", "talk"), look: 0.4, pose: "hold", held: (gg, x, y, u) => P.dropping(gg, x, y + 10 * u, 0.55 * u, "tiger", T, { antenna: 1, led: true }) }, 1, T, 5);
    dossier(800, 1060, (T - SEG(1)) / 0.35, "CIA", "VERSION A", "TOP SECRET", 0.05, 460);
  }],
  [T_("tiger", 0), (t, d, T) => { // "look like tiger droppings." — a tiger strolls past its "own" dropping; TIGER DROPPINGS
    jungleDay(T, 1300); push(t, d, 540, 1100, 1.0, 1.06, T);
    P.tiger(g, lerp(-350, 620, clamp(t / 1.6, 0, 1)), 1480, 0.95, T, { look: "calm" });
    P.dropping(g, 860, 1520, 1.2, "tiger", T, {});
    screen(); tag("TIGER", 540, 220, "#ff9a3a", pop(T, T_("tiger", 0)) * 1.2, 140); tag("DROPPINGS", 540, 370, "#fff", pop(T, T_("droppings", 0)), 110);
  }],
  [SEG(2), (t, d, T) => { // "Tigers roamed Vietnam's jungles," — tiger walking through the misty jungle (camera tracks)
    jungleDay(T, 1350); cam(540 + t * 60, 1050, 1.04 + 0.03 * t / d, 0, T);
    P.tiger(g, 400 + t * 60, 1560, 1.15, T, { look: "calm" }); P.birdwing && P.birdwing(g, 820 + 40 * Math.sin(T), 700, 0.8, T);
    screen(); tag("TIGERS ROAMED", 540, 220, "#ff9a3a", pop(T, SEG(2)), 110); tag("THE JUNGLE", 540, 360, "#fff", pop(T, T_("jungles")), 100);
  }],
  [T_("nobody", 0), (t, d, T) => { // "so nobody looked twice." — a passer-by on the trail pinches his nose and walks on by
    jungleNight(T, 1300); push(t, d, 540, 1100, 1.0, 1.06, T);
    P.dropping(g, 760, 1500, 1.3, "tiger", T, { stink: 1, flies: 2 });
    ch(lerp(200, 430, clamp(t / d, 0, 1)), 1700, 0.95, WALKER, { expr: "pained", look: -0.9, mode: "stroll", phase: T * 1.6 }, -1, T, 9);
    screen(); tag("NOBODY", 540, 220, "#fff", pop(T, T_("nobody", 0)), 120); tag("LOOKED TWICE", 540, 360, HAZ, pop(T, T_("twice")), 110);
  }],
  [SEG(3), (t, d, T) => { // "Inside," — the dropping's lid swings open: batteries, circuit, antenna wire
    screen(); g.fillStyle = "#cfe0d4"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.05, 1.12, T);
    for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(60,90,80,0.2)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, i * 170); g.lineTo(W, i * 170); g.stroke(); g.beginPath(); g.moveTo(i * 100, 0); g.lineTo(i * 100, H); g.stroke(); }
    P.dropping(g, 540, 1250, 3.2, "tiger", T, { open: clamp((T - SEG(3)) / 0.5, 0, 1) });
    screen(); tag("INSIDE:", 540, 280, "#fff", pop(T, SEG(3)), 110); tag("A SENSOR", 540, 420, HAZ, pop(T, T_("sensor")), 120);
    tag("10 cm", 540, 1550, "#fff", pop(T, SEG(3) + 0.6), 90);
  }],
  [T_("trucks"), (t, d, T) => { // "felt trucks" — night trail: a truck rumbles by, ground ripples reach the dropping
    jungleNight(T, 1250); push(t, d, 540, 1050, 1.0, 1.05, T);
    P.truck(g, lerp(-400, 600, clamp(t / d, 0, 1)), 1360, 0.8, T, { lights: 1, star: false, col: "#4a4e3a", canvas: "#5a5a42" });
    P.dropping(g, 820, 1620, 1.2, "tiger", T, { antenna: 1 }); ripples(820, 1620, T, HAZ, 3, 320);
    shakeAmt = 6;
    screen(); tag("TRUCKS", 540, 230, HAZ, pop(T, T_("trucks")) * 1.2, 140);
  }],
  [T_("footsteps"), (t, d, T) => { // "and footsteps" — boot prints appear one by one, each one sends a ripple
    jungleNight(T, 1100); push(t, d, 540, 1150, 1.05, 1.1, T);
    for (let i = 0; i < 5; i++) { const tk = T_("footsteps") + i * 0.22; boot(200 + i * 150, 1500 + (i % 2) * 90, 1.4, 0.25, (T - tk) / 0.1); if (T > tk) ripples(200 + i * 150, 1500 + (i % 2) * 90, T - tk, "rgba(255,210,63,0.8)", 1, 200); }
    P.dropping(g, 880, 1800, 1.1, "tiger", T, { antenna: 1 });
    screen(); tag("FOOTSTEPS", 540, 230, "#fff", pop(T, T_("footsteps")) * 1.1, 130);
  }],
  [T_("300"), (t, d, T) => { // "up to 300 meters away," — measuring line from the dropping to a far truck: 300 METERS
    jungleNight(T, 1200); push(t, d, 540, 1000, 1.0, 1.04, T);
    P.truck(g, 900, 1230, 0.32, T, { lights: 1, star: false, col: "#4a4e3a", canvas: "#5a5a42" });
    P.dropping(g, 170, 1500, 1.0, "tiger", T, { antenna: 1 });
    const k = clamp((T - T_("300")) / 0.6, 0, 1); g.setLineDash([30, 22]); g.beginPath(); g.moveTo(230, 1400); g.lineTo(lerp(230, 830, k), lerp(1400, 1180, k)); g.lineWidth = 10; g.strokeStyle = HAZ; g.stroke(); g.setLineDash([]);
    bigNum("300", HAZ, "METERS AWAY", pop(T, T_("300")), 420);
  }],
  [SEG(4), (t, d, T) => { // "and radioed" — antenna fully up, radio waves fly off over the trees toward a far base
    jungleNight(T, 1400); push(t, d, 540, 1100, 1.0, 1.06, T);
    P.dropping(g, 300, 1560, 1.6, "tiger", T, { antenna: 1 }); P.radioRings(g, 300 + 96, 1560 - 236 * 1.6 + 40, T, PHOS, 4, 520, -1.2, 0.2);
    for (let i = 0; i < 5; i++) { const k = ((T - SEG(4)) * 0.8 + i / 5) % 1; g.beginPath(); g.arc(lerp(420, 1000, k), lerp(1150, 500, k) - 80 * Math.sin(k * Math.PI), 14, 0, Math.PI * 2); g.fillStyle = PHOS; g.fill(); }
    screen(); tag("RADIO", 540, 230, PHOS, pop(T, T_("radioed")) * 1.2, 140);
  }],
  [T_("coded"), (t, d, T) => { // "coded pulses" — green scope with pulse trains; · – · ·
    bunker(T); push(t, d, 540, 960, 1.04, 1.1, T);
    P.receiver(g, 540, 980, 860, T, { label: "SENSOR 07" });
    screen(); tag("CODED PULSES", 540, 260, PHOS, pop(T, T_("coded")), 110); morse("· — · ·  — ·", 540, 1500, (T - T_("pulses")) / 0.6, HAZ, 110);
  }],
  [T_("americans"), (t, d, T) => { // "back to the Americans." — a US radio operator in headphones scribbles the signal
    bunker(T); push(t, d, 540, 1000, 1.05, 1.12, T);
    face(380, 860, 1.9, RADIO, { expr: talk(T, "talk", "grin"), look: 0.6 }, 1, T, 14);
    g.beginPath(); g.arc(380, 780, 210, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 26; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = "#3a3a3a"; g.stroke();
    for (const x of [170, 590]) { g.beginPath(); g.ellipse(x, 860, 52, 70, 0, 0, Math.PI * 2); g.fillStyle = "#2a2a2a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); }
    P.receiver(g, 840, 1350, 420, T, {}); P.radioRings(g, 860, 1100, T, PHOS, 3, 160);
    screen(); tag("THE AMERICANS", 540, 230, HAZ, pop(T, T_("americans")), 110);
  }],
  [SEG(5), (t, d, T) => { // "But the military built" — split VS: CIA tech (left) vs a military-intelligence officer (right)
    screen(); g.fillStyle = "#cfe0d4"; g.fillRect(0, 0, W / 2, H); g.fillStyle = "#6a7448"; g.fillRect(W / 2, 0, W / 2, H); push(t, d, 540, 960, 1.0, 1.05, T);
    face(270, 820, 1.35, TECH, { expr: T > T_("military") + 0.2 ? "shock" : "smirk", look: 0.5 }, 1, T, 5);
    face(810, 820, 1.35, BRASS, { expr: talk(T, "smirk", "talk"), look: -0.5 }, -1, T, 15);
    g.fillStyle = P.INK; g.fillRect(W / 2 - 8, 0, 16, H); vsBadge(540, 560, pop(T, SEG(5) + 0.1));
    screen(); tag("CIA", 270, 230, "#fff", 1, 110); tag("MILITARY", 810, 230, HAZ, pop(T, T_("military")) * 1.1, 100);
  }],
  [T_("rival"), (t, d, T) => { // "a rival version." — the officer slaps his own dossier on the desk: VERSION B
    lab(T, "T-1151"); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(300, 1800, 1.0, BRASS, { expr: talk(T, "grin", "talk"), look: 0.5, pose: "point", pointUp: 0.2 }, 1, T, 15);
    dossier(760, 1080, (T - T_("rival")) / 0.35, "T-1151", "VERSION B", "CLASSIFIED", -0.05, 460);
    screen(); tag("RIVAL VERSION", 540, 230, HAZ, pop(T, T_("rival")), 110);
  }],
  [SEG(6), (t, d, T) => { // "Theirs looked like dog" — a dog sniffs the coil dropping, tail wagging; DOG?
    jungleDay(T, 1300); push(t, d, 540, 1150, 1.03, 1.1, T);
    P.dog(g, 380, 1620, 1.6, T, "#b8844a"); P.dropping(g, 760, 1620, 1.5, "dog", T, {});
    screen(); tag("DOG POOP?", 540, 230, "#fff", pop(T, T_("dog")) * 1.1, 130);
  }],
  [T_("monkey"), (t, d, T) => { // "or monkey poop," — a shocked macaque next to the same dropping; OR MONKEY?
    jungleDay(T, 1300); push(t, d, 540, 1150, 1.05, 1.1, T);
    P.monkey(g, 340, 1640, 1.9, T, { shock: 1 }); P.dropping(g, 780, 1640, 1.5, "dog", T, { flies: 2 });
    screen(); tag("OR MONKEY?", 540, 230, HAZ, pop(T, T_("monkey")) * 1.1, 130);
  }],
  [T_("crusted"), (t, d, T) => { // "crusted with moss." — tweezers sprinkle peat moss onto the coil in the lab
    lab(T, "PEAT MOSS"); push(t, d, 540, 1150, 1.08, 1.16, T);
    P.dropping(g, 540, 1440, 2.6, "dog", T, { shine: 1 });
    for (let i = 0; i < 10; i++) { const k = ((T - T_("crusted")) * 1.3 + i / 10) % 1; g.beginPath(); g.ellipse(520 + rnd(i, 4) * 120, lerp(700, 1150, k), 12, 8, i, 0, Math.PI * 2); g.fillStyle = i % 2 ? MOSS : "#4f7a2e"; g.fill(); }
    g.save(); g.translate(600, 640); g.rotate(0.2 + 0.05 * Math.sin(T * 6)); g.beginPath(); g.moveTo(-14, -300); g.lineTo(-6, 0); g.moveTo(14, -300); g.lineTo(6, 0); g.lineWidth = 16; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#c8ccd4"; g.stroke(); g.restore();
    screen(); tag("+ MOSS", 540, 250, MOSS === "#6a8a3a" ? "#9ad05a" : MOSS, pop(T, T_("moss")) * 1.2, 130);
  }],
  [SEG(7), (t, d, T) => { // "Special Forces" — close-up: a Special Forces soldier in a boonie hat, finger to lips
    jungleNight(T, 1500); push(t, d, 540, 900, 1.05, 1.12, T);
    face(540, 820, 2.1, GREEN, { expr: "smirk", look: 0.3, pose: "point", pointUp: 0.55 }, 1, T, 21);
    leavesFront(T, 1960, "#123020");
    screen(); tag("SPECIAL FORCES", 540, 230, HAZ, pop(T, T_("special")), 100);
  }],
  [T_("hid"), (t, d, T) => { // "hid it" — the soldier sets the dropping beside the trail, then slips into the leaves
    jungleNight(T, 1300); push(t, d, 540, 1150, 1.02, 1.08, T);
    const k = clamp((T - T_("hid")) / 0.6, 0, 1);
    ch(lerp(560, 360, k), 1720, 0.95, GREEN2, { expr: "smirk", look: 0.6, pose: "give", held: k < 0.5 ? (gg, x, y, u) => P.dropping(gg, x, y + 30 * u, 0.4 * u, "dog", T, {}) : undefined }, 1, T, 22);
    if (k >= 0.5) P.dropping(g, 760, 1700, 1.1, "dog", T, { antenna: 1 });
    leavesFront(T, 1980, "#123020");
    screen(); tag("HIDDEN", 540, 230, "#fff", pop(T, T_("hid")), 120);
  }],
  [T_("supply"), (t, d, T) => { // "beside enemy supply trails." — supply trucks roll down the trail past the hidden dropping
    jungleNight(T, 1150); push(t, d, 540, 1100, 1.0, 1.05, T);
    for (let i = 0; i < 2; i++) P.truck(g, lerp(-200 - i * 700, 900 - i * 700, clamp(t / (d + 1), 0, 1)), 1300 + i * 10, 0.55, T + i, { lights: 1, star: false, col: "#4a4e3a", canvas: "#5a5a42" });
    P.dropping(g, 780, 1620, 1.1, "dog", T, { antenna: 1 });
    screen(); tag("SUPPLY TRAIL", 540, 230, HAZ, pop(T, T_("supply")), 120);
  }],
  [SEG(8), (t, d, T) => { // "Weeks later," — calendar flips WEEK 1 → 2 → 3
    bunker(T); push(t, d, 540, 960, 1.0, 1.06, T);
    const q = (T - SEG(8)) / 0.4, n = 1 + Math.min(2, Math.floor(q)); calendar(540, 900, q < 2.3 ? (q % 1) / 0.35 : 1, T, n);
    screen(); tag("WEEKS LATER", 540, 1450, HAZ, pop(T, T_("weeks")), 120);
  }],
  [T_("guided"), (t, d, T) => { // "it guided planes" — a homing beam rises from the dropping to a plane overhead
    jungleNight(T, 1500); push(t, d, 540, 1000, 1.0, 1.05, T);
    const px = lerp(1300, 300, clamp(t / (d + 0.3), 0, 1)), py = 520;
    g.setLineDash([26, 20]); g.lineDashOffset = -T * 120; g.beginPath(); g.moveTo(540, 1360); g.lineTo(px, py + 60); g.lineWidth = 12; g.strokeStyle = PHOS; g.stroke(); g.setLineDash([]);
    P.plane(g, px, py, 0.7, T, { dir: -1 }); P.dropping(g, 480, 1620, 1.1, "dog", T, { antenna: 1 }); P.radioRings(g, 480, 1620 - 280, T, PHOS, 3, 200);
    screen(); tag("PLANES", 540, 1760, "#fff", pop(T, T_("planes")) * 1.2, 120);
  }],
  [T_("target"), (t, d, T) => { // "straight to the target." — crosshair locks onto the blinking beacon; TARGET LOCKED
    jungleNight(T, 1200); push(t, d, 540, 1150, 1.04, 1.12, T);
    P.truck(g, 640, 1360, 0.6, T * 0.2, { lights: 0, star: false, col: "#4a4e3a", canvas: "#5a5a42" }); P.dropping(g, 300, 1560, 1.0, "dog", T, { antenna: 1 });
    crosshair(560, 1200, 220, (T - T_("target")) / 0.35, T);
    screen(); stamp("TARGET", 540, 300, (T - T_("target") - 0.1) / 0.2, REDST, -0.1, 140);
  }],
  [SEG(9), (t, d, T) => { // "Downed pilots" — a pilot dangles from his parachute in a tree, nervous
    jungleDay(T, 1600); push(t, d, 540, 1000, 1.03, 1.1, T);
    g.beginPath(); g.ellipse(540, 330, 360, 210, 0, Math.PI, 0); g.closePath(); g.fillStyle = CREAM; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(180 + i * 180, 330); g.quadraticCurveTo(540 + (i - 2) * 60, 700, 540 + (i - 2) * 20, 930); g.lineWidth = 3; g.strokeStyle = P.INK; g.stroke(); if (i % 2) { g.beginPath(); g.moveTo(540 + (i - 2) * 90, 330); g.lineTo(540 + (i - 2) * 90, 140); g.stroke(); } }
    for (let i = 0; i < 6; i++) P.leaf(g, 100 + i * 180, 420, 340, (i - 2.5) * 0.5, "#2f7a3e", T);
    ch(540, 1700 + 10 * Math.sin(T * 2), 0.9, PILOT, { expr: "nervous", look: 0, pose: "cheer" }, 1, T, 31); sweat(680, 1000, 1.2, T);
    screen(); tag("DOWNED PILOT", 540, 1780, HAZ, pop(T, T_("downed")), 110);
  }],
  [T_("call"), (t, d, T) => { // "used it to call" — the pilot taps Morse on the beacon: ··· ––– ··· SOS
    jungleDay(T, 1350); push(t, d, 540, 1100, 1.05, 1.12, T);
    face(380, 880, 1.8, PILOT, { expr: talk(T, "talk", "stern"), look: 0.7, pose: "point", pointUp: -0.35 }, 1, T, 31);
    P.dropping(g, 820, 1460, 1.4, "dog", T, { antenna: 1, led: Math.floor(T * 8) % 2 === 0 }); P.radioRings(g, 820, 1460 - 300, T, PHOS, 3, 220);
    screen(); morse("··· ——— ···", 540, 250, (T - T_("call")) / 0.5, PHOS, 110); tag("SOS", 540, 400, "#fff", pop(T, T_("call") + 0.3), 130);
  }],
  [T_("rescue"), (t, d, T) => { // "for rescue." — a rescue helicopter swoops in and lowers the hoist; pilot cheers
    jungleDay(T, 1500); push(t, d, 540, 1000, 1.0, 1.06, T);
    const k = clamp((T - T_("rescue")) / 0.6, 0, 1); P.heli(g, lerp(1300, 600, easeOut(k)), 520, 0.8, T, { dir: -1, cable: 500 * k });
    ch(560, 1760, 0.85, PILOT, { expr: "laugh", look: 0, pose: "cheer" }, 1, T, 31);
    screen(); stamp("RESCUED!", 540, 1500, (T - T_("rescue") - 0.3) / 0.2, "#3fbf5a", -0.08, 110);
  }],
  [SEG(10), (t, d, T) => { // "Two agencies," — two dossiers side by side: CIA / T-1151
    screen(); g.fillStyle = "#2a2e24"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    dossier(290, 760, (T - SEG(10)) / 0.3, "CIA", "1960s", "TOP SECRET", -0.08, 460); dossier(790, 1100, (T - SEG(10) - 0.2) / 0.3, "T-1151", "c.1970", "CLASSIFIED", 0.06, 460);
    screen(); tag("TWO AGENCIES", 540, 250, HAZ, pop(T, T_("agencies")), 110);
  }],
  [T_("animals"), (t, d, T) => { // "two animals," — tiger (left) vs dog + monkey (right), split screen
    screen(); g.fillStyle = "#e8a050"; g.fillRect(0, 0, W / 2, H); g.fillStyle = "#7aa85a"; g.fillRect(W / 2, 0, W / 2, H); push(t, d, 540, 1000, 1.0, 1.05, T);
    g.save(); g.beginPath(); g.rect(0, 0, W / 2, H); g.clip(); P.tiger(g, 300, 1200, 0.85, T, { look: "calm", phase: 0.1 }); g.restore();
    P.dog(g, 700, 1150, 0.9, T, "#b8844a"); P.monkey(g, 900, 1180, 1.0, T, {});
    P.dropping(g, 270, 1500, 1.0, "tiger", T, {}); P.dropping(g, 810, 1500, 1.0, "dog", T, {});
    g.fillStyle = P.INK; g.fillRect(W / 2 - 8, 0, 16, H); vsBadge(540, 640, pop(T, T_("animals")));
    screen(); tag("TWO ANIMALS", 540, 250, "#fff", pop(T, T_("animals")), 110);
  }],
  [T_("one"), (t, d, T) => { // "one disgusting idea." — both droppings on a podium, flies, stink lines; EWW
    museum(T); push(t, d, 540, 1100, 1.04, 1.1, T);
    pedestal(300, 1300, 340, "CIA"); pedestal(780, 1300, 340, "MILITARY");
    P.dropping(g, 300, 1280, 1.15, "tiger", T, { stink: 1, flies: 2, antenna: 1 }); P.dropping(g, 780, 1280, 1.15, "dog", T, { stink: 1, flies: 2, antenna: 1 });
    screen(); tag("ONE IDEA:", 540, 250, "#fff", pop(T, T_("one")), 110); tag("DISGUSTING", 540, 400, "#9ad05a", pop(T, T_("disgusting")) * 1.1, 130);
  }],
  [SEG(11), (t, d, T) => { // "The best hiding place" — museum glass case: the spy droppings on display; BEST HIDING PLACE
    museum(T); push(t, d, 540, 1100, 1.0, 1.06, T);
    pedestal(540, 1350, 600, "SPY MUSEUM"); glassCase(540, 1330, 560, 520);
    P.dropping(g, 430, 1320, 1.0, "tiger", T, { shine: 1 }); P.dropping(g, 660, 1320, 1.0, "dog", T, { shine: 1 }); sparkle(540, 1050, 260, T, HAZ);
    screen(); tag("THE BEST", 540, 250, "#fff", pop(T, T_("best")), 110); tag("HIDING PLACE", 540, 400, HAZ, pop(T, T_("hiding")), 120);
  }],
  [T_("touch"), (t, d, T) => { // "nobody wants to touch." — a hand reaches in… and recoils; DON'T TOUCH
    jungleDay(T, 1350); push(t, d, 540, 1200, 1.05, 1.12, T);
    P.dropping(g, 540, 1560, 2.2, "dog", T, { stink: 1, flies: 3 });
    const k = T < T_("touch") + 0.35 ? clamp((T - T_("touch") + 0.4) / 0.6, 0, 1) : 1 - clamp((T - T_("touch") - 0.35) / 0.25, 0, 1) * 0.8;
    const hx = lerp(1250, 720, k), hy2 = lerp(700, 1150, k);
    g.beginPath(); g.moveTo(1300, 500); g.quadraticCurveTo(1100, 700, hx, hy2); g.lineWidth = 130; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 112; g.strokeStyle = "#3a6ad8"; g.stroke();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hx, hy2); g.lineTo(hx - 70 + i * 22, hy2 + 70 - Math.abs(i - 1.5) * 12); g.lineCap = "round"; g.lineWidth = 34; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = VIEW.skin; g.stroke(); }
    g.beginPath(); g.arc(hx, hy2, 62, 0, Math.PI * 2); g.fillStyle = VIEW.skin; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
    screen(); stamp("NOPE!", 540, 330, (T - T_("touch") - 0.35) / 0.2, REDST, -0.1, 150);
  }],
  [SEG(12), (t, d, T) => { // ending: dawn on the trail, the dropping winks, antenna blinking: WOULD YOU? COMMENT ↓
    jungleNight(T, 1350, 1); push(t, d, 540, 1150, 1.0, 1.06, T);
    P.dropping(g, 540, 1420, 2.2, "tiger", T, { eyes: t > 0.6 ? "wink" : "open", antenna: 1, shine: 1 });
    face(160, 1250, 0.8, VIEW, { expr: "nervous", look: 0.8 }, 1, T, 40);
    screen(); tag("WOULD YOU", 540, 220, "#fff", pop(T, T_("would")), 120); tag("PICK IT UP?", 540, 370, HAZ, pop(T, T_("picked")), 130);
    tag("COMMENT ↓", 540, 1760, "#fff", back((t - 0.9) / 0.3), 90);
  }],
];
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (hazard-yellow accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(americas|secret|spy|gadget|vietnam|fake|poop|cia|tiger|droppings|tigers|jungles|nobody|twice|sensor|trucks|footsteps|300|meters|radioed|coded|pulses|americans|military|rival|dog|monkey|moss|special|forces|hid|supply|trails|weeks|guided|planes|target|downed|pilots|rescue|two|agencies|animals|one|disgusting|best|hiding|touch|picked)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/[.,:?]$/g, (m) => (m === "?" ? "?" : ""));
  const pop2 = back((T - w.t0 + 0.03) / 0.12), key = KEY.test(txt.normalize("NFD").replace(/[^A-Za-z0-9]/g, ""));
  g.save(); g.translate(W / 2, H * 0.7); g.rotate(key ? -0.03 : 0); g.scale(0.85 + 0.15 * pop2, 0.85 + 0.15 * pop2);
  let fs = 104; g.font = `900 ${fs}px Montserrat`; const mw = g.measureText(txt.toUpperCase()).width; if (mw > 980) { fs *= 980 / mw; g.font = `900 ${fs}px Montserrat`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText(txt.toUpperCase(), 0, 0);
  g.fillStyle = key ? HAZ : "#ffffff"; g.fillText(txt.toUpperCase(), 0, 0); g.restore();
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
  const fl = [T_("target"), T_("rescue")].map((s) => clamp(1 - Math.abs(T - s - 0.15) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.5})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(5,15,20,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
