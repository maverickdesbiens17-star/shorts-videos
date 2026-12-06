// « It Actually Happened » — WEEKLY COMPILATION (long-form, 1920x1080, 30 fps), week of 2026-11-30 → 2026-12-06.
// Renders every frame that is NOT the Shorts: animated intro, 6 narrated bridges, outro, and during each story the painted
// backdrop, left title card (story n/7, title, date, place) and right animated vignette. ffmpeg overlays each vertical Short
// into the centre "screen" (x 672..1248, y 28..1052). window.THUMB = true renders the thumbnail composition.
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
  if (flip < 0 && o.letter) o = { ...o, letterFlip: !o.letterFlip };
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



// ---------------- palette (week 2026-11-30 → 12-06: warm "evening TV" frame, orange caption accent) ----------------
const VERM = "#d8262e", GOLD = "#ffc94a", ULTRA = "#2f4fa8", LEAF = "#4f9e4a", TEAL = "#2fb3a6", CREAM = "#fff4dc", NAVY = "#1c1838", PINK = "#ff5fa2", ACC = "#ff9a2a";
const STORY_COL = ["#6f7d3a", "#2f8ad0", "#9e1b2e", "#a8462a", "#7a4aa8", "#2a3a6a", "#b8222e"];
const OLIVE = "#5f6b3a", PHOS = "#5aff96", CRIM = "#9e1b2e", LAV = "#b98cff", WIGW = "#ece6d6", FEZ = "#b8222e", SUNY = "#ffd86a", NAVYC = "#2a3550", RUSSET = "#a8462a", REDX = "#e0303a", RIVER = "#3a9ad0";
P.SKIES.drought = ["#f0a850", "#f8d48a", "#fff0c8"]; P.SKIES.storm = ["#1e2438", "#3a4462", "#5a6684"];

// ---------------- cast (the week's characters, same designs as in each Short) ----------------
const SK = ["#f5d3b3", "#eec09a", "#f2dcc6", "#d8a47a", "#f0cba8", "#c98f62"];
const TECH = { jacket: "#f2f0ea", tie: "#24345a", pants: "#5a5a66", boots: "#2a2220", hat: "hair", hair: "#2a2220", glasses: true, skin: "#f2dcc6" };
const AGENT = { jacket: "#3a3e48", tie: "#8a1e2e", shirt: true, pants: "#3a3e48", boots: "#1a1416", hat: "fedora", cap: "#4a4a50", band: "#1a1a1a", skin: "#f0cba8" };
const GREEN = { jacket: "#4f5a32", pants: "#4f5a32", boots: "#1f1a14", hat: "boonie", cap: "#5f6b3a", skin: "#d8a47a" };
const PILOT = { jacket: "#7a8060", pants: "#7a8060", boots: "#2a2016", hat: "flight", cap: "#e8e6dc", visor: "#2a3440", skin: "#f2dcc6" };
const OWNER = { jacket: "#6a8a5a", dress: "#6a8a5a", pants: "#6a8a5a", boots: "#3a2a1a", hat: "hair", hair: "#d8d8e0", longHair: "#d8d8e0", skin: "#f0cba8", glasses: true };
const BIDA = { jacket: "#d8452a", pants: "#3a4a6a", boots: "#222", hat: "cap", cap: "#2a5bd7", skin: "#c98f62" };
const LOGGER = { jacket: "#b83a2a", pants: "#3a4a6a", boots: "#4a2a14", hat: "cap", cap: "#e8a040", beard: "#6a4a2a", skin: "#e8b48a" };
const LOTH = { jacket: CRIM, letter: "H", letterCol: "#f6f0dc", letterRim: "#1a1012", stripes: "#f6f0dc", pants: "#8a8a90", boots: "#5a3a24", hat: "hair", hair: "#6a4428", skin: "#f5d3b3" };
const KIDS = (v) => ({ jacket: [CRIM, "#1f2a5a", "#3f7a3a", "#c8782a", "#6a4a8a"][v % 5], letter: ["H", "P", "S", "B", "N"][v % 5], letterCol: "#f6f0dc", letterRim: "#1a1012", stripes: "#f6f0dc",
  pants: "#6a6a72", boots: "#3a2a22", hat: v % 3 === 1 ? "boater" : "hair", cap: "#ecd28a", band: "#1f2a5a", hair: ["#3a2a20", "#8a5a3a", "#c8a060", "#2a2020", "#6a4428"][v % 5], skin: SK[v % 6] });
const CLERK = { jacket: "#7a1f2a", pants: "#2a2028", boots: "#1a1414", hat: "tudor", cap: "#1c1820", plume: "#f4f0e6", band: "#e8c040", ruff: "#f6f2e8", beard: "#4a2a1a", moustache: "#4a2a1a", skin: "#f0c8a8", build: "stout" };
const BAKER = { jacket: "#f2ead8", pants: "#6a5a4a", boots: "#3a2a1a", hat: "baker", cap: "#fbf8f0", moustache: "#a85a2a", hair: "#a85a2a", skin: "#e8b890", build: "stout" };
const WIFE = { jacket: "#3a6a4a", dress: "#3a6a4a", pants: "#3a6a4a", boots: "#2a1a14", hat: "coif", cap: "#f6f2e8", hair: "#8a4a2a", skin: "#f2cfb0" };
const LEOTI = { jacket: "#2f5f7f", dress: "#2f5f7f", pants: "#2f5f7f", boots: "#2a1a14", hat: "picture", cap: "#2a2438", flowers: "#e8708a", plume: "#f6ecd8", pin: 1, pinHead: LAV, hair: "#6a3a1a", skin: "#f2cfb0", tie: "#f6ecd8", shirt: "#fffaf0" };
const MASHER = { jacket: "#a8783a", pants: "#5a4a3a", boots: "#2a1a10", hat: "boater", cap: "#ecd28a", band: "#c8323a", moustache: "#2a1a10", skin: "#e8b890", tie: "#c8323a", shirt: "#fff" };
const OLDM = { jacket: "#4a4a5a", pants: "#3a3a44", boots: "#1a1a1a", hat: "bowler", cap: "#2a2630", moustache: "#e0e0e0", hair: "#d8d8d8", sideburns: "#d8d8d8", skin: "#f0c8a8", tie: "#6a2a3a", shirt: "#fff" };
const FLAPPER = { jacket: "#3fa89a", dress: "#3fa89a", pants: "#3fa89a", boots: "#2a1a14", hat: "hair", hair: "#1c1418", skin: "#f4d2b8" };
const JUDGE = { jacket: "#1c1c24", dress: "#1c1c24", pants: "#1c1c24", boots: "#111", hat: "wig", cap: WIGW, tie: "#f6f6f6", shirt: "#f6f6f6", skin: "#f2d2b8" };
const BARR = { ...JUDGE, skin: "#e8b896", glasses: true, cap: "#f0ece0" };
const TAXMAN = { jacket: "#4a4e58", tie: "#8a1e2e", shirt: "#f6f3ea", pants: "#4a4e58", boots: "#1a1416", hat: "bowler", cap: "#1f1c22", moustache: "#3a2a20", skin: "#f0cba8", build: "stout" };
const GIRL = { jacket: "#3a8aa0", dress: "#3a8aa0", pants: "#3a8aa0", boots: "#5a3a24", hat: "hair", hair: "#2a1a10", longHair: "#2a1a10", skin: "#e0b088", build: "kid" };
const BOY = { jacket: "#f2ead8", pants: "#6a5a44", boots: "#5a3a24", hat: "hair", hair: "#1e1410", skin: "#d8a478", build: "kid" };
const COP = { jacket: NAVYC, pants: NAVYC, boots: "#111", hat: "fez", cap: "#9a1a24", moustache: "#1a1410", skin: "#d0a074", build: "stout", tie: "#1a1a2a", shirt: "#e8e4dc" };
const SHEIKH = { jacket: "#6a5a3a", dress: "#6a5a3a", pants: "#6a5a3a", boots: "#3a2a1a", hat: "turban", cap: "#f6f2e8", knot: "#a8323a", beard: "#e8e4dc", moustache: "#e8e4dc", skin: "#d8a878" };

