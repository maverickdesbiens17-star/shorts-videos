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

// « Why Did College Kids Swallow Live Goldfish? » — the 1939 goldfish-swallowing craze (Harvard, 3 March 1939 → Penn 25,
// MIT 42, Clark 89; worms, mice, records; Senator George Krapf's bill "to preserve the fish from cruel and wanton consumption").
// Structure: RECORD RACE — a 1930s campus stadium scoreboard is the running device: every new college bumps the leaderboard,
// the counter spins up, then the craze collapses (exams) and the quote lands the punchline; ends on the board with an empty
// row for the viewer. Palette: Ivy-League campus — red brick, ivy green, limestone cream, varsity navy & crimson, aquarium
// aqua, goldfish orange. Caption accent: goldfish orange. New engine: hat "boater", varsity letter sweaters (o.letter,
// o.stripes), paint.js goldfish / fishbowl / pennant / mouse / worm / record78 / typewriter; main.js scoreboard(), headline().
const BRICK = "#b5523b", IVY = "#3f7a3a", LIME_ = "#efe3c4", NAVY = "#1f2c5a", CRIM = "#9e1b2e", AQUA = "#5fd0e0", GOLDF = "#ff8a1f", CREAM = "#f6f0dc", SKYB = "#9fd0f0";
const TERRA = BRICK, SUNY = "#ffd23f", COBALT = NAVY, OLIVE = IVY, CYAN = AQUA;

// ---------------- cast ----------------
const SK = ["#f5d3b3", "#eec09a", "#f2dcc6", "#d8a47a", "#f0cba8", "#c98f62"];
const LOTH = { jacket: CRIM, letter: "H", letterCol: CREAM, letterRim: "#1a1012", stripes: CREAM, pants: "#8a8a90", boots: "#5a3a24", hat: "hair", hair: "#6a4428", skin: "#f5d3b3" };
const ROOM1 = { jacket: "#c8b48a", tie: NAVY, pants: "#5a5a66", boots: "#3a2a22", hat: "boater", cap: "#ecd28a", band: CRIM, skin: "#f2dcc6" };
const ROOM2 = { jacket: "#4a5a7a", tie: "#c8a030", pants: "#4a4a52", boots: "#2a1a14", hat: "hair", hair: "#d8b060", glasses: true, skin: "#eec09a" };
const PENN = { jacket: NAVY, letter: "P", letterCol: "#c8202a", letterRim: CREAM, stripes: "#c8202a", pants: "#7a7a82", boots: "#3a2a22", hat: "hair", hair: "#2a1a14", skin: "#f0cba8" };
const MIT = { jacket: "#8a8f98", tie: "#8a1e2e", pants: "#4a4a52", boots: "#2a1a14", hat: "hair", hair: "#3a2a20", glasses: true, skin: "#f2dcc6" };
const CLARK = { jacket: CREAM, letter: "C", letterCol: "#c8202a", letterRim: "#1a1012", stripes: "#c8202a", pants: "#5a5a66", boots: "#3a2a22", hat: "hair", hair: "#1a1210", skin: "#e4b48a", moustache: undefined };
const SENATOR = { jacket: "#2a2a34", tie: "#8a1e2e", pants: "#2a2a34", boots: "#1a1416", hat: "bald", hair: "#c8c4bc", sideburns: "#c8c4bc", glasses: true, build: "stout", skin: "#f0cba8" };
const KIDS = (v) => ({ jacket: [CRIM, NAVY, "#3f7a3a", "#c8782a", "#6a4a8a"][v % 5], letter: ["H", "P", "S", "B", "N"][v % 5], letterCol: CREAM, letterRim: "#1a1012", stripes: CREAM,
  pants: "#6a6a72", boots: "#3a2a22", hat: v % 3 === 1 ? "boater" : "hair", cap: "#ecd28a", band: NAVY, hair: ["#3a2a20", "#8a5a3a", "#c8a060", "#2a2020", "#6a4428"][v % 5], skin: SK[v % 6] });

// ---------------- backdrops ----------------
const SKY = (top, bot, horizon = 1250) => { const gr = g.createLinearGradient(0, -300, 0, horizon); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-1500, -1500, 4100, 5000); };
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function birds(T, x0, y0, n = 3) { for (let i = 0; i < n; i++) { const x = x0 + ((T * 60 + i * 140) % 1400) - 200, y = y0 + i * 40 + 10 * Math.sin(T * 3 + i), f = 14 * Math.sin(T * 12 + i * 2);
  g.beginPath(); g.moveTo(x - 22, y - f); g.quadraticCurveTo(x - 10, y - 8, x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y - f); g.lineWidth = 5; g.strokeStyle = P.INK; g.lineCap = "round"; g.stroke(); } }
function elm(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-22, 0); g.lineTo(-14, -260); g.lineTo(14, -260); g.lineTo(22, 0); g.closePath(); g.fillStyle = "#6a4a30"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  for (const [dx, dy, r, c] of [[-90, -300, 110, "#4a8a3a"], [90, -310, 115, "#3f7a32"], [0, -400, 140, "#5a9a42"], [-40, -260, 90, "#4a8a3a"], [60, -250, 95, "#3a7030"]]) { g.beginPath(); g.arc(dx + 4 * Math.sin(T * 1.5 + dx), dy, r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.stroke(); }
  g.restore(); }
