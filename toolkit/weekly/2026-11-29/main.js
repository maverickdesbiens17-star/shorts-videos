// « It Actually Happened » — WEEKLY COMPILATION (long-form, 1920x1080, 30 fps), week of 2026-11-23 → 2026-11-29.
// This page renders every frame that is NOT the Shorts themselves: the animated intro, the 6 narrated bridges, the outro,
// and — during each story — the painted backdrop, the left title card (story n/7, title, date, place) and the right animated
// vignette. ffmpeg then overlays each vertical Short into the centre "screen" (x 672..1248, y 28..1052).
// window.THUMB = true renders the 1920x1080 thumbnail composition instead (downscaled to 1280x720 afterwards).
import { Pen, bodyFront } from "./toon.js";
import * as P from "./paint.js";
const { clamp, lerp, ss, easeOut, back, rnd } = P;

export const W = 1920, H = 1080, FPS = 30;
const cv = document.getElementById("c"); cv.width = W; cv.height = H;
const g = cv.getContext("2d");
const SCR = { x: 672, y: 28, w: 576, h: 1024 }; // where ffmpeg puts the Short

const blink = (T, seed) => ((T + seed * 0.77) % 3.4) < 0.11;
const talk = (T, a, b, seed = 0) => (Math.floor(T * 7 + seed) % 2 ? a : b);
function ch(x, y, s, o, opts = {}, flip = 1, T = 0, seed = 1) {
  g.save(); g.translate(x, y);
  if (!opts.noShadow) P.shadow(g, 0, 0, 120 * s, 0.22);
  g.scale(s * flip, s); g.translate(-300, -975);
  const idle = opts.mode === "march" || opts.mode === "stroll" ? 0 : 0.025 * Math.sin(T * 2.1 + seed * 1.7);
  bodyFront(new Pen(g), o, { mode: "stand", seed, blink: blink(T, seed), tilt: idle, headTilt: idle * 1.5, ...opts });
  g.restore();
}

// ---------------- timeline ----------------
const SECS = window.SECS, segs = window.SEGS; export const DUR = window.DUR;
for (const s of segs) {
  const ws = s.text.split(/\s+/), weights = ws.map((w) => w.replace(/[^A-Za-z0-9]/g, "").length + 1.5 + (/[.,?:]$/.test(w) ? 2 : 0));
  const tot = weights.reduce((a, b) => a + b, 0); let t = s.start;
  s.words = ws.map((w, i) => { const d = ((s.end - s.start) * weights[i]) / tot; const o = { w, t0: t, t1: t + d }; t += d; return o; });
}
const norm = (w) => w.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
// word time INSIDE a section (seconds from the section start)
const TW = (sec, word, nth = 0) => { let k = 0; for (const s of sec.gsegs) { const ss_ = segs.find((x) => x.start === s.start && x.text === s.text); for (const ww of ss_.words) if (norm(ww.w) === word) { if (k++ === nth) return ww.t0 - sec.t0; } } throw new Error("TW missing " + word + " in " + sec.name); };
const SL = (sec, i) => (sec.gsegs[i] ? sec.gsegs[i].start - sec.t0 : 1e9);

// ---------------- camera & fx ----------------
let shakeAmt = 0;
function cam(cx, cy, z, roll = 0, T = 0) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, H / 2); g.rotate(roll); g.scale(z, z);
  const sx = shakeAmt ? shakeAmt * (rnd(Math.floor(T * 30), 1) - 0.5) : 0, sy = shakeAmt ? shakeAmt * (rnd(Math.floor(T * 30), 2) - 0.5) : 0;
  g.translate(-cx + sx, -cy + sy);
}
const screen = () => g.setTransform(1, 0, 0, 1, 0, 0);
const push = (t, d, cx = W / 2, cy = H / 2, z0 = 1.0, z1 = 1.06, T = 0) => cam(cx, cy, lerp(z0, z1, 0.5 * ss(t / d) + 0.5 * clamp(t / d, 0, 1)), 0, T);
function sparkle(x, y, r, T, col = "#fff6c2") {
  for (let i = 0; i < 3; i++) {
    const a = T * 4 + i * 2.1, k = 0.6 + 0.4 * Math.sin(T * 6 + i), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.6;
    g.save(); g.translate(px, py); g.scale(k, k); g.beginPath();
    for (let j = 0; j < 8; j++) { const rr = j % 2 ? 6 : 22, aa = (j * Math.PI) / 4; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = P.INK; g.stroke(); g.restore();
  }
}
function confetti(T, t0, n = 80) {
  screen(); const cols = [VERM, GOLD, ULTRA, "#ffffff", LEAF, TEAL];
  for (let i = 0; i < n; i++) { const k = (T - t0) * (0.35 + rnd(i, 1) * 0.35) + rnd(i, 2), y = (k % 1) * (H + 200) - 100, x = rnd(i, 3) * W + 40 * Math.sin(T * 2 + i);
    g.save(); g.translate(x, y); g.rotate(T * 4 + i); g.fillStyle = cols[i % 6]; g.fillRect(-12, -6, 24, 12); g.restore(); }
}
function qmark(x, y, s, T, col = GOLD) {
  g.save(); g.translate(x, y + 8 * Math.sin(T * 5)); g.rotate(0.08 * Math.sin(T * 3)); g.scale(s, s);
  g.font = "900 200px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText("?", 0, 0); g.fillStyle = col; g.fillText("?", 0, 0); g.restore();
}
function tag(txt, x, y, col, k = 1, size = 60, rot = 0) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `900 ${size}px Montserrat`; g.lineWidth = size / 3.7; g.strokeStyle = "#111"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
}
function stamp(txt, x, y, k, col = "#d8323a", rot = -0.12, size = 100) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); const s = k < 1 ? lerp(2.4, 1, easeOut(k)) : 1; g.scale(s, s); g.globalAlpha = clamp(k * 2, 0, 1);
  g.font = `900 ${size}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(txt).width + 70;
  g.fillStyle = "rgba(255,250,235,0.85)"; g.fillRect(-w / 2, -size * 0.72, w, size * 1.44);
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
function pinIcon(x, y, k, col) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -38, -30, -72, 0, -72); g.bezierCurveTo(30, -72, 30, -38, 0, 0);
  g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(0, -47, 11, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.restore();
}
function bigNum(n, col, label, pop, x, y, size = 170) {
  if (pop <= 0) return;
  g.save(); g.translate(x, y); const k = clamp(pop, 0, 1.3); g.scale(k, k);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `900 ${size}px Montserrat`; g.lineWidth = size * 0.15; g.strokeStyle = "#111"; const s = typeof n === "number" ? n.toLocaleString("en-US") : n;
  g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0);
  if (label) { g.font = `900 ${size * 0.36}px Montserrat`; g.lineWidth = size * 0.09; g.strokeText(label, 0, size * 0.72); g.fillStyle = "#fff"; g.fillText(label, 0, size * 0.72); }
  g.restore();
}
function pill(txt, x, y, k, bg, fg = "#fff", size = 46) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = `900 ${size}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width + size * 1.3; g.beginPath(); g.roundRect(-w / 2, -size * 0.85, w, size * 1.7, size * 0.85); g.fillStyle = bg; g.fill(); g.lineWidth = 7; g.strokeStyle = "#111"; g.stroke();
  g.fillStyle = fg; g.fillText(txt, 0, 4); g.restore();
}
function wrap(txt, maxW) { const ws = txt.split(" "), out = []; let cur = ""; for (const w of ws) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } out.push(cur); return out; }

// ---------------- palette (weekly compilation: deep ink-navy "TV studio" frame + each story's own colours) ----------------
const VERM = "#d8262e", GOLD = "#ffc94a", ULTRA = "#2f4fa8", LEAF = "#4f9e4a", TEAL = "#2fb3a6", CREAM = "#fff4dc", NAVY = "#16204f", PINK = "#ff5fa2", ACC = "#ffd23f";
const STORY_COL = [VERM, "#ff7a6b", "#c8323a", "#2f5fb3", "#e8475a", "#2f8a4a", "#b8323a"];

