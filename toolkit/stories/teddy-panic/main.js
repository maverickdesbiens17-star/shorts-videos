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

// « Why Did a Priest Declare War on Teddy Bears? » — July 1907, St. Joseph, Michigan: Rev. Michael G. Esper of St. Joseph's Catholic Church
// preached that teddy bears in little girls' hands were "destroying all instincts of motherhood" (Detroit Free Press), called them
// "a bundle of horridness" and "pseudo animals", and said girls should be given dolls ("There is something natural in the care of a doll by
// a little girl"). Teddy bears were then a ~$2 million-a-year craze (50¢–$5). His remarks spread nationally; reporters asked President
// Theodore Roosevelt — after whom the bear was named (1902 Mississippi hunt: he refused to shoot a bear tied to a tree; Berryman cartoon;
// Morris & Rose Michtom's "Teddy's bear") — who declined an on-record statement. Roosevelt himself had long urged Americans to have bigger
// families ("race suicide" speeches, 1903-1905). Sources: Mental Floss (J. Rossen, 2025), WGRD (W. Reed, 2025).
// Structure: THE RAP SHEET — the teddy bear is "booked" like a suspect: frame 1 = mugshot in front of a height chart; a WANTED poster gains
// CHARGE #1 / CHARGE #2 as the priest accuses it; the twist reveals whose name the suspect carries; verdict = "NO COMMENT"; loop ending
// back to the mugshot. Palette: summer 1907 small town — caramel bear, white clapboard church, robin's-egg blue, lawn green, gingham red,
// newsprint cream. Caption accent: MINT.

const CARAMEL = "#c8894a", ROBIN = "#8fd3e8", LAWN = "#6ab04c", GING = "#d8433a", CREAM = "#fbf3dc", MINT = "#5ef2b0", REDX = "#e0303a", NAVY = "#24304a", GOLD = "#f2c230";
const ACC = MINT, POM = MINT, TERRA = GING, SUNY = GOLD, COBALT = NAVY, OLIVE = LAWN, CYAN = ROBIN;
P.SKIES.summer = ["#5ab8f0", "#a8dcf8", "#e8f6ff"]; P.SKIES.mug = ["#2a2e3a", "#3a3f4e", "#4a5062"];

const PRIEST = { jacket: "#1e1c24", dress: "#1e1c24", pants: "#1e1c24", boots: "#111", hat: "hair", hair: "#4a3a2e", collar: true, skin: "#f0c8a8", build: "stout" };
const GIRL = { jacket: ROBIN, dress: ROBIN, pants: ROBIN, boots: "#3a2a1a", hat: "hair", hair: "#b8642a", longHair: "#b8642a", skin: "#f6d2b8", build: "kid" };
const GIRL2 = { jacket: GING, dress: GING, pants: GING, boots: "#3a2a1a", hat: "hair", hair: "#3a2416", longHair: "#3a2416", skin: "#e8b890", build: "kid" };
const BOY = { jacket: "#3a5a8a", pants: "#3a3a4a", boots: "#2a1a10", hat: "cap", cap: "#5a4a3a", skin: "#f0c8a8", build: "kid" };
const TR = { jacket: "#4a3e34", pants: "#4a3e34", boots: "#1a1410", hat: "hair", hair: "#8a6a4a", moustache: "#7a5a3a", glasses: true, tie: "#2a2a3a", shirt: "#ffffff", skin: "#f0c0a0", build: "stout" };
const TRH = { ...TR, jacket: "#a89060", pants: "#7a6a4a", hat: "safari", cap: "#c8b080", band: "#6a4a2a", tie: undefined, shirt: undefined, boots: "#5a3a24" };
const REP1 = { jacket: "#5a5a6a", pants: "#3a3a44", boots: "#111", hat: "bowler", cap: "#1f1c22", band: "#1f1c22", moustache: "#5a3a2a", tie: "#7a2a2a", shirt: "#fff", skin: "#f0c8a8" };
const REP2 = { jacket: "#8a6a4a", pants: "#4a3a2a", boots: "#111", hat: "boater", cap: "#f0d890", band: "#2a3a6a", tie: "#2a3a6a", shirt: "#fff", skin: "#d8a478" };
const SHADOW = { ...TR, jacket: "#15151c", pants: "#15151c", hair: "#15151c", moustache: "#15151c", tie: "#15151c", shirt: "#15151c", skin: "#15151c", boots: "#15151c" };