/** red-brick college hall with white trim, ivy, cupola clock and lawn */
function campus(T, hy = 1200, dusk = 0) {
  SKY(dusk ? "#7a5a8a" : SKYB, dusk ? "#ffb880" : "#fff2d8", hy); sun(860, hy - 760, 70, dusk ? "#ffd08a" : "#fff8e0");
  P.cloud(g, 120 + T * 14, hy - 820, 1.0); P.cloud(g, 700 - T * 10, hy - 960, 0.8); birds(T, 80, hy - 860, 3);
  const bx = -40, bw = 1160, top = hy - 560;
  g.beginPath(); g.moveTo(540, top - 330); g.lineTo(470, top - 200); g.lineTo(610, top - 200); g.closePath(); g.fillStyle = "#3f6a5a"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(470, top - 200, 140, 200); g.fillStyle = LIME_; g.fill(); g.stroke(); P.clockFace?.(g, 540, top - 110, 44, T * 0.2, T * 0.02);
  g.beginPath(); g.moveTo(bx, top); g.lineTo(540, top - 120); g.lineTo(bx + bw, top); g.closePath(); g.fillStyle = "#5a4a44"; g.fill(); g.stroke();
  g.beginPath(); g.rect(bx, top, bw, hy - top); g.fillStyle = BRICK; g.fill(); g.stroke();
  g.strokeStyle = "rgba(90,30,20,0.35)"; g.lineWidth = 2; for (let r = 0; r < (hy - top) / 26; r++) { g.beginPath(); g.moveTo(bx, top + r * 26); g.lineTo(bx + bw, top + r * 26); g.stroke(); }
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const x = 30 + c * 180, y = top + 70 + r * 230; g.beginPath(); g.rect(x, y, 110, 160); g.fillStyle = dusk ? "#ffd88a" : "#cfe6f2"; g.fill(); g.lineWidth = 8; g.strokeStyle = CREAM; g.stroke(); g.lineWidth = 3; g.strokeStyle = P.INK; g.strokeRect(x - 4, y - 4, 118, 168);
    g.beginPath(); g.moveTo(x + 55, y); g.lineTo(x + 55, y + 160); g.moveTo(x, y + 80); g.lineTo(x + 110, y + 80); g.lineWidth = 5; g.strokeStyle = CREAM; g.stroke(); }
  for (let i = 0; i < 90; i++) { const x = lerp(bx, bx + 330, rnd(i, 1)) + (i % 2 ? 0 : 830), y = lerp(top + 20, hy, rnd(i, 2)); g.beginPath(); g.ellipse(x, y, 16, 11, rnd(i, 3) * 3, 0, Math.PI * 2); g.fillStyle = i % 3 ? IVY : "#5a9a42"; g.fill(); }
  P.ground(g, -3000, 4000, hy, "#6aa84a"); g.fillStyle = "#c8b898"; g.beginPath(); g.moveTo(470, hy); g.lineTo(610, hy); g.lineTo(800, 2200); g.lineTo(280, 2200); g.closePath(); g.fill();
  elm(-30, hy + 140, 1.1, T); elm(1110, hy + 160, 1.15, T + 2);
}
/** dorm room: striped wallpaper, pennants, window, wood floor */
function dorm(T, pens = [["HARVARD", CRIM]]) {
  screen(); g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#dcc89a"; for (let i = 0; i < 14; i++) g.fillRect(i * 90, 0, 40, H);
  g.beginPath(); g.rect(640, 300, 340, 440); g.fillStyle = SKYB; g.fill(); g.lineWidth = 14; g.strokeStyle = "#6a4a30"; g.stroke(); g.beginPath(); g.moveTo(810, 300); g.lineTo(810, 740); g.moveTo(640, 520); g.lineTo(980, 520); g.stroke();
  elm(900, 760, 0.5, T);
  pens.forEach(([t, c], i) => P.pennant(g, 60 + (i % 2) * 40, 330 + i * 210, 480, t, c, CREAM, T + i, 0.05 * (i % 2 ? 1 : -1)));
  g.fillStyle = "#8a5a32"; g.fillRect(0, 1500, W, 420); g.strokeStyle = "#6a4422"; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 1500 + i * 60); g.lineTo(W, 1500 + i * 60); g.stroke(); }
}
function table(y = 1460, col = "#7a4a2a") { g.beginPath(); g.rect(-100, y, 1300, 50); g.fillStyle = col; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = shadeC(col); g.fillRect(-100, y + 50, 1300, 600); }
const shadeC = (c) => P.shadeHex(c, 0.7);
function stateHouse(T, x = 540, y = 1250, s = 1) { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-460, -380, 920, 380); g.fillStyle = BRICK; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-260, -470, 520, 470); g.fillStyle = "#c8664a"; g.fill(); g.stroke();
  for (let i = 0; i < 6; i++) { g.beginPath(); g.rect(-230 + i * 88, -300, 34, 300); g.fillStyle = CREAM; g.fill(); g.lineWidth = 4; g.stroke(); }
  g.beginPath(); g.moveTo(-290, -470); g.lineTo(0, -590); g.lineTo(290, -470); g.closePath(); g.fillStyle = CREAM; g.fill(); g.lineWidth = 7; g.stroke();
  g.beginPath(); g.rect(-150, -680, 300, 100); g.fillStyle = CREAM; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, -680, 160, 190, 0, Math.PI, 0); g.closePath(); const gr = g.createLinearGradient(-160, 0, 160, 0); gr.addColorStop(0, "#c8901a"); gr.addColorStop(0.4, "#ffe070"); gr.addColorStop(1, "#b07a10"); g.fillStyle = gr; g.fill(); g.stroke();
  g.beginPath(); g.rect(-14, -920, 28, 60); g.fillStyle = "#ffe070"; g.fill(); g.lineWidth = 4; g.stroke();
  for (let r = 0; r < 2; r++) for (const sd of [-1, 1]) for (let c = 0; c < 2; c++) { g.beginPath(); g.rect(sd * (310 + c * 80) - 25, -320 + r * 150, 50, 90); g.fillStyle = "#cfe6f2"; g.fill(); g.lineWidth = 4; g.stroke(); }
  sparkle(0, -760, 120, T, "#fff6c2"); g.restore(); }

// ---------------- labels ----------------
/** NEW running device: 1930s stadium scoreboard "GOLDFISH RECORD" — navy board, cream frame, bulbs, flip tiles */
function scoreboard(rows, x, y, k, T, hi = -1, lights = 1, title = "GOLDFISH RECORD", w = 900) {
  if (k <= 0) return; g.save(); g.translate(x, y); const s = k < 1 ? lerp(0.5, 1, back(k)) : 1; g.scale(s, s);
  const h = 230 + rows.length * 120;
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(-w / 2 + 18, -h / 2 + 18, w, h);
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#14203f"; g.fill(); g.lineWidth = 22; g.strokeStyle = CREAM; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.INK; g.strokeRect(-w / 2 - 11, -h / 2 - 11, w + 22, h + 22);
  for (let i = 0; i < 22; i++) { const bx = -w / 2 + 30 + i * (w - 60) / 21, on = lights > 0 && ((Math.floor(T * 8) + i) % 3 !== 0 || lights > 1);
    for (const by of [-h / 2 + 40, h / 2 - 40]) { g.beginPath(); g.arc(bx, by, 11, 0, Math.PI * 2); g.fillStyle = on ? "#ffe680" : "#4a4a40"; g.fill(); g.lineWidth = 3; g.strokeStyle = P.INK; g.stroke(); } }
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 70px Georgia, serif"; g.fillStyle = lights > 0 ? "#ffd23f" : "#6a6a5a"; g.fillText(title, 0, -h / 2 + 115);
  rows.forEach(([name, num, kk = 1], i) => { if (kk <= 0) return; const yy = -h / 2 + 230 + i * 120, a = clamp(kk, 0, 1);
    g.globalAlpha = a; g.beginPath(); g.rect(-w / 2 + 50, yy - 48, w - 100, 96); g.fillStyle = i === hi ? "#2f4a8a" : "#1c2a52"; g.fill();
    g.font = "900 64px Montserrat"; g.textAlign = "left"; g.fillStyle = i === hi ? "#ffd23f" : CREAM; g.fillText(name, -w / 2 + 80, yy + 4);
    const str = String(num); g.textAlign = "center";
    for (let j = 0; j < str.length; j++) { const tx = w / 2 - 80 - (str.length - 1 - j) * 82; g.beginPath(); g.roundRect(tx - 36, yy - 44, 72, 88, 8); g.fillStyle = "#0a0f20"; g.fill(); g.lineWidth = 4; g.strokeStyle = CREAM; g.stroke();
      g.fillStyle = "#fff"; g.font = "900 66px Montserrat"; g.fillText(str[j], tx, yy + 4); g.beginPath(); g.moveTo(tx - 36, yy); g.lineTo(tx + 36, yy); g.lineWidth = 2; g.strokeStyle = "#000"; g.stroke(); }
    g.globalAlpha = 1; });
  g.restore();
}
/** 1939 newspaper headline that spins in */
function headline(x, y, k, head, sub, mast = "BOSTON DAILY", rot = -0.05) { if (k <= 0) return; g.save(); g.translate(x, y); const kk = clamp(k, 0, 1); g.rotate(rot + (1 - kk) * 6); g.scale(lerp(0.1, 1, easeOut(kk)), lerp(0.1, 1, easeOut(kk)));
  P.newspaper(g, 0, 0, 820, 0, head, sub, mast); g.restore(); }