// ---------------- cast (the week's characters, same designs as in each Short) ----------------
const SK = ["#f5d3b3", "#eec09a", "#f2dcc6", "#d8a47a", "#f0cba8"];
const ENG = (v, x = {}) => ({ jacket: "#f4f1ea", cross: VERM, pants: ["#6a5a4a", "#5a4a5a", "#4a5a4a"][v % 3], boots: "#3a2a22", hat: "kettle", cap: "#aab3be", skin: SK[v % 5], moustache: v % 3 === 1 ? "#5a3a26" : undefined, ...x });
const FASTOLF = { ...ENG(1), plume: VERM, cap: "#d9c06a", moustache: "#6a4a30", build: "stout", skin: "#f2ccaa" };
const WANG = { jacket: "#22306a", dress: "#1d2a5c", pants: "#1d2a5c", boots: "#111111", hat: "guapi", cap: "#1c1a22", knot: "#d8352a", skin: "#f3d6b4", moustache: "#3a3a3a", build: "stout" };
const SHOP = { jacket: "#7a2f2a", pants: "#2a2630", boots: "#1f1b22", hat: "guapi", cap: "#26222c", knot: "#d8352a", skin: "#f3d6b4", moustache: "#2a201a", build: "stout" };
const LADYC = { jacket: "#3f9e7f", dress: "#2f7a62", pants: "#2f7a62", boots: "#1f1b22", hat: "hair", hair: "#1c1a22", skin: "#efcfa8" };
const NOWAK = { jacket: "#d8c08a", pants: "#7a5a3a", boots: "#4a3424", hat: "safari", cap: "#efe4bf", band: "#6a4428", skin: "#f3d2a8", hair: "#6a4a30" };
const NOWAK_R = { skin: "#f3d2a8", shirt: "#d8c08a", pants: "#7a5a3a", boots: "#4a3424", hat: "safari", hatCol: "#efe4bf", band: "#6a4428", pack: "#8a6a3a" };
const MAU = { jacket: "#9a6440", bare: true, tattoo: "#2a1c22", wrap: "#e8475a", pants: "#8a5636", boots: "#9a6440", hat: "hair", hair: "#1c1a22", skin: "#a06a44", moustache: "#2a2020", build: "stout" };
const NAINOA = { jacket: GOLD, pants: "#2a4a7a", boots: "#a87a52", hat: "hair", hair: "#141218", skin: "#b98058" };
const DARWIN = { jacket: "#2e2e3a", pants: "#2e2e3a", boots: "#1a1416", hat: "bald", hair: "#7a6a5a", sideburns: "#7a6a5a", skin: "#f3d6bc", tie: "#f2efe6" };
const DARWIN_PALE = { ...DARWIN, skin: "#dfe8d4" };
const WALLACE = { jacket: "#d8ccb0", pants: "#b8a880", boots: "#5a3a24", hat: "hair", hair: "#6a4a30", beard: "#6a4a30", glasses: true, skin: "#f0d0b0" };
const JOHN = { jacket: "#3f6a4a", pants: "#6a4a30", boots: "#5a3a24", hat: "tuque", cap: "#2f4f7a", cuff: "#24406a", knot: "#e9e2cf", skin: "#f3d2b8" };
const JOURNO = { jacket: "#8a6a4a", pants: "#5a4632", boots: "#2a1c16", hat: "fedora", cap: "#6b5440", band: "#2a2026", tie: "#c8323a", skin: SK[0], moustache: "#3a2a1e" };
const FOLK = (v) => ({ jacket: ["#ff7a6b", TEAL, GOLD, "#9b7fd0", "#6fbf73", "#f6f3ea"][v % 6], pants: ["#3a3f5a", "#5a4632", "#2a2a36"][v % 3], boots: "#2a2420",
  hat: v % 3 === 1 ? "fedora" : "hair", cap: "#6b5440", band: "#2a2026", hair: ["#2a1c16", "#5a3a22", "#1c1a22", "#8a5a3a"][v % 4], skin: SK[v % 5] });
const rhino = (x, y, s, T, o = {}) => P.rhino(g, x, y, s, { blink: ((T + 0.3) % 2.9) < 0.12 ? 1 : 0, ear: Math.max(0, Math.sin(T * 5)) * (((T * 0.7) % 2) < 0.5 ? 1 : 0), col: "#8f97a3", ...o });

// ---------------- backdrops ----------------
const SKY = (top, bot, y0 = -200, y1 = 700) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-1500, -1500, 5000, 4000); };
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function birds(T, x0, y0, n = 3, span = 2200) { for (let i = 0; i < n; i++) { const x = x0 + ((T * 60 + i * 160) % span) - 200, y = y0 + i * 40 + 10 * Math.sin(T * 3 + i), f = 14 * Math.sin(T * 12 + i * 2);
  g.beginPath(); g.moveTo(x - 22, y - f); g.quadraticCurveTo(x - 10, y - 8, x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y - f); g.lineWidth = 5; g.strokeStyle = P.INK; g.lineCap = "round"; g.stroke(); } }
function tufts(x0, x1, y0, y1, seed, n = 60, col = "#a89058") { g.strokeStyle = col; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, rnd(seed, i)), y = lerp(y0, y1, rnd(seed, i + 99)), h = 14 + 16 * rnd(seed, i + 7);
    g.beginPath(); g.moveTo(x - 8, y - h); g.lineTo(x, y); g.lineTo(x + 2, y - h * 1.2); g.moveTo(x, y); g.lineTo(x + 10, y - h * 0.8); g.stroke(); } }
function bareTree(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = "#5a4a5a"; g.lineCap = "round";
  const br = (l, a, w, d) => { if (d > 4) return; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l); g.lineWidth = w; g.stroke(); g.translate(0, -l); br(l * 0.7, -0.45, w * 0.65, d + 1); br(l * 0.7, 0.5, w * 0.65, d + 1); g.restore(); };
  br(120, 0, 16, 0); g.restore(); }
function fishWall(x0, x1, y, rows, T, s = 0.8) {
  for (let r = rows - 1; r >= 0; r--) for (let x = x0 + (r % 2) * 90 * s; x < x1; x += 180 * s) P.herring(g, x, y + r * 62 * s, s, (r % 2 ? 0.04 : -0.04), T + x * 0.01 + r, 0, r % 3 === 1 ? "#a8bccc" : "#b8c8d8");
}
// one painted world per story (wide 1920 framing)
const BG = {
  herring(T, hy = 800) { SKY("#a8a0d0", "#f6e4c0", -200, hy); sun(1500, hy - 480, 70, "#fff4d8"); P.cloud(g, 200 + T * 14, hy - 600, 1.0); P.cloud(g, 1200 - T * 9, hy - 660, 0.8); birds(T, 100, hy - 560, 3);
    P.hills(g, -400, 2400, hy - 40, 60, "#9a90b8", 1.7, 4000, 0); for (let i = 0; i < 9; i++) bareTree(-100 + i * 260 + rnd(i, 3) * 80, hy + 10, 0.45 + rnd(i, 4) * 0.25);
    P.hills(g, -400, 2400, hy, 40, "#cdb878", 3.3); P.ground(g, -400, 2400, hy + 40, "#cdb878"); tufts(-100, 2000, hy + 60, H + 40, 4, 90); },
  rhino(T, hy = 820) { SKY("#3aa6e0", "#fff0d0", -200, hy); P.cloud(g, 300 + T * 12, 180, 1.1); P.cloud(g, 1300 - T * 10, 120, 0.9);
    g.save(); g.translate(0, 0); P.skyline50s(g, hy, T, 2); g.translate(1100, 0); P.skyline50s(g, hy, T, 5); g.restore();
    P.ground(g, -400, 2400, hy, "#c9b99a"); g.fillStyle = "#8a8478"; g.fillRect(-400, hy + 60, 2800, 120); for (let i = 0; i < 12; i++) { g.fillStyle = "#f6f3ea"; g.fillRect(i * 200 - ((T * 40) % 200), hy + 115, 100, 10); }
    for (const x of [120, 1800]) P.palm(g, x, hy + 30, 460, T); },
  bones(T, hy = 820) { SKY("#f2b46a", "#ffe9c0", -200, hy); sun(400, 300, 80, "#fff0c8"); P.hills(g, -400, 2400, hy - 80, 90, "#c99a6a", 2.2, 4000, 0);
    P.hall(g, 960, hy, 900, "#b8362e", "#3f7f6a", 1); P.ground(g, -400, 2400, hy, "#d8b07a"); for (let i = 0; i < 6; i++) P.lantern(g, 160 + i * 320, 120 + 20 * (i % 2), 40, 0.15 * Math.sin(T * 2 + i)); },
  bike(T, hy = 780) { SKY("#4fa8d8", "#f6e2b0", -200, hy); sun(1600, 220, 90, "#fff4d0"); P.cloud(g, 200 + T * 10, 150, 0.9);
    g.save(); g.translate(-200, -460); P.dunes(g, hy + 420, T, ["#f2c27a", "#e8a95e", "#d98f48"], -800, 2800); g.restore();
    for (const [x, h] of [[180, 300], [1760, 340], [1500, 220]]) P.acacia(g, x, hy + 40, h, "#6f8a3a", T); },
  canoe(T, hy = 700) { const gr = g.createLinearGradient(0, -200, 0, hy); gr.addColorStop(0, "#070b26"); gr.addColorStop(0.6, NAVY); gr.addColorStop(1, "#3a3a7a"); g.fillStyle = gr; g.fillRect(-1500, -1500, 5000, 4000);
    P.stars(g, T, 160, hy - 40, 3, W); P.bigStar(g, 1560, 170, 34, T); P.ocean(g, hy, T, ["#2a5f8e", "#1f4a7a", "#173a66", "#102a56"], -400, 2400, 1); },
  letter(T, hy = 760) { SKY("#5fc0b0", "#f6f0c8", -200, hy); sun(1500, 200, 70, "#fff8d8"); P.volcanoIsle(g, 1450, hy + 10, 700, T); P.ocean(g, hy, T, ["#3fa6b0", "#2f8a9a", "#25708a", "#1a5a78"], -400, 2400, 0.6);
    P.jungle(g, H + 40, T, ["#1f5a3a", "#2f7a46", "#3f9a52"], 1, -300, 2300); },
  fur(T, hy = 780) { SKY("#5f7fa4", "#dfe8f0", -200, hy); P.hills(g, -400, 2400, hy - 70, 70, "#b8c8da", 4.1, 4000, 0);
    for (let i = 0; i < 10; i++) P.spruce(g, -60 + i * 220 + rnd(i, 5) * 60, hy + 20, 220 + rnd(i, 6) * 120); P.snowGround(g, hy + 30, "#eef3f8", -400, 2400); },
};