const pop = (T, w, d = 0.25) => back((T - w) / d);
const TB = (x, y, s, T, o = {}) => P.teddy(g, x, y, s, { T, col: CARAMEL, bow: GING, ...o });
function skyS(key = "summer") { screen(); P.sky(g, W, H, key, 0.72); }
function lawn(T, y = 1300, o = {}) { skyS(o.sky ?? "summer"); if (o.sun !== false) sun(o.sx ?? 850, o.sy ?? 300, 85, "#fff6d0"); P.cloud(g, 200 + T * 12, 330, 1.3); P.hills ? 0 : 0; P.ground(g, -300, 1400, y, o.ground ?? LAWN); }
function mugRoom(T) { screen(); g.fillStyle = "#2a2e3a"; g.fillRect(0, 0, W, H); P.heightChart(g, 90, 260, 900, 1180, { top: 7 }); g.fillStyle = "#4a5062"; g.fillRect(0, 1440, W, 500); }
function flash(T, t0) { const f = (T - t0); if (f < 0 || f > 0.3) return; screen(); g.fillStyle = `rgba(255,255,255,${0.75 * (1 - f / 0.3)})`; g.fillRect(0, 0, W, H); }
function placard(x, y, s, txt, sub) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(-210, -70, 420, 140); g.fillStyle = "#1a1a20"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#fff"; g.strokeRect(-196, -56, 392, 112);
  g.fillStyle = "#fff"; g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, sub ? -14 : 4); if (sub) { g.font = "900 30px Montserrat"; g.fillText(sub, 0, 38); } g.restore(); }
// WANTED poster (the running device): charges = [[label, t0]]
function wanted(x, y, k, T, charges, sweatOn = false, sc = 0.86) { if (k <= 0) return; const s = sc * (k < 1 ? lerp(1.7, 1, easeOut(k)) : 1); g.save(); g.translate(x, y); g.rotate(-0.035); g.scale(s, s); g.globalAlpha = clamp(k * 3, 0, 1);
  g.beginPath(); g.rect(-400, -560, 800, 1120); g.fillStyle = "#f4e2b4"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(i % 2 ? 370 : -370, i < 2 ? -530 : 530, 14, 0, Math.PI * 2); g.fillStyle = "#8a8a94"; g.fill(); g.lineWidth = 4; g.stroke(); }
  g.fillStyle = "#3a1e10"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 140px 'Noto Serif', Georgia, serif"; g.fillText("WANTED", 0, -440);
  g.beginPath(); g.rect(-230, -350, 460, 420); g.fillStyle = "#e8d4a0"; g.fill(); g.lineWidth = 6; g.stroke();
  g.save(); g.beginPath(); g.rect(-230, -350, 460, 420); g.clip(); TB(0, 140, 1.25, T, { expr: sweatOn ? "scared" : "smug", look: -0.4 }); g.restore();
  if (sweatOn) sweat(170, -260, 1.2, T);
  g.font = "900 54px Montserrat"; g.fillStyle = "#3a1e10"; g.fillText("CHARGES:", 0, 135);
  charges.forEach(([lab, t0], i) => { const kk = clamp((T - t0) / 0.3, 0, 1); if (kk <= 0) return; const yy = 225 + i * 105; g.save(); g.translate(0, yy); const ss2 = lerp(2, 1, easeOut(kk)); g.scale(ss2, ss2); g.globalAlpha = kk; g.rotate(-0.04 + i * 0.05);
    g.font = "900 50px Montserrat"; const w = g.measureText(lab).width + 50; g.lineWidth = 7; g.strokeStyle = REDX; g.strokeRect(-w / 2, -40, w, 80); g.fillStyle = REDX; g.fillText(lab, 0, 4); g.restore(); });
  g.restore(); }
function hearts(T, x, y, n = 5, col = "#ff6a8a") { for (let i = 0; i < n; i++) { const f = (T * 0.6 + i / n) % 1, px = x + 120 * Math.sin(i * 2.3 + f * 4), py = y - f * 420; g.save(); g.translate(px, py); g.scale(1 - f * 0.4, 1 - f * 0.4); g.globalAlpha = 1 - f;
  g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-40, -10, -20, -40, 0, -20); g.bezierCurveTo(20, -40, 40, -10, 0, 18); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = P.INK; g.stroke(); g.restore(); } }
