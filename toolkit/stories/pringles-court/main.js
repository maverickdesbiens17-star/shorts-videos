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


// « Why Did Pringles Say They Aren't Potato? » — UK VAT case Procter & Gamble v HMRC (VAT & Duties Tribunal: crisps → High Court,
// Warren J, July 2008: not "made from the potato" → Court of Appeal, 20 May 2009, Jacob/Mummery/Toulson LJJ: "an Aristotelian question:
// does the product have an 'essence of potato'" → standard-rated; ~42 % potato; ~£20m VAT a year at stake) + the 1975 US twist (rival
// snack makers objected, FDA allowed "chip" only in "potato chips made from dried potatoes", Pringles later called them "crisps").
// Structure: THREE-ROUND BOUT — snack vs taxman in a boxing ring, ROUND cards + bell, running scoreboard, then a twist flashback to 1975
// America and a vote board ending. Palette: oak-panelled courtroom (walnut, navy, wig white, gold crest) + boxing-arena night blue +
// crisp gold + tube red; 1970s supermarket orange/avocado for the twist. Caption accent: glove red.
const GOLD = "#f2b437", RED = "#d42a2a", NAVY = "#1f2a4a", WIGW = "#ece6d6", OAK = "#6e4628", GLOVE = "#ff4a3d", GREENOK = "#3fbf5a", CREAM = "#f6f0dc", ORANGE70 = "#e8a040", AVOCADO = "#8a9a3a";
const TERRA = RED, SUNY = GOLD, COBALT = "#2a5bd7", OLIVE = AVOCADO, CYAN = "#5ad1ff";
const ACC = GLOVE;

// ---------------- cast ----------------
const JUDGE = { jacket: "#1c1c24", dress: "#1c1c24", pants: "#1c1c24", boots: "#111", hat: "wig", cap: WIGW, tie: "#f6f6f6", shirt: "#f6f6f6", skin: "#f2d2b8" };
const JUDGE2 = { ...JUDGE, skin: "#c98f62", glasses: true };
const JUDGE3 = { ...JUDGE, skin: "#f0c8a8", cap: "#e2dccb" };
const BARR = { ...JUDGE, skin: "#e8b896", glasses: true, cap: "#f0ece0" };
const TAXMAN = { jacket: "#4a4e58", tie: "#8a1e2e", shirt: "#f6f3ea", pants: "#4a4e58", boots: "#1a1416", hat: "bowler", cap: "#1f1c22", moustache: "#3a2a20", skin: "#f0cba8", build: "stout" };
const TRIB1 = { jacket: "#2a3a5a", tie: "#c8a04a", pants: "#2a3a5a", boots: "#1a1416", hat: "bald", hair: "#c8c0b0", glasses: true, skin: "#f2d2b8" };
const TRIB2 = { jacket: "#5a2a3a", tie: "#e8e0d0", pants: "#3a2a3a", boots: "#1a1416", hat: "hair", hair: "#6a4428", longHair: "#6a4428", skin: "#e8b896", dress: "#5a2a3a" };
const RIVAL1 = { jacket: "#8a5a2a", tie: "#e8a040", shirt: "#f2e2b0", pants: "#6a4a2a", boots: "#2a1a10", hat: "hair", hair: "#3a2414", sideburns: "#3a2414", moustache: "#3a2414", skin: "#f0cba8" };
const RIVAL2 = { jacket: "#3a5a3a", tie: "#c84a2a", shirt: "#f6f0dc", pants: "#3a4a2a", boots: "#2a1a10", hat: "hair", hair: "#b8823a", sideburns: "#b8823a", glasses: true, skin: "#e4b48a" };

// ---------------- labels / devices ----------------
const pop = (T, w, d = 0.25) => back((T - w) / d);
/** running scoreboard: SNACK x – y TAXMAN (boxing arena LED strip) */
function scoreTop(a, b, k = 1, T = 0, flash = -1) {
  if (k <= 0) return; screen(); g.save(); g.translate(540, 120); g.scale(clamp(k, 0, 1), clamp(k, 0, 1));
  g.beginPath(); g.roundRect(-440, -70, 880, 140, 24); g.fillStyle = "#0d0c18"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#c8a04a"; g.stroke();
  g.font = "900 54px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = GOLD; g.fillText("SNACK", -270, 2); g.fillStyle = "#cfd6e8"; g.fillText("TAXMAN", 270, 2);
  const fl = (i) => flash === i && Math.floor(T * 8) % 2 === 0;
  g.font = "900 84px Montserrat"; g.fillStyle = fl(0) ? "#fff" : GLOVE; g.fillText(String(a), -70, 4); g.fillStyle = "#fff"; g.fillText("–", 0, 0); g.fillStyle = fl(1) ? "#fff" : GLOVE; g.fillText(String(b), 70, 4);
  g.restore();
}
/** big swinging ROUND n card */
function roundCard(n, x, y, k, T) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(0.06 * Math.sin(T * 3) + (1 - clamp(k, 0, 1)) * -0.8); const s = back(clamp(k, 0, 1)); g.scale(s, s);
  g.beginPath(); g.roundRect(-300, -190, 600, 380, 30); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 12; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-270, -160, 540, 320, 20); g.lineWidth = 8; g.strokeStyle = GLOVE; g.stroke();
  g.font = "900 96px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.fillText("ROUND", 0, -60); g.font = "900 190px Montserrat"; g.fillStyle = GLOVE; g.fillText(String(n), 0, 80);
  g.restore();
}
function coinsRain(T, t0, n = 26, sym = "£") { screen(); for (let i = 0; i < n; i++) { const k = (T - t0) * (0.7 + rnd(i, 1) * 0.6) - rnd(i, 2) * 0.6; if (k < 0) continue; const y = -100 + (k % 1.4) * 1500, x = 80 + rnd(i, 3) * 920;
  g.save(); g.translate(x, y); g.scale(Math.cos(T * 6 + i), 1); g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fillStyle = "#e8c050"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.font = "900 50px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#8a6a10"; g.fillText(sym, 0, 3); g.restore(); } }