function dollar(x, y, s, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.rect(-160, -70, 320, 140); g.fillStyle = "#cfe0b8"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#2a4a2a"; g.stroke();
  g.beginPath(); g.rect(-140, -52, 280, 104); g.lineWidth = 3; g.stroke(); g.beginPath(); g.ellipse(0, 0, 44, 48, 0, 0, Math.PI * 2); g.fillStyle = "#a8c898"; g.fill(); g.stroke();
  g.fillStyle = "#2a4a2a"; g.font = "900 48px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("10", -100, -22); g.fillText("10", 100, 26); g.fillText("$", 0, 2); g.restore(); }
function soda(gg, x, y, u, T) { gg.save(); gg.translate(x, y - 50 * u); gg.beginPath(); gg.moveTo(-14 * u, -40 * u); gg.lineTo(14 * u, -40 * u); gg.lineTo(8 * u, 30 * u); gg.lineTo(-8 * u, 30 * u); gg.closePath(); gg.fillStyle = "#6a3a1e"; gg.fill(); gg.lineWidth = 2.5 * u; gg.strokeStyle = P.INK; gg.stroke();
  gg.beginPath(); gg.arc(0, -42 * u, 15 * u, Math.PI, 0); gg.fillStyle = "#fff8f0"; gg.fill(); gg.stroke(); gg.beginPath(); gg.arc(0, -56 * u, 5 * u, 0, Math.PI * 2); gg.fillStyle = "#d8202a"; gg.fill(); gg.stroke();
  gg.beginPath(); gg.moveTo(6 * u, -40 * u); gg.lineTo(16 * u, -80 * u); gg.lineWidth = 3 * u; gg.strokeStyle = "#e84a5a"; gg.stroke(); gg.restore(); void T; }
function slideRule(gg, x, y, u) { gg.save(); gg.translate(x, y - 20 * u); gg.rotate(-0.5); gg.beginPath(); gg.rect(-60 * u, -7 * u, 120 * u, 14 * u); gg.fillStyle = "#f0e8c8"; gg.fill(); gg.lineWidth = 2 * u; gg.strokeStyle = P.INK; gg.stroke();
  for (let i = 0; i < 12; i++) { gg.beginPath(); gg.moveTo(-55 * u + i * 10 * u, -7 * u); gg.lineTo(-55 * u + i * 10 * u, -2 * u); gg.lineWidth = 1 * u; gg.stroke(); } gg.restore(); }
function slideRuleS(x, y, s, T) { g.save(); g.translate(x, y); g.rotate(-0.5 + 0.05 * Math.sin(T * 2)); g.scale(s, s); slideRule(g, 0, 20, 1); g.restore(); }
function micro(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(-8, 0, 16, 600); g.fillStyle = "#3a3a44"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-70, -150, 140, 160, 40); g.fillStyle = "#c8c8d0"; g.fill(); g.lineWidth = 7; g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-50, -120 + i * 22); g.lineTo(50, -120 + i * 22); g.lineWidth = 4; g.strokeStyle = "#5a5a64"; g.stroke(); }
  g.fillStyle = CRIM; g.beginPath(); g.rect(-60, 20, 120, 50); g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#fff"; g.font = "900 30px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RADIO", 0, 46); g.restore(); }
function bulb(x, y, s, k) { if (k <= 0 || k > 1) return; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 1 - k; g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 40 : 160 * (0.6 + k); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
function camera(x, y, s, T, flash) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(-90, -70, 180, 140); g.fillStyle = "#2a2a30"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.arc(0, 10, 46, 0, Math.PI * 2); g.fillStyle = "#4a5a6a"; g.fill(); g.stroke(); g.beginPath(); g.arc(0, 10, 22, 0, Math.PI * 2); g.fillStyle = "#9ab8d0"; g.fill();
  g.beginPath(); g.moveTo(60, -70); g.lineTo(60, -150); g.stroke(); g.beginPath(); g.ellipse(60, -170, 60, 30, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#d8d8e0"; g.fill(); g.stroke(); g.restore(); bulb(x + 60 * s, y - 180 * s, s, flash); void T; }
function examPaper(x, y, s, rot, T, kk) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.rect(-260, -340, 520, 680); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = P.INK; g.font = "900 58px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FINAL EXAM", 0, -270); g.font = "700 32px Georgia, serif"; g.fillText("Calculus I — May 1939", 0, -210);
  for (let i = 0; i < 8; i++) { g.fillStyle = "#b8b4a8"; g.fillRect(-220, -140 + i * 60, 440, 6); g.fillStyle = P.INK; g.font = "700 30px Georgia, serif"; g.textAlign = "left"; g.fillText((i + 1) + ".", -230, -155 + i * 60); }
  g.save(); g.translate(120 + 30 * Math.sin(T * 9), 120 + 10 * Math.cos(T * 7)); g.rotate(0.6); g.beginPath(); g.rect(-12, -160, 24, 220); g.fillStyle = "#f2c84a"; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.moveTo(-12, 60); g.lineTo(0, 100); g.lineTo(12, 60); g.closePath(); g.fillStyle = "#e8c8a0"; g.fill(); g.stroke(); g.restore();
  void kk; g.restore(); }