// ---------------- mini story icons (used in the intro/outro card fans and the progress bar) ----------------
function icon(k, x, y, s, T) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (k === 0) { P.barrel(g, -20, 70, 0.55, 3, T); P.herring(g, 40, -40, 0.75, -0.2, T, ((T % 3) < 0.2) ? 1 : 0); }
  else if (k === 1) rhino(0, 80, 0.3, T, { expr: "proud", sash: VERM });
  else if (k === 2) P.bone(g, 0, 10, 130, -0.15, [["sun", -10, -40], ["rain", 20, 60]], 0, undefined, 0.5 + 0.5 * Math.sin(T * 3));
  else if (k === 3) P.bikeSide(g, 0, 85, 0.3, T, NOWAK_R, {});
  else if (k === 4) { P.bigStar(g, 70, -80, 16, T); P.canoe(g, 0, 70, 0.22, { T, sail: "#ecd3a4" }); }
  else if (k === 5) P.envelope(g, 0, 10, 0.32, 0.5 + 0.5 * Math.sin(T * 2), "#b8202a", "", 0.06 * Math.sin(T * 2));
  else if (k === 6) { ch(0, 100, 0.2, JOHN, { expr: "nervous" }, 1, T, 3); qmark(80, -70, 0.35, T, GOLD); }
  g.restore();
}
function card(k, x, y, s, T, rot = 0, hidden = 0, col = null) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.roundRect(-112, -142, 240, 300, 22); g.fill();
  g.beginPath(); g.roundRect(-120, -150, 240, 300, 22); g.fillStyle = CREAM; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-104, -134, 208, 200, 14); g.fillStyle = col || STORY_COL[k]; g.fill(); g.lineWidth = 5; g.stroke();
  g.save(); g.beginPath(); g.roundRect(-104, -134, 208, 200, 14); g.clip(); icon(k, 0, -40, 0.9, T); g.restore();
  g.font = "900 62px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = P.INK; g.fillText("#" + (k + 1), 0, 108);
  if (hidden > 0) { g.globalAlpha = clamp(hidden, 0, 1); g.beginPath(); g.roundRect(-120, -150, 240, 300, 22); g.fillStyle = "#24304a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    g.globalAlpha = 1; if (hidden >= 1) { qmark(0, -10, 0.8, T, GOLD); g.font = "900 54px Montserrat"; g.fillStyle = GOLD; g.fillText("#" + (k + 1), 0, 110); } }
  g.restore();
}