function magnifier(x, y, r, T) { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = "rgba(200,230,255,0.25)"; g.fill(); g.lineWidth = 22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#c8a04a"; g.stroke();
  g.rotate(0.8); g.beginPath(); g.roundRect(r + 6, -24, r * 1.1, 48, 20); g.fillStyle = "#3a2414"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); g.restore(); }
function swirl(T, c1, c2) { screen(); g.fillStyle = c1; g.fillRect(0, 0, W, H); g.save(); g.translate(540, 960); g.rotate(T * 2.2); for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1600, (i / 14) * Math.PI * 2, ((i + 0.5) / 14) * Math.PI * 2); g.closePath(); g.fillStyle = c2; g.fill(); } g.restore(); }
function lectern2(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-170, 0); g.lineTo(170, 0); g.lineTo(130, 420); g.lineTo(-130, 420); g.closePath(); g.fillStyle = "#7a4a26"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(-190, -30, 380, 40); g.fillStyle = "#8a5a2e"; g.fill(); g.stroke(); g.restore(); }
function balance(x, y, s, tilt, T) { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = "round";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 520); g.lineWidth = 26; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = "#c8a04a"; g.stroke();
  g.beginPath(); g.ellipse(0, 540, 160, 36, 0, 0, Math.PI * 2); g.fillStyle = "#a07a2a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
  g.rotate(tilt); g.beginPath(); g.moveTo(-380, 0); g.lineTo(380, 0); g.lineWidth = 26; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = "#c8a04a"; g.stroke(); g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fillStyle = "#e8c860"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  const pans = []; for (const k of [-1, 1]) { g.save(); g.translate(k * 380, 0); g.rotate(-tilt); g.beginPath(); g.moveTo(0, 0); g.lineTo(-120, 220); g.moveTo(0, 0); g.lineTo(120, 220); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.ellipse(0, 230, 150, 34, 0, 0, Math.PI); g.closePath(); g.fillStyle = "#e8c860"; g.fill(); g.lineWidth = 7; g.stroke(); g.restore(); }
  g.restore(); return pans; }
function crisprow(T) { for (let i = 0; i < 6; i++) P.crisp(g, -80 + i * 240, 1850, 0.9, T, { rot: 0.3 * Math.sin(i + T) }); }
function meadow(T, hy = 1300) { const gr = g.createLinearGradient(0, -300, 0, hy); gr.addColorStop(0, "#7ac8f0"); gr.addColorStop(1, "#dff3ff"); g.fillStyle = gr; g.fillRect(-1500, -1500, 4100, 5000);
  sun(820, 340, 80, "#fff6c8"); P.cloud(g, 120 + T * 14, 300, 0.8); P.cloud(g, 640 - T * 10, 520, 0.6);
  P.hills(g, -400, 1500, hy - 140, 70, "#8ac85a", 3); P.ground(g, -3000, 4000, hy, "#6ab04a");
  for (let i = 0; i < 18; i++) { const x = rnd(i, 3) * 1080, y = hy + 40 + rnd(i, 4) * 500; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = ["#fff", "#ffd84a", "#ff8ab0"][i % 3]; g.fill(); g.lineWidth = 3; g.strokeStyle = P.INK; g.stroke(); } }
function bird(x, y, s, T, confused = false) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 60, 44, 0, 0, Math.PI * 2); g.fillStyle = "#5a8ad8"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-60, -60 - 20 * Math.sin(T * 12), -70, -10); g.closePath(); g.fillStyle = "#4a7ac8"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(50, -10); g.lineTo(90, 0); g.lineTo(50, 10); g.closePath(); g.fillStyle = "#f2a020"; g.fill(); g.stroke(); g.beginPath(); g.arc(30, -14, 8, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.stroke(); g.beginPath(); g.arc(32, -14, 3.5, 0, Math.PI * 2); g.fillStyle = P.INK; g.fill(); g.restore();
  if (confused) qmark(x + 30 * s, y - 110 * s, 0.45 * s, T, "#fff"); }