function quoteCard(lines, x, y, k, rot = -0.02) { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); const s = k < 1 ? lerp(0.6, 1, back(k)) : 1; g.scale(s, s); const w = 960, h = 140 + lines.length * 120;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = GOLDF; g.font = "900 220px Georgia, serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("“", -w / 2 + 20, -h / 2 + 70);
  lines.forEach(([t, kk, col], i) => { if (kk <= 0) return; const n = Math.round(t.length * clamp(kk, 0, 1)); g.font = "italic 900 74px Georgia, serif"; g.textAlign = "center"; const tw = g.measureText(t).width; g.textAlign = "left"; g.fillStyle = col ?? P.INK; g.fillText(t.slice(0, n), -tw / 2, -h / 2 + 110 + i * 120); });
  g.restore(); }
const pop = (T, w, d = 0.25) => back((T - w) / d);
/** where face()'s mouth sits (screen space) for a face drawn with face(x, hy, s) */
const MOUTH = (x, hy, s) => [x, hy + 50 * s];
/** student swallowing a fish: fish drops from above into the mouth at time tg (0..1 progress k) */
function gulpFish(x, hy, s, k, T, scared = 1) { if (k >= 1) return; const [mx, my] = MOUTH(x, hy, s), e = clamp(k, 0, 1);
  const fx = lerp(mx + 330 * s, mx, e), fy = lerp(my - 200 * s, my, e) - 260 * s * Math.sin(e * Math.PI) * (1 - e * 0.3), rot = lerp(-0.2, Math.PI / 2, ss(e));
  g.save(); if (e > 0.8) { g.beginPath(); g.rect(-500, -500, 2200, my + 500); g.clip(); }
  P.goldfish(g, fx - Math.cos(rot) * 50 * s, fy - Math.sin(rot) * 50 * s, 0.7 * s, rot, T, { flop: 1, scared }); g.restore(); }

