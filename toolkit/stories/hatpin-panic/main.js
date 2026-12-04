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


// « Why Were Men Terrified of Women's Hatpins? » — the 1900s "hatpin peril". Around 1900 big picture hats were held on by steel hatpins
// up to ~12-14 in long; "mashers" groped women on crowded streets and streetcars. 1903, New York: Kansas tourist Leoti Blaker, pressed
// by a man on a Fifth Avenue stage, stabbed his arm with her foot-long hatpin ("If New York women will tolerate mashing, Kansas girls
// will not." — New York World). Women followed her lead; the press and city councils turned on the PINS. March 1910: Chicago made it
// a misdemeanor to wear a hatpin whose exposed point protruded more than half an inch beyond the hat crown, $50 fine; women in the
// galleries cried "Shame! Shame!" (NYT, 22 March 1910). Bylaws followed in other cities and as far as Australia (Sydney, 1912).
// Sources: Smithsonian Magazine "The Hatpin Peril", Australian Women's History Network "Hatpin panic" (2017), Fashion History Museum
// (NYT 1910 excerpt), Mental Floss.
// Structure: COLD OPEN ON THE 1910 VOTE → POCKET-WATCH REWIND to 1903 → story → watch winds forward back to the chamber (callback).
// Palette: Edwardian / Art Nouveau — dusty rose, sage, plum, cream, gilt, gaslight amber, steel. Caption accent: lavender.
const ROSE = "#e8a0ae", SAGE = "#8aac8a", PLUM = "#5a2a4a", CREAM = "#f6ecd8", GILT = "#d8a840", STEEL = "#c8d0dc", LAV = "#b98cff", GAS = "#ffd88a", REDX = "#e0303a", TEAL = "#3a6a8a";
const TERRA = ROSE, SUNY = GILT, COBALT = TEAL, OLIVE = SAGE, CYAN = LAV, WEBY = GAS;
const ACC = LAV;

// ---------------- cast ----------------
const LEOTI = { jacket: "#2f5f7f", dress: "#2f5f7f", pants: "#2f5f7f", boots: "#2a1a14", hat: "picture", cap: "#2a2438", flowers: "#e8708a", plume: "#f6ecd8", pin: 1, pinHead: LAV, hair: "#6a3a1a", skin: "#f2cfb0", tie: "#f6ecd8", shirt: "#fffaf0" };
const W1 = { jacket: "#c86a8a", dress: "#c86a8a", pants: "#c86a8a", boots: "#2a1a14", hat: "picture", cap: "#f6ecd8", flowers: "#c8323a", plume: PLUM, pin: 1, pinHead: "#e8c040", hair: "#2a1a10", skin: "#c89a70" };
const W2 = { jacket: "#6a8a5a", dress: "#6a8a5a", pants: "#6a8a5a", boots: "#2a1a14", hat: "picture", cap: PLUM, flowers: "#ffd84a", plume: "#f6ecd8", pin: 1, pinHead: "#f4f0ff", hair: "#d8a040", skin: "#f2d2b8" };
const W3 = { jacket: "#8a5aa8", dress: "#8a5aa8", pants: "#8a5aa8", boots: "#2a1a14", hat: "picture", cap: TEAL, flowers: "#f6ecd8", plume: "#e8a0ae", pin: 1, pinHead: "#e0303a", hair: "#1a1a1a", skin: "#8a5a3a" };
const W4 = { jacket: "#d8a840", dress: "#d8a840", pants: "#d8a840", boots: "#2a1a14", hat: "picture", cap: "#8a3a3a", flowers: "#f6ecd8", plume: "#2a2438", pin: 1, pinHead: LAV, hair: "#a84a2a", skin: "#f0cba8" };
const MASHER = { jacket: "#a8783a", pants: "#5a4a3a", boots: "#2a1a10", hat: "boater", cap: "#ecd28a", band: "#c8323a", moustache: "#2a1a10", skin: "#e8b890", tie: "#c8323a", shirt: "#fff" };
const OLDM = { jacket: "#4a4a5a", pants: "#3a3a44", boots: "#1a1a1a", hat: "bowler", cap: "#2a2630", moustache: "#e0e0e0", hair: "#d8d8d8", sideburns: "#d8d8d8", skin: "#f0c8a8", tie: "#6a2a3a", shirt: "#fff" };
const CM1 = { jacket: "#2a2a34", pants: "#2a2a34", boots: "#111", hat: "bowler", cap: "#1f1c22", moustache: "#5a3a20", skin: "#f0c8a8", tie: "#8a2a3a", shirt: "#fff", build: "stout" };
const CM2 = { jacket: "#3a3a4a", pants: "#3a3a4a", boots: "#111", hat: "bald", hair: "#a8a8a8", sideburns: "#a8a8a8", glasses: true, skin: "#e8b890", tie: "#2a4a6a", shirt: "#fff" };
const CM3 = { jacket: "#4a3a2a", pants: "#4a3a2a", boots: "#111", hat: "tophat", beard: "#3a2a1a", skin: "#c89a70", tie: "#1a1a1a", shirt: "#fff" };