function tribunalDesk(y) { g.beginPath(); g.rect(-100, y, 1280, 400); g.fillStyle = "#8a5a2e"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#3a6a4a"; g.fillRect(-100, y - 14, 1280, 20); }
function bench3(y) { g.beginPath(); g.rect(-100, y, 1280, 700); g.fillStyle = "#6a3e20"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.roundRect(i * 190 + 10, y + 50, 150, 220, 10); g.lineWidth = 5; g.strokeStyle = "#3a2010"; g.stroke(); } g.fillStyle = "#c8a04a"; g.fillRect(-100, y - 16, 1280, 22); }
function cardUp(x, y, txt, col, k = 1) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.rect(-8, 0, 16, 220); g.fillStyle = "#8a5a2e"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(-190, -120, 380, 140, 14); g.fillStyle = col; g.fill(); g.lineWidth = 8; g.stroke();
  g.font = `900 ${Math.min(80, 600 / txt.length)}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.lineWidth = 10; g.strokeText(txt, 0, -48); g.fillText(txt, 0, -48); g.restore(); }
function pctColumn(x, y, h, w, k, T) { // tube as a measuring column: potato part fills to 42 %, rest stays striped
  g.save(); g.translate(x, y); g.beginPath(); g.roundRect(-w / 2, -h, w, h, 30); g.fillStyle = "#f6f0dc"; g.fill(); g.save(); g.clip();
  const ph = h * 0.42 * clamp(k, 0, 1); g.fillStyle = "#c8955a"; g.fillRect(-w / 2, -ph, w, ph); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-w / 2 + rnd(i, 2) * w, -rnd(i, 3) * ph, 7, 0, Math.PI * 2); g.fillStyle = "rgba(90,50,20,0.5)"; g.fill(); }
  g.restore(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.setLineDash([22, 16]); g.beginPath(); g.moveTo(-w / 2 - 40, -h * 0.42); g.lineTo(w / 2 + 40, -h * 0.42); g.lineWidth = 8; g.strokeStyle = GLOVE; g.stroke(); g.setLineDash([]); g.restore(); }
function flourSack(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-110, 0); g.quadraticCurveTo(-130, -200, -80, -260); g.lineTo(80, -260); g.quadraticCurveTo(130, -200, 110, 0); g.closePath(); g.fillStyle = "#f2ead6"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.moveTo(-80, -260); g.lineTo(-100, -300); g.lineTo(100, -300); g.lineTo(80, -260); g.fillStyle = "#e2d8c0"; g.fill(); g.stroke(); g.font = "900 54px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#8a6a3a"; g.fillText("FLOUR", 0, -120);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-80 + i * 32, -310 - (i % 2) * 20, 10, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.9)"; g.fill(); } g.restore(); }
function oilBottle(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-70, 0); g.lineTo(-70, -200); g.quadraticCurveTo(-70, -260, -26, -290); g.lineTo(-26, -350); g.lineTo(26, -350); g.lineTo(26, -290); g.quadraticCurveTo(70, -260, 70, -200); g.lineTo(70, 0); g.closePath();
  g.fillStyle = "rgba(242,196,60,0.9)"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(-30, -390, 60, 44); g.fillStyle = GLOVE; g.fill(); g.stroke(); g.beginPath(); g.rect(-60, -170, 120, 90); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 5; g.stroke();
  g.font = "900 46px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.fillText("FAT", 0, -124); g.restore(); }
function knifeSlice(x, y, s, T) { g.save(); g.translate(x, y); g.scale(s, s); P.potato(g, 0, 0, 0.9, T, {}); for (let i = 0; i < 4; i++) { const k = ((T * 1.5 + i / 4) % 1); g.beginPath(); g.ellipse(170 + k * 200, 40 + k * 260, 70, 50, 0.4, 0, Math.PI * 2); g.fillStyle = "#f2c050"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); }
  const kx = 120 + 10 * Math.sin(T * 16); g.save(); g.translate(kx, -40); g.rotate(-0.2); g.beginPath(); g.moveTo(0, -200); g.lineTo(30, -200); g.lineTo(30, 120); g.quadraticCurveTo(0, 160, 0, 120); g.closePath(); g.fillStyle = "#d8dce4"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(-6, -360, 42, 160, 12); g.fillStyle = "#3a2414"; g.fill(); g.stroke(); g.restore(); g.restore(); }
function scrollWord(txt, x, y, k, col = "#fff", size = 120, rot = 0) { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); const s = back(clamp(k, 0, 1)); g.scale(s, s); g.font = `900 ${size}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(txt).width + 80;
  g.beginPath(); g.roundRect(-w / 2, -size * 0.75, w, size * 1.5, 20); g.fillStyle = col; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = P.INK; g.fillText(txt, 0, 6); g.restore(); }