// ---------------- captions for the NEW narration (gold accent on key words) ----------------
const allWords = segs.flatMap((s) => s.words);
const KEY = /^(army|wall|fish|rhinoceros|election|swallowed|history|spoonful|seven|true|strange|made|end|last|twist|bad|hero|joke|four|hundred|years|election|human|vote|city|china|shock|medicine|bones|three|thousand|africa|bicycle|nowak|continent|mau|piailug|ocean|map|secret|scientist|idea|letter|wallace|credit|fire|stories|craziest|comments|subscribe|it|actually|happened|new|every|day)$/;
function captions(T) {
  let w = null;
  for (let i = 0; i < allWords.length; i++) { const a = allWords[i], next = allWords[i + 1]; const end = next && next.t0 - a.t1 < 0.25 ? next.t0 : a.t1 + 0.12; if (T >= a.t0 - 0.03 && T < end) { w = a; break; } }
  if (!w) return;
  screen(); const txt = w.w.replace(/["“”]/g, "").replace(/[.,:?]$/g, (m) => (m === "?" ? "?" : ""));
  const pop2 = back((T - w.t0 + 0.03) / 0.12), key = KEY.test(norm(txt));
  g.save(); g.translate(W / 2, H * 0.875); g.rotate(key ? -0.025 : 0); g.scale(0.85 + 0.15 * pop2, 0.85 + 0.15 * pop2);
  let fs = 96; g.font = `900 ${fs}px Montserrat`; const mw = g.measureText(txt.toUpperCase()).width; if (mw > 1300) { fs *= 1300 / mw; g.font = `900 ${fs}px Montserrat`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = "#111"; g.strokeText(txt.toUpperCase(), 0, 0);
  g.fillStyle = key ? ACC : "#ffffff"; g.fillText(txt.toUpperCase(), 0, 0); g.restore();
}
function vignette(a = 0.35) { screen(); const v = g.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1150); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(10,10,30,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
function logo(x, y, s, T) { // channel bug
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.04 + 0.01 * Math.sin(T * 2));
  g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText("IT ACTUALLY HAPPENED").width + 60;
  g.beginPath(); g.roundRect(-w / 2, -34, w, 68, 16); g.fillStyle = VERM; g.fill(); g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); g.fillStyle = "#fff"; g.fillText("IT ACTUALLY HAPPENED", 0, 3); g.restore();
}

// ================= INTRO =================
function intro(sec, t, T) {
  const s1 = SL(sec, 1), s2 = SL(sec, 2), s3 = SL(sec, 3), s4 = SL(sec, 4);
  if (t < s1) { // "An army once hid behind a wall of fish."
    push(t, s1, W / 2, 560, 1.0, 1.08, T); BG.herring(T);
    const peek = ss(clamp((t - 0.5) / 0.6, 0, 1));
    for (let i = 0; i < 7; i++) { const x = 260 + i * 230, by = lerp(1350, 1110, peek) + 25 * Math.sin(T * 3 + i) * peek;
      ch(x, by, 0.62, ENG(i), { expr: i % 2 ? "nervous" : "shock", look: i % 2 ? 1 : -1, noShadow: true }, i % 2 ? -1 : 1, T, i); }
    fishWall(-60, 2000, 780, 6, T, 0.9);
    screen(); tag("A WALL OF FISH", W / 2, 150, GOLD, back(clamp((t - 0.3) / 0.35, 0, 1)), 120); logo(1720, 60, 0.8, T);
  } else if (t < s2) { // "A rhinoceros won an election."
    const u = t - s1; push(u, s2 - s1, W / 2, 560, 1.04, 1.0, T); BG.rhino(T);
    for (let i = 0; i < 8; i++) ch(140 + i * 240, 1040, 0.5, FOLK(i), { pose: "cheer", expr: i % 2 ? "laugh" : "grin" }, i % 2 ? -1 : 1, T, i + 2);
    g.beginPath(); g.roundRect(660, 700, 600, 130, 16); g.fillStyle = "#7a3b2a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
    g.font = "900 70px Montserrat"; g.textAlign = "center"; g.fillStyle = GOLD; g.fillText("#1", 960, 790);
    rhino(960, 700 - 10 * Math.abs(Math.sin(T * 4)), 0.95, T, { expr: "proud", sash: VERM, headUp: 0.2 });
    for (let i = 0; i < 6; i++) { const k = (u * 0.6 + i / 6) % 1; P.ballot(g, 200 + i * 300, -80 + k * 900, 120, k * 6 + i, "CACARECO", 1); }
    screen(); confetti(T, sec.t0 + s1, 70); stamp("ELECTED!", W / 2, 150, clamp((u - 0.4) / 0.3, 0, 1), VERM, -0.06, 110); logo(1720, 60, 0.8, T);
  } else if (t < s3) { // "And people swallowed ancient history, one spoonful at a time."
    const u = t - s2, sw = clamp((t - TW(sec, "swallowed")) / 0.5, 0, 1), sp = clamp((t - TW(sec, "spoonful")) / 0.5, 0, 1);
    push(u, s3 - s2, 960, 560, 1.0, 1.07, T); BG.bones(T);
    P.drawers(g, 80, 360, 4, 4, 100, 100, "#8a4a2a"); P.mortar(g, 470, 900, 220, T * 2);
    P.bone(g, 1450, 560, 420, -0.2 + 0.05 * Math.sin(T * 2), [["sun", -10, -40, 1], ["rain", 20, 60, 1], ["king", -40, 140, 1]], 0, undefined, 0.6);
    sparkle(1450, 520, 230, T, GOLD);
    ch(860, 1080, 0.82, LADYC, { expr: sw > 0.5 ? "gulp" : "neutral", pose: "hold", held: (gg, x, y, uu) => { gg.beginPath(); gg.ellipse(x, y - 20 * uu, 14 * uu, 10 * uu, 0, 0, Math.PI * 2); gg.fillStyle = "#c9ccd2"; gg.fill(); gg.lineWidth = 3 * uu; gg.strokeStyle = P.INK; gg.stroke();
      gg.beginPath(); gg.arc(x, y - 22 * uu, 9 * uu, Math.PI, 0); gg.fillStyle = "#e8dcc0"; gg.fill(); gg.beginPath(); gg.moveTo(x, y - 10 * uu); gg.lineTo(x + 4 * uu, y + 40 * uu); gg.lineWidth = 5 * uu; gg.stroke(); } }, 1, T, 4);
    screen(); tag("ANCIENT HISTORY", W / 2, 140, GOLD, back(clamp((t - TW(sec, "history")) / 0.3, 0, 1)), 110); tag("1 SPOONFUL AT A TIME", W / 2, 260, "#fff", back(sp), 64); logo(1720, 60, 0.8, T);
  } else if (t < s4) { // "Here are seven true stories so strange, they sound completely made up."
    const u = t - s3, st = clamp((t - TW(sec, "true")) / 0.3, 0, 1), mu = clamp((t - TW(sec, "made")) / 0.3, 0, 1);
    screen(); const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); gr.addColorStop(0, "#3a4a9a"); gr.addColorStop(1, NAVY); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * Math.PI / 12 + T * 0.1); g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -90); g.lineTo(1400, 90); g.closePath(); g.fillStyle = i % 2 ? "rgba(255,255,255,0.04)" : "rgba(255,210,63,0.05)"; g.fill(); g.restore(); }
    for (let k = 0; k < 7; k++) { const kk = back(clamp((u - 0.15 - k * 0.12) / 0.35, 0, 1)), a = (k - 3) * 0.16; if (kk <= 0) continue;
      card(k, W / 2 + (k - 3) * 230 * kk, 610 + Math.abs(k - 3) * 24 + 8 * Math.sin(T * 2 + k), 0.95, T, a * kk); }
    bigNum("7", GOLD, null, back(clamp(u / 0.3, 0, 1)), W / 2, 170, 210);
    stamp("TRUE", 420, 230, st, "#3fbf5a", -0.15, 90); stamp("MADE UP?", 1500, 230, mu, VERM, 0.1, 80);
  } else { // "Stay until the end. The last one has the biggest twist."
    const u = t - s4, la = clamp((t - TW(sec, "last")) / 0.4, 0, 1), tw = clamp((t - TW(sec, "twist")) / 0.3, 0, 1);
    screen(); g.fillStyle = "#101634"; g.fillRect(0, 0, W, H);
    const sx = lerp(W / 2, 1640, ss(la)); const sg = g.createRadialGradient(sx, 520, 40, sx, 520, 380); sg.addColorStop(0, "rgba(255,240,190,0.45)"); sg.addColorStop(1, "rgba(255,240,190,0)"); g.fillStyle = sg; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { const x = 200 + k * 253, dim = k < 6 ? la * 0.5 : 0; card(k, x, 560 + 10 * Math.sin(T * 2 + k), k === 6 ? 1 + 0.25 * ss(la) : 0.95, T, 0, k === 6 ? 1 : 0);
      if (dim > 0) { g.fillStyle = `rgba(16,22,52,${dim})`; g.fillRect(x - 130, 400, 260, 330); } }
    screen(); tag("STAY TILL THE END", W / 2, 170, "#fff", back(clamp(u / 0.3, 0, 1)), 96); stamp("BIGGEST TWIST", 1500, 840, tw, VERM, -0.08, 70);
  }
}