// ---------------- scenery + devices ----------------
const pop = (T, w, d = 0.25) => back((T - w) / d);
function skyEd(dusk = 0) {
  screen(); const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, dusk ? "#3a2a5a" : "#a8c8d8"); gr.addColorStop(0.55, dusk ? "#c87a8a" : "#f2dcd0"); gr.addColorStop(1, dusk ? "#f6b87a" : "#f6ecd8"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
/** New York street c.1903: brownstones, gas lamps, cobbles. o: dusk, flat (flatiron), y ground */
function street(T, o = {}) {
  const { dusk = 0, y = 1300, flat = false } = o;
  skyEd(dusk); if (!dusk) { P.cloud(g, 200 + T * 10, 300, 0.8); P.cloud(g, 820 - T * 8, 480, 0.6); }
  if (flat) P.flatiron(g, 620, y - 300, 1.0, dusk);
  P.brownstones(g, y, T, 3, dusk);
  g.fillStyle = dusk ? "#5a4a5a" : "#9a8a80"; g.fillRect(0, y, W, H - y); g.strokeStyle = "rgba(36,23,38,0.25)"; g.lineWidth = 3;
  for (let r = 0; r < 12; r++) for (let k = 0; k < 10; k++) { g.beginPath(); g.ellipse(k * 120 + (r % 2) * 60, y + 40 + r * 60, 50, 22, 0, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = dusk ? "#7a6a7a" : "#c8b8a8"; g.fillRect(0, y, W, 30);
  P.gaslamp(g, 90, y + 30, 1.0, T, dusk ? 1 : 0); P.gaslamp(g, 990, y + 30, 1.0, T, dusk ? 1 : 0);
}
function chamber(T) { screen(); P.councilRoom(g, W, H, T, 560); }
/** a pocket watch whose hands spin (dir −1 = rewind) with year text */
function watch(T, k, from, to, dir = -1) {
  screen(); g.save(); g.translate(540, 900); const s = 1 + 0.05 * Math.sin(T * 4);
  g.scale(s, s); g.beginPath(); g.arc(0, -470, 60, 0, Math.PI * 2); g.lineWidth = 22; g.strokeStyle = GILT; g.stroke(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.arc(0, 0, 420, 0, Math.PI * 2); g.fillStyle = GILT; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  P.clockFace(g, 0, 0, 360, dir * k * 6);
  g.restore();
  const yr = k < 0.5 ? from : to; tag(yr, 540, 1500, k < 0.5 ? "#fff" : GAS, 1 + 0.08 * Math.sin(T * 10), 170);
  tag(dir < 0 ? "◀◀ REWIND" : "FAST-FORWARD ▶▶", 540, 280, LAV, 1, 90);
}
function ordinance(x, y, k, title, lines, s = 1) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s * Math.min(1, back(k)), s * Math.min(1, back(k))); g.rotate(-0.04);
  g.beginPath(); g.rect(-330, -420, 660, 840); g.fillStyle = "#f6efdc"; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.rect(-300, -390, 600, 780); g.lineWidth = 4; g.strokeStyle = GILT; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.font = "900 40px Georgia, serif"; g.fillText("CITY OF CHICAGO", 0, -330);
  g.font = "900 64px Georgia, serif"; g.fillStyle = "#8a1a2a"; g.fillText(title, 0, -240);
  g.font = "700 36px Georgia, serif"; g.fillStyle = P.INK; lines.forEach((l, i) => g.fillText(l, 0, -130 + i * 62));
  for (let i = 0; i < 4; i++) g.fillRect(-240, 170 + i * 40, 480 - (i % 2) * 90, 8);
  g.beginPath(); g.arc(200, 320, 54, 0, Math.PI * 2); g.fillStyle = "#c8323a"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.font = "900 26px Montserrat"; g.fillStyle = "#fff"; g.fillText("SEAL", 200, 322);
  g.restore();
}
function quoteCard(txt, k, x = 540, y = 470) {
  if (k <= 0) return; screen(); g.save(); g.translate(x, y); g.rotate(0.03); const s = Math.min(1, back(k * 1.5)); g.scale(s, s);
  g.beginPath(); g.roundRect(-470, -210, 940, 420, 26); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.font = "900 150px Georgia, serif"; g.fillStyle = LAV; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("“", -450, -120);
  const n = Math.floor(clamp(k, 0, 1) * txt.join(" ").length); let used = 0;
  g.font = "italic 700 54px Georgia, serif"; g.fillStyle = P.INK; g.textAlign = "center";
  txt.forEach((l, i) => { const vis = l.slice(0, Math.max(0, n - used)); used += l.length + 1; g.fillText(vis, 0, -110 + i * 76); });
  g.restore();
}
/** row of shouting women heads behind the gallery rail */
function galleryWomen(T, y, s, shout) { [W1, W2, LEOTI, W3, W4].forEach((c, i) => { const x = 120 + i * 210;
  face(x, y + (i % 2) * 30, s, c, { expr: shout ? talk(T + i * 0.13, "shout", "yell") : "stern", look: 0.2 * (2 - i) }, i < 2 ? 1 : -1, T, 60 + i); }); }
function coins(T, t0, n = 16) { screen(); for (let i = 0; i < n; i++) { const k = (T - t0) * 1.2 - rnd(i, 1) * 0.6; if (k < 0) continue; const y = -80 + k * 1400 % 2200, x = 100 + rnd(i, 2) * 880;
  g.save(); g.translate(x, y); g.scale(Math.cos(T * 6 + i), 1); g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fillStyle = GILT; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.fillText("$", 0, 2); g.restore(); } }
const pinHeld = (len, rot, glint = -1) => (gg, x, y, u) => P.hatpin(gg, x, y, len, rot, LAV, glint, u / 2.4);

// ---------------- shots ----------------
const SHOTS = [
  [0, (t, d, T) => { // FRAME 1 (cold open, Chicago 1910): three councilmen cower behind their desk from a GIANT glinting hatpin: MEN vs HATPINS
    chamber(T); push(t, d, 540, 1050, 1.06, 1.16, T);
    people(T, [230, 540, 850], 1760, 1.12, [CM1, CM2, CM3], ["shock", "nervous", "shock"]);
    g.fillStyle = "#5a3a24"; g.fillRect(-20, 1420, 1120, 520); g.lineWidth = 10; g.strokeStyle = P.INK; g.strokeRect(-20, 1420, 1120, 520); g.fillStyle = "#6a4a2a"; g.fillRect(-20, 1420, 1120, 40);
    sweat(330, 900, 1.1, T); sweat(910, 920, 1.1, T + 0.4);
    P.hatpin(g, 110 + 20 * Math.sin(T * 3), 1330, 980, -0.42, LAV, (T * 0.9) % 1.3, 2.1);
    screen(); tag("MEN", 540, 220, "#fff", 1, 150); tag("VS. HATPINS?!", 540, 380, LAV, 1 + 0.04 * Math.sin(T * 6), 120);
  }],
  [T_("scared"), (t, d, T) => { // "so scared" — close-up: a councilman's terrified face, the hatpin point creeps in
    chamber(T); push(t, d, 540, 900, 1.0, 1.08, T);
    face(520, 760, 2.2, CM1, { expr: "shock", look: 0.5 }, 1, T, 3); sweat(780, 600, 1.6, T); sweat(300, 640, 1.3, T + 0.5);
    P.hatpin(g, 1250 - 200 * easeOut(t / 0.6), 700, 520, Math.PI, LAV, (T * 1.2) % 1.2, 1.4);
    screen(); tag("SO SCARED…", 540, 230, "#fff", pop(T, T_("scared")), 120);
  }],
  [T_("passed"), (t, d, T) => { // "they passed laws." — gavel slams on a HATPIN ORDINANCE
    chamber(T); push(t, d, 540, 1000, 1.0, 1.06, T);
    ordinance(540, 930, (T - T_("passed")) / 0.3, "ORDINANCE", ["No hatpin shall", "stick out past", "the hat crown."]);
    P.gavel(g, 820, 1500, 1.2, clamp((T - T_("laws", 0)) / 0.2, 0, 1));
    if (T > T_("laws", 0) + 0.15 && T < T_("laws", 0) + 0.35) shakeAmt = 14;
    screen(); stamp("LAW", 540, 300, (T - T_("laws", 0) - 0.1) / 0.2, REDX, -0.12, 150);
  }],
  [SEG(1), (t, d, T) => { // REWIND: pocket watch spins backwards 1910 → 1903, then "Hats were huge" street of giant hats
    if (t < 0.55) { screen(); g.fillStyle = PLUM; g.fillRect(0, 0, W, H); watch(T, t / 0.55, "1910", "1900s", -1); speedLines(T, 10, "rgba(255,255,255,0.4)", -1); return; }
    street(T, {}); push(t - 0.55, d - 0.55, 540, 1150, 1.0, 1.08, T);
    [[200, W1], [540, W2], [880, W4]].forEach(([x, c], i) => ch(x, 1800, 1.05, c, { expr: "grin", look: 0, mode: "stroll", phase: T * 0.9 + i * 0.3 }, i === 2 ? -1 : 1, T, 10 + i));
    screen(); tag("HUGE HATS", 540, 260, GAS, pop(T, T_("huge")), 140);
  }],
  [T_("pinned"), (t, d, T) => { // "pinned on with steel spikes" — close-up: a long hatpin slides through the hat crown
    street(T, {}); push(t, d, 540, 900, 1.0, 1.06, T);
    const k = easeOut(clamp((T - T_("pinned")) / 0.6, 0, 1));
    face(540, 860, 2.2, { ...W2, pin: 0.15 + 0.85 * k }, { expr: "smile", look: -0.2 }, 1, T, 11);
    sparkle(860, 520, 80, T, "#ffffff");
    screen(); tag("STEEL SPIKES", 540, 230, STEEL, pop(T, T_("steel")), 120);
  }],
  [T_("foot"), (t, d, T) => { // "a foot long." — the hatpin laid on a ruler: 12 INCHES
    screen(); g.fillStyle = ROSE; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(540, 1000, 200 + i * 140, 0, Math.PI * 2); g.lineWidth = 30; g.strokeStyle = "rgba(255,255,255,0.12)"; g.stroke(); }
    P.ruler(g, 70, 1060, 940, 12, 12, 1.3);
    const k = easeOut(clamp((T - T_("foot")) / 0.4, 0, 1)); P.hatpin(g, 120, lerp(700, 930, k), 880, 0, LAV, (T - T_("long")) * 1.5, 1.4);
    bigNum("12 INCHES", GAS, "A FOOT LONG", pop(T, T_("long")), 470);
  }],
  [SEG(2), (t, d, T) => { // "Crowded streets" — packed sidewalk + streetcar
    street(T, { y: 1150 }); push(t, d, 540, 1150, 1.04, 1.1, T);
    P.bonde(g, lerp(1300, 260, clamp(t / d, 0, 1)), 1170, 1.1, "#8a2a3a");
    const list = [CM3, W1, OLDM, W3, MASHER, W4, CM2, W2];
    for (let i = 0; i < 8; i++) ch(-40 + i * 160 + 30 * Math.sin(T + i), 1860 + (i % 2) * 40, 0.78, list[i], { expr: i % 3 ? "neutral" : "grin", mode: "stroll", phase: T + i * 0.17, look: (i % 2 ? 1 : -1) * 0.5 }, i % 2 ? 1 : -1, T, 20 + i);
    screen(); tag("CROWDED STREETS", 540, 250, "#fff", pop(T, T_("crowded")), 92);
  }],
  [T_("mashers"), (t, d, T) => { // "mashers," — close-up of a slick masher twirling his moustache, MASHER stamp
    street(T, { y: 1150 }); push(t, d, 540, 900, 1.0, 1.08, T);
    face(540, 820, 2.3, MASHER, { expr: "smirk", look: 0.4 }, 1, T, 21);
    screen(); stamp("MASHERS", 540, 300, (T - T_("mashers")) / 0.2, REDX, -0.1, 130);
  }],
  [T_("groped"), (t, d, T) => { // "men who groped women." — a woman recoils as the masher leans in: HANDS OFF!
    street(T, { y: 1150 }); push(t, d, 540, 1000, 1.0, 1.06, T);
    ch(330, 1880, 1.3, MASHER, { expr: "smirk", look: 0.8, pose: "give" }, 1, T, 21);
    ch(800, 1880, 1.3, W1, { expr: "shock", look: -0.8 }, -1, T, 10); angry(900, 640, 1.4, T);
    screen(); tag("HANDS OFF!", 540, 250, REDX, pop(T, T_("groped")), 140);
  }],
  [SEG(3), (t, d, T) => { // "In 1903," — New York street with the new wedge skyscraper: NEW YORK 1903
    street(T, { flat: true, y: 1400 }); push(t, d, 540, 1000, 1.0, 1.07, T);
    screen(); stamp("1903", 540, 330, (T - T_("1903")) / 0.25, PLUM, -0.08, 170); tag("NEW YORK", 540, 1700, GAS, pop(T, T_("new", 0)), 130);
  }],
  [T_("stagecoach"), (t, d, T) => { // "a New York stagecoach" — the Fifth Avenue horse stage rolls along
    street(T, { y: 1350 }); push(t, d, 540, 1150, 1.0, 1.05, T);
    P.stage(g, lerp(300, 400, t / d), 1560, 0.85, T, "#2a5a3a", (gg, wx) => { gg.fillStyle = "#f6e6c0"; });
    screen(); tag("STAGECOACH", 540, 300, GAS, pop(T, T_("stagecoach")), 130);
  }],
  [T_("pressed"), (t, d, T) => { // "pressed against" — inside the stage: an old man squeezes against a young woman, she glares
    screen(); g.fillStyle = "#5a3a2a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.05, T);
    g.fillStyle = "#3a2418"; for (let i = 0; i < 8; i++) g.fillRect(i * 150, 0, 70, H);
    g.beginPath(); g.roundRect(60, 330, 960, 640, 40); g.fillStyle = "#a8c8d8"; g.fill(); g.lineWidth = 14; g.strokeStyle = P.INK; g.stroke(); brownstoneStrip(T, 330, 970);
    const k = easeOut(clamp((T - T_("pressed")) / 0.6, 0, 1));
    face(lerp(220, 320, k), 1060, 1.95, OLDM, { expr: "smirk", look: 0.7 }, 1, T, 31);
    face(840, 1030, 1.95, LEOTI, { expr: "stern", look: -0.7 }, -1, T, 30); angry(930, 820, 1.2, T);
    g.fillStyle = "#6a1a2a"; g.fillRect(0, 1460, W, 460); g.lineWidth = 10; g.strokeStyle = P.INK; g.strokeRect(-10, 1460, W + 20, 470);
    screen(); tag("PRESSED AGAINST", 540, 220, "#fff", pop(T, T_("pressed")), 94);
  }],
  [T_("leoti"), (t, d, T) => { // "Leoti Blaker." — hero close-up + name card
    skyEd(0); push(t, d, 540, 950, 1.02, 1.1, T);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + T * 0.3; g.beginPath(); g.moveTo(540, 800); g.arc(540, 800, 1600, a, a + 0.1); g.closePath(); g.fillStyle = "rgba(255,255,255,0.18)"; g.fill(); }
    face(540, 820, 2.3, LEOTI, { expr: "stern", look: 0 }, 1, T, 30);
    screen(); g.save(); g.translate(540, 1620); const k = pop(T, T_("leoti")); g.scale(k, k); g.beginPath(); g.roundRect(-400, -90, 800, 180, 24); g.fillStyle = PLUM; g.fill(); g.lineWidth = 8; g.strokeStyle = GILT; g.stroke();
    g.font = "900 78px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = CREAM; g.fillText("LEOTI BLAKER", 0, -12); g.font = "900 38px Montserrat"; g.fillStyle = GAS; g.fillText("FROM KANSAS", 0, 56); g.restore();
  }],
  [SEG(4), (t, d, T) => { // "She pulled her hatpin" — she draws the long pin from her hat: it flashes
    street(T, { y: 1350 }); push(t, d, 540, 1000, 1.04, 1.1, T);
    const k = easeOut(clamp((T - T_("pulled")) / 0.35, 0, 1));
    ch(540, 1900, 1.45, { ...LEOTI, pin: 0 }, { expr: "stern", look: 0.2, pose: "point", pointUp: lerp(0.9, 0.5, k), held: pinHeld(440, -1.25 + 0.6 * k, (T - T_("hatpin", 0)) * 1.4) }, 1, T, 30);
    if (T > T_("hatpin", 0)) sparkle(760, 520, 90, T, "#ffffff");
    screen(); tag("SHING!", 540, 250, STEEL, pop(T, T_("hatpin", 0)), 140);
  }],
  [T_("stabbed"), (t, d, T) => { // "and stabbed him in the arm." — OUCH! the masher yelps, pin through his sleeve
    screen(); g.fillStyle = "#e8c048"; g.fillRect(0, 0, W, H); push(t, d, 540, 950, 1.06, 1.12, T);
    P.burst(g, 540, 900, 200, 900, T, "#fff3b0", 16);
    const jab = easeOut(clamp((T - T_("stabbed")) / 0.15, 0, 1));
    ch(850 - 30 * jab, 1950, 1.4, OLDM, { expr: talk(T, "yell", "shout"), look: -0.6 }, -1, T, 31);
    ch(110, 1950, 1.4, { ...LEOTI, pin: 0 }, { expr: "stern", look: 0.7, pose: "give", held: pinHeld(lerp(120, 175, jab), 0.12) }, 1, T, 30);
    if (jab > 0.9) P.burst(g, 720, 1240, 20, 110, T * 3, "#ffffff", 10);
    if (T < T_("stabbed") + 0.25) shakeAmt = 18;
    screen(); tag("OUCH!", 540, 280, REDX, pop(T, T_("stabbed"), 0.15) * (1 + 0.06 * Math.sin(T * 20)), 170); tag("IN THE ARM", 540, 1820, "#fff", pop(T, T_("arm")), 100);
  }],
  [SEG(5), (t, d, T) => { // the quote card writes itself while she speaks
    street(T, { y: 1400 }); push(t, d, 540, 1100, 1.0, 1.06, T);
    face(540, 1120, 1.9, LEOTI, { expr: talk(T, "talk", "stern"), look: 0 }, 1, T, 30);
    quoteCard(["If New York women", "will tolerate mashing,", "Kansas girls…"], (T - SEG(5)) / 1.9, 540, 420);
  }],
  [T_("kansas"), (t, d, T) => { // "Kansas girls will not." — sunflower field, she raises the hatpin like a sword
    skyEd(0); push(t, d, 540, 1100, 1.0, 1.08, T); sun(820, 380, 90, "#fff2c8");
    g.fillStyle = "#e8c048"; g.fillRect(0, 1300, W, H); for (let i = 0; i < 9; i++) P.sunflower(g, 60 + i * 125, 1250 + (i % 2) * 70, 0.55, T, 500);
    ch(540, 1880, 1.35, LEOTI, { expr: "grin", look: 0, pose: "point", pointUp: 0.95, held: pinHeld(330, -1.45, (T * 0.9) % 1.3) }, 1, T, 30);
    for (let i = 0; i < 5; i++) P.sunflower(g, 40 + i * 260, 1720 + (i % 2) * 60, 0.8, T, 500);
    screen(); tag("KANSAS GIRLS", 540, 230, GAS, pop(T, T_("kansas")), 130); tag("WILL NOT.", 540, 380, LAV, pop(T, T_("not", 0)), 150);
  }],
  [SEG(6), (t, d, T) => { // "Women everywhere" — spinning newspaper HATPIN HEROINE
    screen(); g.fillStyle = PLUM; g.fillRect(0, 0, W, H); push(t, d, 540, 960, 1.0, 1.05, T);
    const k = clamp((T - SEG(6)) / 0.6, 0, 1); g.save(); g.translate(540, 960); g.rotate((1 - easeOut(k)) * 6); const s = lerp(0.1, 1, easeOut(k)); g.scale(s, s);
    P.newspaper(g, 0, 0, 760, -0.04, "HEROINE!", "KANSAS GIRL STABS MASHER", "THE DAILY CLARION"); g.restore();
    screen(); tag("WOMEN EVERYWHERE", 540, 250, GAS, pop(T, T_("everywhere")), 86);
  }],
  [T_("fighting"), (t, d, T) => { // "started fighting back." — a line of women raise their hatpins; mashers flee with speed lines
    street(T, { y: 1300 }); push(t, d, 540, 1150, 1.0, 1.06, T);
    const k = clamp((T - T_("fighting")) / 1.0, 0, 1);
    ch(lerp(700, 1250, k), 1500, 0.75, MASHER, { expr: "shock", look: 1, mode: "march", phase: T * 3 }, 1, T, 21);
    ch(lerp(900, 1400, k), 1480, 0.7, OLDM, { expr: "yell", look: 1, mode: "march", phase: T * 3 + 0.3 }, 1, T, 31);
    [W1, LEOTI, W3, W4].forEach((c, i) => ch(140 + i * 200, 1880, 0.95, c, { expr: "grin", look: 0.6, pose: "point", pointUp: 0.9, held: pinHeld(300, -1.4, ((T + i * 0.3) * 0.9) % 1.3) }, 1, T, 40 + i));
    speedLines(T, 8, "rgba(255,255,255,0.6)", 1);
    screen(); tag("FIGHTING BACK!", 540, 250, LAV, pop(T, T_("fighting")), 120);
  }],
  [SEG(7), (t, d, T) => { // "So men panicked..." — three gentlemen in a panic, sweat flying
    chamber(T); push(t, d, 540, 1000, 1.0, 1.06, T);
    people(T, [230, 540, 850], 1800, 1.05, [CM1, CM2, CM3], ["shock", "yell", "nervous"]);
    sweat(320, 900, 1.2, T); sweat(640, 880, 1.2, T + 0.3); sweat(950, 910, 1.2, T + 0.6); shakeAmt = 5;
    screen(); tag("MEN PANICKED", 540, 260, "#fff", pop(T, T_("panicked")), 120);
  }],
  [T_("about"), (t, d, T) => { // "...about the pins." — a giant hatpin drops between them, they leap back
    chamber(T); push(t, d, 540, 1000, 1.0, 1.08, T);
    const k = easeOut(clamp((T - T_("pins")) / 0.3, 0, 1));
    people(T, [lerp(330, 150, k), lerp(750, 930, k)], 1800, 1.05, [CM1, CM3], ["shock", "shock"]);
    P.hatpin(g, 540, lerp(-200, 420, k), 1150, Math.PI / 2, LAV, k >= 1 ? (T * 1.2) % 1.2 : -1, 1.6);
    if (k >= 1 && T < T_("pins") + 0.5) shakeAmt = 16;
    screen(); tag("ABOUT…", 540, 230, "#fff", pop(T, T_("about")), 110); tag("THE PINS?!", 540, 1750, LAV, pop(T, T_("pins")), 140);
  }],
  [SEG(8), (t, d, T) => { // "In 1910, Chicago" — the watch winds FORWARD to 1910, then Chicago skyline + stamp
    if (t < 0.5) { screen(); g.fillStyle = PLUM; g.fillRect(0, 0, W, H); watch(T, t / 0.5, "1903", "1910", 1); speedLines(T, 10, "rgba(255,255,255,0.4)", 1); return; }
    skyEd(0); push(t - 0.5, d - 0.5, 540, 1000, 1.0, 1.06, T);
    P.skyline50s(g, 1350, T, 5, ["#c8a888", "#a89888", "#d8c0a0", "#b8a090", "#9a8a80", "#c0b0a0"]);
    g.fillStyle = "#4a7a9a"; g.fillRect(0, 1350, W, H); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 150, 1450 + i * 50); g.lineTo(i * 150 + 120, 1450 + i * 50); g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.4)"; g.stroke(); }
    screen(); stamp("1910", 540, 330, (T - T_("1910")) / 0.25, PLUM, -0.08, 170); tag("CHICAGO", 540, 1650, GAS, pop(T, T_("chicago")), 150);
  }],
  [T_("fined"), (t, d, T) => { // "fined women" — back in the chamber (callback to frame 1): the vote, gavel bangs
    chamber(T); push(t, d, 540, 1000, 1.0, 1.06, T);
    galleryWomen(T, 380, 0.9, false);
    people(T, [250, 540, 830], 1800, 1.0, [CM1, CM2, CM3], ["stern", "stern", "smirk"]);
    P.gavel(g, 540, 1500, 1.3, clamp((T - T_("fined")) / 0.2, 0, 1)); if (T > T_("fined") + 0.15 && T < T_("fined") + 0.35) shakeAmt = 14;
    screen(); tag("FINED", 540, 1050, REDX, pop(T, T_("fined")), 160);
  }],
  [T_("fifty"), (t, d, T) => { // "fifty dollars" — $50 FINE, coins rain
    screen(); g.fillStyle = "#2a4a3a"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    ordinance(540, 1150, 1, "$50 FINE", ["for any woman", "whose hatpin", "sticks out."], 0.9); coins(T, T_("fifty"));
    bigNum("$50", GAS, "FINE", pop(T, T_("fifty")), 330);
  }],
  [T_("poking"), (t, d, T) => { // "for hatpins poking out too far." — diagram: hat + pin, a ruler: MAX ½ INCH, long point crossed out
    screen(); g.fillStyle = CREAM; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.05, T);
    g.strokeStyle = "rgba(58,106,138,0.18)"; g.lineWidth = 3; for (let i = 0; i < 22; i++) { g.beginPath(); g.moveTo(0, i * 90); g.lineTo(W, i * 90); g.stroke(); g.beginPath(); g.moveTo(i * 90, 0); g.lineTo(i * 90, H); g.stroke(); }
    face(400, 1150, 2.0, { ...W4, pin: 1.6 }, { expr: "deadpan", look: 0.3 }, 1, T, 13);
    const k = clamp((T - T_("far")) / 0.3, 0, 1); bigX(900, 700, 110, k);
    P.ruler(g, 620, 900, 420, 4, -1, 1.0);
    screen(); tag("MAX ½ INCH", 540, 250, "#fff", pop(T, T_("poking")), 120); tag("TOO FAR!", 540, 1800, REDX, pop(T, T_("too")), 120);
  }],
  [SEG(9), (t, d, T) => { // "Women in the gallery" — balcony full of furious women above the council
    chamber(T); push(t, d, 540, 700, 1.0, 1.08, T);
    galleryWomen(T, 380, 1.0, false);
    people(T, [250, 540, 830], 1800, 1.0, [CM1, CM2, CM3], ["smirk", "neutral", "smirk"]);
    screen(); tag("THE GALLERY", 540, 1050, GAS, pop(T, T_("gallery")), 130);
  }],
  [T_("shame", 0), (t, d, T) => { // "Shame!" — close row of shouting women
    chamber(T); push(t, d, 540, 800, 1.0, 1.06, T);
    galleryWomen(T, 560, 1.35, true);
    screen(); tag("SHAME!", 540, 1650, LAV, pop(T, T_("shame", 0), 0.15), 170);
  }],
  [T_("shame", 1), (t, d, T) => { // "Shame!" — bigger, shaking; the councilman shrinks behind his desk
    chamber(T); push(t, d, 540, 1000, 1.08, 1.16, T); shakeAmt = 10;
    face(540, 900, 2.1, LEOTI, { expr: talk(T, "shout", "yell"), look: 0 }, 1, T, 30);
    screen(); tag("SHAME!!", 540, 280, REDX, pop(T, T_("shame", 1), 0.15) * 1.1, 190);
  }],
  [SEG(10), (t, d, T) => { // "Hatpin laws spread to Australia." — dotted route across the Pacific to a map of Australia, a kangaroo hops
    screen(); g.fillStyle = "#6aa8d0"; g.fillRect(0, 0, W, H); push(t, d, 540, 1000, 1.0, 1.06, T);
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 200 + i * 130 + 8 * Math.sin(T + i)); g.lineTo(W, 200 + i * 130 + 8 * Math.sin(T + i)); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,0.25)"; g.stroke(); }
    P.australia(g, 260, 900, 700, 560, "#e8b86a");
    const k = clamp((T - SEG(10)) / 1.0, 0, 1); g.setLineDash([24, 18]); g.beginPath(); for (let i = 0; i <= 30; i++) { const f = (i / 30) * k; const x = lerp(60, 870, f), y = lerp(260, 1230, f) - Math.sin(f * Math.PI) * 300; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = 12; g.strokeStyle = PLUM; g.stroke(); g.setLineDash([]);
    tag("CHICAGO", 170, 210, "#fff", 1, 56); pin(870, 1230, pop(T, T_("australia")), REDX, "SYDNEY", "#fff");
    P.kangaroo(g, 400 + ((T * 160) % 220), 1400, 0.7, (T * 1.6) % 1, 1);
    screen(); tag("HATPIN LAWS", 540, 250, "#fff", pop(T, T_("laws", 1)), 120); tag("AUSTRALIA", 540, 1780, GAS, pop(T, T_("australia")), 140);
  }],
  [SEG(11), (t, d, T) => { // "They banned the defense," — split: the hatpin BANNED (red X) / the masher strolls free
    screen(); g.fillStyle = ROSE; g.fillRect(0, 0, W, 960); g.fillStyle = SAGE; g.fillRect(0, 960, W, 960); push(t, d, 540, 960, 1.0, 1.04, T);
    P.hatpin(g, 230, 560, 640, 0, LAV, (T * 0.8) % 1.2, 1.3); bigX(540, 560, 230, (T - T_("banned")) / 0.35);
    screen(); tag("THE DEFENSE: BANNED", 540, 200, "#fff", pop(T, T_("defense")), 84);
    g.lineWidth = 12; g.strokeStyle = P.INK; g.beginPath(); g.moveTo(0, 960); g.lineTo(W, 960); g.stroke();
    g.save(); g.beginPath(); g.rect(0, 960, W, 960); g.clip(); face(540, 1380, 1.9, MASHER, { expr: "smirk", look: 0.3 }, 1, T, 21); g.restore(); tag("THE MASHERS: FREE", 540, 1060, "#fff", pop(T, T_("defense") + 0.3), 80);
  }],
  [T_("not", 1), (t, d, T) => { // "not the attackers." — the masher tips his hat, smug; NOT THE ATTACKERS
    street(T, { y: 1300 }); push(t, d, 540, 900, 1.0, 1.08, T);
    face(540, 860, 2.25, MASHER, { expr: "smirk", look: 0.2 }, 1, T, 21);
    screen(); tag("NOT THE", 540, 220, "#fff", pop(T, T_("not", 1)), 120); tag("ATTACKERS", 540, 370, REDX, pop(T, T_("attackers")), 140);
  }],
  [SEG(12), (t, d, T) => { // ENDING: gaslit dusk on Fifth Avenue, Leoti lifts her glinting hatpin — WOULD YOU CARRY ONE? COMMENT ↓
    street(T, { dusk: 1, y: 1350, flat: true }); push(t, d, 540, 1100, 1.0, 1.12, T);
    ch(540, 1900, 1.45, LEOTI, { expr: "smirk", look: 0, pose: "point", pointUp: 0.9, held: pinHeld(330, -1.4, (T * 0.9) % 1.2) }, 1, T, 30);
    screen(); tag("WOULD YOU", 540, 230, "#fff", pop(T, T_("would")), 120); tag("CARRY ONE?", 540, 380, LAV, pop(T, T_("carried")), 140);
    tag("COMMENT ↓", 540, 1800 + 14 * Math.sin(T * 7), GAS, back((T - T_("hatpin", 2)) / 0.3) * (1 + 0.07 * Math.sin(T * 9)), 110);
  }],
];
const SH = SHOTS.map((s) => s[0]);
function people(T, xs, y, s, list, exprs) { xs.forEach((x, i) => ch(x, y, s, list[i % list.length], { expr: exprs ? exprs[i % exprs.length] : "grin", look: (540 - x) / 900 }, x > 540 ? -1 : 1, T, 30 + i * 7)); }
function brownstoneStrip(T, y0, y1) { g.save(); g.beginPath(); g.roundRect(60, 330, 960, 640, 40); g.clip(); const off = (T * 400) % 360;
  for (let i = -1; i < 5; i++) { const x = i * 360 - off + 360; g.fillStyle = i % 2 ? "#a8664a" : "#c08a6a"; g.fillRect(x, y0 + 60, 300, y1 - y0); g.fillStyle = "#cfe4ee"; for (let k = 0; k < 3; k++) g.fillRect(x + 30 + k * 90, y0 + 120, 50, 80); } g.restore(); }

// ---------------- captions (lavender accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(scared|hatpins|hatpin|laws|huge|steel|spikes|foot|crowded|mashers|groped|1903|stagecoach|leoti|blaker|stabbed|arm|kansas|not|fighting|panicked|pins|1910|chicago|fined|fifty|dollars|far|gallery|shame|australia|banned|defense|attackers|carried)$/i;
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
  const fl = [T_("stabbed"), T_("laws", 0), T_("pins")].map((s) => clamp(1 - Math.abs(T - s - 0.05) / 0.1, 0, 1)).reduce((a, b) => Math.max(a, b), 0);
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.45})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(30,10,30,0.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  captions(T);
  return true;
};
window.ready = true;
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