// ---------------- shots: [start, fn(t in shot, shot length, global T)] ----------------
const SHOTS = [
  [0, (t, d, T) => { // frame 1: close-up — a Harvard man dangles a live goldfish over his open mouth; HE ATE IT ALIVE?!
    campus(T, 1500); push(t, d, 540, 1000, 1.08, 1.16, T);
    face(470, 960, 2.3, LOTH, { expr: "shout", look: 0.7 }, 1, T, 3);
    const hx = 850, hy2 = 450 + 10 * Math.sin(T * 3);
    g.beginPath(); g.moveTo(1180, 1300); g.quadraticCurveTo(1060, 800, hx, hy2); g.lineWidth = 70; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 56; g.strokeStyle = CRIM; g.stroke();
    P.goldfish(g, hx - 10, hy2 + 235, 2.0, Math.PI / 2 + 0.1 * Math.sin(T * 5), T, { flop: 1, scared: 1 });
    g.beginPath(); g.arc(hx, hy2, 44, 0, Math.PI * 2); g.fillStyle = LOTH.skin; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
    sweat(170, 700, 1.5, T); sweat(700, 640, 1.3, T + 0.4);
    screen(); tag("A LIVE", 540, 200, "#fff", 1, 120); tag("GOLDFISH?!", 540, 340, GOLDF, 1 + 0.04 * Math.sin(T * 6), 140);
  }],
  [T_("student", 0), (t, d, T) => { // "Harvard student" — the student on the Harvard lawn with a crimson pennant
    campus(T, 1300); push(t, d, 540, 1050, 1.0, 1.07, T);
    ch(540, 1780, 0.95, LOTH, { expr: "grin", look: 0, pose: "hold", held: (gg, x, y, u) => P.pennant(gg, x, y - 10 * u, 170 * u, "HARVARD", CRIM, CREAM, T, -0.3) }, 1, T, 3);
    screen(); tag("HARVARD", 540, 230, CRIM === "#9e1b2e" ? "#ff5a6a" : CRIM, pop(T, T_("harvard")) * 1.3, 130); tag("STUDENT", 540, 370, "#fff", pop(T, T_("student", 0)), 90);
  }],
  [T_("goldfish", 0), (t, d, T) => { // "a live goldfish" — giant wriggling goldfish held by the tail; LIVE! stamp
    screen(); g.fillStyle = AQUA; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.08, T);
    for (let i = 0; i < 12; i++) { const k = ((T * 0.4 + i * 0.13) % 1); g.beginPath(); g.arc(100 + rnd(i, 1) * 880, lerp(1900, -50, k), 14 + rnd(i, 2) * 26, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,0.7)"; g.stroke(); }
    g.beginPath(); g.moveTo(640, -20); g.quadraticCurveTo(600, 300, 600, 470); g.lineWidth = 60; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 46; g.strokeStyle = LOTH.skin; g.stroke();
    P.goldfish(g, 600, 900, 3.4, Math.PI / 2, T, { flop: 1, scared: 1 });
    screen(); stamp("ALIVE!", 540, 250, (T - T_("live") - 0.05) / 0.2, "#c8202a", -0.1, 140);
  }],
  [T_("ten"), (t, d, T) => { // "for ten dollars" — a $10 bill slapped on the table, roommate grinning
    dorm(T, [["HARVARD", CRIM], ["1939", NAVY]]); push(t, d, 540, 1000, 1.0, 1.07, T);
    face(540, 820, 1.7, ROOM1, { expr: talk(T, "grin", "talk"), look: 0 }, 1, T, 11);
    table(1330); const k = clamp((T - T_("ten")) / 0.25, 0, 1); dollar(540, lerp(900, 1390, easeOut(k)), 1.5, lerp(-0.6, 0.06, k));
    bigNum("$10", "#8ad06a", "BET", pop(T, T_("dollars")), 330);
  }],
  [SEG(1), (t, d, T) => { // "March 1939." — calendar page MARCH / 1939 on the dorm wall
    dorm(T, [["HARVARD", CRIM]]); push(t, d, 540, 960, 1.0, 1.06, T);
    const k = clamp((T - SEG(1)) / 0.4, 0, 1);
    g.save(); g.translate(540, 950); g.rotate((1 - easeOut(k)) * -0.6); g.scale(lerp(0.4, 1, back(k)), lerp(0.4, 1, back(k)));
    g.beginPath(); g.roundRect(-300, -360, 600, 720, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(-300, -360, 600, 210, [26, 26, 0, 0]); g.fillStyle = CRIM; g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 110px Montserrat"; g.fillText("MARCH", 0, -255); g.fillStyle = P.INK; g.font = "900 220px Montserrat"; g.fillText("1939", 0, 60);
    g.font = "900 60px Montserrat"; g.fillStyle = CRIM; g.fillText("FRIDAY 3", 0, 240); g.restore();
  }],
  [T_("roommates"), (t, d, T) => { // "His roommates bet" — two roommates grin and point, one waves the $10
    dorm(T, [["HARVARD", CRIM], ["CRIMSON", NAVY]]); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(280, 1800, 0.92, ROOM1, { expr: talk(T, "laugh", "grin"), look: 0.5, pose: "hold", held: (gg, x, y, u) => { gg.save(); gg.translate(x, y - 30 * u); gg.rotate(-0.3 + 0.2 * Math.sin(T * 8)); gg.beginPath(); gg.rect(-30 * u, -13 * u, 60 * u, 26 * u); gg.fillStyle = "#cfe0b8"; gg.fill(); gg.lineWidth = 2 * u; gg.strokeStyle = "#2a4a2a"; gg.stroke(); gg.restore(); } }, 1, T, 11);
    ch(800, 1800, 0.92, ROOM2, { expr: talk(T, "smirk", "talk", 1), look: -0.5, pose: "point", pointUp: 0.1 }, -1, T, 12);
    screen(); tag("ROOMMATES", 540, 220, SUNY, pop(T, T_("roommates")) * 1.1, 110); stamp("THE BET", 540, 380, (T - T_("bet") + 0.02) / 0.2, "#c8202a", -0.08, 100);
  }],
  [T_("dare"), (t, d, T) => { // "he wouldn't dare." — Lothrop smirks at the fishbowl, rolls up a sleeve; WOULDN'T DARE?
    dorm(T, [["HARVARD", CRIM]]); push(t, d, 540, 1000, 1.06, 1.14, T);
    face(380, 800, 1.9, LOTH, { expr: "smirk", look: 0.8 }, 1, T, 3);
    table(1360); P.fishbowl(g, 820, 1400, 220, T, 3, 0.8);
    screen(); tag("WOULDN'T DARE?", 540, 230, GOLDF, pop(T, T_("wouldnt")) * 1.05, 96);
  }],
  [SEG(2), (t, d, T) => { // "He chewed twice," — head back, fish drops in; CHOMP 1 / CHOMP 2
    dorm(T, [["HARVARD", CRIM]]); push(t, d, 540, 900, 1.12, 1.2, T);
    const k = clamp((T - SEG(2) + 0.1) / 0.45, 0, 1); const ch1 = T > T_("chewed") + 0.15, ch2 = T > T_("twice");
    const chew = k >= 1 ? (Math.floor(T * 6) % 2 ? "grin" : "pained") : "shout";
    face(540, 780, 2.2, LOTH, { expr: chew, look: 0, headTilt: k < 1 ? -0.12 : 0 }, 1, T, 3);
    gulpFish(540, 780, 2.2, k, T);
    screen(); if (ch1) tag("CHOMP!", 260, 300, GOLDF, pop(T, T_("chewed") + 0.15) * 1.1, 110); if (ch2) tag("CHOMP!", 800, 430, "#fff", pop(T, T_("twice")) * 1.1, 110);
  }],
  [T_("swallowed", 0), (t, d, T) => { // "swallowed" — GULP! the classmates cheer in the Harvard Union
    dorm(T, [["HARVARD", CRIM], ["UNION", NAVY]]); push(t, d, 540, 960, 1.04, 1.12, T);
    face(540, 720, 1.9, LOTH, { expr: t < 0.45 ? "gulp" : "grin", look: 0, pose: t < 0.45 ? undefined : "cheer" }, 1, T, 3);
    if (t < 0.45) { g.beginPath(); g.ellipse(560, 980, 40, 26 * (1 - t / 0.45), 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,138,31,0.0)"; g.fill(); }
    for (let i = 0; i < 4; i++) face(130 + i * 270 + (i > 1 ? 0 : 0), 1500 + (i % 2) * 30, 0.62, KIDS(i), { expr: talk(T, "yell", "laugh", i), pose: "cheer" }, i < 2 ? 1 : -1, T, 20 + i);
    screen(); stamp("GULP!", 540, 260, (T - T_("swallowed", 0) + 0.02) / 0.2, GOLDF, -0.1, 150);
  }],
  [T_("newspapers"), (t, d, T) => { // "and newspapers went wild." — flashbulbs + headline spins in
    screen(); g.fillStyle = "#2a2230"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.4; g.beginPath(); g.moveTo(540, 900); g.arc(540, 900, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(255,210,63,0.12)"; g.fill(); }
    headline(540, 820, (T - T_("newspapers")) / 0.45, "GOLDFISH!", "HARVARD MAN EATS ONE", "BOSTON DAILY", -0.06);
    camera(170, 1560, 1.0, T, ((T - T_("went")) * 2.5) % 1); camera(910, 1600, 0.9, T, ((T - T_("went") - 0.2) * 2.5) % 1);
    screen(); tag("EXTRA! EXTRA!", 540, 200, SUNY, pop(T, T_("newspapers")), 100);
  }],
  [SEG(3), (t, d, T) => { // "Soon every campus" — wall of college pennants popping in
    screen(); g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    const PEN = [["HARVARD", CRIM], ["PENN", NAVY], ["M.I.T.", "#8a1e2e"], ["CLARK", "#c8202a"], ["MISSOURI", "#2a2a2a"], ["NORTHEASTERN", "#b8202a"], ["BOSTON U", "#c8202a"], ["COLLEGE", IVY]];
    PEN.forEach(([n, c], i) => { const k = pop(T, SEG(3) + i * 0.12, 0.2); if (k <= 0) return; g.save(); g.translate(i % 2 ? 560 : 70, 260 + Math.floor(i / 2) * 330 + (i % 2) * 90); g.scale(k, k); P.pennant(g, 0, 0, 470, n, c, CREAM, T + i, (i % 2 ? 0.08 : -0.06)); g.restore(); });
    screen(); tag("EVERY CAMPUS", 540, 1700, GOLDF, pop(T, T_("campus")), 100);
  }],
  [T_("record", 0), (t, d, T) => { // "wanted the record." — the scoreboard lights up: HARVARD 1
    campus(T, 1600); push(t, d, 540, 900, 1.0, 1.06, T);
    scoreboard([["HARVARD", 1]], 540, 760, (T - T_("record", 0) + 0.05) / 0.35, T, 0);
    for (let i = 0; i < 3; i++) face(200 + i * 340, 1520, 0.7, KIDS(i + 1), { expr: "shock", look: 0 }, i ? -1 : 1, T, 30 + i);
    screen(); tag("THE RECORD", 540, 200, SUNY, pop(T, T_("record", 0)), 110);
  }],
  [SEG(4), (t, d, T) => { // "A Penn student swallowed twenty-five." — Penn man gulps fish after fish, counter to 25
    campus(T, 1400); push(t, d, 540, 960, 1.04, 1.12, T);
    const per = 0.22, k = ((T - SEG(4)) % per) / per;
    face(500, 820, 1.9, PENN, { expr: k < 0.7 ? "shout" : "gulp", look: 0 }, 1, T, 40); gulpFish(500, 820, 1.9, k, T);
    table(1330, "#6a4a2a"); P.fishbowl(g, 860, 1380, 170, T, 4, 0.75); P.pennant(g, 60, 1160, 320, "PENN", NAVY, "#fff", T);
    bigNum(Math.round(lerp(1, 25, clamp((T - T_("penn")) / Math.max(0.3, T_("twentyfive") - T_("penn") + 0.3), 0, 1))), GOLDF, "PENN", back((t - 0.02) / 0.25), 300);
  }],
  [T_("twentyfive"), (t, d, T) => { // "twenty-five" — scoreboard: PENN 25 on top
    campus(T, 1600); push(t, d, 540, 900, 1.0, 1.05, T);
    const k = clamp((T - T_("twentyfive")) / 0.3, 0, 1);
    scoreboard(k < 0.5 ? [["HARVARD", 1], ["PENN", 25, k * 2]] : [["PENN", 25], ["HARVARD", 1]], 540, 780, 1, T, k < 0.5 ? -1 : 0);
    face(540, 1480, 0.8, PENN, { expr: "grin", look: 0, pose: "cheer" }, 1, T, 40);
    screen(); tag("NEW RECORD!", 540, 200, GOLDF, pop(T, T_("twentyfive") + 0.15), 110);
  }],
  [SEG(5), (t, d, T) => { // "MIT answered with forty-two," — MIT man with glasses + slide rule, counter to 42
    screen(); g.fillStyle = "#c8ccd4"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.02, 1.1, T);
    for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(60,70,90,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 140 + i * 180); g.lineTo(W, 140 + i * 180); g.stroke(); g.beginPath(); g.moveTo(i * 140, 0); g.lineTo(i * 140, H); g.stroke(); }
    g.save(); g.translate(540, 1050); g.strokeStyle = "rgba(40,50,90,0.35)"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 420, Math.PI, 0); g.stroke(); g.restore();
    const per = 0.18, k = ((T - SEG(5)) % per) / per, fin = T > T_("fortytwo") + 0.5;
    face(540, 840, 1.9, MIT, { expr: fin ? "smirk" : (k < 0.7 ? "shout" : "gulp"), look: 0 }, 1, T, 50); if (!fin) gulpFish(540, 840, 1.9, k, T); slideRuleS(860, 1180, 2.2, T);
    P.pennant(g, 60, 1230, 300, "M.I.T.", "#8a1e2e", "#fff", T);
    bigNum(Math.round(lerp(1, 42, clamp((T - T_("mit")) / Math.max(0.4, T_("fortytwo") - T_("mit") + 0.4), 0, 1))), GOLDF, "M.I.T.", back((t - 0.02) / 0.25), 300);
  }],
  [T_("chocolate"), (t, d, T) => { // "plus a chocolate soda." — he slurps a chocolate soda chaser; scoreboard behind
    screen(); g.fillStyle = "#f2d8d8"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.04, 1.12, T);
    g.fillStyle = "#e8b8c0"; for (let i = 0; i < 9; i++) g.fillRect(i * 140, 0, 60, H);
    face(470, 820, 1.9, MIT, { expr: talk(T, "relief", "grin"), look: 0.6 }, 1, T, 50);
    table(1330, "#e8e0d0"); soda(g, 830, 1414, 4.2, T); g.beginPath(); g.moveTo(897, 868); g.quadraticCurveTo(700, 800, 515, 912); g.lineCap = "round"; g.lineWidth = 22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#e84a5a"; g.stroke();
    screen(); tag("+ CHOCOLATE SODA", 540, 230, "#ffb070", pop(T, T_("chocolate")), 90);
  }],
  [SEG(6), (t, d, T) => { // "Then Clark University's Joseph Deliberato" — Clark man steps up, drumroll, name tag
    campus(T, 1450); push(t, d, 540, 960, 1.05, 1.13, T);
    face(540, 820, 1.9, CLARK, { expr: "smirk", look: 0 }, 1, T, 60);
    P.pennant(g, 40, 1180, 340, "CLARK", "#c8202a", "#fff", T); sparkle(540, 720, 360, T, SUNY);
    screen(); tag("CLARK UNIVERSITY", 540, 210, "#ff5a5a", pop(T, T_("clark")), 96); tag("JOSEPH DELIBERATO", 540, 340, "#fff", pop(T, T_("joseph")), 84);
  }],
  [T_("gulped"), (t, d, T) => { // "gulped eighty-nine." — stream of fish, counter to 89, scoreboard NEW RECORD, confetti
    campus(T, 1600); push(t, d, 540, 960, 1.0, 1.06, T); shakeAmt = 3;
    const per = 0.12, k = ((T - T_("gulped")) % per) / per, n = Math.round(lerp(43, 89, clamp((T - T_("gulped")) / 1.1, 0, 1)));
    face(540, 1060, 1.25, CLARK, { expr: n < 89 ? (k < 0.6 ? "shout" : "gulp") : "laugh", look: 0 }, 1, T, 60); if (n < 89) gulpFish(540, 1060, 1.25, k, T);
    scoreboard(n < 89 ? [["M.I.T.", 42], ["CLARK", n]] : [["CLARK", 89], ["M.I.T.", 42], ["PENN", 25]], 540, n < 89 ? 520 : 560, 1, T, n < 89 ? 1 : 0, n < 89 ? 1 : 2, "GOLDFISH RECORD", 860);
    if (n >= 89) confetti(T, T_("eightynine") + 0.4, 70);
  }],
  [SEG(7), (t, d, T) => { // "Copycats ate worms," — a copycat dangles a worm over his mouth
    dorm(T, [["COPYCATS", "#6a4a8a"]]); push(t, d, 540, 960, 1.06, 1.14, T);
    face(540, 820, 1.9, KIDS(2), { expr: T > T_("worms") ? "pained" : "shout", look: 0 }, 1, T, 70);
    const [mx, my] = MOUTH(540, 820, 1.9); g.save(); g.translate(mx, my - 170 + 14 * Math.sin(T * 3)); g.rotate(Math.PI / 2); P.worm(g, 0, 0, 1.4, T); g.restore(); sweat(320, 640, 1.2, T);
    screen(); tag("COPYCATS", 540, 200, "#c8a0ff", pop(T, T_("copycats")), 110); tag("WORMS", 540, 340, "#ff9a9a", pop(T, T_("worms")) * 1.2, 120);
  }],
  [T_("white"), (t, d, T) => { // "white mice," — a white mouse on a dinner plate, the student gulps
    dorm(T, [["COPYCATS", "#6a4a8a"]]); push(t, d, 540, 1000, 1.04, 1.1, T);
    face(540, 740, 1.7, KIDS(3), { expr: "gulp", look: 0.3 }, 1, T, 71); sweat(720, 600, 1.2, T);
    table(1300, "#5a3a22"); g.beginPath(); g.ellipse(540, 1290, 300, 70, 0, 0, Math.PI * 2); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
    P.mouse(g, 520 + 20 * Math.sin(T * 2), 1260, 1.3, T);
    screen(); tag("WHITE MICE", 540, 220, "#fff", pop(T, T_("white")) * 1.2, 120);
  }],
  [T_("phonograph"), (t, d, T) => { // "even phonograph records." — a student bites a 78 record (bite mark appears)
    dorm(T, [["SWING", NAVY]]); push(t, d, 540, 960, 1.06, 1.14, T);
    const b = clamp((T - T_("records") - 0.1) / 0.2, 0, 1);
    face(640, 800, 1.9, KIDS(4), { expr: b > 0 ? "pained" : "shout", look: -0.5 }, 1, T, 72);
    P.record78(g, 640 - 260, 895, 260, T * 0.4, CRIM, "SWING", b); if (b > 0 && b < 1) P.burst(g, 600, 895, 30, 160, b, "#fff");
    screen(); tag("RECORDS?!", 540, 220, SUNY, pop(T, T_("phonograph")) * 1.2, 120);
  }],
  [SEG(8), (t, d, T) => { // "A senator filed a bill" — Massachusetts State House (gold dome), the senator with his bill
    SKY(SKYB, "#fff2d8", 1250); push(t, d, 540, 1000, 1.0, 1.06, T);
    stateHouse(T, 540, 1200, 0.95); P.ground(g, -3000, 4000, 1200, "#6aa84a");
    ch(540, 1800, 0.92, SENATOR, { expr: talk(T, "stern", "talk"), look: 0, pose: "give", held: (gg, x, y, u) => { gg.save(); gg.translate(x, y - 20 * u); gg.rotate(-0.1); gg.beginPath(); gg.rect(-26 * u, -34 * u, 52 * u, 68 * u); gg.fillStyle = "#fbf8ee"; gg.fill(); gg.lineWidth = 2 * u; gg.strokeStyle = P.INK; gg.stroke(); for (let i = 0; i < 5; i++) gg.fillRect(-18 * u, -22 * u + i * 10 * u, 36 * u, 2 * u); gg.restore(); } }, 1, T, 80);
    screen(); tag("A STATE SENATOR", 540, 210, "#fff", pop(T, T_("senator")), 96); tag("MASSACHUSETTS", 540, 340, SUNY, pop(T, T_("senator") + 0.2), 90);
  }],
  [T_("save"), (t, d, T) => { // "to save fish from 'cruel and wanton consumption'" — the bill writes itself; relieved goldfish
    screen(); g.fillStyle = "#3a5a8a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const kk = (w) => clamp((T - T_(w)) / 0.4, 0, 1);
    g.save(); g.translate(540, 700); g.rotate(-0.03); const s = lerp(0.6, 1, back(clamp((t + 0.05) / 0.25, 0, 1))); g.scale(s, s);
    g.beginPath(); g.rect(-440, -420, 880, 840); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
    g.fillStyle = P.INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 54px Georgia, serif"; g.fillText("THE COMMONWEALTH", 0, -340); g.fillText("OF MASSACHUSETTS", 0, -280);
    g.font = "900 96px Georgia, serif"; g.fillStyle = CRIM; g.fillText("A BILL", 0, -170);
    const L = [["to preserve the fish", "save"], ["from cruel and", "cruel"], ["wanton consumption", "wanton"]];
    g.font = "italic 700 62px Georgia, serif"; L.forEach(([txt, w], i) => { const n = Math.round(txt.length * kk(w)); const tw = g.measureText(txt).width; g.textAlign = "left"; g.fillStyle = i ? "#c8202a" : P.INK; g.fillText(txt.slice(0, n), -tw / 2, -30 + i * 100); });
    g.beginPath(); g.arc(250, 320, 70, 0, Math.PI * 2); g.fillStyle = "#c8202a"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#fff"; g.font = "900 30px Montserrat"; g.textAlign = "center"; g.fillText("SEAL", 250, 322);
    g.restore();
    P.fishbowl(g, 540, 1640, 230, T, 0, 0.8); P.goldfish(g, 540, 1500 + 10 * Math.sin(T * 3), 1.3, 0, T, { wink: T > T_("consumption") ? 1 : 0 });
  }],
  [SEG(9), (t, d, T) => { // "By May, exams arrived" — calendar flips to MAY, FINAL EXAM paper, sweaty student
    dorm(T, [["HARVARD", CRIM]]); push(t, d, 540, 960, 1.02, 1.1, T);
    const m = T < T_("may") + 0.1 ? "APRIL" : "MAY";
    g.save(); g.translate(820, 720); g.scale(0.5, 0.5); g.beginPath(); g.roundRect(-300, -360, 600, 720, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 12; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(-300, -360, 600, 210, [26, 26, 0, 0]); g.fillStyle = CRIM; g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 120px Montserrat"; g.fillText(m, 0, -255); g.fillStyle = P.INK; g.font = "900 220px Montserrat"; g.fillText("1939", 0, 60); g.restore();
    face(300, 700, 1.5, LOTH, { expr: "nervous", look: 0.6 }, 1, T, 3); sweat(460, 600, 1.2, T); sweat(150, 640, 1.0, T + 0.5);
    table(1150, "#7a4a2a"); examPaper(560, 1520, 0.95, -0.05, T, 1);
    screen(); tag("BY MAY", 540, 200, SUNY, pop(T, T_("may")), 110); tag("EXAMS", 540, 360, "#ff5a5a", pop(T, T_("exams")) * 1.2, 110);
  }],
  [T_("vanished"), (t, d, T) => { // "and the craze vanished." — the scoreboard bulbs die, pennants droop, POOF
    campus(T, 1600, 1); push(t, d, 540, 900, 1.0, 1.05, T);
    const k = clamp((T - T_("vanished")) / 0.6, 0, 1);
    g.save(); g.globalAlpha = 1 - k * 0.85; scoreboard([["CLARK", 89], ["M.I.T.", 42], ["PENN", 25]], 540, 760, 1, T, -1, 0); g.restore();
    if (k > 0 && k < 1) P.puff(g, 540, 760, 260 * k + 60, 1 - k);
    P.fishbowl(g, 540, 1560, 200, T, 3, 0.8);
    screen(); stamp("CRAZE OVER", 540, 230, (T - T_("vanished") - 0.15) / 0.2, "#c8202a", -0.1, 120);
  }],
  [SEG(10), (t, d, T) => { // "Lothrop Withington's explanation?" — Lothrop at a 1939 radio microphone, name tag
    screen(); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.04, 1.12, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.3; g.beginPath(); g.moveTo(540, 800); g.arc(540, 800, 1800, a, a + 0.12); g.closePath(); g.fillStyle = "rgba(255,138,31,0.12)"; g.fill(); }
    face(470, 780, 1.9, LOTH, { expr: talk(T, "smirk", "talk"), look: 0.5 }, 1, T, 3); micro(850, 980, 1.0);
    screen(); tag("LOTHROP WITHINGTON", 540, 210, GOLDF, pop(T, T_("lothrop")), 84); tag("EXPLAINS…", 540, 340, "#fff", pop(T, T_("explanation")), 90);
  }],
  [T_("i"), (t, d, T) => { // the quote card writes itself: "I didn't mind, and the fish didn't matter."
    screen(); g.fillStyle = "#14203f"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const kk = (w, n = 0) => clamp((T - T_(w, n)) / 0.45, 0, 1);
    quoteCard([["I didn't MIND,", kk("i")], ["and the FISH", kk("fish", 1)], ["didn't MATTER.", kk("matter"), GOLDF]], 540, 620, back((t + 0.05) / 0.25));
    face(330, 1130, 1.35, LOTH, { expr: T > T_("matter") ? "laugh" : "smirk", look: 0.4 }, 1, T, 3);
    P.goldfish(g, 820, 1180 + 14 * Math.sin(T * 3), 1.6, 0, T, { scared: T > T_("matter") ? 1 : 0 });
    if (T > T_("matter")) { qmark(900, 980, 0.6, T, GOLDF); }
  }],
  [SEG(11), (t, d, T) => { // "The first viral challenge," — split screen 1939 newspaper vs modern #CHALLENGE phone
    screen(); g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, W / 2, H); g.fillStyle = "#1c1a2a"; g.fillRect(W / 2, 0, W / 2, H); push(t, d, 540, 960, 1.0, 1.04, T);
    P.newspaper(g, 270, 860, 440, -0.05, "GOLDFISH!", "89 SWALLOWED", "1939");
    P.phone(g, 810, 860, 560, 0.05, "#GOLDFISH\nCHALLENGE", "#ff3a6a");
    g.fillStyle = P.INK; g.fillRect(W / 2 - 8, 0, 16, H);
    screen(); tag("THE FIRST", 540, 200, "#fff", pop(T, T_("first")), 100); tag("VIRAL CHALLENGE", 540, 340, GOLDF, pop(T, T_("viral")), 100);
    tag("1939", 270, 1570, NAVY, 1, 100); tag("TODAY", 810, 1570, "#ff3a6a", 1, 100);
  }],
  [T_("phones"), (t, d, T) => { // "and no phones needed." — the phone gets a big red X, the 1939 newspaper gets a check
    screen(); g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    P.phone(g, 300, 900, 560, -0.06, "#CHALLENGE", "#ff3a6a"); bigX(300, 900, 240, clamp((T - T_("phones")) / 0.35, 0, 1));
    P.newspaper(g, 790, 900, 440, 0.05, "GOLDFISH!", "1939", "BOSTON DAILY"); check(800, 1240, 120, clamp((T - T_("needed")) / 0.35, 0, 1));
    screen(); tag("NO PHONES", 540, 220, "#c8202a", pop(T, T_("no")), 120);
  }],
  [SEG(12), (t, d, T) => { // ending: the stadium scoreboard with an empty last row: YOU — ?; COMMENT
    campus(T, 1650, 1); push(t, d, 540, 900, 1.0, 1.05, T);
    scoreboard([["CLARK", 89], ["M.I.T.", 42], ["PENN", 25], ["YOU?", "??", back((t - 0.6) / 0.3)]], 540, 760, 1, T, 3, 2, "WEIRDEST CHALLENGE", 920);
    for (let i = 0; i < 3; i++) face(200 + i * 340, 1560, 0.62, [LOTH, PENN, CLARK][i], { expr: talk(T, "grin", "laugh", i), pose: "cheer" }, i === 2 ? -1 : 1, T, 3 + i * 30);
    screen(); tag("COMMENT ↓", 540, 1760, "#fff", back((t - 0.9) / 0.3), 90);
  }],
];
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (goldfish-orange accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(harvard|live|goldfish|ten|dollars|march|1939|roommates|bet|dare|chewed|twice|swallowed|newspapers|wild|campus|record|penn|twentyfive|mit|fortytwo|chocolate|soda|clark|joseph|deliberato|gulped|eightynine|worms|white|mice|phonograph|records|senator|bill|fish|cruel|wanton|consumption|may|exams|vanished|lothrop|withingtons|mind|matter|first|viral|challenge|phones|weirdest)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/[.,:?]$/g, (m) => (m === "?" ? "?" : ""));
  const pop2 = back((T - w.t0 + 0.03) / 0.12), key = KEY.test(txt.normalize("NFD").replace(/[^A-Za-z0-9]/g, ""));
  g.save(); g.translate(W / 2, H * 0.7); g.rotate(key ? -0.03 : 0); g.scale(0.85 + 0.15 * pop2, 0.85 + 0.15 * pop2);
  let fs = 104; g.font = `900 ${fs}px Montserrat`; const mw = g.measureText(txt.toUpperCase()).width; if (mw > 980) { fs *= 980 / mw; g.font = `900 ${fs}px Montserrat`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText(txt.toUpperCase(), 0, 0);
  g.fillStyle = key ? GOLDF : "#ffffff"; g.fillText(txt.toUpperCase(), 0, 0); g.restore();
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
  const fl = [T_("newspapers"), T_("eightynine")].map((s) => clamp(1 - Math.abs(T - s - 0.15) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.6})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,20,40,0.3)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