// ================= STORY SEGMENTS (Short in the centre) =================
const LBL = ["STORY 1 OF 7", "STORY 2 OF 7", "STORY 3 OF 7", "STORY 4 OF 7", "STORY 5 OF 7", "STORY 6 OF 7", "STORY 7 OF 7"];
function sidePanel(sec, t, T) {
  const k = sec.idx, col = STORY_COL[k], kin = back(clamp((t - 0.1) / 0.45, 0, 1));
  // left: title card
  screen(); g.save(); g.translate(lerp(-700, 0, easeOut(clamp(t / 0.5, 0, 1))), 0);
  g.save(); g.translate(350, 520); g.rotate(-0.025 + 0.006 * Math.sin(T * 1.3));
  g.fillStyle = "rgba(0,0,0,0.3)"; g.beginPath(); g.roundRect(-282, -372, 580, 760, 30); g.fill();
  g.beginPath(); g.roundRect(-290, -380, 580, 760, 30); g.fillStyle = CREAM; g.fill(); g.lineWidth = 10; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-290, -380, 580, 120, [30, 30, 0, 0]); g.fillStyle = col; g.fill(); g.stroke();
  g.font = "900 50px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(LBL[k], 0, -318);
  g.font = "900 64px Montserrat"; const lines = wrap(sec.title.toUpperCase(), 500); g.fillStyle = P.INK;
  lines.forEach((l, i) => g.fillText(l, 0, -170 + i * 76 - (lines.length - 3) * 38));
  g.beginPath(); g.moveTo(-220, 80); g.lineTo(220, 80); g.lineWidth = 5; g.strokeStyle = "rgba(36,23,38,0.3)"; g.stroke();
  // date (calendar chip) + place (pin)
  g.beginPath(); g.roundRect(-240, 120, 480, 100, 18); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-240, 120, 90, 100, [18, 0, 0, 18]); g.fillStyle = col; g.fill(); g.stroke();
  for (const rx of [-215, -175]) { g.beginPath(); g.roundRect(rx - 6, 106, 12, 30, 5); g.fillStyle = "#c9ccd2"; g.fill(); g.lineWidth = 4; g.stroke(); }
  let fs = 52; g.font = `900 ${fs}px Montserrat`; while (g.measureText(sec.date).width > 360) { fs -= 2; g.font = `900 ${fs}px Montserrat`; } g.fillStyle = P.INK; g.fillText(sec.date, 45, 172);
  pinIcon(-195, 330, 1, col); fs = 40; g.font = `900 ${fs}px Montserrat`; const pl = wrap(sec.place, 380); g.textAlign = "left"; pl.forEach((l, i) => g.fillText(l, -140, 290 - (pl.length - 1) * 22 + i * 46));
  g.restore(); g.restore();
  // right: animated vignette + progress
  screen(); g.save(); g.translate(lerp(700, 0, easeOut(clamp(t / 0.5, 0, 1))), 0); rightVignette(k, t, T);
  for (let i = 0; i < 7; i++) { const x = 1340 + i * 76, y = 1000, on = i === k; g.beginPath(); g.arc(x, y, on ? 26 : 18, 0, Math.PI * 2); g.fillStyle = i < k ? "#9aa0b8" : on ? GOLD : "rgba(255,255,255,0.35)"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#111"; g.stroke();
    if (on) { g.font = "900 26px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#111"; g.fillText(String(i + 1), x, y + 1); } }
  g.restore(); void kin;
}
function rightVignette(k, t, T) {
  const cx = 1585;
  // soft disc behind
  g.save(); g.beginPath(); g.arc(cx, 560, 290, 0, Math.PI * 2); g.fillStyle = "rgba(255,250,235,0.18)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.35)"; g.stroke(); g.restore();
  if (k === 0) { ch(cx - 80, 880, 0.55, FASTOLF, { expr: talk(T, "grin", "smile"), pose: "point", look: -1 }, -1, T, 3); P.barrel(g, cx + 160, 870, 0.6, 3, T); P.herring(g, cx + 150, 520 + 20 * Math.sin(T * 2), 0.9, -0.3 + 0.1 * Math.sin(T * 3), T, ((T % 2.6) < 0.25) ? 1 : 0);
    P.standard(g, cx - 230, 900, 420, "george", T, 0.8); }
  else if (k === 1) { rhino(cx, 800, 0.62, T, { expr: ((T % 4) < 2) ? "proud" : "happy", sash: VERM, phase: 0 }); P.ballotBox(g, cx + 200, 840, 150, "VOTE"); P.ballot(g, cx + 200, 660 - 30 * ((T * 0.8) % 1), 110, 0.2, "CACARECO", 1); }
  else if (k === 2) { ch(cx - 120, 900, 0.56, WANG, { expr: "shock", pose: "point", pointUp: true }, 1, T, 5); P.bone(g, cx + 110, 540 + 12 * Math.sin(T * 2), 220, 0.2, [["sun", -10, -40, 1], ["rain", 20, 60, 1]], 0, undefined, 0.5 + 0.5 * Math.sin(T * 3)); sparkle(cx + 130, 540, 140, T, GOLD); }
  else if (k === 3) { g.save(); g.beginPath(); g.arc(cx, 560, 288, 0, Math.PI * 2); g.clip(); const gr = g.createLinearGradient(0, 300, 0, 900); gr.addColorStop(0, "#4fa8d8"); gr.addColorStop(1, "#f6e2b0"); g.fillStyle = gr; g.fillRect(cx - 300, 260, 600, 600);
    for (let i = 0; i < 4; i++) P.acacia(g, cx + 300 - ((T * 120 + i * 200) % 800), 760, 120, "#6f8a3a", T); g.fillStyle = "#e8a95e"; g.fillRect(cx - 300, 760, 600, 200); P.bikeSide(g, cx, 770, 0.55, T, NOWAK_R, {}); g.restore(); }
  else if (k === 4) { g.save(); g.beginPath(); g.arc(cx, 560, 288, 0, Math.PI * 2); g.clip(); g.fillStyle = "#0e1540"; g.fillRect(cx - 300, 260, 600, 600); P.stars(g, T, 40, 640, 7, 1920);
    P.bigStar(g, cx + 140, 380, 26, T); P.ocean(g, 700, T, ["#2a5f8e", "#1f4a7a", "#173a66", "#102a56"], cx - 320, cx + 320, 0.8); P.canoe(g, cx - 20, 730, 0.5, { T, sail: "#ecd3a4" }); g.restore(); }
  else if (k === 5) { ch(cx - 140, 900, 0.55, DARWIN_PALE, { expr: "shock" }, 1, T, 6); P.envelope(g, cx + 130, 620 + 14 * Math.sin(T * 2), 0.55, 0.5 + 0.5 * Math.sin(T * 1.5), "#b8202a", "", 0.08 * Math.sin(T * 2)); P.birdwing(g, cx + 100, 380, 0.5, T); }
  else if (k === 6) { P.snowfall(g, T, 0.4, 40, 1920, 1080, 6); P.fort(g, cx + 60, 840, 0.42, T, { sign: "H.B.C." }); ch(cx - 150, 900, 0.55, JOHN, { expr: "nervous", prop: ["axe", 0.5 + 0.5 * Math.sin(T * 3)] }, 1, T, 3); qmark(cx + 180, 360, 0.5, T, GOLD); }
}
function story(sec, t, T) {
  const k = sec.idx, th = sec.theme;
  cam(W / 2 + 40 * Math.sin(T * 0.05), H / 2, 1.04 + 0.02 * Math.sin(T * 0.07), 0, T); BG[th](T);
  if (th === "herring") fishWall(-100, 700, 900, 3, T, 0.7), fishWall(1250, 2100, 900, 3, T, 0.7);
  if (th === "fur") P.snowfall(g, T, 0.7, 50, 1920, 1080, 2);
  if (th === "letter") for (let i = 0; i < 3; i++) P.birdwing(g, 200 + ((T * 30 + i * 600) % 2200) - 100, 200 + i * 120 + 30 * Math.sin(T + i), 0.4, T + i);
  screen(); g.fillStyle = "rgba(10,12,30,0.22)"; g.fillRect(0, 0, W, H); vignette(0.45);
  // the "screen" the Short plays in
  screen(); g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.roundRect(SCR.x - 12 + 14, SCR.y - 12 + 16, SCR.w + 24, SCR.h + 24, 20); g.fill();
  g.beginPath(); g.roundRect(SCR.x - 12, SCR.y - 12, SCR.w + 24, SCR.h + 24, 20); g.fillStyle = "#111"; g.fill(); g.lineWidth = 6; g.strokeStyle = STORY_COL[k]; g.stroke();
  g.fillStyle = "#0a0a12"; g.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
  sidePanel(sec, t, T);
}