// held props (drawn in the character's hand: (gg, x, y, u))
const yoHeld = (T, r = 18, col = FEZ, expr = null) => (gg, x, y, u) => { const L = 70 * u, k = 0.5 + 0.5 * Math.sin(T * 5); P.yoyo(gg, x, y + 8 * u + L * k, r * u, { str: [x, y], spin: T * 14, col, rim: SUNY, expr }); };
const pinHeld = (T) => (gg, x, y, u) => P.hatpin(gg, x, y, 150, -1.35, LAV, (T * 0.9) % 1.3, u / 2.4);
const bunHeld = (r = 18, expr = "happy") => (gg, x, y, u) => P.bun(gg, x, y - r * u * 0.3, r * u, 0, { expr });
const fishHeld = (T) => (gg, x, y, u) => P.goldfish(gg, x, y - 10 * u, 0.32 * u, -1.2, T, { flop: 1, scared: 1 });
const gavelHeld = (T) => (gg, x, y, u) => { gg.save(); gg.translate(x, y); gg.rotate(-0.6 + 0.5 * Math.max(0, Math.sin(T * 6))); P.gavel(gg, 0, 0, 0.12 * u, 1, false); gg.restore(); };

// ---------------- backdrops (one painted world per story, wide 1920 framing) ----------------
const SKY = (top, bot, y0 = -200, y1 = 700) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-1500, -1500, 5000, 4000); };
function sun(x, y, r, col = "#fff2c8") { const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
function birds(T, x0, y0, n = 3, span = 2200) { for (let i = 0; i < n; i++) { const x = x0 + ((T * 60 + i * 160) % span) - 200, y = y0 + i * 40 + 10 * Math.sin(T * 3 + i), f = 14 * Math.sin(T * 12 + i * 2);
  g.beginPath(); g.moveTo(x - 22, y - f); g.quadraticCurveTo(x - 10, y - 8, x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y - f); g.lineWidth = 5; g.strokeStyle = P.INK; g.lineCap = "round"; g.stroke(); } }
function townThumb(gg, x, y, w, h) { gg.save(); gg.translate(x, y); gg.scale(w / 1080, h / 900); gg.translate(0, -560);
  const gr = gg.createLinearGradient(0, 560, 0, 1460); gr.addColorStop(0, "#6ab0e8"); gr.addColorStop(1, "#f6e2b0"); gg.fillStyle = gr; gg.fillRect(0, 560, 1080, 900);
  for (let i = 0; i < 6; i++) P.redwood(gg, i * 200, 1150, 520, 0, {}); P.ground(gg, -100, 1200, 1150, "#6ab04a"); P.river(gg, -100, 1200, 1280, 200, 0, RIVER);
  P.cottage(gg, 200, 1200, 0.8, 0, {}); P.postOffice(gg, 560, 1230, 0.8, 0); P.cottage(gg, 900, 1200, 0.75, 0, { col: "#cfe2f2", roof: "#4a5a7a" }); gg.restore(); }
function dormWall(T, wall = "#7a2230") { g.fillStyle = wall; g.fillRect(-500, -500, 3000, 2200);
  for (let x = -400; x < 2400; x += 120) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, -500, 60, 2200); }
  g.fillStyle = "#5a3a22"; g.fillRect(-500, 800, 3000, 600); g.fillStyle = "#3a2414"; g.fillRect(-500, 800, 3000, 16);
  const pen = [["HARVARD", CRIM], ["PENN", "#1f2a5a"], ["M.I.T.", "#8a8f98"], ["CLARK", "#c8202a"], ["YALE", "#1f3a8a"], ["PRINCETON", "#e07a20"]];
  pen.forEach(([t_, c], i) => P.pennant(g, -40 + i * 340, 140 + (i % 2) * 90, 380, t_, c, "#f6f0dc", T + i, 0.06 * (i % 2 ? 1 : -1))); }