// ---------------- shots: [start, fn(t in shot, shot length, global T)] ----------------
const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: courtroom — a shocked crisp in the dock, the gavel slams; "NOT POTATO?!"
    P.courtroom(g, T, { benchY: 1150 }); push(t, d, 540, 1100, 1.1, 1.2, T);
    g.beginPath(); g.rect(230, 1250, 620, 330); g.fillStyle = "#7a4a26"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#3a6a4a"; g.fillRect(230, 1236, 620, 22);
    P.crisp(g, 540, 1110 + 6 * Math.sin(T * 9), 1.7, T, { eyes: "shock", mouth: "o", rot: 0.05 * Math.sin(T * 7) });
    sweat(760, 990, 1.3, T);
    P.gavel(g, 760, 1640, 0.9, clamp((t - 0.15) / 0.12, 0, 1)); if (t > 0.27 && t < 0.6) { shakeAmt = 14; }
    screen(); tag("PRINGLES", 540, 230, GOLD, 1, 130); tag("NOT POTATO?!", 540, 390, "#fff", 1 + 0.04 * Math.sin(T * 6), 130);
  }],
  [T_("court"), (t, d, T) => { // "went to court" — close-up: judge in a wig bangs the gavel; COURT
    P.courtroom(g, T, { bench: false }); push(t, d, 540, 960, 1.0, 1.07, T);
    face(540, 760, 2.0, JUDGE, { expr: talk(T, "stern", "talk") }, 1, T, 3);
    P.gavel(g, 300, 1560, 1.1, clamp((t - 0.25) / 0.1, 0, 1)); if (t > 0.35 && t < 0.6) shakeAmt = 10;
    screen(); tag("TO COURT", 540, 240, "#fff", pop(T, T_("court")), 120);
  }],
  [T_("not", 0), (t, d, T) => { // "they're not potato." — the crisp shoves a potato away; red X on the potato
    screen(); g.fillStyle = "#2a3a5a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + T * 0.3; g.beginPath(); g.moveTo(540, 1000); g.arc(540, 1000, 1800, a, a + 0.13); g.closePath(); g.fillStyle = "rgba(242,180,55,0.10)"; g.fill(); }
    P.crisp(g, 330, 1050, 1.2, T, { eyes: "open", mouth: "grin", gloves: clamp((t - 0.1) / 0.2, 0, 1) });
    P.potato(g, lerp(760, 820, clamp(t / 0.4, 0, 1)), 1080, 1.1, T, { face: "shock", mouth: "o", rot: 0.2 * clamp(t / 0.4, 0, 1) });
    bigX(790, 1080, 200, (T - T_("potato", 0)) / 0.3);
    screen(); tag("NOT", 540, 280, "#fff", pop(T, T_("not", 0)), 140); tag("POTATO", 540, 440, GLOVE, pop(T, T_("potato", 0)), 130);
  }],
  [SEG(1), (t, d, T) => { // "In Britain," — London clock tower at dusk + double-decker red; BRITAIN
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#6a8ad8"); gr.addColorStop(1, "#f2c8a0"); screen(); g.fillStyle = gr; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.cloud(g, 100 + T * 20, 400, 0.9); P.cloud(g, 700 - T * 14, 640, 0.7);
    for (let i = 0; i < 7; i++) { g.beginPath(); g.rect(i * 170 - 60, 1250 - (i % 3) * 90, 160, 900); g.fillStyle = i % 2 ? "#5a5a7a" : "#4a4a6a"; g.fill(); }
    P.clockTower(g, 640, 1600, 0.95, T * 3, "#d8b878");
    const bx = lerp(-400, 300, clamp(t / d, 0, 1)); g.beginPath(); g.roundRect(bx - 230, 1430, 460, 300, 20); g.fillStyle = "#d42a2a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { g.beginPath(); g.rect(bx - 200 + c * 105, 1460 + r * 130, 85, 80); g.fillStyle = "#cfe6ff"; g.fill(); g.lineWidth = 5; g.stroke(); }
    for (const k of [-1, 1]) { g.beginPath(); g.arc(bx + k * 140, 1740, 44, 0, Math.PI * 2); g.fillStyle = "#222"; g.fill(); g.lineWidth = 6; g.stroke(); }
    P.ground(g, -3000, 4000, 1760, "#5a5a66");
    screen(); tag("BRITAIN", 540, 260, "#fff", pop(T, T_("britain")) * 1.15, 140);
  }],
  [T_("crisps", 0), (t, d, T) => { // "potato crisps were taxed." — taxman in a bowler stamps TAXED on a crisp tube
    P.courtroom(g, T, { bench: false, dim: 0.25 }); push(t, d, 540, 1100, 1.0, 1.06, T);
    P.crispTube(g, 790, 1560, 1.05, T, { label: "CRISPS", tilt: 0.04 });
    ch(250, 1820, 1.05, TAXMAN, { expr: talk(T, "smirk", "talk"), look: 0.6, pose: "give", held: (gg, x, y, u) => { gg.save(); gg.translate(x, y); gg.beginPath(); gg.roundRect(-30 * u, -60 * u, 60 * u, 60 * u, 8 * u); gg.fillStyle = "#5a3a20"; gg.fill(); gg.lineWidth = 5 * u; gg.strokeStyle = P.INK; gg.stroke(); gg.fillStyle = GLOVE; gg.fillRect(-40 * u, 0, 80 * u, 22 * u); gg.restore(); } }, 1, T, 4);
    stamp("TAXED", 760, 1000, (T - T_("taxed")) / 0.2, GLOVE, -0.15, 120);
    screen(); tag("POTATO CRISPS", 540, 240, GOLD, pop(T, T_("crisps", 0)), 110); tag("+17.5% TAX", 540, 390, GLOVE, pop(T, T_("taxed")), 110);
  }],
  [T_("most"), (t, d, T) => { // "Most food wasn't." — a basket of everyday food with a green 0 % TAX tag
    screen(); g.fillStyle = "#e8f2e0"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.07, T);
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 140 - 40, 0); g.lineTo(i * 140 + 40, 0); g.lineTo(i * 140 - 160, H); g.lineTo(i * 140 - 240, H); g.closePath(); g.fillStyle = "rgba(63,191,90,0.08)"; g.fill(); }
    P.foodBasket(g, 540, 1350, 1.6, T); check(540, 760, 120, (T - T_("wasnt")) / 0.3, GREENOK);
    screen(); tag("MOST FOOD", 540, 260, P.INK === "#241726" ? "#fff" : "#fff", pop(T, T_("most")), 120); tag("0% TAX", 540, 420, GREENOK, pop(T, T_("wasnt")) * 1.1, 130);
  }],
  [SEG(2), (t, d, T) => { // "So the maker argued:" — the maker's barrister in a wig argues at the lectern
    P.courtroom(g, T, { bench: false }); push(t, d, 540, 1050, 1.0, 1.07, T);
    ch(430, 1780, 1.1, BARR, { expr: talk(T, "talk", "grin"), look: 0.5, pose: "point", pointUp: 0.35 }, 1, T, 6);
    lectern2(430, 1330, 0.9); P.crispTube(g, 860, 1700, 0.75, T, { tilt: -0.05 });
    screen(); tag("THE MAKER", 540, 250, GOLD, pop(T, T_("maker")), 120); tag("ARGUED:", 540, 400, "#fff", pop(T, T_("argued")), 110);
  }],
  [T_("only"), (t, d, T) => { // "only forty-two percent potato." — the tube as a measuring column fills to 42 %
    screen(); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.1, T);
    pctColumn(360, 1700, 1100, 300, (T - T_("fortytwo")) / 0.6, T);
    P.potato(g, 790, 1480 + 25 * Math.sin(T * 5), 0.9, T, { face: "happy", rot: 0.12 * Math.sin(T * 4) }); sparkle(790, 1450, 170, T, GOLD);
    bigNum("42%", GOLD, "POTATO", pop(T, T_("fortytwo")), 400);
    screen(); tag("ONLY", 760, 1100, "#fff", pop(T, T_("only")), 110);
  }],
  [SEG(3), (t, d, T) => { // "The rest? Flour, fat," — the other 58 % pops in: flour sack + oil bottle
    screen(); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    pctColumn(200, 1700, 1100, 220, 1, T); P.potato(g, 200, 1640, 0.45, T, {});
    tag("THE REST?", 640, 400, "#fff", pop(T, SEG(3)), 110);
    const k1 = pop(T, T_("flour")), k2 = pop(T, T_("fat"));
    if (k1 > 0) { g.save(); g.translate(560, 1300); g.scale(k1, k1); flourSack(0, 0, 1.2); g.restore(); }
    if (k2 > 0) { g.save(); g.translate(850, 1320); g.scale(k2, k2); oilBottle(0, 0, 1.1); g.restore(); }
  }],
  [T_("shape"), (t, d, T) => { // "a shape not found in nature." — a giant saddle crisp floats over a meadow; a confused bird
    meadow(T, 1350); push(t, d, 540, 1000, 1.0, 1.06, T);
    g.save(); g.translate(560, 900 + 20 * Math.sin(T * 2)); g.rotate(0.25 * Math.sin(T * 1.5)); P.crisp(g, 0, 0, 1.9, T, {}); g.restore(); sparkle(560, 900, 340, T, "#fff");
    bird(250, 560, 1.0, T, true); P.potato(g, 820, 1520, 0.6, T, { face: "open", mouth: "o" });
    screen(); tag("SHAPE NOT FOUND", 540, 1680, "#fff", pop(T, T_("shape")), 96); tag("IN NATURE", 540, 1800, GOLD, pop(T, T_("nature")), 96);
  }],
  [SEG(4), (t, d, T) => { // "Round one:" — boxing ring, bell, ROUND 1 card; crisp in gloves vs taxman
    P.boxingRing(g, T); push(t, d, 540, 1000, 1.0, 1.05, T);
    P.crisp(g, 260, 1250 + 10 * Math.sin(T * 8), 1.0, T, { eyes: "open", mouth: "grin", gloves: 0.5 + 0.5 * Math.sin(T * 9), legs: true });
    ch(820, 1650, 0.95, TAXMAN, { expr: "stern", look: -0.6, pose: "cheer" }, -1, T, 4);
    roundCard(1, 540, 700, (T - SEG(4)) / 0.3, T); P.ringBell(g, 900, 380, 0.5, T, clamp((T - SEG(4)) / 0.8, 0, 1));
    scoreTop(0, 0, pop(T, SEG(4)), T);
  }],
  [T_("tribunal"), (t, d, T) => { // "the tax tribunal said, crisps." — tribunal panel raises a CRISPS card; taxman scores
    P.courtroom(g, T, { bench: false }); push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(330, 1500, 0.95, TRIB1, { expr: talk(T, "stern", "talk"), look: 0.3 }, 1, T, 7); ch(740, 1500, 0.95, TRIB2, { expr: "stern", look: -0.3 }, 1, T, 8);
    tribunalDesk(1260); cardUp(540, 1000, "CRISPS", RED, pop(T, T_("crisps", 1)));
    screen(); tag("TAX TRIBUNAL", 540, 300, "#fff", pop(T, T_("tribunal")), 110);
    scoreTop(0, T > T_("crisps", 1) ? 1 : 0, 1, T, T > T_("crisps", 1) ? 1 : -1);
  }],
  [SEG(5), (t, d, T) => { // "Round two:" — bell + ROUND 2, crisp throws a punch
    P.boxingRing(g, T, { col: "#c8323a" }); push(t, d, 540, 1000, 1.03, 1.08, T);
    P.crisp(g, 420, 1250, 1.1, T, { eyes: "open", mouth: "grin", gloves: clamp((t - 0.2) / 0.2, 0, 1), legs: true }); speedLines(T, 8, "rgba(255,255,255,0.5)");
    roundCard(2, 540, 700, (T - SEG(5)) / 0.3, T); P.ringBell(g, 900, 380, 0.5, T, clamp((T - SEG(5)) / 0.8, 0, 1));
    scoreTop(0, 1, 1, T);
  }],
  [T_("high"), (t, d, T) => { // "a High Court judge said, not crisps!" — judge bangs the gavel: NOT CRISPS; the crisp cheers; 1–1
    P.courtroom(g, T, { benchY: 1250 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(540, 1500, 1.0, JUDGE2, { expr: T > T_("not", 2) ? talk(T, "shout", "talk") : "stern", look: 0 }, 1, T, 9);
    P.courtroom && null; g.beginPath(); g.rect(-100, 1250, 1280, 300); g.fillStyle = "#7a4a26"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    P.gavel(g, 700, 1260, 0.8, clamp((T - T_("not", 2)) / 0.1, 0, 1)); P.crisp(g, 290, 1640, 1.1, T, { eyes: "happy", mouth: "grin", cheer: T > T_("crisps", 2) });
    screen(); tag("HIGH COURT", 540, 300, "#fff", pop(T, T_("high")), 110); stamp("NOT CRISPS!", 600, 1790, (T - T_("crisps", 2)) / 0.2, GREENOK, -0.08, 100);
    scoreTop(T > T_("crisps", 2) ? 1 : 0, 1, 1, T, T > T_("crisps", 2) ? 0 : -1);
  }],
  [SEG(6), (t, d, T) => { // "Round three, 2009:" — ROUND 3 + 2009, both corners ready
    P.boxingRing(g, T, { col: "#2a8a5a" }); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.crisp(g, 230, 1260, 0.9, T, { eyes: "open", mouth: "smile", gloves: 0.4 + 0.4 * Math.sin(T * 8), legs: true }); ch(860, 1650, 0.85, TAXMAN, { expr: "smirk", look: -0.6 }, -1, T, 4);
    roundCard(3, 540, 680, (T - SEG(6)) / 0.3, T); bigNum("2009", GOLD, "", pop(T, T_("2009")), 1080);
    scoreTop(1, 1, 1, T);
  }],
  [T_("appeal"), (t, d, T) => { // "the appeal judges" — three appeal judges in wigs on a high bench
    P.courtroom(g, T, { bench: false }); push(t, d, 540, 900, 1.0, 1.05, T);
    face(220, 860, 1.05, JUDGE3, { expr: "stern", look: 0.4 }, 1, T, 11); face(540, 820, 1.15, JUDGE, { expr: talk(T, "talk", "stern"), look: 0 }, 1, T, 12); face(860, 860, 1.05, JUDGE2, { expr: "stern", look: -0.4 }, 1, T, 13);
    bench3(1250); screen(); tag("COURT OF APPEAL", 540, 1500, GOLD, pop(T, T_("appeal")), 100); tag("3 JUDGES", 540, 1650, "#fff", pop(T, T_("judges")), 100);
    scoreTop(1, 1, 1, T);
  }],
  [T_("ancient"), (t, d, T) => { // "asked an ancient question." — marble bust of an ancient philosopher + a big ?
    screen(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2a2a4a"); gr.addColorStop(1, "#6a5a8a"); g.fillStyle = gr; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.07, T);
    for (const x of [120, 960]) { g.beginPath(); g.rect(x - 70, 300, 140, 1500); g.fillStyle = "#e8e4dc"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke(); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - 70 + i * 28, 320); g.lineTo(x - 70 + i * 28, 1780); g.lineWidth = 3; g.strokeStyle = "#b8b4ac"; g.stroke(); } }
    P.bust(g, 540, 1350, 1.4, T, {}); qmark(780, 640, 1.2, T, GOLD);
    screen(); tag("AN ANCIENT", 540, 230, "#fff", pop(T, T_("ancient")), 110); tag("QUESTION", 540, 370, GOLD, pop(T, T_("question")), 120);
  }],
  [SEG(7), (t, d, T) => { // "Does it have" — close-up: the judge squints at a single crisp through a magnifier
    P.courtroom(g, T, { bench: false }); push(t, d, 540, 960, 1.04, 1.1, T);
    face(380, 820, 1.95, JUDGE, { expr: "deadpan", look: 0.7 }, 1, T, 12);
    P.crisp(g, 800, 1180, 0.75, T, { rot: 0.2 * Math.sin(T * 2) }); magnifier(800, 1180, 170, T);
    screen(); tag("DOES IT HAVE…", 540, 240, "#fff", pop(T, SEG(7)), 110);
  }],
  [T_("essence"), (t, d, T) => { // "the essence of potato?" — a ghostly glowing potato rises out of the crisp
    screen(); g.fillStyle = "#14122a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    P.crisp(g, 540, 1450, 1.4, T, { eyes: "shock", mouth: "o" });
    const k = clamp((T - T_("essence")) / 0.7, 0, 1); g.save(); g.globalAlpha = 0.35 + 0.5 * k; P.potato(g, 540, lerp(1350, 850, easeOut(k)), 1.2, T, { face: "happy", glow: 1 }); g.restore();
    sparkle(540, 850, 300, T, "#fff6c2");
    screen(); tag("ESSENCE", 540, 260, GOLD, pop(T, T_("essence")), 130); tag("OF POTATO?", 540, 410, "#fff", pop(T, T_("potato", 3)), 120);
  }],
  [SEG(8), (t, d, T) => { // "Verdict: yes." — gavel SLAM, stamp CRISPS!, taxman wins 2–1
    P.courtroom(g, T, { benchY: 1300 }); push(t, d, 540, 1100, 1.06, 1.12, T);
    P.gavel(g, 420, 1250, 1.8, clamp((T - T_("yes")) / 0.1, 0, 1)); if (T > T_("yes") && T < T_("yes") + 0.3) shakeAmt = 18;
    screen(); tag("VERDICT:", 540, 330, "#fff", pop(T, T_("verdict")), 110); stamp("CRISPS!", 540, 1650, (T - T_("yes")) / 0.2, GLOVE, -0.1, 140);
    scoreTop(1, T > T_("yes") ? 2 : 1, 1, T, T > T_("yes") ? 1 : -1);
  }],
  [T_("pay"), (t, d, T) => { // "Pay the tax." — the grinning taxman holds out his hat; coins pour; the crisp is sad
    P.courtroom(g, T, { bench: false, dim: 0.2 }); push(t, d, 540, 1100, 1.0, 1.06, T);
    ch(330, 1800, 1.05, TAXMAN, { expr: "grin", look: 0.6, pose: "cheer" }, 1, T, 4);
    P.crisp(g, 800, 1500, 1.0, T, { eyes: "sad", mouth: "frown", legs: true }); coinsRain(T, T_("pay"));
    screen(); tag("PAY THE TAX", 540, 300, GLOVE, pop(T, T_("pay")), 120); tag("≈ £20 MILLION A YEAR", 540, 440, "#fff", pop(T, T_("tax", 1)), 70);
    scoreTop(1, 2, 1, T);
  }],
  [SEG(9), (t, d, T) => { // "The twist?" — spinning swirl, dizzy crisp: THE TWIST?
    swirl(T, ORANGE70, "#f2d070"); push(t, d, 540, 960, 1.0, 1.08, T);
    g.save(); g.translate(540, 1050); g.rotate(T * 3); P.crisp(g, 0, 0, 1.5, T, { eyes: "squint", mouth: "o" }); g.restore();
    screen(); tag("THE TWIST?", 540, 400, "#fff", pop(T, T_("twist")) * 1.15, 140);
  }],
  [T_("1975"), (t, d, T) => { // "In 1975," — a 1970s American supermarket snack aisle; 1975 · USA
    P.supermarket70s(g, T); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.crispTube(g, 540, 1940, 0.9, T, { label: "CHIPS", col: "#c8323a" }); sparkle(540, 1340, 160, T, "#fff");
    bigNum("1975", ORANGE70, "AMERICA", pop(T, T_("1975")), 440);
  }],
  [T_("american"), (t, d, T) => { // "American rivals" — two 1970s chip makers with their bags point angrily at the tube
    P.supermarket70s(g, T); push(t, d, 540, 1050, 1.0, 1.06, T);
    ch(260, 1820, 1.0, RIVAL1, { expr: talk(T, "shout", "stern"), look: 0.6, pose: "point", pointUp: 0.1 }, 1, T, 21); angry(380, 760, 1.2, T);
    ch(820, 1820, 1.0, RIVAL2, { expr: "stern", look: -0.6, pose: "hold", held: (gg, x, y, u) => P.chipBag(gg, x, y - 60 * u, 0.35 * u, T, { label: "CHIPS" }) }, -1, T, 22);
    P.crispTube(g, 540, 1880, 0.55, T, { label: "CHIPS", col: "#c8323a" });
    screen(); tag("RIVAL", 540, 230, "#fff", pop(T, T_("rivals")), 120); tag("CHIP MAKERS", 540, 370, ORANGE70, pop(T, T_("rivals") + 0.15), 110);
  }],
  [T_("werent"), (t, d, T) => { // "weren't real chips." — a real chip is SLICED from a potato… theirs is not: stamp NOT REAL CHIPS
    P.supermarket70s(g, T); push(t, d, 540, 1000, 1.0, 1.05, T);
    g.fillStyle = "rgba(255,250,235,0.8)"; g.fillRect(0, 380, W, 1150);
    knifeSlice(330, 950, 1.25, T); tag("REAL CHIP = SLICED", 540, 520, GREENOK, pop(T, T_("real")), 84);
    P.crispTube(g, 820, 1300, 0.6, T, { label: "?", col: "#c8323a" });
    screen(); stamp("NOT REAL CHIPS!", 540, 1650, (T - T_("chips")) / 0.2, GLOVE, -0.08, 90);
  }],
  [SEG(10), (t, d, T) => { // "So they renamed them crisps..." — CHIPS gets crossed out, CRISPS pops onto the label
    P.supermarket70s(g, T); push(t, d, 540, 1050, 1.02, 1.08, T);
    const k = clamp((T - T_("crisps", 3)) / 0.25, 0, 1);
    P.crispTube(g, 540, 1560, 1.5, T, { label: k > 0.5 ? "CRISPS" : "CHIPS", col: "#c8323a", lc: k > 0.5 ? GOLD : "#fff" });
    if (T < T_("crisps", 3) + 0.1) bigX(540, 1560 - 520 * 1.5 * 0.55, 200, (T - T_("renamed")) / 0.3);
    screen(); tag("RENAMED:", 540, 260, "#fff", pop(T, T_("renamed")), 110); tag("CRISPS", 540, 410, GOLD, pop(T, T_("crisps", 3)) * 1.1, 130);
  }],
  [T_("very"), (t, d, T) => { // "the very word they later fought." — split: USA 1975 "CRISPS ✓" | UK 2009 "NOT CRISPS!" — the crisp punches the word
    screen(); g.fillStyle = "#f2e2b0"; g.fillRect(0, 0, W / 2, H); g.fillStyle = "#3a2a1a"; g.fillRect(W / 2, 0, W / 2, H); push(t, d, 540, 1000, 1.0, 1.04, T);
    tag("USA 1975", 270, 330, ORANGE70, 1, 80); tag("UK 2009", 810, 330, "#fff", 1, 80);
    scrollWord("CRISPS", 270, 720, pop(T, T_("very")), GOLD, 80, -0.05); check(270, 980, 90, (T - T_("very") - 0.2) / 0.3, GREENOK);
    scrollWord("CRISPS", 810, 720, pop(T, T_("word", 0)), GOLD, 80, 0.05); bigX(810, 720, 150, (T - T_("fought")) / 0.3);
    P.crisp(g, 540, 1180, 1.1, T, { eyes: "open", mouth: "grin", gloves: 0.5 + 0.5 * Math.sin(T * 10), legs: true });
    g.fillStyle = P.INK; g.fillRect(W / 2 - 8, 0, 16, 980);
    screen(); tag("THE WORD", 540, 1820, "#fff", pop(T, T_("word", 0)), 100); tag("THEY FOUGHT", 540, 1700, GLOVE, pop(T, T_("fought")), 100);
  }],
  [SEG(11), (t, d, T) => { // "One word on a label" — magnifier over the word CRISPS on the tube label
    screen(); g.fillStyle = NAVY; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.05, 1.12, T);
    P.crispTube(g, 540, 1560, 1.7, T, { label: "CRISPS", lc: GOLD });
    magnifier(lerp(380, 540, clamp(t / 0.8, 0, 1)), 1560 - 520 * 1.7 * 0.55, 230, T);
    screen(); tag("ONE WORD", 540, 260, "#fff", pop(T, T_("one")), 120); tag("ON A LABEL", 540, 400, GOLD, pop(T, T_("label")), 110);
  }],
  [T_("worth"), (t, d, T) => { // "can be worth millions." — balance: the word CRISPS outweighs a pile of money
    screen(); g.fillStyle = "#1a2a22"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    const tilt = lerp(0, -0.18, easeOut(clamp((T - T_("worth")) / 0.6, 0, 1)));
    balance(540, 750, 1.0, tilt, T);
    const lx = 540 - 380 * Math.cos(tilt), ly = 750 - 380 * Math.sin(tilt) + 230, rx = 540 + 380 * Math.cos(tilt), ry = 750 + 380 * Math.sin(tilt) + 230;
    scrollWord("CRISPS", lx, ly - 60, 1, GOLD, 60);
    for (let i = 0; i < 5; i++) { g.beginPath(); g.roundRect(rx - 110 + (i % 2) * 20, ry - 30 - i * 34, 220, 30, 6); g.fillStyle = "#7ac06a"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); }
    coinsRain(T, T_("millions"), 14);
    screen(); tag("£ MILLIONS", 540, 1640, GREENOK, pop(T, T_("millions")), 130);
  }],
  [SEG(12), (t, d, T) => { // ending: vote board CHIP | CRISP | NEITHER lights up word by word; VOTE ↓
    P.boxingRing(g, T, { col: "#2a5bd7" }); push(t, d, 540, 1000, 1.0, 1.1, T);
    const hi = T < T_("crisp") ? 0 : T < T_("neither") ? 1 : T < T_("vote") ? 2 : -2;
    P.voteBoard(g, 540, 620, 1.05, T, { labels: ["CHIP", "CRISP", "NEITHER"], hi, cols: [ORANGE70, GOLD, CYAN] });
    P.crisp(g, 540, 1220 + 18 * Math.sin(T * 6), 1.1, T, { rot: 0.1 * Math.sin(T * 3), eyes: T < T_("vote") ? "open" : "happy", mouth: T < T_("vote") ? "o" : "grin", legs: true, cheer: T > T_("vote") });
    if (T < T_("vote")) qmark(800, 1000, 0.6, T, "#fff");
    screen(); tag("VOTE ↓", 540, 1800, GLOVE, back((T - T_("vote")) / 0.3), 120);
  }],
];
const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (glove-red accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(pringles|court|not|potato|britain|crisps|taxed|most|wasnt|maker|fortytwo|percent|flour|fat|shape|nature|round|one|two|three|tribunal|high|judge|2009|appeal|judges|ancient|essence|verdict|yes|pay|tax|twist|1975|american|rivals|real|chips|renamed|fought|word|label|millions|chip|crisp|neither|vote)$/i;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/\.\.\.$/, "").replace(/[.,:!]$/g, "");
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
  const fl = [0.27, T_("yes"), T_("crisps", 2)].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,8,20,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