function stink(T, x, y, col = "rgba(140,190,90,0.8)") { g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); const xx = x - 80 + i * 80; for (let k = 0; k <= 20; k++) { const yy = y - k * 14 - ((T * 60) % 28); g.lineTo(xx + 16 * Math.sin(k * 0.6 + T * 4 + i), yy); } g.lineWidth = 10; g.strokeStyle = col; g.stroke(); } }
function newsPaper(x, y, s, rot, head, sub) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.rect(-300, -380, 600, 760); g.fillStyle = CREAM; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = P.INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 40px 'Noto Serif', Georgia, serif"; g.fillText("THE DAILY HERALD", 0, -330); g.fillRect(-270, -300, 540, 6);
  g.font = "900 62px Montserrat"; head.split("|").forEach((l, i) => g.fillText(l, 0, -230 + i * 70));
  g.beginPath(); g.rect(-250, -60, 220, 240); g.fillStyle = "#e8dcc0"; g.fill(); g.lineWidth = 4; g.stroke(); g.save(); g.beginPath(); g.rect(-250, -60, 220, 240); g.clip(); TB(-140, 190, 0.7, 0, { expr: "shock", bow: false }); g.restore();
  g.strokeStyle = "rgba(40,30,30,0.45)"; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(10, -50 + i * 30); g.lineTo(260, -50 + i * 30); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-250, 220 + i * 30); g.lineTo(260, 220 + i * 30); g.stroke(); }
  if (sub) { g.font = "900 32px Montserrat"; g.fillStyle = REDX; g.fillText(sub, 0, 345); } g.restore(); }