const BG = {
  spy(T, hy = 760) { SKY("#0e2a26", "#3a6a4a", -200, hy); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(200,255,200,${0.3 + 0.3 * Math.sin(T * 3 + i)})`; g.beginPath(); g.arc(rnd(i, 1) * 1920, rnd(i, 2) * 500, 3, 0, Math.PI * 2); g.fill(); }
    P.jungle(g, hy + 40, T, ["#123a2a", "#1f5a3a", "#2f7a46"], 1, -300, 2300); g.fillStyle = "#6a4a2a"; g.beginPath(); g.moveTo(-300, H + 100); g.quadraticCurveTo(900, hy + 20, 2300, hy - 20); g.lineTo(2300, H + 300); g.closePath(); g.fill();
    g.fillStyle = "#7a5a34"; g.beginPath(); g.moveTo(200, H + 100); g.quadraticCurveTo(1000, hy + 80, 2300, hy + 60); g.lineTo(2300, hy + 140); g.quadraticCurveTo(1100, hy + 200, 700, H + 100); g.closePath(); g.fill(); },
  town(T, hy = 760) { SKY("#5aa8e8", "#f6e2b0", -200, hy); sun(1700, 160, 70, "#fff4d8"); P.cloud(g, 200 + T * 12, 120, 1.0); P.cloud(g, 1250 - T * 8, 90, 0.8);
    for (let i = 0; i < 12; i++) P.redwood(g, -80 + i * 180 + rnd(i, 3) * 40, hy + 20, 560 + rnd(i, 4) * 180, T, { col: "#3a6a4a" });
    P.ground(g, -400, 2400, hy, "#6ab04a"); P.river(g, -400, 2400, hy + 150, 150, T, RIVER);
    P.cottage(g, 160, hy + 60, 0.7, T, { col: "#f2e2c0", roof: "#9a4a2e" }); P.postOffice(g, 1760, hy + 70, 0.7, T); birds(T, 100, 220, 3); },
  fish(T) { dormWall(T); },
  bun(T, hy = 900) { SKY("#9ab8d8", "#f2e6c8", -200, hy - 300); P.cloud(g, 300 + T * 10, 90, 0.9); P.tudorStreet(g, hy, T, { x0: -300, x1: 2300, seed: 2 });
    g.fillStyle = "#8a8478"; g.fillRect(-400, hy, 2800, 400); for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse((i % 15) * 140 + (Math.floor(i / 15) % 2) * 70, hy + 30 + Math.floor(i / 15) * 45, 56, 16, 0, 0, Math.PI * 2); g.fillStyle = "#9a9488"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#5a554c"; g.stroke(); } },
  hatpin(T, hy = 920, dusk = 0) { SKY(dusk ? "#2b2f6b" : "#8ab8e0", dusk ? "#f0906a" : "#f2e8d8", -200, hy - 300);
    g.save(); g.translate(-160, 0); P.brownstones(g, hy, T, 3, dusk); g.restore(); g.save(); g.translate(1100, 0); P.brownstones(g, hy, T, 6, dusk); g.restore();
    g.fillStyle = "#8a8a8a"; g.fillRect(-400, hy, 2800, 400); g.fillStyle = "#b8b4aa"; g.fillRect(-400, hy, 2800, 30);
    for (const x of [140, 1780]) P.gaslamp(g, x, hy + 20, 0.9, T, dusk ? 1 : 0); },
  court(T) { P.courtroom(g, T, { W: 1920, H: 1080, benchY: 1300, bench: false });
    for (let i = 9; i < 12; i++) { const x = i * 180; g.beginPath(); g.roundRect(x + 18, 120, 144, 420, 10); g.fillStyle = "#6e4628"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#3a2010"; g.stroke(); g.beginPath(); g.roundRect(x + 18, 580, 144, 330, 10); g.fillStyle = "#6e4628"; g.fill(); g.stroke(); } },
  yoyo(T, hy = 760, dusk = 0) { screen(); P.sky(g, W, H, "drought", 0.75); sun(1600, 170, 80, "#fff4c8");
    g.save(); g.translate(-520, 0); P.damascus(g, hy, T, { dusk }); g.restore(); g.save(); g.translate(720, 0); P.damascus(g, hy, T, { dusk }); g.restore();
    P.crackedEarth(g, hy, T, { dry: 1, W: 1920 }); },
};
const EXTRA = {
  spy(T) { for (let i = 0; i < 2; i++) P.dropping(g, 300 + i * 1300, 1000, 0.8, i ? "dog" : "tiger", T + i, { antenna: 1 }); P.radioRings(g, 300, 880, T, PHOS, 3, 160); },
  town(T) { P.townSign(g, 230, 1010, 0.55, "BRIDGEVILLE", ""); P.forSale(g, 1700, 1060, 0.6, T, { txt: "FOR SALE", pop: 1 }); },
  fish(T) { P.fishbowl(g, 260, 1000, 150, T, 3, 0.8); P.fishbowl(g, 1660, 1000, 130, T, 2, 0.75); },
  bun(T) { P.marketStall && 0; for (let i = 0; i < 4; i++) P.bun(g, 150 + i * 120 + (i > 1 ? 1350 : 0), 1000 + 8 * Math.sin(T * 3 + i), 50, T, { expr: ["happy", "wink", "smug", "happy"][i] }); },
  hatpin(T) { P.hatpin(g, 80, 1060, 700, -0.5, LAV, (T * 0.9) % 1.3, 1.0); },
  court(T) { P.crispTube(g, 260, 1080, 0.55, T, { label: "CRISPS", tilt: 0.05 * Math.sin(T) }); P.potato(g, 1680, 980, 0.6, T, {}); },
  yoyo(T) { for (let i = 0; i < 3; i++) P.yoyo(g, 220 + i * 120, 1010 - 30 * Math.abs(Math.sin(T * 3 + i)), 36, { spin: T * 8 + i, col: [FEZ, "#2f7ad8", "#3fae5a"][i], rim: SUNY }); },
};

// ---------------- labels & small helpers ----------------
function noSign(x, y, r, k) { if (k <= 0) return; g.save(); g.translate(x, y); const s = back(k); g.scale(s, s); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke();
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.7); g.lineTo(r * 0.7, r * 0.7); g.lineWidth = r * 0.22; g.strokeStyle = P.INK; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = REDX; g.stroke(); g.restore(); }
function headline(x, y, k, head, sub, mast = "THE DAILY WORLD", rot = -0.05, w = 700) { if (k <= 0) return; g.save(); g.translate(x, y); const kk = clamp(k, 0, 1); g.rotate(rot + (1 - kk) * 6); g.scale(lerp(0.1, 1, easeOut(kk)), lerp(0.1, 1, easeOut(kk)));
  P.newspaper(g, 0, 0, w, 0, head, sub, mast); g.restore(); }
function rainfall(T, k = 1, col = "rgba(170,210,255,0.7)") { if (k <= 0) return; g.save(); g.strokeStyle = col; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 160 * k; i++) { const x = (rnd(i, 1) * 2200 - 100 + T * 120) % 2100 - 100, y = ((rnd(i, 2) * 1300 + T * 1400 * (0.8 + 0.4 * rnd(i, 3))) % 1300) - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 40); g.stroke(); } g.restore(); }
function calCard(x, y, s, top, big, col = VERM, k = 1) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s * back(k), s * back(k));
  g.beginPath(); g.roundRect(-150, -170, 300, 340, 20); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke();
  g.beginPath(); g.roundRect(-150, -170, 300, 90, [20, 20, 0, 0]); g.fillStyle = col; g.fill(); g.stroke();
  g.fillStyle = "#fff"; g.font = "900 50px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(top, 0, -124);
  g.fillStyle = P.INK; let fs = 130; g.font = `900 ${fs}px Montserrat`; while (g.measureText(big).width > 260) { fs -= 6; g.font = `900 ${fs}px Montserrat`; } g.fillText(big, 0, 40); g.restore(); }
function spotlight(x, y, r, a = 0.4) { const sg = g.createRadialGradient(x, y, 30, x, y, r); sg.addColorStop(0, `rgba(255,240,190,${a})`); sg.addColorStop(1, "rgba(255,240,190,0)"); g.fillStyle = sg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function coinsRain(T, t, n = 40) { for (let i = 0; i < n; i++) { const k = (t * (0.5 + 0.4 * rnd(i, 1)) + rnd(i, 2)) % 1, x = rnd(i, 3) * 1920, y = -60 + k * 1200; g.save(); g.translate(x, y); g.scale(Math.cos(T * 6 + i), 1);
  g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fillStyle = GOLD; g.fill(); g.lineWidth = 5; g.strokeStyle = P.INK; g.stroke(); g.fillStyle = "#b8861a"; g.font = "900 34px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("£", 0, 2); g.restore(); } }
function lawDoc(x, y, s, T, hi = 0, write = 1) { g.save(); g.translate(x, y); g.rotate(-0.04); g.scale(s, s);
  g.beginPath(); g.roundRect(-300, -380, 600, 760, 14); g.fillStyle = "#f6ecd0"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
  g.fillStyle = P.INK; g.font = "900 64px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("THE LAW", 0, -300);
  const words = ["NO", "HATPIN", "MAY", "STICK", "OUT", "MORE", "THAN", "HALF", "AN", "INCH"]; g.font = "700 46px Georgia, serif"; g.textAlign = "left";
  let cx = -250, cy = -190; words.forEach((w_, i) => { if (i / words.length > write) return; const ww = g.measureText(w_ + " ").width; if (cx + ww > 260) { cx = -250; cy += 76; }
    if (hi > 0 && (w_ === "HATPIN" || w_ === "INCH")) { g.fillStyle = `rgba(255,220,60,${0.8 * hi})`; g.fillRect(cx - 6, cy - 30, ww - 6, 60); }
    g.fillStyle = P.INK; g.fillText(w_, cx, cy); cx += ww; });
  g.beginPath(); g.arc(170, 280, 60, 0, Math.PI * 2); g.fillStyle = "#b8202a"; g.fill(); g.lineWidth = 6; g.stroke(); g.restore(); }

// ---------------- mini story icons (cards in the intro/outro) ----------------
function icon(k, x, y, s, T) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (k === 0) { P.dropping(g, 0, 70, 0.55, "tiger", T, { antenna: 1, eyes: ((T % 3) < 0.3) ? "wink" : "open" }); }
  else if (k === 1) { townThumb(g, -104, -80, 208, 180); P.priceTag(g, 50, 0, 0.35, T, "SOLD!", { col: "#38e07a", rot: 0.1 }); }
  else if (k === 2) { g.fillStyle = "rgba(160,220,255,0.5)"; g.fillRect(-110, -110, 220, 220); P.goldfish(g, 0, 10, 0.9, 0.15 * Math.sin(T * 2), T, {}); }
  else if (k === 3) { P.bun(g, 0, 20, 70, T, { expr: ((T % 3) < 0.3) ? "wink" : "happy" }); }
  else if (k === 4) { P.hatpin(g, -90, 80, 260, -0.75, LAV, (T * 0.9) % 1.3, 0.45); }
  else if (k === 5) { P.crispTube(g, 0, 95, 0.36, T, { label: "CRISPS", tilt: 0.08 * Math.sin(T * 2) }); }
  else if (k === 6) { P.yoyo(g, 0, 20 + 20 * Math.sin(T * 4), 62, { str: [0, -110], spin: T * 10, col: FEZ, rim: SUNY, expr: "happy" }); }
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
const KEY = /^(spy|gadget|fake|tiger|poop|town|sold|internet|country|banned|yoyos|rain|seven|true|strange|made|end|last|twist|sensors|secret|program|air|spies|gadgets|whole|headlines|world|global|show|1939|viral|goldfish|two|months|students|anything|headline|bun|lost|year|ban|special|problem|wrong|hatpins|1920s|short|small|hats|lesson|laws|smart|words|judges|crisp|pringles|tax|one|hundred|million|pounds|toy|blamed|stopping|stories|craziest|comments|subscribe|it|actually|happened|new|every|day)$/;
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
//RIGHTVIG
function story(sec, t, T) {
  const k = sec.idx, th = sec.theme;
  cam(W / 2 + 40 * Math.sin(T * 0.05), H / 2, 1.04 + 0.02 * Math.sin(T * 0.07), 0, T); BG[th](T);
  if (EXTRA[th]) EXTRA[th](T);
  screen(); g.fillStyle = "rgba(10,12,30,0.22)"; g.fillRect(0, 0, W, H); vignette(0.45);
  // the "screen" the Short plays in
  screen(); g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.roundRect(SCR.x - 12 + 14, SCR.y - 12 + 16, SCR.w + 24, SCR.h + 24, 20); g.fill();
  g.beginPath(); g.roundRect(SCR.x - 12, SCR.y - 12, SCR.w + 24, SCR.h + 24, 20); g.fillStyle = "#111"; g.fill(); g.lineWidth = 6; g.strokeStyle = STORY_COL[k]; g.stroke();
  g.fillStyle = "#0a0a12"; g.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
  sidePanel(sec, t, T);
}


function rightVignette(k, t, T) {
  const cx = 1585;
  g.save(); g.beginPath(); g.arc(cx, 560, 290, 0, Math.PI * 2); g.fillStyle = "rgba(255,250,235,0.18)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.35)"; g.stroke(); g.restore();
  const clipDisc = (fill) => { g.save(); g.beginPath(); g.arc(cx, 560, 288, 0, Math.PI * 2); g.clip(); fill(); g.restore(); };
  if (k === 0) clipDisc(() => { const gr = g.createLinearGradient(0, 270, 0, 850); gr.addColorStop(0, "#0e2a26"); gr.addColorStop(1, "#3a6a4a"); g.fillStyle = gr; g.fillRect(cx - 300, 260, 600, 620);
    P.jungle(g, 760, T, ["#123a2a", "#1f5a3a", "#2f7a46"], 0.6, cx - 340, cx + 340); g.fillStyle = "#7a5a34"; g.fillRect(cx - 300, 730, 600, 200);
    P.tiger(g, cx - 420 + ((T * 70) % 900), 800, 0.6, T, { look: "sniff" }); P.dropping(g, cx + 100, 820, 1.3, "tiger", T, { antenna: 1, eyes: ((T % 2.5) < 0.3) ? "wink" : "open" });
    P.radioRings(g, cx + 100, 820 - 236 * 1.3, T, PHOS, 3, 150); });
  else if (k === 1) { clipDisc(() => townThumb(g, cx - 300, 270, 600, 560)); P.priceTag(g, cx + 120, 420 + 10 * Math.sin(T * 2), 0.8, T, ((T % 4) < 2) ? "$1.77M" : "$700K", { col: "#ffe14a", rot: 0.08 });
    P.cursorArrow(g, cx - 40 + 30 * Math.sin(T * 1.3), 600 + 20 * Math.cos(T * 1.7), 0.9, ((T * 0.7) % 1) < 0.25 ? 1 : 0); P.townSign(g, cx - 150, 760, 0.5, "BRIDGEVILLE", ""); }
  else if (k === 2) { P.fishbowl(g, cx + 160, 840, 120, T, 3, 0.8);
    ch(cx - 110, 900, 0.56, LOTH, { expr: talk(T, "gulp", "grin"), pose: "hold", held: fishHeld(T) }, 1, T, 3);
    P.goldfish(g, cx + 60 + 80 * Math.sin(T * 2), 360 - 60 * Math.abs(Math.sin(T * 2)), 0.6, Math.sin(T * 2), T, { flop: 1 }); }
  else if (k === 3) { ch(cx - 130, 900, 0.56, BAKER, { expr: "smirk", pose: "point", pointUp: true }, 1, T, 3);
    P.bun(g, cx + 130, 600 + 12 * Math.sin(T * 2.5), 90, T, { expr: ((T % 3) < 1.5) ? "shock" : "scared", glow: 0.5 + 0.5 * Math.sin(T * 3) }); noSign(cx + 130, 600, 130, 1); }
  else if (k === 4) { ch(cx + 170, 900, 0.5, MASHER, { expr: "shock", look: -1 }, -1, T, 4);
    ch(cx - 90, 900, 0.56, LEOTI, { expr: "stern", pose: "point", pointUp: true, held: pinHeld(T) }, 1, T, 3); }
  else if (k === 5) { ch(cx - 130, 900, 0.56, JUDGE, { expr: talk(T, "stern", "deadpan"), pose: "point" }, 1, T, 3);
    P.crispTube(g, cx + 160, 860, 0.55, T, { label: "CRISPS", tilt: 0.05 * Math.sin(T * 2) }); P.gavel(g, cx + 40, 520, 0.6, Math.max(0, Math.sin(T * 3))); }
  else if (k === 6) clipDisc(() => { const gr = g.createLinearGradient(0, 270, 0, 850); gr.addColorStop(0, "#f0a850"); gr.addColorStop(1, "#fff0c8"); g.fillStyle = gr; g.fillRect(cx - 300, 260, 600, 620);
    g.fillStyle = "#d8a45a"; g.fillRect(cx - 300, 760, 600, 200); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx - 280 + i * 100, 780); g.lineTo(cx - 240 + i * 100, 830); g.lineTo(cx - 270 + i * 100, 870); g.lineWidth = 4; g.strokeStyle = "#8a5a2a"; g.stroke(); }
    ch(cx - 60, 900, 0.55, GIRL, { expr: "grin", pose: "point", held: yoHeld(T, 22) }, 1, T, 3); P.rainGauge(g, cx + 190, 860, 300, 0.05, T); });
}

// ================= INTRO =================
function intro(sec, t, T) {
  const s1 = SL(sec, 1), s2 = SL(sec, 2), s3 = SL(sec, 3), s4 = SL(sec, 4);
  if (t < s1) { // "A spy gadget made of fake tiger poop."
    push(t, s1, W / 2, 560, 1.0, 1.1, T); BG.spy(T);
    const fk = clamp((t - TW(sec, "fake")) / 0.3, 0, 1), tg = clamp((t - TW(sec, "tiger")) / 0.3, 0, 1);
    P.tiger(g, lerp(-500, 520, ss(clamp(t / 2.2, 0, 1))), 1000, 0.95, T, { look: tg > 0.5 ? "sniff" : "calm" });
    P.dropping(g, 1250, 1010, 3.0, "tiger", T, { antenna: clamp((t - 0.3) / 0.5, 0, 1), eyes: t > TW(sec, "poop") ? "wink" : "open", shine: 1, flies: 1 });
    P.radioRings(g, 1250, 1010 - 236 * 3.0, T, PHOS, 3, 300);
    screen(); tag("SPY GADGET", 560, 150, "#fff", back(clamp((t - TW(sec, "spy")) / 0.3, 0, 1)), 100, -0.05); stamp("FAKE TIGER POOP", 1300, 170, fk, "#7a4a1a", 0.06, 80); logo(1720, 1020, 0.7, T);
  } else if (t < s2) { // "A whole American town, sold on the internet."
    const u = t - s1, so = clamp((t - TW(sec, "sold")) / 0.3, 0, 1), it = clamp((t - TW(sec, "internet")) / 0.4, 0, 1);
    push(u, s2 - s1, W / 2, 540, 1.04, 1.0, T); BG.town(T);
    P.cottage(g, 760, 820, 0.9, T, {}); P.townSign(g, 420, 980, 0.8, "BRIDGEVILLE", "");
    P.crt(g, 1420, 980, lerp(0.2, 0.95, back(it)), T, (gg, x, y, w, h) => P.auctionPage(gg, x, y, w, h, T, { thumb: townThumb, bid: "$1,770,000", time: "SOLD", sold: so }));
    if (it > 0.5) P.cursorArrow(g, 1500 + 40 * Math.sin(T * 2), 760, 1.0, so > 0.5 && so < 1 ? 1 : 0);
    screen(); tag("A WHOLE TOWN", 600, 150, GOLD, back(clamp(u / 0.3, 0, 1)), 110, -0.04); stamp("SOLD!", 1420, 200, so, "#1e9a3a", 0.08, 100);
  } else if (t < s3) { // "And a country that banned yo-yos... to make it rain."
    const u = t - s2, bn = clamp((t - TW(sec, "banned")) / 0.3, 0, 1), rn = clamp((t - TW(sec, "rain")) / 0.6, 0, 1);
    push(u, s3 - s2, W / 2, 540, 1.0, 1.07, T); BG.yoyo(T, 760, rn * 0.6);
    if (rn > 0) { screen(); g.fillStyle = `rgba(30,36,60,${0.45 * rn})`; g.fillRect(0, 0, W, H); P.stormClouds(g, T, rn, 60, "#4a5470"); g.save(); g.translate(1100, 0); P.stormClouds(g, T, rn, 80, "#4a5470"); g.restore(); rainfall(T, rn); cam(W / 2, 540, 1.0 + 0.07 * ss(clamp(u / (s3 - s2), 0, 1)), 0, T); }
    ch(560, 1060, 0.66, COP, { expr: bn > 0.5 ? "stern" : "neutral", pose: "point" }, 1, T, 3);
    ch(1340, 1060, 0.56, GIRL, { expr: bn > 0.5 ? "shock" : "grin", pose: "point", held: yoHeld(T, 22) }, -1, T, 5);
    P.yoyo(g, 960, 470 + 30 * Math.sin(T * 5), 120, { str: [960, 200], spin: T * 12, col: FEZ, rim: SUNY, expr: bn > 0.5 ? "scared" : "happy" }); noSign(960, 470, 190, bn);
    screen(); stamp("BANNED", 420, 170, bn, REDX, -0.08, 90); tag("TO MAKE IT RAIN?!", 1400, 170, "#9fdcff", back(rn), 80, 0.05);
  } else if (t < s4) { // "Here are seven true stories so strange, they sound completely made up."
    const u = t - s3, st = clamp((t - TW(sec, "true")) / 0.3, 0, 1), mu = clamp((t - TW(sec, "made")) / 0.3, 0, 1);
    screen(); const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); gr.addColorStop(0, "#6a3a5a"); gr.addColorStop(1, NAVY); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * Math.PI / 12 + T * 0.1); g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -90); g.lineTo(1400, 90); g.closePath(); g.fillStyle = i % 2 ? "rgba(255,255,255,0.04)" : "rgba(255,154,42,0.06)"; g.fill(); g.restore(); }
    for (let k = 0; k < 7; k++) { const kk = back(clamp((u - 0.15 - k * 0.12) / 0.35, 0, 1)), a = (k - 3) * 0.16; if (kk <= 0) continue;
      card(k, W / 2 + (k - 3) * 230 * kk, 610 + Math.abs(k - 3) * 24 + 8 * Math.sin(T * 2 + k), 0.95, T, a * kk); }
    bigNum("7", ACC, null, back(clamp(u / 0.3, 0, 1)), W / 2, 170, 210);
    stamp("TRUE", 420, 230, st, "#3fbf5a", -0.15, 90); stamp("MADE UP?", 1500, 230, mu, VERM, 0.1, 80);
  } else { // "Stay until the end. The last one has the biggest twist."
    const u = t - s4, la = clamp((t - TW(sec, "last")) / 0.4, 0, 1), tw = clamp((t - TW(sec, "twist")) / 0.3, 0, 1);
    screen(); g.fillStyle = "#1a1430"; g.fillRect(0, 0, W, H);
    const sx = lerp(W / 2, 1720, ss(la)); spotlight(sx, 540, 400, 0.45);
    for (let k = 0; k < 7; k++) { const x = 200 + k * 253, dim = k < 6 ? la * 0.5 : 0; card(k, x, 560 + 10 * Math.sin(T * 2 + k), k === 6 ? 1 + 0.25 * ss(la) : 0.95, T, 0, k === 6 ? 1 : 0);
      if (dim > 0) { g.fillStyle = `rgba(26,20,48,${dim})`; g.fillRect(x - 130, 400, 260, 330); } }
    screen(); tag("STAY TILL THE END", W / 2, 170, "#fff", back(clamp(u / 0.3, 0, 1)), 96); stamp("BIGGEST TWIST", 1450, 860, tw, VERM, -0.08, 70);
  }
}

// ================= BRIDGES =================
const nextPill = (u, n, txt) => pill(txt || `NEXT · STORY ${n}`, 960, 70, back(clamp(u / 0.3, 0, 1)), STORY_COL[n - 1]);
const BR = [
  // b1: spy → town
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "Those sensors were part of a secret program to watch jungle supply trails from the air."
      push(t, s1, W / 2, 540, 1.0, 1.07, T); BG.spy(T); screen(); g.fillStyle = "rgba(5,10,30,0.45)"; g.fillRect(0, 0, W, H); cam(W / 2, 540, 1.0 + 0.07 * (t / s1), 0, T);
      const sc = clamp((t - TW(sec, "secret")) / 0.3, 0, 1), tr = clamp((t - TW(sec, "trails")) / 0.4, 0, 1), ai = clamp((t - TW(sec, "air")) / 0.5, 0, 1);
      P.truck(g, lerp(-400, 1100, clamp(t / s1, 0, 1)), 940, 0.75, T, { lights: 1, star: false, col: "#4a4e3a", canvas: "#5a5a42" });
      P.dropping(g, 1500, 1010, 1.8, "tiger", T, { antenna: 1 }); P.radioRings(g, 1500, 1010 - 236 * 1.8, T, PHOS, 4, 260 + 200 * ai);
      if (ai > 0) P.plane(g, lerp(2200, 1200, ss(ai)), 240, 0.8, T, { dir: -1 });
      screen(); stamp("SECRET PROGRAM", 560, 150, sc, VERM, -0.06, 70); tag("SUPPLY TRAILS", 700, 700, GOLD, back(tr), 64, -0.03); tag("FROM THE AIR", 1380, 380, "#fff", back(ai), 70, 0.05);
    } else if (t < s2) { // "Spies hid their gadgets in the last place anyone would look."
      const u = t - s1, op = clamp((t - TW(sec, "gadgets")) / 0.6, 0, 1), lk = clamp((t - TW(sec, "look")) / 0.3, 0, 1);
      push(u, s2 - s1, W / 2, 540, 1.0, 1.06, T); g.fillStyle = "#2a3038"; g.fillRect(-500, -500, 3000, 2200); g.fillStyle = "#4a5260"; g.fillRect(-500, 780, 3000, 600);
      spotlight(960, 560, 520, 0.4); g.beginPath(); g.roundRect(560, 700, 800, 90, 12); g.fillStyle = "#6a5a4a"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
      P.dropping(g, 960, 700, 1.25, "tiger", T, { open: op, antenna: op, shine: 1 });
      ch(360, 1060, 0.66, AGENT, { expr: "smirk", pose: "point" }, 1, T, 3); ch(1560, 1060, 0.66, TECH, { expr: lk > 0.5 ? "pained" : "nervous" }, -1, T, 5);
      screen(); tag("SPIES", 360, 200, "#fff", back(clamp(u / 0.3, 0, 1)), 90, -0.05); stamp("LAST PLACE TO LOOK", 1250, 170, lk, "#7a4a1a", 0.05, 64);
    } else { // "Next, a whole town was sold in the most public place of all: the internet."
      const u = t - s2, so = clamp((t - TW(sec, "sold")) / 0.4, 0, 1), it = clamp((t - TW(sec, "internet")) / 0.3, 0, 1);
      push(u, sec.dur - s2, W / 2, 540, 1.0, 1.06, T); g.fillStyle = "#2a3a5a"; g.fillRect(-500, -500, 3000, 2200); g.fillStyle = "#6a4a2a"; g.fillRect(-500, 860, 3000, 400);
      P.crt(g, 960, 1000, 1.25, T, (gg, x, y, w, h) => P.auctionPage(gg, x, y, w, h, T, { thumb: townThumb, bid: so > 0.5 ? "$1,770,000" : "$0.99", time: "10 days", press: so > 0 && so < 1 ? 1 : 0 }));
      P.cursorArrow(g, lerp(1600, 1080, ss(so)), lerp(900, 700, ss(so)), 1.2, so > 0.6 && so < 1 ? 1 : 0);
      ch(300, 1060, 0.62, BIDA, { expr: "shock", pose: "point" }, 1, T, 3);
      screen(); nextPill(u, 2); tag("A WHOLE TOWN", 1560, 300, GOLD, back(clamp((t - TW(sec, "town")) / 0.3, 0, 1)), 72, 0.05); tag("THE INTERNET", 1560, 470, "#9fdcff", back(it), 72, 0.03);
    }
  },
  // b2: town → goldfish
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "Bridgeville made headlines all over the world."
      push(t, s1, W / 2, 540, 1.0, 1.06, T); screen(); const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); gr.addColorStop(0, "#2a4a8a"); gr.addColorStop(1, "#0e1540"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      P.stars(g, T, 80, 1080, 3, W); cam(W / 2, 540, 1.0 + 0.06 * (t / s1), 0, T);
      P.globe(g, 960, 560, 260, T * 0.5);
      const heads = [["TOWN SOLD!", 380, 330, -0.08], ["BUY A TOWN?", 1540, 330, 0.07], ["$1.77M BID", 400, 760, 0.05], ["POP. 25", 1520, 760, -0.06]];
      heads.forEach(([h_, x, y, r], i) => headline(x, y, clamp((t - 0.2 - i * 0.45) / 0.4, 0, 1), h_, "BRIDGEVILLE, CALIFORNIA", ["THE DAILY WORLD", "LONDON GAZETTE", "TOKYO TIMES", "LE JOURNAL"][i], r, 440));
      screen(); tag("WORLD NEWS", W / 2, 70, GOLD, back(clamp((t - TW(sec, "world")) / 0.3, 0, 1)), 70);
    } else if (t < s2) { // "The internet turned one tiny town into a global show."
      const u = t - s1, sh = clamp((t - TW(sec, "show")) / 0.4, 0, 1);
      push(u, s2 - s1, W / 2, 540, 1.0, 1.06, T); g.fillStyle = "#1a1030"; g.fillRect(-500, -500, 3000, 2200);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(960 + sx * 1100, -100); g.quadraticCurveTo(960 + sx * 700, 300, 960 + sx * 780, 900); g.lineTo(960 + sx * 1100, 900); g.closePath(); g.fillStyle = "#a81e2a"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); }
      g.save(); g.beginPath(); g.roundRect(560, 160, 800, 600, 20); g.clip(); townThumb(g, 560, 160, 800, 600); g.restore(); g.beginPath(); g.roundRect(560, 160, 800, 600, 20); g.lineWidth = 12; g.strokeStyle = GOLD; g.stroke();
      spotlight(760, 450, 400, 0.3 * sh + 0.1); spotlight(1160, 450, 400, 0.3 * sh + 0.1);
      for (let i = 0; i < 10; i++) { const x = 100 + i * 190, y = 1010 + 5 * Math.sin(T * 3 + i) + 12 * Math.abs(Math.sin(T * 8 + i)) * sh; g.beginPath(); g.arc(x, y, 70, Math.PI, 0); g.fillStyle = ["#2a2632", "#3a2a2a", "#2a3240"][i % 3]; g.fill(); g.lineWidth = 6; g.strokeStyle = P.INK; g.stroke(); }
      screen(); tag("ONE TINY TOWN", W / 2, 110, "#fff", back(clamp((t - TW(sec, "tiny")) / 0.3, 0, 1)), 80); stamp("GLOBAL SHOW", 1500, 820, sh, ACC, -0.06, 70);
    } else { // "But in 1939, a craze went viral with no internet at all, and it started with one goldfish."
      const u = t - s2, ni = clamp((t - TW(sec, "internet")) / 0.3, 0, 1), gf = clamp((t - TW(sec, "goldfish")) / 0.4, 0, 1), vi = clamp((t - TW(sec, "viral")) / 0.3, 0, 1);
      push(u, sec.dur - s2, W / 2, 540, 1.0, 1.06, T); BG.fish(T);
      calCard(300, 470, 0.9, "YEAR", "1939", CRIM, clamp((t - TW(sec, "1939")) / 0.3, 0, 1));
      P.crt(g, 1560, 820, 0.55, T, (gg, x, y, w, h) => { gg.fillStyle = "#3a6ad8"; gg.fillRect(x, y, w, h); }, { kb: false }); bigX(1560, 600, 150, ni);
      ch(900, 1060, 0.7, LOTH, { expr: gf > 0.5 ? "gulp" : "grin", pose: "hold", held: fishHeld(T) }, 1, T, 3);
      if (gf > 0) P.goldfish(g, 900 + 40 * Math.sin(T * 3), lerp(1200, 330, back(gf)), 1.2, -0.3 + 0.2 * Math.sin(T * 4), T, { flop: 1, scared: 1 });
      screen(); nextPill(u, 3); tag("WENT VIRAL", 320, 820, GOLD, back(vi), 70, -0.05); tag("NO INTERNET", 1560, 250, "#fff", back(ni), 64, 0.04); tag("ONE GOLDFISH", 960, 200, ACC, back(gf), 80, -0.03);
    }
  },
  // b3: goldfish → bun
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "The goldfish craze lasted barely two months."
      push(t, s1, W / 2, 540, 1.0, 1.06, T); BG.fish(T); const tm = clamp((t - TW(sec, "two")) / 0.3, 0, 1), mo = clamp((t - TW(sec, "months")) / 0.6, 0, 1);
      P.fishbowl(g, 520, 1000, 230, T, 3, 0.8);
      const flips = mo < 0.5 ? "MARCH" : mo < 1 ? "APRIL" : "MAY"; calCard(1180, 560, 1.15, "1939", flips, CRIM, 1);
      if (mo > 0 && mo < 1) { g.save(); g.translate(1180, 560); g.rotate(-0.6 * (mo * 2 % 1)); g.globalAlpha = 1 - (mo * 2 % 1); calCard(0, -200 * (mo * 2 % 1), 1.15, "1939", "MARCH", CRIM, 1); g.restore(); }
      screen(); bigNum("2", ACC, "MONTHS", back(tm), 1650, 400, 200); tag("GOLDFISH CRAZE", 520, 180, "#fff", back(clamp(t / 0.3, 0, 1)), 84, -0.04);
    } else if (t < s2) { // "But it proved one thing: students will do almost anything for a headline."
      const u = t - s1, st = clamp((t - TW(sec, "students")) / 0.3, 0, 1), hl = clamp((t - TW(sec, "headline")) / 0.4, 0, 1);
      push(u, s2 - s1, W / 2, 540, 1.04, 1.0, T); BG.fish(T);
      for (let i = 0; i < 6; i++) ch(170 + i * 316, 1070, 0.56, KIDS(i), { pose: i % 2 ? "cheer" : "point", pointUp: true, expr: i % 2 ? "laugh" : "grin", held: i % 2 ? undefined : fishHeld(T + i) }, i % 2 ? -1 : 1, T, i + 2);
      headline(960, 450, hl, "89 FISH!", "New campus record!", "BOSTON DAILY", -0.04, 560);
      screen(); tag("STUDENTS", 300, 120, "#fff", back(st), 80, -0.05); tag("ANYTHING!", 1620, 120, GOLD, back(clamp((t - TW(sec, "anything")) / 0.3, 0, 1)), 80, 0.06);
    } else { // "Next, a city that tried to control a bun, and lost."
      const u = t - s2, bn = clamp((t - TW(sec, "bun")) / 0.4, 0, 1), lo = clamp((t - TW(sec, "lost")) / 0.3, 0, 1);
      push(u, sec.dur - s2, W / 2, 560, 1.0, 1.07, T); BG.bun(T);
      ch(520, 1070, 0.7, CLERK, { expr: lo > 0.5 ? "pained" : "stern", pose: "point" }, 1, T, 3);
      P.bun(g, 1250, lerp(1300, 600, back(bn)) + 20 * Math.sin(T * 3) * lo, 150, T, { expr: lo > 0.5 ? "wink" : "shock", glow: lo });
      screen(); nextPill(u, 4); tag("CONTROL A BUN?", 1250, 230, "#fff", back(bn), 80, 0.04); stamp("AND LOST", 520, 260, lo, REDX, -0.08, 80);
    }
  },
  // b4: bun → hatpin
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "Today, hot cross buns are sold all year long."
      push(t, s1, W / 2, 540, 1.0, 1.05, T); g.fillStyle = "#f2e6c8"; g.fillRect(-500, -500, 3000, 2200);
      const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"], yl = clamp((t - TW(sec, "year")) / 1.2, 0, 1);
      MON.forEach((m, i) => { const x = 330 + (i % 6) * 252, y = 330 + Math.floor(i / 6) * 330, k = back(clamp((t - 0.1 - i * 0.08) / 0.3, 0, 1)); if (k <= 0) return;
        g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.roundRect(-110, -140, 220, 280, 16); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
        g.beginPath(); g.roundRect(-110, -140, 220, 70, [16, 16, 0, 0]); g.fillStyle = STORY_COL[3]; g.fill(); g.stroke(); g.fillStyle = "#fff"; g.font = "900 44px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m, 0, -104);
        P.bun(g, 0, 40 + 6 * Math.sin(T * 3 + i), 62, T, { expr: i % 4 === 1 ? "wink" : "happy" }); g.restore(); check(x + 80, y - 120, 36, clamp(yl * 12 - i, 0, 1)); });
      screen(); tag("TODAY", 260, 80, "#fff", back(clamp(t / 0.3, 0, 1)), 70, -0.05); tag("ALL YEAR LONG", 1400, 80, ACC, back(clamp((t - TW(sec, "year")) / 0.3, 0, 1)), 70, 0.03);
    } else if (t < s2) { // "The ban only made them feel more special."
      const u = t - s1, sp = clamp((t - TW(sec, "special")) / 0.4, 0, 1), bn = clamp((t - TW(sec, "ban")) / 0.3, 0, 1);
      push(u, s2 - s1, W / 2, 540, 1.0, 1.08, T); g.fillStyle = "#2a1a2a"; g.fillRect(-500, -500, 3000, 2200); spotlight(960, 420, 600, 0.5);
      g.beginPath(); g.roundRect(780, 640, 360, 440, 10); g.fillStyle = "#e8e0d0"; g.fill(); g.lineWidth = 8; g.strokeStyle = P.INK; g.stroke(); g.beginPath(); g.roundRect(740, 620, 440, 50, 10); g.fill(); g.stroke();
      P.bun(g, 960, 500 + 10 * Math.sin(T * 2), 140, T, { expr: "smug", glow: 0.3 + 0.7 * sp }); sparkle(960, 470, 230, T, GOLD);
      for (const [x, s_] of [[330, 1], [1590, -1]]) { g.lineWidth = 10; g.strokeStyle = "#c8a04a"; g.beginPath(); g.moveTo(x, 1080); g.lineTo(x, 760); g.stroke(); g.beginPath(); g.moveTo(x, 780); g.quadraticCurveTo((x + 960) / 2, 880, 960 - s_ * 200, 780); g.lineWidth = 14; g.strokeStyle = "#b8202a"; g.stroke(); }
      screen(); stamp("BANNED", 420, 200, bn, REDX, -0.1, 80); tag("MORE SPECIAL", 1460, 220, GOLD, back(sp), 84, 0.05);
    } else { // "Next, a city found a real problem, and banned the wrong thing."
      const u = t - s2, pr = clamp((t - TW(sec, "problem")) / 0.3, 0, 1), wr = clamp((t - TW(sec, "wrong")) / 0.4, 0, 1);
      push(u, sec.dur - s2, W / 2, 560, 1.0, 1.06, T); BG.hatpin(T);
      ch(520, 1070, 0.7, MASHER, { expr: wr > 0.5 ? "smirk" : "grin" }, 1, T, 3); if (pr > 0) { g.save(); g.lineWidth = 12; g.strokeStyle = REDX; g.beginPath(); g.ellipse(520, 700, 230 * back(pr), 400 * back(pr), 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
      P.hatpin(g, 1100, 900, 700, -0.9, LAV, (T * 0.9) % 1.3, 1.0); noSign(1350, 560, 200, wr);
      screen(); nextPill(u, 5); tag("REAL PROBLEM", 520, 230, "#fff", back(pr), 70, -0.05); tag("THE WRONG THING", 1400, 860, GOLD, back(wr), 70, 0.04);
    }
  },
  // b5: hatpin → pringles
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "Hatpins faded away in the 1920s, when short hair and small hats took over."
      push(t, s1, W / 2, 560, 1.0, 1.06, T); BG.hatpin(T, 920, 0.6);
      const fd = clamp((t - TW(sec, "faded")) / 1.0, 0, 1), y20 = clamp((t - TW(sec, "1920s")) / 0.3, 0, 1), sh = clamp((t - TW(sec, "short")) / 0.4, 0, 1);
      g.save(); g.globalAlpha = 1 - 0.75 * fd; ch(560, 1070, 0.72, LEOTI, { expr: "neutral" }, 1, T, 3); g.restore();
      g.save(); g.globalAlpha = sh; ch(1360, 1070, 0.72, FLAPPER, { expr: "grin", pose: "cheer" }, -1, T, 5); g.restore();
      screen(); calCard(960, 300, 0.8, "DECADE", "1920s", STORY_COL[4], y20); tag("FADED AWAY", 560, 140, "#ddd", back(fd), 70, -0.04); tag("SHORT HAIR · SMALL HATS", 1360, 140, GOLD, back(sh), 56, 0.03);
    } else if (t < s2) { // "But the lesson stayed: laws are only as smart as their words."
      const u = t - s1, wd = clamp((t - TW(sec, "words")) / 0.4, 0, 1), la = clamp((t - TW(sec, "laws")) / 0.3, 0, 1);
      push(u, s2 - s1, 960, 540, 1.0, 1.07, T); P.councilRoom(g, 1920, 1080, T, 700);
      lawDoc(960, 520, 1.0, T, wd, clamp(u / 1.5, 0, 1)); ch(1500, 1080, 0.66, OLDM, { expr: "deadpan", pose: "chin" }, -1, T, 4);
      screen(); tag("THE LESSON", 360, 200, "#fff", back(clamp(u / 0.3, 0, 1)), 76, -0.05); stamp("WORDS MATTER", 400, 760, wd, VERM, -0.06, 64); void la;
    } else { // "Next, judges fought over one tiny word: crisp."
      const u = t - s2, cr = clamp((t - TW(sec, "crisp")) / 0.3, 0, 1), fg = clamp((t - TW(sec, "fought")) / 0.3, 0, 1);
      push(u, sec.dur - s2, W / 2, 540, 1.0, 1.07, T); BG.court(T); shakeAmt = 10 * fg * (1 - clamp((t - TW(sec, "fought") - 0.5) / 0.5, 0, 1));
      ch(420, 1070, 0.7, JUDGE, { expr: talk(T, "shout", "stern"), pose: "point" }, 1, T, 3); ch(1500, 1070, 0.7, BARR, { expr: talk(T + 0.2, "shout2", "stern"), pose: "point" }, -1, T, 5);
      P.crisp(g, 960, 640 + 10 * Math.sin(T * 6), 1.2, T, { eyes: "shock", mouth: "o", rot: 0.05 * Math.sin(T * 7) });
      screen(); nextPill(u, 6); bigNum("CRISP?", ACC, null, back(cr), 960, 260, 150); tag("JUDGES", 420, 230, "#fff", back(clamp((t - TW(sec, "judges")) / 0.3, 0, 1)), 70, -0.04);
    }
  },
  // b6: pringles → yo-yo
  (sec, t, T) => { const s1 = SL(sec, 1), s2 = SL(sec, 2);
    if (t < s1) { // "Pringles lost, and had to pay the tax."
      push(t, s1, W / 2, 540, 1.0, 1.06, T); BG.court(T); const lo = clamp((t - TW(sec, "lost")) / 0.2, 0, 1), tx = clamp((t - TW(sec, "tax")) / 0.3, 0, 1);
      P.gavel(g, 560, 720, 1.1, lo); P.crispTube(g, 1150, 1080, 0.9, T, { label: "CRISPS", tilt: -0.1 * lo });
      ch(1600, 1070, 0.64, TAXMAN, { expr: "smirk", pose: "give", held: (gg, x, y, u) => { gg.beginPath(); gg.rect(x - 24 * u, y - 30 * u, 48 * u, 60 * u); gg.fillStyle = "#fffdf4"; gg.fill(); gg.lineWidth = 3 * u; gg.strokeStyle = P.INK; gg.stroke(); } }, -1, T, 5);
      screen(); stamp("LOST", 560, 250, lo, REDX, -0.08, 100); tag("PAY THE TAX", 1300, 260, GOLD, back(tx), 76, 0.04);
    } else if (t < s2) { // "One word cost them around one hundred million pounds."
      const u = t - s1, mi = clamp((t - TW(sec, "million")) / 0.5, 0, 1), wd = clamp((t - TW(sec, "word")) / 0.3, 0, 1);
      push(u, s2 - s1, W / 2, 540, 1.0, 1.06, T); g.fillStyle = "#1a2a22"; g.fillRect(-500, -500, 3000, 2200); spotlight(960, 540, 700, 0.3);
      coinsRain(T, u, Math.round(10 + 40 * mi));
      P.priceTag(g, 520, 560 + 10 * Math.sin(T * 2), 1.4 * back(wd), T, "CRISP", { col: "#ffe14a", rot: -0.08 });
      screen(); bigNum("£" + Math.round(100 * ss(mi)) + "M", GOLD, "POUNDS", back(clamp((t - TW(sec, "hundred")) / 0.3, 0, 1)), 1340, 480, 200); tag("ONE WORD", 520, 180, "#fff", back(wd), 80, -0.05);
    } else { // "And our last story? A toy that was blamed for stopping the rain."
      const u = t - s2, ty = clamp((t - TW(sec, "toy")) / 0.4, 0, 1), bl = clamp((t - TW(sec, "blamed")) / 0.3, 0, 1), rn = clamp((t - TW(sec, "rain")) / 0.3, 0, 1);
      push(u, sec.dur - s2, W / 2, 560, 1.0, 1.07, T); BG.yoyo(T);
      ch(500, 1070, 0.7, SHEIKH, { expr: bl > 0.5 ? "stern" : "neutral", pose: "point" }, 1, T, 3);
      P.yoyo(g, 1150, lerp(-200, 520, back(ty)) + 25 * Math.sin(T * 5), 140, { str: [1150, -100], spin: T * 12, col: FEZ, rim: SUNY, expr: bl > 0.5 ? "scared" : "happy" });
      P.rainGauge(g, 1640, 1040, 460, 0.02, T); if (rn > 0) qmark(1640, 380, 0.6, T, "#9fdcff");
      screen(); nextPill(u, 7, "LAST STORY · 7 OF 7"); stamp("BLAMED!", 500, 260, bl, REDX, -0.08, 80); tag("NO RAIN", 1640, 900, "#fff", back(rn), 60, 0.04);
    }
  },
];

// ================= OUTRO =================
function outro(sec, t, T) {
  const s1 = SL(sec, 1), s2 = SL(sec, 2), s3 = SL(sec, 3);
  if (t < s1) { // "Seven stories. Every one of them true."
    screen(); const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); gr.addColorStop(0, "#6a3a5a"); gr.addColorStop(1, NAVY); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const tr = TW(sec, "true");
    for (let k = 0; k < 7; k++) { const x = 200 + k * 253, y = 560 + 10 * Math.sin(T * 2 + k); card(k, x, y, 0.95, T, 0.04 * Math.sin(T + k)); check(x + 70, y - 110, 44, clamp((t - tr + 0.1 - k * 0.07) / 0.25, 0, 1)); }
    bigNum("7", ACC, "STORIES", back(clamp(t / 0.3, 0, 1)), W / 2, 150, 150); stamp("ALL TRUE", W / 2, 820, clamp((t - tr) / 0.3, 0, 1), "#3fbf5a", -0.05, 90);
  } else if (t < s2) { // "Which one was the craziest? Tell us in the comments."
    const u = t - s1, cm = clamp((t - TW(sec, "comments")) / 0.3, 0, 1); push(u, s2 - s1, W / 2, 540, 1.0, 1.05, T); BG.town(T);
    ch(380, 1060, 0.6, LOTH, { expr: "laugh", pose: "hold", held: fishHeld(T) }, 1, T, 3); ch(960, 1060, 0.6, LEOTI, { expr: "grin" }, 1, T, 4); ch(1540, 1060, 0.6, COP, { expr: "smirk", look: -1 }, -1, T, 5);
    const bubbles = [["THE POOP SPY!", 380, 260, 0], ["A WHOLE TOWN?!", 960, 190, 1], ["THE YO-YOS!", 1540, 270, 2]];
    for (const [txt, x, y, i] of bubbles) { const k = back(clamp((u - 0.3 - i * 0.35) / 0.3, 0, 1)); if (k <= 0) continue; g.save(); g.translate(x, y + 6 * Math.sin(T * 3 + i)); g.scale(k, k);
      g.font = "900 48px Montserrat"; const w = g.measureText(txt).width + 80; g.beginPath(); g.roundRect(-w / 2, -55, w, 110, 30); g.moveTo(-30, 50); g.lineTo(-10, 100); g.lineTo(20, 50); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 7; g.strokeStyle = P.INK; g.stroke();
      g.fillStyle = P.INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 2); g.restore(); }
    screen(); pill("COMMENT BELOW", W / 2, 470, back(cm), TEAL, "#fff", 54);
  } else if (t < s3) { // "And if you love history that sounds made up, subscribe to It Actually Happened."
    const sb = clamp((t - TW(sec, "subscribe")) / 0.3, 0, 1), click = clamp((t - TW(sec, "subscribe") - 0.5) / 0.3, 0, 1);
    screen(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#3a2a5e"); gr.addColorStop(1, "#140e30"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { const a = T * 0.25 + (k / 7) * Math.PI * 2; card(k, W / 2 + Math.cos(a) * 780, 500 + Math.sin(a) * 300, 0.6, T, 0.1 * Math.sin(a)); }
    logo(W / 2, 300, 1.6 + 0.04 * Math.sin(T * 3), T);
    g.save(); g.translate(W / 2, 560); const bs = back(sb) * (click > 0 && click < 1 ? 0.92 : 1); g.scale(bs, bs);
    g.beginPath(); g.roundRect(-300, -75, 600, 150, 75); g.fillStyle = click >= 1 ? "#5a5a66" : "#e0202a"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#111"; g.stroke();
    g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(click >= 1 ? "SUBSCRIBED ✓" : "SUBSCRIBE", 0, 4); g.restore();
    if (sb > 0) { const hx = lerp(1500, 1080, ss(clamp((t - TW(sec, "subscribe")) / 0.5, 0, 1))), hy = lerp(900, 600, ss(clamp((t - TW(sec, "subscribe")) / 0.5, 0, 1)));
      g.save(); g.translate(hx, hy); g.rotate(-0.4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineTo(24, 70); g.lineTo(44, 110); g.lineTo(60, 102); g.lineTo(40, 62); g.lineTo(72, 60); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#111"; g.stroke(); g.restore();
      if (click > 0) { g.beginPath(); g.arc(1080, 600, 40 + 120 * click, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = `rgba(255,255,255,${1 - click})`; g.stroke(); } }
    tag("HISTORY THAT SOUNDS MADE UP", W / 2, 770, ACC, back(clamp((t - TW(sec, "history")) / 0.3, 0, 1)), 64);
  } else { // "A new true story, every single day." + end hold
    const u = t - s3, ev = clamp((t - TW(sec, "every")) / 0.3, 0, 1); push(u, sec.dur - s3, W / 2, 540, 1.0, 1.05, T); BG.bun(T);
    const flips = Math.floor(clamp(u / 0.45, 0, 6));
    g.save(); g.translate(W / 2, 470); g.scale(1.05, 1.05);
    g.beginPath(); g.roundRect(-200, -230, 400, 460, 24); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 9; g.strokeStyle = P.INK; g.stroke();
    g.beginPath(); g.roundRect(-200, -230, 400, 120, [24, 24, 0, 0]); g.fillStyle = VERM; g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DAY", 0, -168);
    g.fillStyle = P.INK; g.font = "900 190px Montserrat"; g.fillText(String(1 + flips), 0, 50);
    const fp = (u / 0.45) % 1; if (flips < 6 && fp < 0.5) { g.save(); g.transform(1, 0, 0, 1 - fp * 2, 0, -110 * fp * 2); g.beginPath(); g.rect(-200, -110, 400, 340); g.fillStyle = "#fffdf4"; g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = P.INK; g.font = "900 190px Montserrat"; g.fillText(String(flips), 0, 50); g.restore(); }
    g.restore();
    ch(340, 1060, 0.6, BAKER, { expr: "smile", pose: "cheer" }, 1, T, 2); ch(700, 1060, 0.58, GIRL, { expr: "grin", pose: "cheer" }, 1, T, 7);
    ch(1240, 1060, 0.6, JUDGE, { expr: "smile", pose: "cheer" }, -1, T, 4); ch(1600, 1060, 0.6, LOTH, { expr: "laugh", pose: "cheer" }, -1, T, 5);
    screen(); tag("A NEW TRUE STORY", W / 2, 110, "#fff", back(clamp(u / 0.3, 0, 1)), 80); stamp("EVERY DAY", 1450, 330, ev, VERM, 0.08, 70); logo(1720, 1020, 0.7, T);
  }
}

// ================= THUMBNAIL (1920x1080 composition, downscaled to 1280x720) =================
function thumb() {
  const T = 1.3; screen();
  const gr = g.createRadialGradient(1350, 520, 100, 1350, 520, 1300); gr.addColorStop(0, "#9fe0ff"); gr.addColorStop(0.5, "#3a7ad8"); gr.addColorStop(1, "#1a1450"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) { g.save(); g.translate(1350, 560); g.rotate(i * Math.PI / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(1600, -110); g.lineTo(1600, 110); g.closePath(); g.fillStyle = i % 2 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.0)"; g.fill(); g.restore(); }
  ch(1180, 1200, 0.85, LEOTI, { expr: "shout", pose: "point", pointUp: true, held: pinHeld(T), noShadow: true }, 1, T, 2);
  P.dropping(g, 1560, 1010, 1.25, "tiger", T, { antenna: 1, eyes: "open", shine: 1 }); P.radioRings(g, 1560, 1010 - 236 * 1.25, T, PHOS, 3, 220);
  P.yoyo(g, 1700, 300, 120, { str: [1700, -50], spin: 0.4, col: FEZ, rim: SUNY, expr: "shock" });
  P.goldfish(g, 1000, 280, 1.3, -0.4, T, { flop: 1, scared: 1 });
  g.save(); g.translate(70, 0); g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = "900 380px Montserrat"; g.lineWidth = 46; g.strokeStyle = "#111"; g.strokeText("7", 30, 300); g.fillStyle = ACC; g.fillText("7", 30, 300);
  g.font = "900 150px Montserrat"; g.lineWidth = 30; for (const [txt, y] of [["TRUE", 230], ["STORIES", 380]]) { g.strokeText(txt, 290, y); g.fillStyle = "#fff"; g.fillText(txt, 290, y); }
  g.restore();
  g.save(); g.translate(540, 640); g.rotate(-0.06); g.font = "900 100px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText("THAT SOUND FAKE").width + 80;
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

