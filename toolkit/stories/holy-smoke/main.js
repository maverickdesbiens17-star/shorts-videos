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
function coins(T, t0, n = 14) { screen(); for (let i = 0; i < n; i++) { const f = (T - t0) * (0.5 + rnd(i, 1) * 0.4) + rnd(i, 2) * 0.3; if (f < 0) continue; const y = -80 + (f % 1.2) * 1900, x = 80 + rnd(i, 3) * 920; g.save(); g.translate(x, y); g.scale(Math.cos(T * 6 + i), 1); g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#b8862a"; g.font = "900 44px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", 0, 2); g.restore(); } }
function counter(y = 1500, col = "#6a3e22") { g.beginPath(); g.rect(-20, y, W + 40, 500); g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = P.shadeHex(col, 1.2); g.fillRect(-20, y, W + 40, 34); g.strokeRect(-20, y, W + 40, 34); }
function shelves(T, o = {}) { screen(); g.fillStyle = o.wall ?? "#e8d4a8"; g.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) { const y = 360 + r * 300; g.fillStyle = "#7a4a2a"; g.fillRect(40, y, W - 80, 24); g.lineWidth = 5; g.strokeStyle = P.INK; g.strokeRect(40, y, W - 80, 24);
  for (let i = 0; i < 6; i++) { const x = 120 + i * 170; if (o.packs) P.cigPack(g, x, y - 80, 0.5, { col: [CRIM, "#2a5a9a", "#3a8a4a"][(i + r) % 3] }); else { g.beginPath(); g.roundRect(x - 50, y - 170, 100, 170, 12); g.fillStyle = ["#b8823a", "#8a5a2a", "#a86a3a"][(i + r) % 3]; g.fill(); g.stroke(); g.fillStyle = CREAM; g.fillRect(x - 36, y - 120, 72, 50); g.strokeRect(x - 36, y - 120, 72, 50); } } } }
function scratch(T, t0) { const f = T - t0; if (f < 0 || f > 0.35) return; screen(); g.save(); g.globalAlpha = 0.5 * (1 - f / 0.35); g.fillStyle = "#fff"; for (let i = 0; i < 12; i++) g.fillRect(0, rnd(i, Math.floor(T * 30)) * H, W, 8); g.restore(); }

const SHOTS = [
  [0, (t, d, T) => { // FRAME 1: a man mid-sneeze in a cathedral pew, brown snuff cloud; the Pope looms on the right, pointing; "EXCOMMUNICATED?!"
    cath(T); push(t, d, 540, 1050, 1.06, 1.13, T);
    ch(400, 1830, 1.25, SNIFF, { expr: "pained", look: -0.6, pose: "cheek" }, 1, T, 3);
    P.snuffCloud(g, 470, 1000, 0.45, T, 0.6 + 0.3 * Math.sin(T * 2));
    pews([1560]);
    ch(860, 1700, 1.3, POPE, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.15, look: -0.9 }, -1, T, 5); angry(960, 560, 1.3, T); P.sneeze(g, 500, 1060, 0.75, 0.75 + 0.15 * Math.sin(T * 5), 1, "ACHOO!");
    screen(); tag("EXCOMMUNICATED", 540, 190, "#fff", 1, 96); tag("FOR SNUFF?!", 540, 335, SAFF, 1 + 0.05 * Math.sin(T * 7), 130);
  }],
  [T_("excommunication", 0), (t, d, T) => { // "excommunication" — close-up of the Pope roaring, red EXCOMMUNICATED stamp
    cath(T, { dim: 0.2 }); push(t, d, 540, 900, 1.02, 1.1, T);
    face(540, 640, 2.1, POPE, { expr: talk(T, "shout", "shout2"), pose: "point", pointUp: 0.5, look: 0 }, 1, T, 5); angry(780, 420, 1.5, T);
    screen(); stamp("EXCOMMUNICATED!", 540, 1640, (T - T_("excommunication", 0) - 0.2) / 0.22, REDX, -0.08, 92);
  }],
  [T_("pinch", 0), (t, d, T) => { // "a pinch of tobacco." — giant fingers lift a pinch of brown snuff out of a gilt snuff box
    screen(); g.fillStyle = "#2a1e30"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.1, T);
    g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(540, 900, 520, 0, Math.PI * 2); g.fillStyle = "#ffd890"; g.fill(); g.restore();
    P.snuffBox(g, 540, 1180, 2.0, { open: 1 }); pinchHand(540, 820 - 60 * clamp((T - T_("pinch", 0)) / 0.6, 0, 1), 1.3, T);
    screen(); tag("A PINCH OF", 540, 230, "#fff", pop(T, T_("pinch", 0)), 120); tag("TOBACCO", 540, 380, SAFF, pop(T, T_("tobacco", 0)), 140);
  }],
  [SEG(1), (t, d, T) => { // "People were sniffing snuff" — a row of churchgoers in pews, each sniffing a pinch (little brown puffs)
    cath(T); push(t, d, 540, 1100, 1.0, 1.07, T);
    [[200, SNIFF], [450, LADY], [700, CANON], [930, SNIFF]].forEach(([x, o], i) => { ch(x, 1760, 0.95, o, { expr: ((T * 2 + i) % 2) < 1 ? "whistle" : "gulp", look: 0.2, pose: "cheek" }, i % 2 ? -1 : 1, T, 10 + i); P.snuffCloud(g, x + 50, 1040, 0.4, T + i, 0.5 + 0.4 * Math.abs(Math.sin(T * 3 + i))); });
    pews([1500]);
    screen(); tag("SNIFFING SNUFF", 540, 230, "#fff", pop(T, T_("sniffing")), 110);
  }],
  [T_("snuff"), (t, d, T) => { // "snuff" — close-up: a lady sniffs a pinch off her knuckle, a brown puff at her nose
    cath(T, { dim: 0.15 }); push(t, d, 540, 900, 1.0, 1.1, T);
    face(540, 640, 2.1, LADY, { expr: "whistle", look: 0.3, pose: "cheek" }, 1, T, 11); P.snuffCloud(g, 700, 720, 0.8, T, 0.5 + 0.4 * Math.abs(Math.sin(T * 4)));
    P.snuffBox(g, 820, 1050, 0.8, { open: 1 });
    screen(); tag("SNUFF!", 540, 230, SAFF, pop(T, T_("snuff")), 140);
  }],
  [T_("during"), (t, d, T) => { // "during Mass," — the priest at the gold altar raises the host while a snuff cloud drifts across
    cath(T); push(t, d, 540, 1000, 1.05, 1.12, T);
    ch(540, 1420, 1.0, CANON, { expr: "stern", pose: "cheer", look: 0 }, 1, T, 7);
    g.beginPath(); g.arc(540, 640, 30, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke();
    P.snuffCloud(g, 300 + (t * 120), 1100, 1.0, T, 0.8); pews([1460, 1640]);
    screen(); tag("DURING MASS!", 540, 230, SAFF, pop(T, T_("mass")), 120);
  }],
  [T_("sneezing"), (t, d, T) => { // "sneezing through the prayers." — the whole pew row sneezes in a chain, camera shakes
    cath(T); push(t, d, 540, 1100, 1.04, 1.1, T); const k0 = T_("sneezing");
    [[200, SNIFF], [450, LADY], [700, CANON], [930, SNIFF]].forEach(([x, o], i) => { const k = clamp((T - k0 - i * 0.22) / 0.3, 0, 1); ch(x, 1760, 0.95, o, { expr: k > 0 && k < 1 ? "pained" : k >= 1 ? "dazed" : "nervous", look: 0.2 }, i % 2 ? -1 : 1, T, 10 + i);
      if (k > 0) { P.sneeze(g, x + (i % 2 ? -40 : 40), 1000, 0.55, Math.min(1, k * 1.4), i % 2 ? -1 : 1, i === 3 ? "ACHOO!" : ""); if (k < 0.3) shakeAmt = 10; } });
    pews([1500]);
    screen(); tag("SNEEZING", 540, 230, "#fff", pop(T, T_("sneezing")), 130); tag("THROUGH PRAYERS", 540, 370, SAFF, pop(T, T_("prayers")), 96);
  }],
  [T_("prayers"), (t, d, T) => { // "the prayers." — close-up: the priest, powdered in snuff mid-prayer, glares; dust drifts over him
    cath(T, { dim: 0.1 }); push(t, d, 540, 900, 1.02, 1.1, T);
    face(540, 640, 2.0, CANON, { expr: "stern", look: 0, pose: "cheer" }, 1, T, 7); angry(760, 420, 1.3, T);
    P.snuffCloud(g, 250, 420, 0.9, T, 0.9); P.snuffCloud(g, 830, 700, 0.7, T + 1, 0.8); sweat(330, 600, 1.2, T);
    screen(); tag("THE PRAYERS!", 540, 230, "#fff", pop(T, T_("prayers")), 120);
  }],
  [SEG(2), (t, d, T) => { // "But wait till you see who sold it next." — mystery silhouette behind a shop counter, question mark, coins
    screen(); g.fillStyle = "#1a1626"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    g.save(); g.globalAlpha = 0.4; g.beginPath(); g.arc(540, 820, 460, 0, Math.PI * 2); g.fillStyle = "#ffd890"; g.fill(); g.restore();
    ch(540, 1650, 1.25, SHADOW, { expr: "neutral", look: 0, pose: "give", held: (gg, x, y, u) => P.tobaccoLeaf(gg, x, y - 10 * u, 0.25 * u / 3, 0.4) }, 1, T, 8); qmark(540, 420, 1.2, T, SAFF);
    counter(1420, "#5a321c"); if (T > T_("sold")) coins(T, T_("sold"), 8);
    screen(); tag("WHO SOLD IT?", 540, 1700, "#fff", pop(T, T_("sold")), 120);
  }],
  [T_("sold", 0), (t, d, T) => { // "who sold it next." — a cash box spilling gold coins next to a mystery price tag
    screen(); g.fillStyle = "#1a1626"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.1, T);
    g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(540, 1000, 520, 0, Math.PI * 2); g.fillStyle = "#ffd890"; g.fill(); g.restore();
    g.beginPath(); g.rect(300, 900, 480, 300); g.fillStyle = "#6a3e22"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.rect(300, 860, 480, 60); g.fillStyle = "#8a5634"; g.fill(); g.stroke();
    coins(T, T_("sold", 0), 10); P.tobaccoLeaf(g, 820, 760, 0.9, 0.5);
    screen(); tag("SOLD BY…", 540, 230, "#fff", pop(T, T_("sold", 0)), 120); qmark(540, 450, 1.0, T, SAFF);
  }],
  [SEG(3), (t, d, T) => { // "Seville complained," — the Giralda tower over Seville, bells swinging; angry canons with a letter
    skyS("seville"); push(t, d, 540, 1000, 1.0, 1.07, T); sun(880, 260, 80, "#fff4c8");
    P.giralda(g, 760, 1500, 0.95, T, { ring: 1 }); P.whiteTown ? P.whiteTown(g, 0, 1500, W, T) : 0;
    P.ground(g, -300, 1400, 1500, "#e0b880");
    ch(330, 1880, 1.15, CANON, { expr: talk(T, "shout", "stern"), pose: "point", pointUp: 0.7, held: (gg, x, y, u) => { gg.save(); gg.translate(x, y); gg.rotate(-0.2); gg.fillStyle = "#f4e6c0"; gg.fillRect(-14 * u, -40 * u, 28 * u, 40 * u); gg.lineWidth = 2 * u; gg.strokeStyle = P.INK; gg.strokeRect(-14 * u, -40 * u, 28 * u, 40 * u); gg.restore(); }, look: 0.4 }, 1, T, 7);
    angry(430, 1000, 1.1, T);
    screen(); stamp("SEVILLE, SPAIN", 540, 230, (T - SEG(3)) / 0.22, CRIM, -0.06, 90); tag("COMPLAINED!", 540, 400, SAFF, pop(T, T_("complained")), 110);
  }],
  [T_("urban"), (t, d, T) => { // "Pope Urban the Eighth" — the Pope on a gold throne under a crimson canopy, name banner
    screen(); g.fillStyle = "#5a1a2a"; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#6a2232" : "#5a1a2a"; g.fillRect(i * 130, 0, 120, H); } g.fillStyle = "#8a6a4a"; g.fillRect(0, 1500, W, 500);
    push(t, d, 540, 1000, 1.0, 1.08, T); sparkle(540, 520, 320, T, GOLD);
    g.beginPath(); g.roundRect(330, 560, 420, 900, [210, 210, 10, 10]); g.fillStyle = GOLD; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(380, 620, 320, 800, [160, 160, 6, 6]); g.fillStyle = CRIM; g.fill(); g.stroke();
    ch(540, 1600, 1.25, POPE, { expr: "stern", look: 0 }, 1, T, 5);
    screen(); tag("POPE URBAN VIII", 540, 230, "#fff", pop(T, T_("urban")), 104);
  }],
  [T_("struck"), (t, d, T) => { // "struck." — the papal bull slams down: NO TOBACCO IN CHURCH, lead seal swinging; screen shake
    screen(); g.fillStyle = "#3a2a52"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T);
    bull(540, 820, 1.05, (T - T_("struck")) / 0.25, ["NO TOBACCO", "IN CHURCH!", "— URBAN VIII"], T);
    if (Math.abs(T - T_("struck") - 0.25) < 0.08) shakeAmt = 16;
  }],
  [SEG(4), (t, d, T) => { // "Tobacco in church?" — a snuff box and tobacco leaf sit on the altar step under a giant "?"
    cath(T); push(t, d, 540, 1100, 1.02, 1.1, T);
    P.tobaccoLeaf(g, 380, 1180, 1.1, -0.5); P.snuffBox(g, 640, 1250, 1.3, { open: 0.6 }); qmark(540, 700, 1.1, T, SAFF);
    meter(800, 1680, 0.9, -0.9, pop(T, SEG(4) + 0.2), T);
    screen(); tag("TOBACCO IN CHURCH?", 540, 230, "#fff", pop(T, T_("tobacco", 1)), 80);
  }],
  [T_("youre"), (t, d, T) => { // "You're out of the Church." — the sniffer is booted out; the huge church doors slam shut; EXCOMMUNICATED
    skyS("seville"); P.ground(g, -300, 1400, 1450, "#c8a070"); push(t, d, 540, 1000, 1.0, 1.06, T);
    g.beginPath(); g.rect(140, 300, 800, 1160); g.fillStyle = "#c89a70"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); for (let r = 0; r < 12; r++) { g.beginPath(); g.moveTo(140, 300 + r * 97); g.lineTo(940, 300 + r * 97); g.lineWidth = 3; g.strokeStyle = "rgba(36,23,38,0.25)"; g.stroke(); }
    g.beginPath(); g.moveTo(320, 300); g.quadraticCurveTo(540, 60, 760, 300); g.lineTo(760, 360); g.lineTo(320, 360); g.closePath(); g.fillStyle = "#c89a70"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    g.save(); g.beginPath(); g.moveTo(340, 1460); g.lineTo(340, 620); g.quadraticCurveTo(540, 380, 740, 620); g.lineTo(740, 1460); g.closePath(); g.fillStyle = "#ffd88a"; g.fill(); g.clip();
    const kd = clamp((T - T_("out")) / 0.35, 0, 1); g.translate(340, 380); g.scale(400 / W, 1080 / H); P.churchDoors(g, W, H, Math.max(0.02, kd)); g.restore();
    const k = clamp((T - T_("youre")) / 0.5, 0, 1);
    ch(lerp(540, 300, easeOut(k)), 1850 - 120 * Math.sin(k * Math.PI), 1.2, SNIFF, { expr: "shock", pose: "cheer", look: 0.4 }, 1, T, 3); speedLines(T, 6, "rgba(255,255,255,0.6)", 1);
    if (Math.abs(T - T_("out") - 0.35) < 0.07) shakeAmt = 18;
    screen(); stamp("EXCOMMUNICATED", 540, 300, (T - T_("church", 1)) / 0.22, REDX, -0.08, 92); meter(800, 1680, 0.9, -1, 1, T);
  }],
  [SEG(5), (t, d, T) => { // "The next pope banned it" — the next Pope (grey beard) points at a no-tobacco sign
    screen(); g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, W, H); g.fillStyle = "#c8b898"; g.fillRect(0, 1400, W, 600); push(t, d, 540, 1000, 1.0, 1.08, T);
    ch(330, 1820, 1.25, POPE2, { expr: talk(T, "talk", "stern"), pose: "point", pointUp: 0.4, look: 0.7 }, 1, T, 6);
    noSign(780, 800, 170, pop(T, T_("banned", 0))); P.snuffBox(g, 780, 810, 0.6, {});
    screen(); tag("THE NEXT POPE", 540, 230, "#fff", pop(T, T_("next", 1)), 110); meter(820, 1690, 0.8, -1, 1, T);
  }],
  [T_("saint"), (t, d, T) => { // "inside Saint Peter's too." — St Peter's basilica with a big no-tobacco sign on the facade; ROME stamp
    skyS("rome"); push(t, d, 540, 1000, 1.0, 1.07, T); sun(200, 300, 80, "#fff2c8");
    P.stPeters(g, 540, 1480, 0.95, T); P.ground(g, -300, 1400, 1480, "#d8c8a8");
    noSign(540, 1120, 120, pop(T, T_("peters")));
    screen(); tag("SAINT PETER'S", 540, 1650, SAFF, pop(T, T_("saint")), 110); stamp("ROME, 1650", 540, 220, (T - T_("saint")) / 0.22, CRIM, -0.08, 96);
  }],
  [SEG(6), (t, d, T) => { // "Then the Pope's own government" — record scratch U-TURN: the meter needle swings from SIN to SALE
    screen(); g.fillStyle = "#24304a"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.06, T); scratch(T, SEG(6));
    const k = clamp((T - SEG(6) - 0.3) / 0.9, 0, 1); meter(540, 900, 1.9, lerp(-1, 1, back(k) > 1 ? 1 : back(k)), 1, T);
    screen(); tag("U-TURN!", 540, 260, SAFF, pop(T, SEG(6) + 0.2), 150); tag("THE POPE'S OWN", 540, 1600, "#fff", pop(T, T_("popes")), 100); tag("GOVERNMENT", 540, 1730, SAFF, pop(T, T_("government")), 110);
  }],
  [T_("took"), (t, d, T) => { // "took over tobacco sales." — a papal clerk in a tricorne sells tobacco across a counter under the crossed keys; coins rain
    shelves(T); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.papalKeys(g, 540, 200, 0.6);
    ch(540, 1660, 1.2, CLERK, { expr: "grin", pose: "give", held: (gg, x, y, u) => P.tobaccoLeaf(gg, x, y - 12 * u, 0.12 * u, 0.6) }, 1, T, 9);
    counter(1450); coins(T, T_("sales"), 10);
    screen(); stamp("STATE MONOPOLY", 540, 1660, (T - T_("tobacco", 2)) / 0.22, GREEN, -0.06, 80); tag("TOBACCO SALES", 540, 420, SAFF, pop(T, T_("sales")), 110);
  }],
  [SEG(7), (t, d, T) => { // "In 1725," — giant 1725 stamp over the Vatican; another pope (glasses) with the old bull
    skyS("rome"); push(t, d, 540, 1000, 1.0, 1.14, T); P.cloud(g, 150 + T * 40, 700, 1.2); P.cloud(g, 900 - T * 30, 900, 0.9); P.stPeters(g, 540, 1600, 0.7, T); P.ground(g, -300, 1400, 1600, "#d8c8a8"); sparkle(540, 330, 250, T, GOLD);
    bigNum("1725", SAFF, "", pop(T, T_("1725")), 330);
    ch(540, 1900, 1.2, POPE3, { expr: "smile", pose: "give", held: (gg, x, y, u) => { gg.fillStyle = "#f4e6c0"; gg.fillRect(x - 20 * u, y - 28 * u, 40 * u, 50 * u); gg.lineWidth = 2 * u; gg.strokeStyle = P.INK; gg.strokeRect(x - 20 * u, y - 28 * u, 40 * u, 50 * u); }, look: 0.3 }, 1, T, 11);
    screen(); tag("ANOTHER POPE", 540, 520, "#fff", pop(T, T_("another")), 100); meter(860, 1690, 0.75, 0.6, 1, T);
  }],
  [T_("dropped"), (t, d, T) => { // "dropped the excommunication." — the old bull is torn in two, the halves fall; EXCOMMUNICATION crossed out
    screen(); g.fillStyle = "#3a2a52"; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const k = clamp((T - T_("dropped") - 0.1) / 0.8, 0, 1);
    for (const sd of [-1, 1]) { g.save(); g.beginPath(); g.rect(sd < 0 ? -2000 : 540, -2000, 2000 + (sd < 0 ? 540 : 0) + (sd > 0 ? 2000 : 0), 5000); g.clip(); g.translate(sd * 160 * k, 500 * k * k); g.rotate(sd * 0.3 * k); bull(540, 820, 1.0, 1, ["NO TOBACCO", "IN CHURCH!", "— URBAN VIII"], T); g.restore(); }
    screen(); tag("EXCOMMUNICATION", 540, 1640, "#fff", pop(T, T_("excommunication", 1)), 90); bigX(540, 1640, 160, (T - T_("excommunication", 1) - 0.3) / 0.4);
    if (Math.abs(T - T_("dropped") - 0.12) < 0.06) shakeAmt = 10;
  }],
  [T_("excommunication", 1) + 0.5, (t, d, T) => { // "...excommunication." — the church doors swing back OPEN; the sniffer strolls back in, snuff box raised
    skyS("seville"); P.ground(g, -300, 1400, 1450, "#c8a070"); push(t, d, 540, 1000, 1.0, 1.07, T);
    g.beginPath(); g.rect(140, 300, 800, 1160); g.fillStyle = "#c89a70"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.moveTo(340, 1460); g.lineTo(340, 620); g.quadraticCurveTo(540, 380, 740, 620); g.lineTo(740, 1460); g.closePath(); g.fillStyle = "#ffd88a"; g.fill();
    g.save(); g.clip(); g.translate(340, 380); g.scale(400 / W, 1080 / H); P.churchDoors(g, W, H, 1 - clamp(t / 0.6, 0, 1)); g.restore();
    ch(540, 1840, 1.2, SNIFF, { expr: "grin", pose: "cheer", held: (gg, x, y, u) => P.snuffBox(gg, x, y, 0.12 * u, { open: 0.5 }), look: 0 }, 1, T, 3); sparkle(540, 900, 260, T, GOLD);
    screen(); tag("WELCOME BACK!", 540, 230, SAFF, pop(T, T_("excommunication", 1) + 0.5), 110); meter(800, 1690, 0.9, 0.3, 1, T);
  }],
  [SEG(8), (t, d, T) => { // "Soon, Rome had a papal tobacco factory." — ochre Roman factory, smoking chimney, workers carry leaf bales
    skyS("rome"); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.papalFactory(g, 500, 1180, 0.95, T, { sign: "PAPAL TOBACCO" }); P.ground(g, -300, 1400, 1180, "#c8a878");
    for (let i = 0; i < 3; i++) { const x = ((T * 120 + i * 380) % 1400) - 200; ch(x, 1880, 0.75, WORKER, { expr: "grin", pose: "cheer", mode: "march", held: (gg, xx, yy, u) => P.tobaccoLeaf(gg, xx, yy, 0.14 * u, 0.3) }, 1, T, 20 + i); }
    screen(); tag("PAPAL", 540, 210, "#fff", pop(T, T_("papal")), 120); tag("TOBACCO FACTORY", 540, 350, SAFF, pop(T, T_("factory")), 100); meter(880, 1690, 0.7, 1, 1, T);
  }],
  [T_("factory"), (t, d, T) => { // "factory." — inside: workers grind leaves into snuff in big barrels marked with the papal keys
    screen(); g.fillStyle = "#c89a6a"; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.beginPath(); g.roundRect(40 + i * 180, 180, 120, 360, [60, 60, 0, 0]); g.fillStyle = "#ffe0a0"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); } g.fillStyle = "#7a5a3a"; g.fillRect(0, 1450, W, 500);
    push(t, d, 540, 1000, 1.0, 1.08, T);
    for (let i = 0; i < 3; i++) { const x = 220 + i * 320; P.barrel(g, x, 1420, 0.9, 0, T); P.papalKeys(g, x, 1300, 0.28); }
    ch(380, 1880, 1.05, WORKER, { expr: "grin", pose: "give", held: (gg, x, y, u) => P.tobaccoLeaf(gg, x, y, 0.16 * u, 0.5) }, 1, T, 20); ch(760, 1880, 1.05, WORKER, { expr: "smile_closed", pose: "cheer", look: -0.4 }, -1, T, 21);
    P.snuffCloud(g, 540, 1100, 1.0, T, 0.7);
    screen(); tag("PAPAL SNUFF", 540, 230, SAFF, pop(T, T_("factory")), 120); stamp("1700s", 860, 400, (T - T_("factory") - 0.15) / 0.22, CRIM, -0.1, 90);
  }],
  [SEG(9), (t, d, T) => { // "And the Vatican only stopped selling cigarettes" — modern Vatican shop counter stacked with cigarette packs, cashier
    shelves(T, { packs: true, wall: "#f2ead8" }); push(t, d, 540, 1000, 1.0, 1.07, T);
    P.papalKeys(g, 900, 1180, 0.4);
    ch(400, 1640, 1.2, SHOP, { expr: "smile", pose: "give", held: (gg, x, y, u) => P.cigPack(gg, x, y - 10 * u, 0.16 * u, {}) }, 1, T, 12);
    counter(1450, "#4a4a58");
    screen(); tag("THE VATICAN", 540, 1690, SAFF, pop(T, T_("vatican")), 110); tag("SOLD CIGARETTES", 540, 1820, "#fff", pop(T, T_("selling")), 84);
  }],
  [T_("stopped"), (t, d, T) => { // "stopped selling cigarettes" — the cashier slaps a NO sign on the shelf of packs, a shutter rolls down
    shelves(T, { packs: true, wall: "#f2ead8" }); push(t, d, 540, 1000, 1.04, 1.1, T);
    const k = clamp((T - T_("stopped")) / 1.2, 0, 1); g.fillStyle = "#8a8a94"; g.fillRect(0, 0, W, 1450 * k); for (let i = 0; i < 1450 * k; i += 48) { g.fillStyle = "#6a6a74"; g.fillRect(0, i, W, 8); } g.lineWidth = 8; g.strokeStyle = P.INK; g.strokeRect(-10, -10, W + 20, 1450 * k + 10);
    noSign(540, 760, 220, pop(T, T_("cigarettes"))); P.cigPack(g, 540, 780, 0.9, {});
    counter(1450, "#4a4a58"); ch(540, 1900, 1.1, SHOP, { expr: "deadpan", look: 0 }, 1, T, 12);
    screen(); tag("STOPPED!", 540, 230, SAFF, pop(T, T_("stopped")), 130);
  }],
  [T_("2018"), (t, d, T) => { // "in 2018." — giant 2018, the pack gets a red X; shop shutter comes down
    screen(); g.fillStyle = "#24304a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.08, T);
    P.cigPack(g, 540, 1050, 2.0, { open: true }); bigX(540, 1050, 300, (T - T_("2018") - 0.35) / 0.4);
    bigNum("2018!", SAFF, "UNTIL", pop(T, T_("2018")), 330);
  }],
  [SEG(10), (t, d, T) => { // "Banned in the pews, sold in the shop." — split screen: pews with a NO sign | tobacco counter with a $ check
    screen(); push(t, d, 540, 960, 1.0, 1.04, T);
    g.save(); g.beginPath(); g.rect(0, 0, 540, H); g.clip(); P.cathedral(g, W, H, T, {}); pews([1300, 1500]); noSign(270, 900, 150, pop(T, T_("banned", 1))); P.snuffBox(g, 270, 910, 0.55, {}); g.restore();
    g.save(); g.beginPath(); g.rect(540, 0, 540, H); g.clip(); g.translate(270, 0); shelves(T); counter(1350); coins(T, T_("sold", 1), 6); g.restore();
    screen(); g.fillStyle = P.INK; g.fillRect(532, 0, 16, H);
    tag("BANNED", 270, 300, REDX, pop(T, T_("banned", 1)), 96); tag("SOLD", 810, 300, GREEN, pop(T, T_("sold", 1)), 110); check(810, 900, 110, (T - T_("shop") ) / 0.3);
  }],
  [SEG(11), (t, d, T) => { // ENDING (loops to frame 1): the sniffer in the pew hesitates with a pinch at his nose; the Pope glares from the right
    cath(T); push(t, d, 540, 1050, 1.0, 1.07, T);
    ch(330, 1830, 1.25, SNIFF, { expr: "nervous", look: 0.7, pose: "cheek" }, 1, T, 3); sweat(470, 860, 1.1, T);
    pews([1560]);
    ch(870, 1700, 1.3, POPE, { expr: "stern", pose: "point", pointUp: 0.15, look: -0.9 }, -1, T, 5);
    screen(); tag("WOULD YOU", 540, 200, "#fff", pop(T, T_("would")), 120); tag("RISK IT?", 540, 345, SAFF, pop(T, T_("risk")), 140);
    tag("COMMENT ↓", 540, 1640 + 14 * Math.sin(T * 7), GOLD, back((T - T_("pinch", 1)) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 96);
  }],
];

const SH = SHOTS.map((s) => s[0]);

// ---------------- captions (saffron accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(pope|excommunication|pinch|tobacco|snuff|mass|sneezing|sold|seville|urban|eighth|struck|church|banned|saint|peters|government|sales|1725|dropped|papal|factory|vatican|cigarettes|2018|pews|shop|risk)$/i;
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
  const fl = [T_("struck") + 0.25, T_("out") + 0.35, T_("dropped") + 0.1].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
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