// ================= BRIDGES =================
const BR = [
  // b1: herring → rhino. "One bad day, and a war hero became a joke for four hundred years." / "Next, an election where the winner wasn't even human."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { push(t, s1, W / 2, 540, 1.0, 1.07, T);
      const jk = clamp((t - TW(sec, "joke")) / 0.3, 0, 1), yr = clamp((t - TW(sec, "four")) / 0.3, 0, 1), hero = clamp((t - TW(sec, "hero")) / 0.3, 0, 1);
      g.fillStyle = "#3a1a2a"; g.fillRect(-500, -500, 3000, 2200); g.fillStyle = "#6a3a22"; g.fillRect(-500, 760, 3000, 600); g.fillStyle = "#4a2a18"; g.fillRect(-500, 760, 3000, 18);
      const sg = g.createRadialGradient(760, 520, 30, 760, 520, 420); sg.addColorStop(0, "rgba(255,240,190,0.55)"); sg.addColorStop(1, "rgba(255,240,190,0)"); g.fillStyle = sg; g.fillRect(0, 0, W, H);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(960 + sx * 1100, -100); g.quadraticCurveTo(960 + sx * 700, 300, 960 + sx * 780, 800); g.lineTo(960 + sx * 1100, 800); g.closePath(); g.fillStyle = "#a81e2a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); }
      ch(760, 800, 0.62, { ...FASTOLF, jacket: "#f4f1ea" }, { expr: jk > 0.5 ? "nervous" : "grin", pose: jk > 0.5 ? 0 : "cheer" }, 1, T, 3);
      stamp("HERO", 760, 160, hero, "#3fbf5a", -0.1, 80); if (jk > 0) { bigX(760, 160, 120, jk); }
      for (let i = 0; i < 9; i++) { const x = 120 + i * 210, y = 1000 + 5 * Math.sin(T * 3 + i) + 12 * Math.abs(Math.sin(T * 8 + i)) * jk; g.beginPath(); g.arc(x, y, 70, Math.PI, 0); g.fillStyle = ["#2a2632", "#3a2a2a", "#2a3240"][i % 3]; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
      screen(); tag("JOKE", 300, 330, GOLD, back(jk), 110, -0.1); tag("HA HA!", 1200, 330, "#fff", back(clamp(jk * 2 - 1, 0, 1)), 80, 0.1);
      bigNum(400, GOLD, "YEARS", back(yr), 1480, 520, 190);
    } else { const u = t - s1, el = clamp((t - TW(sec, "election")) / 0.3, 0, 1), hu = clamp((t - TW(sec, "human")) / 0.4, 0, 1);
      push(u, sec.dur - s1, W / 2, 540, 1.0, 1.06, T); BG.rhino(T);
      P.ballotBox(g, 760, 900, 380, "VOTE"); for (let i = 0; i < 4; i++) { const kk = ((u * 0.9 + i / 4) % 1); P.ballot(g, 760 + 40 * Math.sin(i * 2), lerp(300, 640, kk), 140, 0.3 * Math.sin(i * 3), "?", 1); }
      g.save(); g.beginPath(); g.rect(-500, -500, 3000, 1080 + 500 - 300); g.clip(); rhino(1420, lerp(1200, 860, ss(hu)), 0.8, T, { expr: hu > 0.5 ? "wink" : "neutral", sash: VERM }); g.restore();
      ch(330, 1040, 0.62, JOURNO, { expr: "shock", pose: "point" }, 1, T, 2);
      screen(); pill("NEXT · STORY 2", 960, 90, back(clamp(u / 0.3, 0, 1)), STORY_COL[1]); tag("ELECTION", 760, 230, "#fff", back(el), 90); if (hu > 0) qmark(1420, 270, 0.7, T, GOLD); }
  },
  // b2: rhino → dragon bones. "A joke vote shook a whole city." / "But in China, the real shock was hiding inside a medicine shop."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { const sh = clamp((t - TW(sec, "shook")) / 0.2, 0, 1); shakeAmt = sh * 18 * (1 - clamp((t - TW(sec, "shook") - 0.8) / 0.6, 0, 1)); push(t, s1, W / 2, 540, 1.05, 1.0, T); BG.rhino(T);
      rhino(960, 900, 0.95, T, { expr: "happy", sash: VERM, mouthOpen: 0.5 + 0.5 * Math.sin(T * 9) });
      for (let i = 0; i < 10; i++) { const kk = (t * 0.7 + i / 10) % 1; P.ballot(g, 100 + i * 190, -100 + kk * 900, 110, kk * 8 + i, "CACARECO", 1); }
      for (let i = 0; i < 6; i++) ch(150 + i * (i < 3 ? 160 : 160) + (i >= 3 ? 1050 : 0), 1050, 0.45, FOLK(i + 1), { pose: "cheer", expr: "laugh" }, i % 2 ? -1 : 1, T, i);
      screen(); tag("JOKE VOTE", W / 2, 140, GOLD, back(clamp((t - TW(sec, "joke")) / 0.3, 0, 1)), 110); tag("WHOLE CITY!", W / 2, 270, "#fff", back(clamp((t - TW(sec, "city")) / 0.3, 0, 1)), 70);
    } else { const u = t - s1, ci = clamp((t - TW(sec, "china")) / 0.3, 0, 1), md = clamp((t - TW(sec, "medicine")) / 0.4, 0, 1), sk = clamp((t - TW(sec, "shock")) / 0.3, 0, 1);
      push(u, sec.dur - s1, 960, 540, 1.0, 1.08, T); BG.bones(T);
      g.fillStyle = "#5a2a1e"; g.fillRect(260, 300, 1400, 800); P.drawers(g, 330, 340, 7, 4, 110, 100, "#8a4a2a");
      const op = ss(md); g.save(); g.translate(330 + 3 * 110 + 55, 340 + 2 * 100 + 50); g.fillStyle = "#2a1410"; g.fillRect(-50, -45, 100, 90); g.restore();
      P.bone(g, 330 + 3 * 110 + 55, lerp(590, 420, op), 160, -0.2, [["sun", -10, -40, 1]], 0, undefined, op);
      if (op > 0.5) sparkle(330 + 3 * 110 + 55, 420, 110, T, GOLD);
      ch(1450, 1080, 0.6, SHOP, { expr: sk > 0.5 ? "shock" : "neutral", look: -1 }, -1, T, 4);
      screen(); pill("NEXT · STORY 3", 960, 90, back(clamp(u / 0.3, 0, 1)), STORY_COL[2]); tag("CHINA", 300, 230, "#fff", back(ci), 90, -0.08); stamp("MEDICINE SHOP", 960, 230, md, VERM, -0.04, 70); }
  },
  // b3: bones → bicycle. "Those bones waited three thousand years to be read." / "Next, a man who didn't wait for anyone, and crossed Africa on a bicycle."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { push(t, s1, 960, 540, 1.0, 1.07, T); const th = clamp((t - TW(sec, "three")) / 1.0, 0, 1), rd = clamp((t - TW(sec, "read")) / 0.4, 0, 1);
      SKY("#2a1a14", "#5a3a26", 0, 1080); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,230,170,${0.2 + 0.2 * Math.sin(T * 2 + i)})`; g.beginPath(); g.arc(rnd(i, 1) * W, (rnd(i, 2) * H - T * 20 * (0.5 + rnd(i, 3))) % H + (rnd(i, 2) * H - T * 20 * (0.5 + rnd(i, 3)) < 0 ? H : 0), 3, 0, Math.PI * 2); g.fill(); }
      P.bone(g, 620, 560, 560, -0.12 + 0.03 * Math.sin(T * 1.5), rd > 0 ? [["sun", -10, -40, rd], ["rain", 20, 60, rd], ["person", -40, 150, rd], ["king", 50, -150, rd]] : [], 0, undefined, 0.3 + 0.7 * rd);
      screen(); bigNum(Math.round(3000 * ss(th)), GOLD, "YEARS", back(clamp((t - TW(sec, "three")) / 0.3, 0, 1)), 1380, 420, 180); stamp("READ!", 1380, 760, rd, "#3fbf5a", -0.08, 90);
    } else { const u = t - s1, af = clamp((t - TW(sec, "africa")) / 0.5, 0, 1), bk = clamp((t - TW(sec, "bicycle")) / 0.3, 0, 1);
      push(u, sec.dur - s1, 960, 540, 1.0, 1.05, T); BG.bike(T);
      P.africa(g, 1180, 120, 560, 640, "#e8b35e", T);
      const pts = [[0.42, 0.13], [0.68, 0.36], [0.47, 0.965], [0.36, 0.6], [0.3, 0.08]]; g.save(); g.translate(1180, 120); g.setLineDash([18, 14]); g.lineWidth = 9; g.strokeStyle = VERM; g.beginPath();
      const prog = af * (pts.length - 1); for (let i = 0; i <= Math.floor(prog) && i < pts.length; i++) g.lineTo(pts[i][0] * 560, pts[i][1] * 640); if (prog < pts.length - 1) { const i = Math.floor(prog), f = prog - i; g.lineTo(lerp(pts[i][0], pts[i + 1][0], f) * 560, lerp(pts[i][1], pts[i + 1][1], f) * 640); } g.stroke(); g.restore();
      P.bikeSide(g, lerp(-300, 600, ss(clamp(u / 1.6, 0, 1))) + 30 * Math.sin(T), 1000, 0.85, T, NOWAK_R, {});
      screen(); pill("NEXT · STORY 4", 960, 90, back(clamp(u / 0.3, 0, 1)), STORY_COL[3]); tag("AFRICA", 1460, 820, GOLD, back(af), 80, -0.06); tag("ON A BICYCLE", 560, 230, "#fff", back(bk), 90, -0.05); }
  },
  // b4: bicycle → canoe. "Nowak found his way across a continent." / "Mau Piailug found his way across an ocean, with no map at all."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { push(t, s1, 960, 540, 1.0, 1.06, T); BG.bike(T); const co = clamp((t - TW(sec, "continent")) / 0.4, 0, 1);
      P.africa(g, 1120, 100, 600, 690, "#e8b35e", T); g.save(); g.translate(1120, 100); g.lineWidth = 10; g.strokeStyle = VERM; g.setLineDash([18, 14]); g.beginPath(); const pts = [[0.42, 0.13], [0.68, 0.36], [0.47, 0.965], [0.36, 0.6], [0.3, 0.08]]; pts.forEach((p) => g.lineTo(p[0] * 600, p[1] * 690)); g.stroke(); g.restore();
      check(1420, 460, 90, co); ch(520, 1040, 0.72, NOWAK, { expr: "grin", pose: "cheer" }, 1, T, 3);
      screen(); tag("ACROSS A CONTINENT", 640, 160, GOLD, back(co), 76, -0.04);
    } else { const u = t - s1, oc = clamp((t - TW(sec, "ocean")) / 0.4, 0, 1), mp = clamp((t - TW(sec, "map")) / 0.3, 0, 1);
      push(u, sec.dur - s1, 960, 540, 1.0, 1.06, T); BG.canoe(T);
      P.canoe(g, lerp(500, 900, u / (sec.dur - s1)), 820, 0.75, { T, sail: "#ecd3a4" });
      ch(1500, 1080, 0.6, MAU, { expr: "smile", pose: "point", pointUp: true }, -1, T, 4);
      P.paperMap(g, 360, 300, 280, -0.1); bigX(360, 300, 110, mp);
      screen(); pill("NEXT · STORY 5", 960, 70, back(clamp(u / 0.3, 0, 1)), STORY_COL[4]); tag("MAU PIAILUG", 1500, 330, "#fff", back(clamp(u / 0.3, 0, 1)), 64); tag("NO MAP", 360, 500, GOLD, back(mp), 70); if (oc > 0) tag("OCEAN", 900, 560, "#9fdcff", back(oc), 70); }
  },
  // b5: canoe → letter. "Mau shared a secret he could have kept." / "Next, a scientist who almost lost his greatest idea, because of one letter."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { push(t, s1, 960, 540, 1.0, 1.07, T); BG.canoe(T); const sh = ss(clamp((t - TW(sec, "shared")) / 1.2, 0, 1));
      P.island(g, 960, 900, 1400, T, 3);
      ch(620, 1000, 0.66, MAU, { expr: "smile", pose: "give", held: () => {} }, 1, T, 4); ch(1300, 1000, 0.66, NAINOA, { expr: sh > 0.6 ? "grin" : "neutral", pose: "give", held: () => {} }, -1, T, 6);
      P.bigStar(g, lerp(820, 1100, sh), 520 - 80 * Math.sin(sh * Math.PI), 46, T); sparkle(lerp(820, 1100, sh), 500, 70, T, GOLD);
      screen(); stamp("SECRET", W / 2, 150, clamp((t - TW(sec, "secret")) / 0.3, 0, 1), GOLD, -0.06, 90); tag("SHARED", W / 2, 290, "#fff", back(clamp((t - TW(sec, "shared")) / 0.3, 0, 1)), 70);
    } else { const u = t - s1, lt = clamp((t - TW(sec, "letter")) / 0.4, 0, 1), id = clamp((t - TW(sec, "idea")) / 0.3, 0, 1);
      push(u, sec.dur - s1, 960, 540, 1.0, 1.06, T); P.victorianRoom(g, "#7a2a36", 860, T, -400, 2400); P.bookcase(g, 1420, 300, 400, 560, 2);
      ch(620, 1060, 0.72, id > 0.5 ? DARWIN_PALE : DARWIN, { expr: lt > 0.3 ? "shock" : "nervous" }, 1, T, 6);
      if (id > 0) { g.save(); g.translate(620, 230); g.scale(back(id), back(id)); g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#c9ccd2"; g.fillRect(-28, 60, 56, 40); g.strokeRect(-28, 60, 56, 40); g.restore(); }
      P.envelope(g, 1150, lerp(-200, 560, easeOut(lt)), 0.95, 0, "#b8202a", "C. Darwin, Esq.", -0.08 + 0.05 * Math.sin(T * 3));
      screen(); pill("NEXT · STORY 6", 960, 70, back(clamp(u / 0.3, 0, 1)), STORY_COL[5]); tag("GREATEST IDEA", 620, 400, GOLD, back(id), 60, -0.05); tag("ONE LETTER", 1250, 260, "#fff", back(lt), 80, 0.04); }
  },
  // b6: letter → fur. "Wallace never fought for the credit." / "And our last story? A secret so well kept, it only came out by the fire."
  (sec, t, T) => { const s1 = SL(sec, 1);
    if (t < s1) { push(t, s1, 960, 540, 1.0, 1.06, T); BG.letter(T); const cr = clamp((t - TW(sec, "credit")) / 0.3, 0, 1);
      P.stiltHut(g, 1500, 820, 1.0); ch(760, 1040, 0.72, WALLACE, { expr: "smile", pose: "hold", held: (gg, x, y, uu) => P.book(gg, x, y, uu * 0.2, "DARWINISM", "#2f5a3a", 0) }, 1, T, 7);
      for (let i = 0; i < 3; i++) P.birdwing(g, 300 + i * 500 + 60 * Math.sin(T + i), 220 + 40 * Math.sin(T * 1.3 + i), 0.55, T + i);
      screen(); tag("NO FIGHT", 760, 160, "#fff", back(clamp((t - TW(sec, "fought")) / 0.3, 0, 1)), 90, -0.04); stamp("CREDIT? SHARED", 1350, 300, cr, "#3fbf5a", 0.06, 64);
    } else { const u = t - s1, la = clamp((t - TW(sec, "last")) / 0.3, 0, 1), fi = clamp((t - TW(sec, "fire")) / 0.4, 0, 1), se = clamp((t - TW(sec, "secret")) / 0.3, 0, 1);
      push(u, sec.dur - s1, 960, 560, 1.0, 1.08, T); g.fillStyle = "#1a1420"; g.fillRect(-500, -500, 3000, 2200); P.logWall(g, -400, -400, 2400, 900);
      P.hearth(g, 1250, 920, 1.0, T, 200 + 60 * fi);
      const fg = g.createRadialGradient(1250, 760, 50, 1250, 760, 900); fg.addColorStop(0, `rgba(255,170,80,${0.25 + 0.15 * Math.sin(T * 9)})`); fg.addColorStop(1, "rgba(255,170,80,0)"); g.fillStyle = fg; g.fillRect(-500, -500, 3000, 2200);
      ch(600, 1060, 0.72, JOHN, { expr: "nervous", look: 1 }, 1, T, 3);
      if (se > 0) { g.save(); g.translate(600, 200); g.scale(back(se), back(se)); g.beginPath(); g.roundRect(-60, -10, 120, 100, 14); g.fillStyle = GOLD; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.arc(0, -10, 42, Math.PI, 0); g.lineWidth = 18; g.stroke(); g.fillStyle = P.INK; g.beginPath(); g.arc(0, 35, 12, 0, Math.PI * 2); g.fill(); g.restore(); }
      screen(); pill("LAST STORY · 7 OF 7", 960, 70, back(la), STORY_COL[6]); stamp("TOP SECRET", 600, 420, se, VERM, -0.08, 64); tag("BY THE FIRE", 1250, 280, GOLD, back(fi), 76, 0.04); }
  },
];
void P.logWall;

// ================= OUTRO =================
function outro(sec, t, T) {
  const s1 = SL(sec, 1), s2 = SL(sec, 2), s3 = SL(sec, 3);
  if (t < s1) { // "Seven stories. All of them true."
    screen(); const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); gr.addColorStop(0, "#3a4a9a"); gr.addColorStop(1, NAVY); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const tr = TW(sec, "true");
    for (let k = 0; k < 7; k++) { const x = 200 + k * 253, y = 560 + 10 * Math.sin(T * 2 + k); card(k, x, y, 0.95, T, 0.04 * Math.sin(T + k)); check(x + 70, y - 110, 44, clamp((t - tr + 0.1 - k * 0.07) / 0.25, 0, 1)); }
    bigNum("7", GOLD, "STORIES", back(clamp(t / 0.3, 0, 1)), W / 2, 150, 150); stamp("ALL TRUE", W / 2, 800, clamp((t - tr) / 0.3, 0, 1), "#3fbf5a", -0.05, 90);
  } else if (t < s2) { // "Which one was the craziest? Tell us in the comments."
    const u = t - s1, cm = clamp((t - TW(sec, "comments")) / 0.3, 0, 1); push(u, s2 - s1, W / 2, 540, 1.0, 1.05, T); BG.rhino(T);
    rhino(420, 900, 0.62, T, { expr: "wink", sash: VERM }); ch(960, 1040, 0.6, FASTOLF, { expr: "laugh" }, 1, T, 3); ch(1480, 1040, 0.6, NOWAK, { expr: "grin", look: -1 }, -1, T, 5);
    const bubbles = [["THE RHINO!", 360, 260, 0], ["THE FISH WALL!", 960, 200, 1], ["#7 FOR SURE", 1520, 280, 2]];
    for (const [txt, x, y, i] of bubbles) { const k = back(clamp((u - 0.3 - i * 0.35) / 0.3, 0, 1)); if (k <= 0) continue; g.save(); g.translate(x, y + 6 * Math.sin(T * 3 + i)); g.scale(k, k);
      g.font = "900 48px Montserrat"; const w = g.measureText(txt).width + 80; g.beginPath(); g.roundRect(-w / 2, -55, w, 110, 30); g.moveTo(-30, 50); g.lineTo(-10, 100); g.lineTo(20, 50); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
      g.fillStyle = P.INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 2); g.restore(); }
    screen(); pill("COMMENT BELOW", W / 2, 470, back(cm), TEAL, "#fff", 54);
  } else if (t < s3) { // "And if you love history that sounds made up, subscribe to It Actually Happened."
    const u = t - s2, sb = clamp((t - TW(sec, "subscribe")) / 0.3, 0, 1), click = clamp((t - TW(sec, "subscribe") - 0.5) / 0.3, 0, 1);
    screen(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#22336e"); gr.addColorStop(1, "#0e1540"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { const a = T * 0.25 + (k / 7) * Math.PI * 2; card(k, W / 2 + Math.cos(a) * 780, 500 + Math.sin(a) * 300, 0.6, T, 0.1 * Math.sin(a)); }
    logo(W / 2, 300, 1.6 + 0.04 * Math.sin(T * 3), T);
    g.save(); g.translate(W / 2, 560); const bs = back(sb) * (click > 0 && click < 1 ? 0.92 : 1); g.scale(bs, bs);
    g.beginPath(); g.roundRect(-300, -75, 600, 150, 75); g.fillStyle = click >= 1 ? "#5a5a66" : "#e0202a"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#111"; g.stroke();
    g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(click >= 1 ? "SUBSCRIBED ✓" : "SUBSCRIBE", 0, 4); g.restore();
    if (sb > 0) { const hx = lerp(1500, 1080, ss(clamp((t - TW(sec, "subscribe")) / 0.5, 0, 1))), hy = lerp(900, 600, ss(clamp((t - TW(sec, "subscribe")) / 0.5, 0, 1)));
      g.save(); g.translate(hx, hy); g.rotate(-0.4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineTo(24, 70); g.lineTo(44, 110); g.lineTo(60, 102); g.lineTo(40, 62); g.lineTo(72, 60); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); g.restore();
      if (click > 0) { g.beginPath(); g.arc(1080, 600, 40 + 120 * click, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = `rgba(255,255,255,${1 - click})`; g.stroke(); } }
    tag("HISTORY THAT SOUNDS MADE UP", W / 2, 770, GOLD, back(clamp((t - TW(sec, "history")) / 0.3, 0, 1)), 64);
    void u;
  } else { // "A new true story, every single day." + end hold
    const u = t - s3, ev = clamp((t - TW(sec, "every")) / 0.3, 0, 1); push(u, sec.dur - s3, W / 2, 540, 1.0, 1.05, T); BG.herring(T);
    const flips = Math.floor(clamp(u / 0.45, 0, 6));
    g.save(); g.translate(W / 2, 480); g.scale(1.1, 1.1);
    g.beginPath(); g.roundRect(-200, -230, 400, 460, 24); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.roundRect(-200, -230, 400, 120, [24, 24, 0, 0]); g.fillStyle = VERM; g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DAY", 0, -168);
    g.fillStyle = P.INK; g.font = "900 190px Montserrat"; g.fillText(String(1 + flips), 0, 50);
    const fp = (u / 0.45) % 1; if (flips < 6 && fp < 0.5) { g.save(); g.transform(1, 0, 0, 1 - fp * 2, 0, -110 * fp * 2); g.beginPath(); g.rect(-200, -110, 400, 340); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = P.INK; g.font = "900 190px Montserrat"; g.fillText(String(flips), 0, 50); g.restore(); }
    g.restore();
    ch(360, 1060, 0.6, WALLACE, { expr: "smile", pose: "cheer" }, 1, T, 2); ch(1560, 1060, 0.6, MAU, { expr: "grin", pose: "cheer" }, -1, T, 4); rhino(1180, 1000, 0.42, T, { expr: "happy", sash: VERM }); ch(760, 1060, 0.55, JOHN, { expr: "smile", pose: "cheer" }, 1, T, 7);
    screen(); tag("A NEW TRUE STORY", W / 2, 110, "#fff", back(clamp(u / 0.3, 0, 1)), 80); stamp("EVERY DAY", 1450, 300, ev, VERM, 0.08, 70); logo(1720, 60, 0.8, T);
  }
}

// ================= THUMBNAIL (1920x1080 composition, downscaled to 1280x720) =================
function thumb() {
  const T = 1.3; screen();
  const gr = g.createRadialGradient(1300, 500, 100, 1300, 500, 1300); gr.addColorStop(0, "#ffd36a"); gr.addColorStop(0.5, "#ff7a3a"); gr.addColorStop(1, "#7a1a3a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) { g.save(); g.translate(1350, 560); g.rotate(i * Math.PI / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(1600, -110); g.lineTo(1600, 110); g.closePath(); g.fillStyle = i % 2 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.0)"; g.fill(); g.restore(); }
  ch(1130, 1190, 0.75, ENG(2), { expr: "shock", look: 1, noShadow: true }, 1, T, 2);
  fishWall(980, 2100, 900, 4, T, 0.85);
  rhino(1420, 840, 0.85, T, { expr: "proud", sash: VERM, headUp: 0.2 });
  ch(1780, 960, 0.72, JOHN, { expr: "shock", look: -1 }, -1, T, 3);
  g.save(); g.translate(1750, 190); g.rotate(0.12); qmark(0, 0, 1.2, T, GOLD); g.restore();
  // big text block
  g.save(); g.translate(70, 0); g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = "900 380px Montserrat"; g.lineWidth = 46; g.strokeStyle = "#111"; g.strokeText("7", 30, 300); g.fillStyle = GOLD; g.fillText("7", 30, 300);
  g.font = "900 150px Montserrat"; g.lineWidth = 30; for (const [txt, y, col] of [["TRUE", 230, "#fff"], ["STORIES", 380, "#fff"]]) { g.strokeText(txt, 290, y); g.fillStyle = col; g.fillText(txt, 290, y); }
  g.restore();
  g.save(); g.translate(560, 640); g.rotate(-0.06); g.font = "900 100px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText("THAT SOUND FAKE").width + 80;
  g.beginPath(); g.roundRect(-w / 2, -90, w, 180, 24); g.fillStyle = "#e0202a"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#111"; g.stroke(); g.fillStyle = "#fff"; g.fillText("THAT SOUND FAKE", 0, 6); g.restore();
  logo(420, 880, 1.3, T);
}

// ---------------- frame ----------------
window.renderFrame = (f) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); shakeAmt = 0;
  if (window.THUMB) { thumb(); return true; }
  const T = f / FPS; let sec = SECS[0]; for (const s of SECS) if (f >= s.f0) sec = s;
  const t = T - sec.t0;
  if (sec.kind === "intro") intro(sec, t, T);
  else if (sec.kind === "story") story(sec, t, T);
  else if (sec.kind === "bridge") BR[sec.idx](sec, t, T);
  else outro(sec, t, T);
  if (sec.kind !== "story") { screen(); for (let i = 0; i < 14; i++) { const k = (T * (0.05 + 0.04 * rnd(i, 7)) + rnd(i, 8)) % 1; g.beginPath(); g.arc(rnd(i, 9) * W + 30 * Math.sin(T + i), H - k * (H + 60), 4 + 4 * rnd(i, 10), 0, Math.PI * 2); g.fillStyle = `rgba(255,248,220,${0.35 * Math.sin(k * Math.PI)})`; g.fill(); }
    vignette(0.3); captions(T); if (sec.kind === "bridge" || sec.kind === "outro") { /* in-out flash on section start */ const fl = clamp(1 - t / 0.18, 0, 1); if (fl > 0) { screen(); g.fillStyle = `rgba(255,255,255,${fl * 0.6})`; g.fillRect(0, 0, W, H); } } }
  return true;
};
window.ready = true;