function notepad(gg, x, y, u) { gg.save(); gg.translate(x, y); gg.rotate(-0.2); gg.beginPath(); gg.rect(-14 * u, -20 * u, 28 * u, 36 * u); gg.fillStyle = "#fffaf0"; gg.fill(); gg.lineWidth = 2.5 * u; gg.strokeStyle = P.INK; gg.stroke(); for (let i = 0; i < 3; i++) { gg.beginPath(); gg.moveTo(-9 * u, (-10 + i * 9) * u); gg.lineTo(9 * u, (-10 + i * 9) * u); gg.lineWidth = 1.5 * u; gg.stroke(); } gg.restore(); }
function megaphone(gg, x, y, u) { gg.save(); gg.translate(x, y); gg.rotate(-0.25); gg.beginPath(); gg.moveTo(0, -6 * u); gg.lineTo(46 * u, -22 * u); gg.lineTo(46 * u, 22 * u); gg.lineTo(0, 6 * u); gg.closePath(); gg.fillStyle = "#e8e0c8"; gg.fill(); gg.lineWidth = 3 * u; gg.strokeStyle = P.INK; gg.stroke(); gg.restore(); }
function rope(x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 30, x1, y1); g.lineWidth = 14; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#c8a868"; g.stroke(); }
function tree(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(-40, -420, 80, 420); g.fillStyle = "#6a4a2a"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  for (const [cx, cy, r] of [[0, -560, 200], [-150, -470, 140], [150, -470, 140]]) { g.beginPath(); g.arc(cx + 6 * Math.sin(T + cx), cy, r, 0, Math.PI * 2); g.fillStyle = "#3a7a3a"; g.fill(); g.stroke(); } g.restore(); }
function panel(x, y, w, h, k, label, year, draw, T) { if (k <= 0) return; g.save(); g.translate(x, y); const s = back(k); g.scale(s, s); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#fbf3dc"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); draw(T); g.restore(); tag(year, 0, -h / 2 + 50, GOLD, 1, 56); tag(label, 0, h / 2 - 50, "#fff", 1, 52); g.restore(); }

const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: MUGSHOT — a scared teddy bear holding a booking placard in front of a height chart; "TEDDY BEARS: DANGEROUS?!"
    mugRoom(T); push(t, d, 540, 1000, 1.06, 1.14, T);
    TB(540, 1440, 2.3, T, { expr: "scared", look: Math.sin(T * 2) * 0.6, arms: "down", bow: false }); placard(540, 1150, 1.15, "No. 1907", "ST. JOSEPH, MICH.");
    sweat(800, 560, 1.6, T); flash(T, T_("said"));
    const kp = easeOut((T - T_("priest")) / 0.3); if (kp > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, 1440); g.clip(); ch(lerp(1400, 960, kp), 2150, 1.6, PRIEST, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.4, look: -0.8 }, -1, T, 3); g.restore(); }
    screen(); tag("TEDDY BEARS", 540, 190, "#fff", 1, 140); tag("DANGEROUS?!", 540, 340, MINT, 1 + 0.05 * Math.sin(T * 7), 140);
  }],
  [T_("teddy", 0), (t, d, T) => { // "teddy bears would…" — close-up: the priest points straight at the viewer, shouting
    screen(); P.churchInside(g, W, H, T, { py: 1500 }); push(t, d, 540, 900, 1.02, 1.1, T);
    face(540, 640, 2.15, PRIEST, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.35, look: 0 }, 1, T, 3); angry(760, 470, 1.4, T);
    screen(); tag("A PRIEST SAID…", 540, 230, "#fff", 1, 110);
  }],
  [T_("stop"), (t, d, T) => { // "would stop girls becoming mothers." — a girl hugs her teddy; behind her an EMPTY cradle covered in cobwebs
    lawn(T, 1250, { sx: 880 }); push(t, d, 540, 1050, 1.0, 1.08, T);
    P.cradle(g, 780, 1560, 1.05, { T, cobweb: true, rock: 0 });
    ch(330, 1820, 1.2, GIRL, { expr: "grin", look: 0.3, pose: "hold", held: (gg, x, y, u) => {} }, 1, T, 5);
    TB(330, 1640, 0.72, T, { expr: "happy", arms: "hug", bow: GING });
    screen(); tag("NO MORE", 540, 230, "#fff", pop(T, T_("girls")), 120); tag("MOTHERS?!", 540, 380, MINT, pop(T, T_("mothers")), 140);
  }],
  [T_("mothers"), (t, d, T) => { // "mothers." — close-up: the EMPTY cradle gathering cobwebs, a lonely spider; "MOTHERS?!"
    screen(); g.fillStyle = "#3a3048"; g.fillRect(0, 0, W, H); g.fillStyle = "#5a4a40"; g.fillRect(0, 1350, W, 600); push(t, d, 540, 1100, 1.0, 1.1, T);
    g.save(); g.globalAlpha = 0.3; g.beginPath(); g.arc(540, 1150, 520, 0, Math.PI * 2); g.fillStyle = "#f6e6b0"; g.fill(); g.restore();
    P.cradle(g, 540, 1500, 1.7, { T, cobweb: true, rock: 0.02 * Math.sin(T * 2) }); g.beginPath(); g.moveTo(760, 820); g.lineTo(760, 980 + 30 * Math.sin(T * 3)); g.lineWidth = 3; g.strokeStyle = "#ddd"; g.stroke(); g.beginPath(); g.arc(760, 990 + 30 * Math.sin(T * 3), 14, 0, Math.PI * 2); g.fillStyle = P.INK; g.fill();
    screen(); tag("NO MORE", 540, 230, "#fff", 1, 120); tag("MOTHERS?!", 540, 380, MINT, 1, 140);
  }],
  [SEG(1), (t, d, T) => { // "He called them" — the priest at his pulpit, finger raised, a teddy bear on the front pew below
    screen(); P.churchInside(g, W, H, T, { py: 1480, rows: 3 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    ch(540, 1500, 1.15, PRIEST, { expr: talk(T, "talk", "stern"), pose: "point", pointUp: 0.9, look: 0.2 }, 1, T, 3);
    P.pulpit(g, 540, 1120, 0.95, { cloth: "#8a2a3a" });
    TB(850, 1640, 0.8, T, { expr: "nervous" === 0 ? 0 : "scared", look: -1 });
    screen(); tag("HE CALLED THEM…", 540, 230, "#fff", pop(T, SEG(1)), 110);
  }],
  [T_("bundle"), (t, d, T) => { // "a bundle of horridness" — WANTED poster slams in, CHARGE #1: HORRIDNESS; stink lines
    screen(); g.fillStyle = "#4a3428"; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#54392b" : "#4a3428"; g.fillRect(i * 130, 0, 120, H); } push(t, d, 540, 960, 1.0, 1.05, T);
    wanted(540, 760, (T - T_("bundle")) / 0.3, T, [["HORRIDNESS", T_("horridness")]]); stink(T, 540, 520);
    if (Math.abs(T - T_("horridness") - 0.25) < 0.06) shakeAmt = 12;
    screen(); tag("“A BUNDLE OF HORRIDNESS”", 540, 1630, MINT, pop(T, T_("horridness")), 64);
  }],
  [T_("pseudo"), (t, d, T) => { // "and pseudo animals." — the teddy's seam rips: stuffing bursts out; "FAKE ANIMAL!"
    screen(); g.fillStyle = "#2a3448"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    const k = clamp((T - T_("pseudo") - 0.1) / 0.6, 0, 1); TB(540, 1450, 2.1, T, { expr: k > 0.3 ? "shock" : "happy", rip: k, bow: false });
    screen(); tag("“PSEUDO", 540, 230, "#fff", pop(T, T_("pseudo")), 120); tag("ANIMALS”", 540, 380, MINT, pop(T, T_("animals")), 130);
  }],
  [SEG(2), (t, d, T) => { // "And wait till you hear who" — a mystery silhouette behind a curtain, big question mark
    screen(); g.fillStyle = "#1a1626"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    g.save(); g.globalAlpha = 0.4; g.beginPath(); g.arc(540, 820, 460, 0, Math.PI * 2); g.fillStyle = "#f6e6b0"; g.fill(); g.restore();
    ch(540, 1650, 1.25, SHADOW, { expr: "neutral", look: 0 }, 1, T, 8, ); qmark(540, 560, 1.3, T, MINT);
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(540 + sd * 600, 0); g.quadraticCurveTo(540 + sd * 380, 800, 540 + sd * 560, H); g.lineTo(540 + sd * 700, H); g.lineTo(540 + sd * 700, 0); g.fillStyle = "#8a1e2a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); }
    screen(); tag("WHO?", 540, 250, "#fff", pop(T, T_("who")), 150);
  }],
  [T_("named", 0), (t, d, T) => { // "the bear was named after." — close-up: the teddy's paper tag reads "NAMED AFTER: ???"
    screen(); g.fillStyle = "#3a5a7a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.08, T);
    TB(330, 1500, 2.0, T, { expr: "smug", tag: "NAMED AFTER", look: 0.5 });
    screen(); tag("NAMED AFTER…", 540, 230, "#fff", pop(T, T_("named", 0)), 110); qmark(850, 620, 1.0, T, MINT);
  }],
  [SEG(3), (t, d, T) => { // "Teddy bears were" — a 1907 toy shop window crammed with bears, kids pressing against the glass
    lawn(T, 1400, { sun: false }); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.toyShop(g, 540, 1420, T, { fill: (gg, x, y, w, h) => { gg.fillStyle = "#f6e8c8"; gg.fillRect(x, y, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) TB(x + 110 + i * 220, y + 290 + r * 300, 0.62, T, { expr: ["happy", "wink", "happy", "smug"][(i + r) % 4], bow: [GING, ROBIN, GOLD, MINT][(i + r * 2) % 4], seed: i + r * 4, col: ["#c8894a", "#a8683a", "#d8a868", "#8a5a3a"][(i + r) % 4] });
      gg.fillStyle = "#7a4a2a"; gg.fillRect(x, y + 300, w, 18); } });
    people(T, [230, 520, 830], 1880, 0.95, [GIRL2, BOY, GIRL], ["grin", "yell", "laugh"], { pose: "cheer" });
    screen(); stamp("1907", 860, 200, (T - SEG(3) - 0.1) / 0.22, REDX, -0.12, 110);
  }],
  [T_("twomilliondollar"), (t, d, T) => { // "a two-million-dollar craze." — $2,000,000 counter while bears rain down
    skyS("summer"); push(t, d, 540, 960, 1.0, 1.06, T);
    for (let i = 0; i < 14; i++) { const f = (T * 0.5 + rnd(i, 1)) % 1; g.save(); g.translate(rnd(i, 2) * W, -200 + f * 2300); g.rotate(Math.sin(T * 2 + i) * 0.6); TB(0, 0, 0.45 + rnd(i, 3) * 0.3, T, { expr: i % 3 ? "happy" : "wink", bow: [GING, ROBIN, GOLD, MINT][i % 4], col: ["#c8894a", "#a8683a", "#d8a868"][i % 3], seed: i }); g.restore(); }
    const k = clamp((T - T_("twomilliondollar")) / 0.8, 0, 1); bigNum("$" + Math.round(2000000 * easeOut(k)).toLocaleString("en-US"), GOLD, "A YEAR!", pop(T, T_("twomilliondollar")), 860);
    screen(); tag("CRAZE!", 540, 1600, MINT, pop(T, T_("craze")), 140);
  }],
  [SEG(4), (t, d, T) => { // "Father Esper told his church:" — white clapboard church in Michigan, bell ringing; name tag + JULY 1907 stamp
    lawn(T, 1500, { sx: 200, sy: 280 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.woodChurch(g, 540, 1520, 1.05, T, { ring: 1, sign: "ST. JOSEPH'S" }); tree(120, 1560, 0.8, T); tree(980, 1580, 0.7, T + 1);
    screen(); tag("FATHER ESPER", 540, 230, "#fff", pop(T, T_("father")), 110); stamp("MICHIGAN, 1907", 540, 1640, (T - T_("church") ) / 0.22, NAVY, -0.06, 80);
  }],
  [T_("dolls"), (t, d, T) => { // "dolls teach girls" — a girl lovingly cradles a porcelain doll, hearts float up
    lawn(T, 1300, { sun: false }); push(t, d, 540, 1180, 1.12, 1.2, T);
    ch(400, 1720, 1.2, GIRL2, { expr: "smile_closed", look: 0.6, pose: "point", pointUp: 0.6 }, 1, T, 6);
    P.doll(g, 690, 1330, 1.0, { T, col: ROBIN, hair: "#e8b860" }); hearts(T, 600, 800);
    screen(); tag("DOLLS", 540, 230, "#fff", pop(T, T_("dolls")), 140); check(820, 230, 70, (T - T_("dolls") - 0.2) / 0.3);
  }],
  [T_("motherhood"), (t, d, T) => { // "motherhood." — the girl rocks the doll in a cradle like a mother
    screen(); g.fillStyle = "#f2e4c8"; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(216,67,58,0.12)"; g.fillRect(i * 130, 0, 60, H); g.fillRect(0, i * 220, W, 60); } g.fillStyle = "#b8865a"; g.fillRect(0, 1350, W, 600);
    push(t, d, 540, 1000, 1.0, 1.07, T);
    P.cradle(g, 620, 1650, 1.1, { T }); P.doll(g, 640, 1470, 0.55, { T, col: ROBIN }); 
    ch(260, 1800, 1.15, GIRL2, { expr: "smile_closed", pose: "give", look: 0.8 }, 1, T, 6); hearts(T, 620, 1250, 4);
    screen(); tag("= MOTHERHOOD", 540, 260, MINT, pop(T, T_("motherhood")), 110);
  }],
  [SEG(5), (t, d, T) => { // "Bears, he warned," — the priest pounds the pulpit (shake), the bear on the pew cowers
    screen(); P.churchInside(g, W, H, T, { py: 1480, rows: 3 }); push(t, d, 540, 900, 1.05, 1.13, T);
    ch(500, 1480, 1.2, PRIEST, { expr: talk(T, "shout", "shout2"), pose: "cheer", look: 0.3 }, 1, T, 3); angry(700, 480, 1.5, T);
    P.pulpit(g, 500, 1110, 1.0, { cloth: "#8a2a3a" }); if (Math.floor(T * 3) % 2 === 0 && (T * 3) % 1 < 0.15) shakeAmt = 10;
    TB(880, 1660, 0.85, T, { expr: "scared", look: -1 }); sweat(960, 1280, 1.0, T);
    screen(); tag("HE WARNED:", 540, 230, "#fff", pop(T, T_("warned")), 120);
  }],
  [T_("destroy"), (t, d, T) => { // "destroy that instinct." — WANTED poster again: CHARGE #2 "ENDING MOTHERHOOD" slams on; the bear sweats
    screen(); g.fillStyle = "#4a3428"; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#54392b" : "#4a3428"; g.fillRect(i * 130, 0, 120, H); } push(t, d, 540, 960, 1.04, 1.1, T);
    wanted(540, 760, 1, T, [["HORRIDNESS", -1], ["ENDING MOTHERHOOD", T_("destroy") + 0.15]], true);
    if (Math.abs(T - T_("destroy") - 0.4) < 0.06) shakeAmt = 14;
    screen(); tag("DESTROY", 540, 1600, "#fff", pop(T, T_("destroy")), 110); tag("THE INSTINCT", 540, 1730, MINT, pop(T, T_("instinct")), 100);
  }],
  [SEG(6), (t, d, T) => { // "The sermon went national," — newspapers spin in one after another: PRIEST WARNS OF TEDDY BEARS
    screen(); g.fillStyle = "#2a3448"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    for (let i = 0; i < 3; i++) { const k = clamp((T - SEG(6) - i * 0.45) / 0.45, 0, 1); if (k <= 0) continue; g.save(); g.translate(540 + (i - 1) * 140, 880 + (i - 1) * 60); g.rotate((1 - k) * 6); g.scale(Math.max(0.02, k), Math.max(0.02, k));
      newsPaper(0, 0, 0.95, (i - 1) * 0.12, ["PRIEST WARNS:|TEDDY BEARS!", "BEARS vs.|BABIES?", "TEDDY BEAR|MENACE!"][i], ["DETROIT", "NEW YORK", "NEVADA"][i]); g.restore(); }
    screen(); tag("NATIONAL NEWS", 540, 230, MINT, pop(T, T_("national")), 120);
  }],
  [T_("reporters"), (t, d, T) => { // "and reporters ran" — 1907 reporters in bowlers and boaters sprint with notepads (speed lines)
    lawn(T, 1350, { sun: false }); push(t, d, 540, 1050, 1.0, 1.05, T); speedLines(T, 12, "rgba(255,255,255,0.8)", -1);
    const run = (T * 3) % 1; people(T, [250, 560, 860], 1780 - 20 * Math.abs(Math.sin(T * 12)), 1.0, [REP1, REP2, REP1], ["yell", "shout", "talk"], (i) => ({ pose: "point", pointUp: 0.3, held: notepad, mode: "march" }));
    screen(); tag("REPORTERS RAN…", 540, 250, "#fff", pop(T, T_("reporters")), 110);
  }],
  [T_("president", 0), (t, d, T) => { // "to the President." — the White House, flag waving, reporters crowding the gate
    lawn(T, 1300, { sx: 880, sy: 260 }); push(t, d, 540, 1000, 1.0, 1.08, T);
    P.whiteHouse(g, 540, 1300, 1.0, T);
    g.strokeStyle = P.INK; g.lineWidth = 6; for (let i = 0; i < 22; i++) { g.beginPath(); g.moveTo(i * 52, 1580); g.lineTo(i * 52, 1440); g.stroke(); } g.lineWidth = 10; g.beginPath(); g.moveTo(0, 1460); g.lineTo(W, 1460); g.moveTo(0, 1560); g.lineTo(W, 1560); g.stroke();
    people(T, [200, 420, 680, 900], 1950, 0.75, [REP1, REP2, REP2, REP1], ["yell"], { pose: "cheer", held: notepad });
    screen(); tag("THE PRESIDENT", 540, 1700, MINT, pop(T, T_("president", 0)), 110);
  }],
  [SEG(7), (t, d, T) => { // "Because the bear was named after" — 1902 flashback: Roosevelt the hunter refuses to shoot a bear tied to a tree
    skyS("golden"); P.ground(g, -300, 1400, 1350, "#4a7a3a"); push(t, d, 540, 1050, 1.0, 1.07, T);
    tree(700, 1420, 1.1, T); TB(860, 1500, 1.0, T, { expr: "scared", col: "#5a3a22", muzzle: "#a8785a", bow: false, blush: false, look: -1 }); rope(860, 1300, 700, 1260); g.beginPath(); g.ellipse(860, 1300, 60, 16, 0, 0, Math.PI * 2); g.lineWidth = 9; g.strokeStyle = "#c8a868"; g.stroke(); g.beginPath(); g.ellipse(700, 1262, 46, 14, 0, 0, Math.PI * 2); g.stroke();
    ch(300, 1820, 1.2, TRH, { expr: "stern", pose: "point", pointUp: 0.2, look: 0.6 }, 1, T, 8);
    noSign(430, 1150, 90, pop(T, T_("because") + 0.3));
    screen(); stamp("1902", 860, 220, (T - SEG(7)) / 0.22, REDX, -0.1, 110); tag("HE WOULDN'T SHOOT", 540, 380, "#fff", pop(T, T_("bear", 1)), 74);
  }],
  [T_("theodore"), (t, d, T) => { // "President Theodore Roosevelt." — close-up: Roosevelt grinning, a "TEDDY'S BEAR" pops up beside him
    skyS("summer"); push(t, d, 540, 900, 1.0, 1.08, T); sparkle(540, 520, 300, T, GOLD);
    face(470, 640, 2.0, TR, { expr: "grin", look: 0.3 }, 1, T, 8);
    TB(870, 1250, 0.9, T, { expr: "wink", tag: "TEDDY'S BEAR", arms: "wave", dir: -1 });
    screen(); tag("THEODORE", 540, 210, "#fff", pop(T, T_("theodore")), 120); tag("“TEDDY”", 540, 350, CARAMEL, pop(T, T_("theodore") + 0.3), 130); tag("ROOSEVELT!", 540, 1600, MINT, pop(T, T_("roosevelt")), 130);
  }],
  [SEG(8), (t, d, T) => { // "The man who kept warning Americans to have more babies!" — Roosevelt shouts through a megaphone on a stage
    skyS("summer"); push(t, d, 540, 1000, 1.0, 1.07, T);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#fff" : GING; g.fillRect(0, 1250 + i * 20, W, 20); } g.fillStyle = "#2a3a7a"; g.fillRect(0, 1390, W, 600);
    ch(540, 1360, 1.2, TR, { expr: talk(T, "shout", "yell"), pose: "point", pointUp: 0.7, look: 0.4 }, 1, T, 8);
    people(T, [120, 960], 1990, 0.9, [REP2, REP1], ["shock"]);
    screen(); tag("“HAVE MORE", 540, 230, "#fff", pop(T, T_("more")), 110); tag("BABIES!”", 540, 380, MINT, pop(T, T_("babies")), 140);
  }],
  [T_("babies"), (t, d, T) => { // "babies!" — babies tumble down all around Roosevelt; stamp IRONY
    skyS("summer"); push(t, d, 540, 1000, 1.04, 1.1, T);
    for (let i = 0; i < 12; i++) { const f = (T * 0.45 + rnd(i, 4)) % 1; P.babyBundle(g, rnd(i, 5) * W, -150 + f * 2200, 0.9 + rnd(i, 6) * 0.5, T + i); }
    face(540, 700, 1.9, TR, { expr: "laugh", look: 0 }, 1, T, 8);
    screen(); tag("BABIES!", 540, 250, MINT, pop(T, T_("babies")), 140); stamp("IRONY!", 540, 1600, (T - T_("babies") - 0.35) / 0.22, REDX, -0.1, 120);
  }],
  [SEG(9), (t, d, T) => { // "His answer?" — reporters thrust notepads at Roosevelt from both sides
    P.whiteHouse ? 0 : 0; screen(); g.fillStyle = "#3a2a2a"; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#5a3a32" : "#4a3028"; g.fillRect(i * 190, 0, 180, 1350); } g.fillStyle = "#6a4a30"; g.fillRect(0, 1350, W, 600);
    push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(540, 1700, 1.2, TR, { expr: "deadpan", look: 0 }, 1, T, 8);
    ch(180, 1850, 1.15, REP1, { expr: talk(T, "talk", "shout"), pose: "give", held: notepad, look: 0.8 }, 1, T, 21); ch(900, 1850, 1.15, REP2, { expr: talk(T + 0.2, "talk", "shout"), pose: "give", held: notepad, look: -0.8 }, -1, T, 22);
    qmark(330, 600, 0.6, T, MINT); qmark(760, 560, 0.6, T + 1, MINT); flash(T, T_("answer"));
    screen(); tag("HIS ANSWER?", 540, 240, "#fff", pop(T, T_("answer")), 120);
  }],
  [T_("no"), (t, d, T) => { // "No comment." — Roosevelt close-up, palm up, deadpan; NO COMMENT stamp
    skyS("summer"); push(t, d, 540, 900, 1.0, 1.06, T);
    face(540, 640, 2.1, TR, { expr: "deadpan", pose: "point", pointUp: 1, look: 0 }, 1, T, 8);
    screen(); stamp("NO COMMENT", 540, 260, (T - T_("no")) / 0.22, REDX, -0.08, 110); if (Math.abs(T - T_("comment") ) < 0.06) shakeAmt = 12;
  }],
  [SEG(10), (t, d, T) => { // "Every new toy gets a panic." — three panels pop: TEDDY BEARS 1907 / COMIC BOOKS 1954 / VIDEO GAMES 1980s
    screen(); g.fillStyle = "#24304a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    panel(300, 560, 480, 560, (T - SEG(10)) / 0.25, "TEDDY BEARS", "1907", (TT) => TB(0, 230, 0.95, TT, { expr: "smug" }), T);
    panel(780, 860, 480, 560, (T - T_("new")) / 0.25, "COMIC BOOKS", "1954", (TT) => P.comicBook(g, 0, 20, 0.85, TT, "WHAM!"), T);
    panel(300, 1200, 480, 520, (T - T_("toy")) / 0.25, "VIDEO GAMES", "1980s", (TT) => P.gamepad(g, 0, 10, 0.95, TT), T);
    screen(); stamp("PANIC!", 760, 1430, (T - T_("panic")) / 0.22, REDX, -0.1, 120);
  }],
  [SEG(11), (t, d, T) => { // ENDING (loops to frame 1): dusk porch — a girl hugs her teddy tight while the priest points at it from the left
    lawn(T, 1300, { sky: "dusk", sun: false }); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(170, 1900, 1.15, PRIEST, { expr: "stern", pose: "point", pointUp: 0.3, look: 0.8 }, 1, T, 3);
    ch(700, 1860, 1.2, GIRL, { expr: T > T_("given") ? "stern" : "nervous", look: -0.6, pose: "hold", held: () => {} }, -1, T, 5);
    TB(700, 1660, 0.75, T, { expr: "scared", arms: "hug", look: -1 });
    screen(); tag("WOULD YOU", 540, 230, "#fff", pop(T, T_("would")), 120); tag("GIVE IT UP?", 540, 380, MINT, pop(T, T_("given")), 130);
    tag("COMMENT ↓", 540, 530 + 14 * Math.sin(T * 7), GOLD, back((T - T_("teddy", 2)) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 100);
  }],
];
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (mint accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(priest|teddy|bears|mothers|bundle|horridness|pseudo|animals|named|twomilliondollar|craze|esper|dolls|motherhood|destroy|instinct|national|president|theodore|roosevelt|babies|no|comment|panic)$/i;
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
  const t = T - SH[i], d = (i + 1 < SH.length ? SH[i + 1] : DUR) - SH[i];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); shakeAmt = 0;
  SHOTS[i][1](t, d, T);
  screen();
  const fl = [T_("horridness") + 0.25, T_("destroy") + 0.4, T_("no") + 0.1].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(30,20,40,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function people(T, xs, y, s, list, exprs, opts = {}) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900, ...(typeof opts === "function" ? opts(i) : opts) }, x > 540 ? -1 : 1, T, 30 + i * 7)); }
function noSign(x, y, r, k) { if (k <= 0) return; g.save(); g.translate(x, y); const s = back(k); g.scale(s, s); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke();
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.7); g.lineTo(r * 0.7, r * 0.7); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke(); g.restore(); }
