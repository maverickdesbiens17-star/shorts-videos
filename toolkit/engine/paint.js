// Flat cartoon scenery painters (screen-space canvas, ink outlines). All original.
export const INK = "#241726";
export const rnd = (seed, k = 0) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const back = (t) => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

const ink = (g, w) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
export const shadeHex = (c, k) => {
  const n = parseInt(c.slice(1), 16), f = (v) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
};

export const SKIES = {
  day: ["#4fb3f0", "#9fdcff", "#d9f3ff"],
  golden: ["#f08a4b", "#ffc078", "#ffe7b0"],
  dusk: ["#2b2f6b", "#7a4f8f", "#f0906a"],
  night: ["#0e1540", "#22336e", "#4a5a96"],
  indoor: ["#3a2e2a", "#4d3d34", "#5c4a3e"],
};
export const sky = (g, W, H, key, horizon = 0.62) => {
  const c = SKIES[key], gr = g.createLinearGradient(0, 0, 0, H * horizon);
  gr.addColorStop(0, c[0]); gr.addColorStop(0.6, c[1]); gr.addColorStop(1, c[2]);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
};

export const cloud = (g, x, y, s, col = "#ffffff") => {
  g.beginPath();
  [[0, 0, 60], [55, -25, 55], [110, 0, 58], [55, 15, 60], [-45, 10, 45], [155, 15, 42]].forEach(([dx, dy, r]) => {
    g.moveTo(x + (dx + r) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  });
  g.fillStyle = col; g.fill();
};

/** rolling hill band from x0..x1 at base y, height amp, filled to bottom yb */
export const hills = (g, x0, x1, y, amp, col, seed, yb = 4000, outline = 5) => {
  g.beginPath(); g.moveTo(x0, yb);
  for (let x = x0; x <= x1; x += 20) {
    const t = x * 0.002 + seed;
    g.lineTo(x, y - amp * (0.55 * Math.sin(t * 2.1) + 0.3 * Math.sin(t * 4.7 + 1) + 0.15 * Math.sin(t * 9.3 + 2)));
  }
  g.lineTo(x1, yb); g.closePath(); g.fillStyle = col; g.fill(); if (outline) ink(g, outline);
};

export const cypress = (g, x, y, h, col = "#2f6b3a") => {
  const w = h * 0.2;
  g.beginPath(); g.moveTo(x, y - h);
  g.bezierCurveTo(x + w, y - h * 0.7, x + w * 1.1, y - h * 0.2, x + w * 0.3, y);
  g.lineTo(x - w * 0.3, y);
  g.bezierCurveTo(x - w * 1.1, y - h * 0.2, x - w, y - h * 0.7, x, y - h);
  g.fillStyle = col; g.fill(); ink(g, Math.max(2, h * 0.025));
  g.beginPath(); g.moveTo(x + w * 0.15, y - h * 0.85); g.quadraticCurveTo(x + w * 0.55, y - h * 0.4, x + w * 0.2, y - h * 0.08);
  g.lineWidth = h * 0.05; g.strokeStyle = shadeHex(col, 0.75); g.stroke();
};

export const crenels = (g, x0, x1, y, mh, col, lw) => {
  const n = Math.max(2, Math.round((x1 - x0) / (mh * 1.6))), w = (x1 - x0) / (2 * n - 1);
  for (let i = 0; i < n; i++) { g.beginPath(); g.rect(x0 + i * 2 * w, y - mh, w, mh); g.fillStyle = col; g.fill(); ink(g, lw); }
};

/** square medieval tower; top at y-h */
export const tower = (g, x, y, w, h, col = "#d9a06a", roof = null, lw = 4) => {
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = col; g.fill(); ink(g, lw);
  g.fillStyle = shadeHex(col, 0.8); g.fillRect(x + w * 0.18, y - h, w * 0.32, h);
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); ink(g, lw);
  for (let i = 1; i < h / (w * 1.4); i++) { // slit windows
    g.beginPath(); g.rect(x - w * 0.08, y - h + i * w * 1.4, w * 0.16, w * 0.45); g.fillStyle = INK; g.fill();
  }
  if (roof) {
    g.beginPath(); g.moveTo(x - w * 0.62, y - h); g.lineTo(x, y - h - w * 1.1); g.lineTo(x + w * 0.62, y - h); g.closePath();
    g.fillStyle = roof; g.fill(); ink(g, lw);
  } else crenels(g, x - w / 2 - w * 0.06, x + w / 2 + w * 0.06, y - h, w * 0.22, col, lw * 0.8);
};

export const house = (g, x, y, w, h, wall, roofc, lw = 4) => {
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = wall; g.fill(); ink(g, lw);
  g.beginPath(); g.moveTo(x - w * 0.6, y - h); g.lineTo(x, y - h - w * 0.45); g.lineTo(x + w * 0.6, y - h); g.closePath();
  g.fillStyle = roofc; g.fill(); ink(g, lw);
  g.beginPath(); g.rect(x - w * 0.15, y - h * 0.55, w * 0.3, h * 0.3); g.fillStyle = "#4a3426"; g.fill(); ink(g, lw * 0.7);
};

/** walled city skyline seen from afar */
export const city = (g, x, y, s, opt) => {
  const { wall = "#d9b48a", roofc = "#c9573e", towers = [], seed = 1 } = opt;
  for (let i = 0; i < 9; i++) house(g, x + (i - 4) * 70 * s + rnd(seed, i) * 20 * s, y - 40 * s, 70 * s, (50 + rnd(seed, i + 9) * 40) * s, i % 2 ? "#f2d9b0" : "#e8c597", roofc, 3 * s);
  towers.forEach(([dx, h, w = 34]) => tower(g, x + dx * s, y - 40 * s, w * s, h * s, "#cf8f5b", null, 3.5 * s));
  g.beginPath(); g.rect(x - 340 * s, y - 60 * s, 680 * s, 60 * s); g.fillStyle = wall; g.fill(); ink(g, 4 * s);
  crenels(g, x - 340 * s, x + 340 * s, y - 60 * s, 16 * s, wall, 3 * s);
};

/** big city wall with a gate, filling x0..x1, base y, height h; gate at gx; door 0 open..1 closed */
export const wallGate = (g, x0, x1, y, h, gx, door = 0, col = "#d6ae80") => {
  g.beginPath(); g.rect(x0, y - h, x1 - x0, h); g.fillStyle = col; g.fill(); ink(g, 6);
  g.strokeStyle = shadeHex(col, 0.82); g.lineWidth = 3;
  for (let r = 1; r < h / 60; r++) for (let c = 0; c < (x1 - x0) / 110; c++) {
    const xx = x0 + c * 110 + (r % 2) * 55; g.beginPath(); g.moveTo(xx, y - r * 60); g.lineTo(xx + 70, y - r * 60); g.stroke();
  }
  crenels(g, x0, x1, y - h, 40, col, 5);
  const gw = h * 0.55, gh = h * 0.72;
  g.beginPath(); g.moveTo(gx - gw / 2, y); g.lineTo(gx - gw / 2, y - gh + gw / 2); g.arc(gx, y - gh + gw / 2, gw / 2, Math.PI, 0); g.lineTo(gx + gw / 2, y); g.closePath();
  g.fillStyle = "#2a1c1e"; g.fill(); ink(g, 6);
  if (door > 0) {
    g.save(); g.clip();
    g.fillStyle = "#7a4f2e"; g.fillRect(gx - gw / 2, y - gh, gw, gh * door);
    g.strokeStyle = INK; g.lineWidth = 4;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(gx - gw / 2 + i * gw / 6, y - gh); g.lineTo(gx - gw / 2 + i * gw / 6, y - gh + gh * door); g.stroke(); }
    g.restore();
  }
  tower(g, gx - gw * 0.95, y, gw * 0.6, h * 1.35, col, null, 6);
  tower(g, gx + gw * 0.95, y, gw * 0.6, h * 1.35, col, null, 6);
};

/** waving two-colour banner on a pole; base at x,y, pole height h */
export const banner = (g, x, y, h, c1, c2, t, s = 1, dir = 1) => {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.lineWidth = 7 * s; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 4 * s; g.strokeStyle = "#8a5a33"; g.stroke();
  const fw = 120 * s * dir, fh = 80 * s, top = y - h + 8 * s;
  const wv = (u) => 9 * s * Math.sin(u * 5 - t * 7);
  const pts = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([x + fw * u, top + wv(u) * u]); }
  for (let i = 10; i >= 0; i--) { const u = i / 10; pts.push([x + fw * u, top + fh + wv(u) * u]); }
  g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
  const style = c1 === "#c8323a" ? "cross" : c1 === "#2f5fb3" ? "vsplit" : "hsplit";
  g.fillStyle = style === "cross" ? "#f4efe2" : style === "vsplit" ? "#e8c547" : c1; g.fill();
  g.save(); g.clip();
  g.beginPath();
  if (style === "cross") {
    g.fillStyle = "#c8323a";
    for (let i = 0; i <= 10; i++) { const u = i / 10; g.lineTo(x + fw * u, top + fh * 0.4 + wv(u) * u); }
    for (let i = 10; i >= 0; i--) { const u = i / 10; g.lineTo(x + fw * u, top + fh * 0.6 + wv(u) * u); }
    g.fill(); g.beginPath(); g.rect(x + fw * 0.4 - (dir < 0 ? fw * 0.2 : 0), top - 30 * s, Math.abs(fw) * 0.2, fh + 60 * s); g.fill();
  } else if (style === "vsplit") {
    g.rect(x + fw * 0.5, top - 30 * s, fw * 0.6, fh + 60 * s); g.fillStyle = "#2f5fb3"; g.fill();
  } else {
    for (let i = 0; i <= 10; i++) { const u = i / 10; g.lineTo(x + fw * u, top + fh * 0.5 + wv(u) * u); }
    for (let i = 10; i >= 0; i--) { const u = i / 10; g.lineTo(x + fw * u, top + fh + 10 * s + wv(u) * u); }
    g.fillStyle = c2; g.fill();
  }
  g.restore();
  g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); ink(g, 4 * s);
};

/** oak bucket, bottom-centre at x,y, width w */
export const bucket = (g, x, y, w, rot = 0, handle = true) => {
  g.save(); g.translate(x, y); g.rotate(rot);
  const h = w * 0.85, bw = w * 0.78, lw = Math.max(2, w * 0.05);
  if (handle) { g.beginPath(); g.ellipse(0, -h, w * 0.52, w * 0.55, 0, Math.PI, 0); g.lineWidth = lw * 1.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = lw * 0.7; g.strokeStyle = "#6d6f78"; g.stroke(); }
  g.beginPath(); g.moveTo(-bw / 2, 0); g.lineTo(-w / 2, -h); g.lineTo(w / 2, -h); g.lineTo(bw / 2, 0); g.closePath();
  g.fillStyle = "#a8743f"; g.fill();
  g.save(); g.clip();
  g.fillStyle = "#c28a4f"; g.fillRect(-w / 2, -h, w * 0.35, h);
  g.strokeStyle = "#6e4523"; g.lineWidth = lw * 0.6;
  for (let i = 1; i < 6; i++) { const u = i / 6 - 0.5; g.beginPath(); g.moveTo(u * bw, 0); g.lineTo(u * w, -h); g.stroke(); }
  g.fillStyle = "#4d4f58"; g.fillRect(-w, -h * 0.82, w * 2, h * 0.11); g.fillRect(-w, -h * 0.28, w * 2, h * 0.11);
  g.restore();
  g.beginPath(); g.moveTo(-bw / 2, 0); g.lineTo(-w / 2, -h); g.lineTo(w / 2, -h); g.lineTo(bw / 2, 0); g.closePath(); ink(g, lw);
  g.beginPath(); g.ellipse(0, -h, w / 2, w * 0.1, 0, 0, Math.PI * 2); g.fillStyle = "#3b2416"; g.fill(); ink(g, lw);
  g.restore();
};

/** stone well, base centre x,y, width w; returns rim y */
export const well = (g, x, y, w) => {
  const h = w * 0.55, lw = w * 0.025;
  // posts + roof
  g.fillStyle = "#7a4f2e";
  [[-0.42], [0.42]].forEach(([u]) => { g.beginPath(); g.rect(x + u * w - w * 0.04, y - h - w * 0.9, w * 0.08, w * 0.9); g.fill(); ink(g, lw); });
  g.beginPath(); g.moveTo(x - w * 0.62, y - h - w * 0.82); g.lineTo(x, y - h - w * 1.18); g.lineTo(x + w * 0.62, y - h - w * 0.82); g.closePath();
  g.fillStyle = "#b5523b"; g.fill(); ink(g, lw);
  g.beginPath(); g.moveTo(x - w * 0.42, y - h - w * 0.62); g.lineTo(x + w * 0.42, y - h - w * 0.62); g.lineWidth = w * 0.05; g.strokeStyle = INK; g.stroke(); g.lineWidth = w * 0.03; g.strokeStyle = "#8a5a33"; g.stroke();
  // stone body
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = "#b9b2a6"; g.fill();
  g.save(); g.clip(); g.strokeStyle = "#8d867b"; g.lineWidth = lw * 0.8;
  for (let r = 0; r < 4; r++) for (let c = -3; c < 4; c++) { g.beginPath(); g.rect(x + c * w * 0.2 + (r % 2) * w * 0.1, y - h + r * h / 4, w * 0.2, h / 4); g.stroke(); }
  g.restore(); g.beginPath(); g.rect(x - w / 2, y - h, w, h); ink(g, lw);
  g.beginPath(); g.ellipse(x, y - h, w / 2, w * 0.09, 0, 0, Math.PI * 2); g.fillStyle = "#a39c90"; g.fill(); ink(g, lw);
  g.beginPath(); g.ellipse(x, y - h, w * 0.4, w * 0.06, 0, 0, Math.PI * 2); g.fillStyle = "#1d1a24"; g.fill();
  return y - h;
};

/** cartoon horse, side view facing +x (dir=-1 flips); feet at y; size s; gallop phase */
export const horse = (g, x, y, s, phase, col = "#a0673a", dir = 1) => {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const bob = -8 * Math.abs(Math.sin(phase * Math.PI * 2)), lw = 6;
  const leg = (hx, a, c) => { g.beginPath(); g.moveTo(hx, -150 + bob); g.lineTo(hx + 30 * Math.sin(a), -75 + bob * 0.5); g.lineTo(hx + 40 * Math.sin(a + 0.8), -2); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = c; g.stroke(); };
  const p = phase * Math.PI * 2;
  leg(-70, Math.sin(p + 1.2), shadeHex(col, 0.75)); leg(70, Math.sin(p + 2.6), shadeHex(col, 0.75));
  // tail
  g.beginPath(); g.moveTo(-115, -200 + bob); g.quadraticCurveTo(-175, -190 + bob + 10 * Math.sin(p), -170, -110 + bob); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = "#3b2618"; g.stroke();
  // body
  g.beginPath(); g.ellipse(0, -190 + bob, 130, 62, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, lw);
  // neck + head
  g.beginPath(); g.moveTo(80, -225 + bob); g.lineTo(140, -330 + bob); g.lineTo(190, -300 + bob); g.lineTo(130, -190 + bob); g.closePath(); g.fillStyle = col; g.fill(); ink(g, lw);
  g.beginPath(); g.ellipse(185, -310 + bob, 60, 30, 0.45, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, lw);
  g.beginPath(); g.arc(178, -322 + bob, 6, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.moveTo(140, -345 + bob); g.lineTo(150, -375 + bob); g.lineTo(162, -342 + bob); g.fillStyle = col; g.fill(); ink(g, 4);
  g.beginPath(); g.moveTo(85, -230 + bob); g.quadraticCurveTo(110, -330 + bob, 145, -345 + bob); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 13; g.strokeStyle = "#3b2618"; g.stroke();
  leg(-50, Math.sin(p), col); leg(95, Math.sin(p + 3.4), col);
  // saddle blanket
  g.beginPath(); g.rect(-50, -250 + bob, 90, 60); g.fillStyle = "#2f5fb3"; g.fill(); ink(g, 5);
  g.fillStyle = "#e8c547"; g.fillRect(-50, -205 + bob, 90, 12);
  g.restore();
  return -250 * s + bob * s; // saddle top y offset
};

export const puff = (g, x, y, r, a, col = "#e9dcc4") => {
  g.globalAlpha = a; g.beginPath();
  for (let i = 0; i < 5; i++) { const ang = i * 1.3; g.moveTo(x + Math.cos(ang) * r * 0.6 + r * 0.6, y + Math.sin(ang) * r * 0.4); g.arc(x + Math.cos(ang) * r * 0.6, y + Math.sin(ang) * r * 0.4, r * 0.6, 0, Math.PI * 2); }
  g.fillStyle = col; g.fill(); g.globalAlpha = 1;
};

export const burst = (g, x, y, r0, r1, t, col = "#fff3b0", rays = 12) => {
  g.save(); g.translate(x, y); g.globalAlpha = clamp(1.4 - t, 0, 1);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2, rr = lerp(r0, r1, easeOut(t));
    g.beginPath(); g.moveTo(Math.cos(a) * rr * 0.55, Math.sin(a) * rr * 0.55); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = col; g.stroke();
  }
  g.restore();
};

export const ground = (g, x0, x1, y, col, yb = 4000) => { g.fillStyle = col; g.fillRect(x0, y, x1 - x0, yb - y); };
export const shadow = (g, x, y, rx, a = 0.25) => { g.beginPath(); g.ellipse(x, y, rx, rx * 0.18, 0, 0, Math.PI * 2); g.fillStyle = `rgba(36,23,38,${a})`; g.fill(); };

// ---------------- added 2026-11-23 (dragon-bones): ancient China props ----------------
const BONE = "#efe2c4";
/** oracle-style glyphs (simplified, drawn as strokes in a 100x100 box centred on x,y) */
export const glyph = (g, kind, x, y, s, col = INK, k = 1) => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.strokeStyle = col; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
  const L = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  g.setLineDash([400 * k, 400]);
  if (kind === "sun") { g.beginPath(); g.arc(0, 0, 38, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
  if (kind === "moon") { g.beginPath(); g.arc(-8, 0, 40, -1.2, 1.2); g.quadraticCurveTo(-10, 0, 7, -37); g.stroke(); L([[0, -8], [14, 4]]); }
  if (kind === "rain") { L([[-42, -40], [42, -40]]); L([[-34, -30], [-34, 40]]); L([[34, -30], [34, 40]]); L([[-34, -30], [34, -30]]); [[-14, -5], [14, -5], [-14, 22], [14, 22], [0, 8]].forEach(([a, b]) => L([[a, b], [a, b + 10]])); }
  if (kind === "person") { L([[10, -44], [-6, -8], [-18, 44]]); L([[-6, -8], [26, 18]]); }
  if (kind === "tree") { L([[0, -46], [0, 46]]); L([[-30, -34], [0, -10], [30, -34]]); L([[-30, 40], [0, 16], [30, 40]]); }
  if (kind === "mountain") { L([[-44, 30], [-28, -20], [-14, 30], [0, -44], [14, 30], [28, -20], [44, 30], [-44, 30]]); }
  if (kind === "king") { L([[-34, -36], [34, -36]]); L([[0, -36], [0, 36]]); L([[-40, 36], [40, 36]]); L([[-26, 2], [26, 2]]); }
  if (kind === "q") { g.font = "900 110px Montserrat"; g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 0, 6); }
  g.restore();
};
/** ox shoulder blade (scapula): flat paddle, top at x,y, width w; glyphs = [[kind, dx, dy, k]]; crack 0..1 */
export const bone = (g, x, y, w, rot = 0, glyphs = [], crack = 0, col = BONE, glow = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); const s = w / 300; g.scale(s, s);
  g.beginPath(); g.moveTo(-40, -230); g.bezierCurveTo(-60, -270, 60, -270, 40, -230); g.bezierCurveTo(30, -150, 150, -60, 150, 120);
  g.bezierCurveTo(150, 230, -150, 250, -150, 120); g.bezierCurveTo(-150, -40, -30, -150, -40, -230); g.closePath();
  if (glow) { g.shadowColor = `rgba(255,200,90,${glow})`; g.shadowBlur = 80; }
  g.fillStyle = col; g.fill(); g.shadowBlur = 0; ink(g, 10);
  g.beginPath(); g.moveTo(-10, -200); g.bezierCurveTo(10, -120, -40, 0, -70, 140); g.lineWidth = 8; g.strokeStyle = shadeHex(col, 0.82); g.stroke();
  glyphs.forEach(([kd, dx, dy, k = 1]) => glyph(g, kd, dx, dy, 70, "#5a3a22", k));
  if (crack > 0) crackMark(g, 60, 40, crack);
  g.restore();
};
/** the 卜-shaped crack that a heated pit makes (front side) */
export const crackMark = (g, x, y, k, sz = 1) => {
  g.save(); g.translate(x, y); g.scale(sz, sz); g.strokeStyle = "#2a1a12"; g.lineWidth = 7; g.lineCap = "round";
  const seg = (a, b, c, d, t) => { if (t <= 0) return; t = clamp(t, 0, 1); g.beginPath(); g.moveTo(a, b); g.lineTo(lerp(a, c, t), lerp(b, d, t)); g.stroke(); };
  seg(0, -90, 4, -20, k * 2); seg(4, -20, -3, 90, k * 2 - 0.6); seg(2, -30, 70, -60, k * 2.5 - 1.2); seg(70, -60, 95, -52, k * 3 - 2);
  g.restore();
};
/** turtle plastron (belly shell), centre x,y, width w */
export const shell = (g, x, y, w, rot = 0, glyphs = [], crack = 0, col = "#e6d3a4") => {
  g.save(); g.translate(x, y); g.rotate(rot); const s = w / 300; g.scale(s, s);
  g.beginPath(); g.moveTo(-90, -200); g.quadraticCurveTo(0, -240, 90, -200); g.quadraticCurveTo(150, -60, 140, 60); g.lineTo(120, 70); g.quadraticCurveTo(140, 140, 80, 210);
  g.quadraticCurveTo(0, 240, -80, 210); g.quadraticCurveTo(-140, 140, -120, 70); g.lineTo(-140, 60); g.quadraticCurveTo(-150, -60, -90, -200); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 10);
  g.strokeStyle = shadeHex(col, 0.75); g.lineWidth = 6;
  [[-130, -110, 130, -110], [-140, 0, 140, 0], [-125, 110, 125, 110], [0, -220, 0, 225]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
  glyphs.forEach(([kd, dx, dy, k = 1]) => glyph(g, kd, dx, dy, 70, "#5a3a22", k));
  if (crack > 0) { crackMark(g, -60, -50, crack, 0.8); crackMark(g, 60, 60, crack, 0.8); }
  g.restore();
};
/** Chinese hall/gate tower with an upturned tiled roof; base centre x,y, width w */
export const hall = (g, x, y, w, wall = "#b8362e", roof = "#3f7f6a", seed = 1) => {
  const h = w * 0.42;
  g.beginPath(); g.rect(x - w * 0.55, y - h * 0.18, w * 1.1, h * 0.18); g.fillStyle = "#c9b79a"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(x - w * 0.42, y - h * 0.18 - h * 0.62, w * 0.84, h * 0.62); g.fillStyle = wall; g.fill(); ink(g, 5);
  for (let i = 0; i < 5; i++) { const cx = x - w * 0.34 + i * w * 0.17; g.beginPath(); g.rect(cx - w * 0.05, y - h * 0.18 - h * 0.5, w * 0.1, h * 0.5); g.fillStyle = shadeHex(wall, 0.7); g.fill(); ink(g, 3); }
  const ry = y - h * 0.8, rw = w * 0.62, rh = h * 0.5;
  for (const tier of [0, 1]) {
    const yy = ry - tier * rh * 1.05, ww = rw * (1 - tier * 0.28);
    if (tier) { g.beginPath(); g.rect(x - ww * 0.62, yy, ww * 1.24, rh * 0.55); g.fillStyle = wall; g.fill(); ink(g, 4); }
    g.beginPath(); g.moveTo(x - ww - w * 0.08, yy - rh * 0.35); g.quadraticCurveTo(x - ww * 0.8, yy - rh * 0.05, x - ww * 0.55, yy - rh * 0.55 + (tier ? rh * 0.55 : 0) * 0);
    g.lineTo(x - ww * 0.45, yy - rh); g.lineTo(x + ww * 0.45, yy - rh); g.lineTo(x + ww * 0.55, yy - rh * 0.55);
    g.quadraticCurveTo(x + ww * 0.8, yy - rh * 0.05, x + ww + w * 0.08, yy - rh * 0.35); g.quadraticCurveTo(x + ww * 0.7, yy + rh * 0.05, x, yy + rh * 0.02); g.quadraticCurveTo(x - ww * 0.7, yy + rh * 0.05, x - ww - w * 0.08, yy - rh * 0.35);
    g.closePath(); g.fillStyle = roof; g.fill(); ink(g, 5);
    g.beginPath(); g.moveTo(x - ww * 0.45, yy - rh); g.lineTo(x + ww * 0.45, yy - rh); g.lineWidth = 12; g.strokeStyle = shadeHex(roof, 0.65); g.stroke();
  }
};
/** apothecary wall of little drawers */
export const drawers = (g, x0, y0, cols, rows, cw, chh, col = "#8a4a2a") => {
  g.beginPath(); g.rect(x0 - 20, y0 - 20, cols * cw + 40, rows * chh + 40); g.fillStyle = shadeHex(col, 0.7); g.fill(); ink(g, 6);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * cw, y = y0 + r * chh; g.beginPath(); g.rect(x + 4, y + 4, cw - 8, chh - 8); g.fillStyle = col; g.fill(); ink(g, 3);
    g.beginPath(); g.arc(x + cw / 2, y + chh * 0.6, 6, 0, Math.PI * 2); g.fillStyle = "#e0b64a"; g.fill(); ink(g, 2);
    g.beginPath(); g.rect(x + cw * 0.3, y + chh * 0.18, cw * 0.4, chh * 0.24); g.fillStyle = "#f1e6c8"; g.fill();
  }
};
/** mortar bowl + pestle, base centre x,y, width w; grind phase */
export const mortar = (g, x, y, w, phase = 0, fill = "#d8d2c4") => {
  const s = w / 300; g.save(); g.translate(x, y); g.scale(s, s);
  const a = Math.sin(phase) * 0.35;
  g.save(); g.translate(Math.sin(phase) * 50, -120); g.rotate(a); g.beginPath(); g.roundRect(-22, -260, 44, 280, 22); g.fillStyle = "#8a5a34"; g.fill(); ink(g, 8); g.restore();
  g.beginPath(); g.ellipse(0, -130, 140, 34, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); ink(g, 8);
  g.beginPath(); g.moveTo(-150, -130); g.quadraticCurveTo(-140, 20, 0, 20); g.quadraticCurveTo(140, 20, 150, -130); g.quadraticCurveTo(0, -95, -150, -130); g.fillStyle = "#6f7a83"; g.fill(); ink(g, 8);
  g.beginPath(); g.rect(-70, 10, 140, 18); g.fillStyle = "#5a636b"; g.fill(); ink(g, 6);
  g.restore();
};
/** red paper lantern hanging from y0, centre x,y */
export const lantern = (g, x, y, r, sw = 0) => {
  g.save(); g.translate(x, y); g.rotate(sw);
  g.beginPath(); g.moveTo(0, -r * 1.8); g.lineTo(0, -r); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.shadowColor = "rgba(255,170,60,0.8)"; g.shadowBlur = r; g.beginPath(); g.ellipse(0, 0, r, r * 0.85, 0, 0, Math.PI * 2); g.fillStyle = "#d8352a"; g.fill(); g.shadowBlur = 0; ink(g, 5);
  for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(0, 0, r * Math.abs(k) + 2, r * 0.85, 0, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = "#8a1d17"; g.stroke(); }
  g.fillStyle = "#e8b53a"; g.fillRect(-r * 0.35, -r * 0.98, r * 0.7, r * 0.18); g.fillRect(-r * 0.35, r * 0.8, r * 0.7, r * 0.18);
  g.beginPath(); g.moveTo(0, r * 0.98); g.lineTo(0, r * 1.5); g.lineWidth = 6; g.strokeStyle = "#e8b53a"; g.stroke();
  g.restore();
};
/** cartoon turtle (side), centre x,y, size s, walk phase */
export const turtle = (g, x, y, s, phase = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [lx, k] of [[-70, 0], [60, 1]]) { g.beginPath(); g.ellipse(lx + 12 * Math.sin(phase + k * 3), 40, 26, 34, 0, 0, Math.PI * 2); g.fillStyle = "#7fb069"; g.fill(); ink(g, 6); }
  g.beginPath(); g.ellipse(125, -10 + 4 * Math.sin(phase * 2), 44, 34, 0, 0, Math.PI * 2); g.fillStyle = "#8cc276"; g.fill(); ink(g, 6);
  g.beginPath(); g.arc(138, -20, 6, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(140, 2, 12, 0.2, 1.4); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(0, 0, 120, 85, 0, Math.PI, 0); g.lineTo(120, 20); g.lineTo(-120, 20); g.closePath(); g.fillStyle = "#5e8a4a"; g.fill(); ink(g, 7);
  g.strokeStyle = "#3f6532"; g.lineWidth = 5; [[-60, -50, -20, 0], [60, -50, 20, 0], [-20, -80, 20, -80]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
  g.beginPath(); g.rect(-125, 14, 250, 16); g.fillStyle = "#d9c38a"; g.fill(); ink(g, 5);
  g.restore();
};
/** cartoon ox (side), feet at x,y, size s */
export const ox = (g, x, y, s, phase = 0, col = "#8a5a3a") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  [[-120, 0], [-70, 2], [90, 1], [140, 3]].forEach(([lx, k]) => { g.beginPath(); g.roundRect(lx - 16 + 6 * Math.sin(phase + k), -150, 32, 150, 10); g.fillStyle = shadeHex(col, 0.85); g.fill(); ink(g, 6); });
  g.beginPath(); g.ellipse(10, -200, 190, 95, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-180, -220); g.quadraticCurveTo(-240, -190, -230, -120); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(205, -235 + 5 * Math.sin(phase * 2));
  g.beginPath(); g.moveTo(-20, -60); g.quadraticCurveTo(-60, -120, -10, -130); g.moveTo(40, -60); g.quadraticCurveTo(80, -120, 30, -130); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = "#f1ead6"; g.stroke();
  g.beginPath(); g.ellipse(10, 0, 70, 80, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.ellipse(14, 52, 52, 34, 0, 0, Math.PI * 2); g.fillStyle = "#e8b8a0"; g.fill(); ink(g, 5);
  [-8, 36].forEach((dx) => { g.beginPath(); g.arc(dx, 52, 6, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(dx - 4, -14, 8, 0, Math.PI * 2); g.fill(); });
  g.restore(); g.restore();
};
/** glowing hot bronze rod from (x0,y0) to (x1,y1) */
export const hotRod = (g, x0, y0, x1, y1, heat = 1) => {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineCap = "round"; g.lineWidth = 30; g.strokeStyle = INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = "#a8743f"; g.stroke();
  const mx = lerp(x0, x1, 0.7), my = lerp(y0, y1, 0.7); const gr = g.createLinearGradient(mx, my, x1, y1); gr.addColorStop(0, "#a8743f"); gr.addColorStop(1, heat > 0.5 ? "#ffde6a" : "#ff6a2a");
  g.beginPath(); g.moveTo(mx, my); g.lineTo(x1, y1); g.lineWidth = 18; g.strokeStyle = gr; g.stroke();
  g.beginPath(); g.arc(x1, y1, 30 + 12 * heat, 0, Math.PI * 2); g.fillStyle = `rgba(255,180,60,${0.35 * heat})`; g.fill();
};
/** flickering flame at x,y (base), height h */
export const flame = (g, x, y, h, T) => {
  for (const [k, c] of [[1, "#ff6a2a"], [0.7, "#ffb43a"], [0.42, "#fff0a0"]]) {
    const hh = h * k * (1 + 0.12 * Math.sin(T * 17 + k * 5)), w = hh * 0.42;
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 1.1, y - hh * 0.5, x + 0.15 * w * Math.sin(T * 11), y - hh); g.quadraticCurveTo(x + w * 1.1, y - hh * 0.5, x + w, y); g.closePath();
    g.fillStyle = c; g.fill(); if (k === 1) ink(g, 5);
  }
};

// ---------------- (2026-11-24) 1950s Brazil + Canada set: rhino, ballots, newspapers, mid-century city, tram, palms ----------------
/** cartoon rhinoceros facing right (dir -1 flips), feet at (x, y). opts: phase (walk), expr ("neutral"|"happy"|"shock"|"proud"|"wink"),
 *  blink (0..1), ear (wiggle), col, sash (rosette colour or null), mouthOpen (0..1) */
export const rhino = (g, x, y, s, o = {}) => {
  const { phase = 0, expr = "neutral", blink = 0, ear = 0, col = "#8f97a3", sash = null, mouthOpen = 0, dir = 1, headUp = 0 } = o;
  const dark = shadeHex(col, 0.78), light = shadeHex(col, 1.12), p = phase * Math.PI * 2, bob = -6 * Math.abs(Math.sin(p));
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.beginPath(); g.ellipse(0, 0, 230, 28, 0, 0, Math.PI * 2); g.fillStyle = "rgba(36,23,38,0.22)"; g.fill();
  const leg = (lx, k, c) => { const sw = 16 * Math.sin(p + k); g.beginPath(); g.roundRect(lx - 34 + sw * 0.3, -150 + bob, 68, 150 - Math.max(0, Math.sin(p + k)) * 14, 26); g.fillStyle = c; g.fill(); ink(g, 7);
    for (const tx of [-16, 0, 16]) { g.beginPath(); g.arc(lx + tx + sw * 0.3, -8 - Math.max(0, Math.sin(p + k)) * 14, 8, Math.PI, 0); g.fillStyle = "#e9e2cf"; g.fill(); ink(g, 3); } };
  leg(-120, 1.6, dark); leg(110, 0.2, dark);
  // tail
  g.beginPath(); g.moveTo(-215, -230 + bob); g.quadraticCurveTo(-265, -210 + bob + 14 * Math.sin(p * 2), -255, -160 + bob); ink(g, 9);
  g.beginPath(); g.ellipse(-255, -152 + bob, 12, 18, 0.3, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  // body (barrel with a shoulder hump)
  g.beginPath(); g.moveTo(-220, -200 + bob); g.bezierCurveTo(-240, -330 + bob, -40, -360 + bob, 60, -330 + bob); g.bezierCurveTo(150, -360 + bob, 220, -300 + bob, 210, -210 + bob);
  g.bezierCurveTo(205, -120 + bob, -60, -100 + bob, -200, -130 + bob); g.closePath();
  const gr = g.createLinearGradient(0, -360, 0, -110); gr.addColorStop(0, light); gr.addColorStop(1, dark); g.fillStyle = gr; g.fill(); ink(g, 8);
  // armour folds
  g.lineWidth = 5; g.strokeStyle = shadeHex(col, 0.6);
  [[-90, -330, -110, -150], [60, -330, 80, -140]].forEach(([x0, y0, x1, y1]) => { g.beginPath(); g.moveTo(x0, y0 + bob); g.quadraticCurveTo(x0 - 25, (y0 + y1) / 2 + bob, x1, y1 + bob); g.stroke(); });
  if (sash) { // election rosette on the shoulder
    g.beginPath(); g.moveTo(40, -250 + bob); g.lineTo(20, -170 + bob); g.lineTo(45, -185 + bob); g.lineTo(60, -165 + bob); g.lineTo(70, -250 + bob); g.fillStyle = sash; g.fill(); ink(g, 4);
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 40 : 50; g.lineTo(55 + Math.cos(a) * r, -265 + bob + Math.sin(a) * r); } g.closePath(); g.fillStyle = sash; g.fill(); ink(g, 5);
    g.beginPath(); g.arc(55, -265 + bob, 24, 0, Math.PI * 2); g.fillStyle = "#fff6d6"; g.fill(); ink(g, 4);
  }
  leg(-70, 3.0, col); leg(160, 4.4, col);
  // head (rotates up a little when proud/shouting)
  g.save(); g.translate(190, -250 + bob); g.rotate(-0.12 - headUp);
  g.beginPath(); g.ellipse(-30, -60, 26 + 4 * ear, 40, -0.5 + 0.25 * ear, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6); // ear
  g.beginPath(); g.ellipse(-30, -60, 12, 24, -0.5 + 0.25 * ear, 0, Math.PI * 2); g.fillStyle = "#e7a9a0"; g.fill();
  g.beginPath(); g.moveTo(-40, -40); g.bezierCurveTo(-30, -110, 120, -110, 170, -40); g.bezierCurveTo(200, 0, 190, 60, 140, 70); g.bezierCurveTo(60, 80, -30, 70, -50, 20); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 8);
  // horns: big front horn, small rear horn
  g.beginPath(); g.moveTo(120, -50); g.quadraticCurveTo(160, -100, 150, -175); g.quadraticCurveTo(190, -100, 178, -30); g.closePath(); g.fillStyle = "#efe6cf"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(70, -70); g.quadraticCurveTo(90, -105, 85, -135); g.quadraticCurveTo(112, -100, 108, -66); g.closePath(); g.fillStyle = "#efe6cf"; g.fill(); ink(g, 5);
  // eye
  const ex = 40, ey = -40;
  if (expr === "happy" || expr === "proud" || blink >= 1) { g.beginPath(); g.arc(ex, ey + 4, 13, Math.PI * 1.1, Math.PI * 1.9); ink(g, 6); }
  else if (expr === "wink") { g.beginPath(); g.moveTo(ex - 13, ey); g.lineTo(ex + 13, ey); ink(g, 6); }
  else { const r = expr === "shock" ? 22 : 17; g.beginPath(); g.arc(ex, ey, r, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); ink(g, 5); g.beginPath(); g.arc(ex + 4, ey + 2, expr === "shock" ? 7 : 9, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(ex + 7, ey - 2, 3, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); }
  g.beginPath(); g.moveTo(ex - 22, ey - 28 - (expr === "shock" ? 10 : 0)); g.lineTo(ex + 18, ey - 26 - (expr === "proud" ? -6 : expr === "shock" ? 12 : 0)); ink(g, 6); // brow
  // cheek + nostril + mouth
  g.beginPath(); g.ellipse(70, 10, 18, 10, 0, 0, Math.PI * 2); g.fillStyle = "rgba(240,120,130,0.45)"; g.fill();
  g.beginPath(); g.ellipse(165, 18, 7, 11, 0.4, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  if (mouthOpen > 0.05) { g.beginPath(); g.ellipse(120, 48, 26, 8 + 22 * mouthOpen, 0, 0, Math.PI * 2); g.fillStyle = "#5a1f2a"; g.fill(); ink(g, 5); }
  else { g.beginPath(); g.moveTo(85, 42); g.quadraticCurveTo(125, expr === "shock" ? 40 : 68, 160, 44); ink(g, 6); }
  g.restore(); g.restore();
};
/** wooden ballot box with a slot and a label */
export const ballotBox = (g, x, y, w, label = "VOTE", col = "#b5793f") => {
  const h = w * 0.8;
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(x - w / 2, y - h); g.lineTo(x - w / 2 + w * 0.12, y - h - w * 0.14); g.lineTo(x + w / 2 + w * 0.12, y - h - w * 0.14); g.lineTo(x + w / 2, y - h); g.closePath(); g.fillStyle = shadeHex(col, 1.15); g.fill(); ink(g, 6);
  g.beginPath(); g.rect(x - w * 0.22 + w * 0.06, y - h - w * 0.09, w * 0.44, w * 0.04); g.fillStyle = INK; g.fill();
  g.beginPath(); g.rect(x - w * 0.34, y - h * 0.62, w * 0.68, h * 0.3); g.fillStyle = "#f6efd8"; g.fill(); ink(g, 5);
  g.fillStyle = INK; g.font = `900 ${w * 0.15}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x, y - h * 0.47);
};
/** paper ballot (w wide) with a tick box; name printed, mark 0..1 draws the X */
export const ballot = (g, x, y, w, rot = 0, name = "CACARECO", mark = 1, col = "#fffdf4") => {
  g.save(); g.translate(x, y); g.rotate(rot); const h = w * 0.62;
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = col; g.fill(); ink(g, Math.max(2, w * 0.025));
  g.fillStyle = "#3b6fb5"; g.fillRect(-w / 2 + w * 0.04, -h / 2 + h * 0.08, w * 0.92, h * 0.14);
  g.beginPath(); g.rect(-w * 0.4, -h * 0.12, w * 0.24, w * 0.24); g.fillStyle = "#fff"; g.fill(); ink(g, Math.max(2, w * 0.02));
  if (mark > 0) { const k = clamp(mark * 2, 0, 1), k2 = clamp(mark * 2 - 1, 0, 1), b = w * 0.1, cx = -w * 0.28, cy = -h * 0.12 + w * 0.12;
    g.lineWidth = w * 0.035; g.strokeStyle = "#d62f3a"; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - b, cy - b); g.lineTo(cx - b + 2 * b * k, cy - b + 2 * b * k); g.stroke();
    if (k2 > 0) { g.beginPath(); g.moveTo(cx + b, cy - b); g.lineTo(cx + b - 2 * b * k2, cy - b + 2 * b * k2); g.stroke(); } }
  g.fillStyle = INK; g.font = `900 ${w * 0.11}px Montserrat`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(name, -w * 0.12, -h * 0.12 + w * 0.12);
  g.restore();
};
/** folded newspaper with masthead + headline */
export const newspaper = (g, x, y, w, rot = 0, head = "EXTRA!", line = "", mast = "DIÁRIO") => {
  g.save(); g.translate(x, y); g.rotate(rot); const h = w * 1.3;
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#f1ead8"; g.fill(); ink(g, Math.max(3, w * 0.012));
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${w * 0.1}px Georgia, serif`; g.fillText(mast, 0, -h / 2 + w * 0.09);
  g.fillRect(-w * 0.44, -h / 2 + w * 0.16, w * 0.88, w * 0.012);
  g.font = `900 ${w * 0.13}px Montserrat`; g.fillText(head, 0, -h / 2 + w * 0.29);
  if (line) { g.font = `900 ${w * 0.065}px Montserrat`; g.fillText(line, 0, -h / 2 + w * 0.42); }
  g.beginPath(); g.rect(-w * 0.42, -h / 2 + w * 0.5, w * 0.4, w * 0.4); g.fillStyle = "#c9c2b0"; g.fill(); ink(g, 3);
  g.fillStyle = "#9a948a"; for (let i = 0; i < 9; i++) { g.fillRect(w * 0.04, -h / 2 + w * (0.52 + i * 0.045), w * 0.38, w * 0.015); g.fillRect(-w * 0.42, -h / 2 + w * (0.95 + (i % 6) * 0.045), w * 0.84, w * 0.015); }
  g.restore();
};
/** mid-century city skyline (pastel towers with window grids), base y */
export const skyline50s = (g, y, T = 0, seed = 1, pal = ["#f2b5a0", "#9fd3c7", "#f6d68b", "#e8e1cf", "#b7c7e8", "#f0a6b8"]) => {
  for (let i = 0; i < 9; i++) {
    const w = 120 + rnd(i, seed) * 90, h = 380 + rnd(i, seed + 1) * 520, x = -120 + i * 150 + rnd(i, seed + 2) * 40, c = pal[i % pal.length];
    g.beginPath(); g.rect(x, y - h, w, h); g.fillStyle = c; g.fill(); ink(g, 5);
    if (i % 3 === 1) { g.beginPath(); g.rect(x + w * 0.3, y - h - 70, w * 0.4, 70); g.fillStyle = shadeHex(c, 0.9); g.fill(); ink(g, 4); g.beginPath(); g.moveTo(x + w / 2, y - h - 70); g.lineTo(x + w / 2, y - h - 140); ink(g, 4); }
    g.fillStyle = "rgba(36,23,38,0.25)";
    for (let r = 0; r < Math.floor(h / 46) - 1; r++) for (let k = 0; k < 3; k++) if (rnd(i * 40 + r * 3 + k, seed + 5) > 0.15) g.fillRect(x + 14 + k * (w - 28) / 3, y - h + 22 + r * 46, (w - 28) / 3 - 12, 24);
  }
};
/** 1950s streetcar facing right, wheels at y */
export const bonde = (g, x, y, s, col = "#2f8f6a") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-80, -300); g.lineTo(60, -420); ink(g, 6);
  g.beginPath(); g.roundRect(-260, -300, 520, 250, 30); g.fillStyle = col; g.fill(); ink(g, 7);
  g.fillStyle = "#f6e7b8"; g.fillRect(-260, -120, 520, 26);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.rect(-230 + i * 95, -270, 75, 110); g.fillStyle = "#cdeaf2"; g.fill(); ink(g, 4); }
  for (const wx of [-170, 170]) { g.beginPath(); g.arc(wx, -40, 38, 0, Math.PI * 2); g.fillStyle = "#3a3440"; g.fill(); ink(g, 5); }
  g.restore();
};
/** muddy pothole with a puddle */
export const pothole = (g, x, y, w, T = 0) => {
  g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = 1 + 0.18 * (rnd(i, 7) - 0.5); g.lineTo(x + Math.cos(a) * w * r, y + Math.sin(a) * w * 0.32 * r); } g.closePath();
  g.fillStyle = "#4a3a30"; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(x + w * 0.1, y + w * 0.04, w * 0.6, w * 0.15, 0, 0, Math.PI * 2); g.fillStyle = "#7fb4c8"; g.fill();
  g.beginPath(); g.ellipse(x + w * 0.1, y + w * 0.04, w * (0.2 + 0.3 * ((T * 0.8) % 1)), w * (0.05 + 0.08 * ((T * 0.8) % 1)), 0, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = `rgba(255,255,255,${0.8 - 0.8 * ((T * 0.8) % 1)})`; g.stroke();
};
/** tropical palm, trunk base at (x,y) */
export const palm = (g, x, y, h, T = 0, col = "#3f9e5a") => {
  const sw = 10 * Math.sin(T * 1.3 + x);
  g.beginPath(); g.moveTo(x - 16, y); g.quadraticCurveTo(x + 10, y - h * 0.5, x + 30 + sw, y - h); g.lineTo(x + 50 + sw, y - h); g.quadraticCurveTo(x + 30, y - h * 0.5, x + 16, y); g.closePath(); g.fillStyle = "#9a6a3e"; g.fill(); ink(g, 5);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + 0.04 * Math.sin(T * 2 + i), L = h * 0.45, tx = x + 40 + sw, ty = y - h;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6 - Math.sin(a) * 40, ty + Math.sin(a) * L * 0.6 - 40, tx + Math.cos(a) * L * 1.1, ty + Math.sin(a) * L * 0.4 + L * 0.35);
    g.quadraticCurveTo(tx + Math.cos(a) * L * 0.5, ty + Math.sin(a) * L * 0.5 + 10, tx, ty); g.fillStyle = col; g.fill(); ink(g, 4); }
};
/** maple leaf (centre x,y, size s) */
export const maple = (g, x, y, s, rot = 0, col = "#d62f3a") => {
  const pts = [[0, -100], [14, -60], [40, -70], [34, -24], [80, -40], [70, -10], [96, 0], [50, 30], [58, 52], [10, 40], [8, 90], [-8, 90], [-10, 40], [-58, 52], [-50, 30], [-96, 0], [-70, -10], [-80, -40], [-34, -24], [-40, -70], [-14, -60]];
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s / 100, s / 100); g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 6 * 100 / s); g.restore();
};
/** simplified fleur-de-lis */
export const fleur = (g, x, y, s, col = "#ffffff") => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.beginPath();
  g.moveTo(0, -100); g.bezierCurveTo(30, -60, 30, -20, 6, 10); g.lineTo(-6, 10); g.bezierCurveTo(-30, -20, -30, -60, 0, -100);
  g.moveTo(8, 6); g.bezierCurveTo(40, -40, 90, -20, 70, 20); g.bezierCurveTo(60, 0, 40, 10, 20, 26);
  g.moveTo(-8, 6); g.bezierCurveTo(-40, -40, -90, -20, -70, 20); g.bezierCurveTo(-60, 0, -40, 10, -20, 26);
  g.rect(-34, 22, 68, 14); g.moveTo(-10, 36); g.lineTo(10, 36); g.lineTo(16, 70); g.lineTo(-16, 70); g.closePath();
  g.fillStyle = col; g.fill(); g.restore();
};

// ---------------- (2026-11-25, star-canoe) Pacific voyaging set ----------------
/** layered ocean from y0 to the bottom: rolling swell bands, animated with T */
export const ocean = (g, y0, T = 0, cols = ["#2a7f9e", "#1f6a8a", "#175a78", "#104a66"], x0 = -1500, x1 = 2600, amp = 1) => {
  cols.forEach((c, i) => {
    const y = y0 + i * 120 * (1 + i * 0.35), A = (10 + i * 9) * amp, L = 260 + i * 90, sp = 0.6 + i * 0.35;
    g.beginPath(); g.moveTo(x0, 4000);
    for (let x = x0; x <= x1; x += 24) g.lineTo(x, y + A * Math.sin((x / L) * 6.283 + T * sp + i * 1.7) + A * 0.4 * Math.sin((x / L) * 15 - T * sp * 1.3));
    g.lineTo(x1, 4000); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 6; g.lineCap = "round";
    for (let k = 0; k < 7; k++) { const xx = x0 + ((rnd(k, i + 3) * (x1 - x0) + T * 40 * sp) % (x1 - x0)); g.beginPath(); g.moveTo(xx, y + 30 + i * 22); g.lineTo(xx + 60 + 40 * rnd(k, i), y + 30 + i * 22); g.stroke(); }
  });
};
/** starfield (twinkling), above yMax only */
export const stars = (g, T = 0, n = 120, yMax = 1300, seed = 1, W = 1080) => {
  for (let i = 0; i < n; i++) {
    const x = rnd(i, seed) * W, y = rnd(i, seed + 1) * yMax, r = 1.5 + rnd(i, seed + 2) * 3.5, tw = 0.55 + 0.45 * Math.sin(T * (1.5 + rnd(i, 9) * 3) + i);
    g.beginPath(); g.arc(x, y, r * (0.7 + 0.3 * tw), 0, Math.PI * 2); g.fillStyle = `rgba(255,248,220,${0.35 + 0.65 * tw})`; g.fill();
  }
};
/** a bright 4-point star (navigation star) */
export const bigStar = (g, x, y, r, T = 0, col = "#fff3b0") => {
  const k = 1 + 0.12 * Math.sin(T * 4);
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.4); gr.addColorStop(0, "rgba(255,240,170,0.55)"); gr.addColorStop(1, "rgba(255,240,170,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = (i % 2 ? r * 0.28 : r) * k; g.lineTo(x + Math.cos(a - Math.PI / 2) * rr, y + Math.sin(a - Math.PI / 2) * rr); }
  g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
};
/** double-hulled voyaging canoe, 3/4 side view (two hulls visible, deck between, two crab-claw sails). s=1 → ~760 px long.
 *  o: { T, rock, sail, hull, crew: [colours], dir, sails: 0..1 (raised) } */
export const canoe = (g, x, y, s = 1, o = {}) => {
  const T = o.T ?? 0, dir = o.dir ?? 1, rock = o.rock ?? 1, hullC = o.hull ?? "#7a3b24", sailC = o.sail ?? "#e9cfa0", up = o.sails ?? 1;
  g.save(); g.translate(x, y + 8 * Math.sin(T * 1.6) * rock); g.rotate(0.03 * Math.sin(T * 1.3) * rock); g.scale(s * dir, s);
  const hull = (dy, dx, c) => { g.beginPath(); g.moveTo(-380 + dx, -40 + dy); g.quadraticCurveTo(-400 + dx, -120 + dy, -350 + dx, -150 + dy);
    g.quadraticCurveTo(-320 + dx, -80 + dy, -250 + dx, -50 + dy); g.lineTo(250 + dx, -50 + dy); g.quadraticCurveTo(330 + dx, -80 + dy, 360 + dx, -160 + dy);
    g.quadraticCurveTo(400 + dx, -110 + dy, 380 + dx, -40 + dy); g.quadraticCurveTo(300 + dx, 30 + dy, 0 + dx, 30 + dy); g.quadraticCurveTo(-300 + dx, 30 + dy, -380 + dx, -40 + dy); g.closePath();
    g.fillStyle = c; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-300 + dx, -20 + dy); g.lineTo(300 + dx, -20 + dy); g.lineWidth = 6; g.strokeStyle = "#e8c070"; g.stroke(); };
  hull(-70, 60, shadeHex(hullC, 0.78)); // far hull
  // deck + cross beams
  g.beginPath(); g.moveTo(-260, -60); g.lineTo(300, -125); g.lineTo(300, -105); g.lineTo(-260, -40); g.closePath(); g.fillStyle = "#c8a070"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 5; i++) { const bx = -220 + i * 110; g.beginPath(); g.moveTo(bx, -50); g.lineTo(bx + 60, -128); g.lineWidth = 9; g.strokeStyle = "#8a5a34"; g.stroke(); }
  // little deck shelter
  g.beginPath(); g.moveTo(-40, -70); g.lineTo(10, -140); g.lineTo(100, -150); g.lineTo(60, -80); g.closePath(); g.fillStyle = "#d9b77a"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  // crew heads
  (o.crew ?? []).forEach((c, i) => { const cx = -200 + i * 70 + (i % 2) * 10, cy = -95 - i * 6 + 3 * Math.sin(T * 3 + i); g.beginPath(); g.ellipse(cx, cy, 20, 23, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(cx, cy - 12, 20, 11, 0, Math.PI, 0); g.fillStyle = "#1c1a22"; g.fill(); });
  // crab-claw sails (two masts)
  for (const [mx, h] of [[-120, 420], [150, 470]]) {
    const H = h * up, sw = 1 + 0.04 * Math.sin(T * 2 + mx);
    g.beginPath(); g.moveTo(mx, -80); g.lineTo(mx + 20, -80 - H * 0.9); g.lineWidth = 10; g.strokeStyle = "#5a3a22"; g.stroke();
    g.beginPath(); g.moveTo(mx + 6, -110); g.quadraticCurveTo(mx - 120 * sw, -80 - H * 0.6, mx - 150 * sw, -80 - H); g.quadraticCurveTo(mx - 40, -80 - H * 0.78, mx + 60 * sw, -80 - H * 1.02);
    g.quadraticCurveTo(mx + 70 * sw, -80 - H * 0.5, mx + 6, -110); g.closePath(); g.fillStyle = sailC; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(mx - 20, -80 - H * 0.45); g.lineTo(mx + 30, -80 - H * 0.5); g.moveTo(mx - 60, -80 - H * 0.75); g.lineTo(mx + 40, -80 - H * 0.8); g.lineWidth = 3; g.stroke();
  }
  hull(0, 0, hullC); // near hull
  g.restore();
};
/** balsa-log raft with a square sail and a sun-face, cabin; s=1 → ~640 px */
export const raft = (g, x, y, s = 1, T = 0, faceCol = "#c8323a") => {
  g.save(); g.translate(x, y + 7 * Math.sin(T * 1.7)); g.rotate(0.035 * Math.sin(T * 1.2)); g.scale(s, s);
  g.beginPath(); g.moveTo(-40, -40); g.lineTo(-30, -560); g.moveTo(40, -40); g.lineTo(30, -560); g.lineWidth = 12; g.strokeStyle = "#7a5a34"; g.stroke();
  g.beginPath(); g.rect(-190, -540, 380, 380); g.fillStyle = "#efe2c0"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(0, -350, 120, 0, Math.PI * 2); g.fillStyle = faceCol; g.fill(); g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 125, -350 + Math.sin(a) * 125); g.lineTo(Math.cos(a) * 160, -350 + Math.sin(a) * 160); g.lineWidth = 9; g.strokeStyle = faceCol; g.stroke(); }
  g.fillStyle = "#efe2c0"; for (const ex of [-45, 45]) { g.beginPath(); g.ellipse(ex, -375, 22, 16, 0, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.arc(0, -320, 50, 0.2, Math.PI - 0.2); g.lineWidth = 10; g.strokeStyle = "#efe2c0"; g.stroke();
  g.beginPath(); g.moveTo(130, -40); g.lineTo(150, -150); g.lineTo(300, -160); g.lineTo(300, -40); g.closePath(); g.fillStyle = "#d9b77a"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 9; i++) { g.beginPath(); g.roundRect(-330 + i * 75, -50, 80, 60, 26); g.fillStyle = i % 2 ? "#c9a66b" : "#d8b87e"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  g.restore();
};
/** small tropical island (sand, green hill, palms) */
export const island = (g, x, y, w, T = 0, palms = 2) => {
  g.beginPath(); g.ellipse(x, y, w / 2, w * 0.12, 0, Math.PI, 0); g.fillStyle = "#f2d9a0"; g.fill(); g.lineWidth = Math.max(3, w / 120); g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(x - w * 0.05, y - w * 0.05, w * 0.3, w * 0.12, 0, Math.PI, 0); g.fillStyle = "#5fae5a"; g.fill(); g.stroke();
  for (let i = 0; i < palms; i++) palm(g, x - w * 0.18 + i * w * 0.3, y - w * 0.06, w * (0.42 - i * 0.06), T + i * 2);
};
/** white tern in flight (wings flap) */
export const tern = (g, x, y, s = 1, T = 0, dir = 1) => {
  const f = Math.sin(T * 9);
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  for (const side of [-1, 1]) { g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-30, -60 * f * side - 10, -90, -70 * f * side - (side > 0 ? 20 : -10)); g.quadraticCurveTo(-40, -10, 20, 0); g.closePath(); g.fillStyle = side > 0 ? "#ffffff" : "#e6eef2"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.ellipse(0, 0, 46, 15, 0, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-44, 0); g.lineTo(-74, -12); g.lineTo(-66, 0); g.lineTo(-74, 12); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(44, -4); g.lineTo(70, 2); g.lineTo(44, 6); g.fillStyle = "#1c1a22"; g.fill();
  g.beginPath(); g.arc(32, -4, 4, 0, Math.PI * 2); g.fill();
  g.restore();
};
const blob4 = (g, x, y, rx, ry, c, lw = 5) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
const eyes2 = (g, x, y, d, r = 6) => { g.fillStyle = INK; for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * d, y, r, 0, Math.PI * 2); g.fill(); } };
/** cartoon pig, side-ish view facing right; s=1 → ~260 px */
export const pig = (g, x, y, s = 1, T = 0, happy = 1) => {
  g.save(); g.translate(x, y - Math.abs(Math.sin(T * 5)) * 8); g.scale(s, s);
  for (const lx of [-70, -30, 40, 75]) { g.beginPath(); g.roundRect(lx - 12, -40, 24, 50, 8); g.fillStyle = "#e8909a"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  blob4(g, 0, -90, 120, 75, "#f7b2b8");
  g.beginPath(); g.moveTo(-118, -100); g.bezierCurveTo(-150, -130, -150, -70, -128, -80); g.lineWidth = 5; g.stroke();
  blob4(g, 95, -120, 62, 55, "#f7b2b8");
  g.beginPath(); g.moveTo(70, -165); g.lineTo(60, -205); g.lineTo(95, -172); g.closePath(); g.fillStyle = "#e8909a"; g.fill(); g.stroke();
  blob4(g, 150, -112, 26, 22, "#ee98a2", 4); eyes2(g, 145, -112, 8, 4);
  eyes2(g, 100, -140, 16, 6);
  g.beginPath(); g.arc(108, -100, 16, 0.2, Math.PI - 0.2); g.lineWidth = 4; g.stroke();
  g.restore();
};
/** cartoon dog, sitting, facing right; s=1 → ~240 px */
export const dog = (g, x, y, s = 1, T = 0, col = "#c98a4a") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  const wag = Math.sin(T * 14) * 0.5;
  g.save(); g.translate(-60, -50); g.rotate(-0.8 + wag); g.beginPath(); g.roundRect(-10, -80, 20, 80, 10); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.restore();
  blob4(g, 0, -70, 75, 70, col);
  for (const lx of [-20, 30]) { g.beginPath(); g.roundRect(lx - 14, -40, 28, 44, 10); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.stroke(); }
  blob4(g, 30, -170, 66, 58, col);
  for (const ex of [-25, 70]) { g.save(); g.translate(ex, -210); g.rotate(ex < 0 ? -0.3 : 0.3); blob4(g, 0, 20, 18, 40, shadeHex(col, 0.7), 4); g.restore(); }
  blob4(g, 72, -150, 34, 24, "#f2dcc0", 4); g.beginPath(); g.arc(96, -158, 9, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  eyes2(g, 38, -182, 16, 6);
  g.beginPath(); g.moveTo(70, -138); g.quadraticCurveTo(80, -112 - 6 * Math.abs(Math.sin(T * 6)), 92, -138); g.fillStyle = "#e86e78"; g.fill(); g.lineWidth = 3; g.stroke();
  g.restore();
};
/** cartoon chicken facing right; s=1 → ~180 px; peck animates */
export const chicken = (g, x, y, s = 1, T = 0, col = "#f6f3ea") => {
  const pk = Math.max(0, Math.sin(T * 6)) * 0.35;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = "#e0a020"; g.lineWidth = 7; for (const lx of [-15, 15]) { g.beginPath(); g.moveTo(lx, -40); g.lineTo(lx, 0); g.lineTo(lx + 15, 0); g.stroke(); }
  blob4(g, 0, -80, 62, 48, col);
  g.beginPath(); g.moveTo(-55, -100); g.lineTo(-95, -140); g.lineTo(-80, -90); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(40, -110); g.rotate(pk);
  blob4(g, 10, -30, 32, 32, col);
  g.beginPath(); g.moveTo(0, -60); g.arc(4, -64, 10, Math.PI, 0); g.arc(20, -62, 9, Math.PI, 0); g.lineTo(26, -54); g.closePath(); g.fillStyle = "#e0303a"; g.fill(); g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(38, -32); g.lineTo(60, -26); g.lineTo(38, -20); g.closePath(); g.fillStyle = "#f2b02a"; g.fill(); g.stroke();
  g.beginPath(); g.arc(20, -36, 5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.restore(); g.restore();
};
/** magnetic compass (for "no compass") */
export const compass = (g, x, y, r, T = 0) => {
  blob4(g, x, y, r, r, "#c9a24a", r * 0.06); blob4(g, x, y, r * 0.82, r * 0.82, "#fffaf0", r * 0.03);
  g.fillStyle = INK; g.font = `900 ${r * 0.22}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle";
  [["N", 0], ["E", 1], ["S", 2], ["W", 3]].forEach(([l, i]) => { const a = (i * Math.PI) / 2 - Math.PI / 2; g.fillText(l, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); });
  g.save(); g.translate(x, y); g.rotate(0.3 * Math.sin(T * 2.3)); g.beginPath(); g.moveTo(0, -r * 0.5); g.lineTo(r * 0.1, 0); g.lineTo(-r * 0.1, 0); g.closePath(); g.fillStyle = "#e0303a"; g.fill();
  g.beginPath(); g.moveTo(0, r * 0.5); g.lineTo(r * 0.1, 0); g.lineTo(-r * 0.1, 0); g.closePath(); g.fillStyle = "#3a4a6a"; g.fill(); g.restore();
  blob4(g, x, y, r * 0.06, r * 0.06, "#c9a24a", 3);
};
/** rolled paper map with dotted route and X */
export const paperMap = (g, x, y, w, rot = 0) => {
  const h = w * 0.7; g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#f2e2b8"; g.fill(); g.lineWidth = w * 0.015; g.strokeStyle = INK; g.stroke();
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * w / 2, 0, w * 0.04, h / 2 + 8, 0, 0, Math.PI * 2); g.fillStyle = "#e2cc98"; g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(-w * 0.2, -h * 0.1, w * 0.14, h * 0.2, 0.4, 0, Math.PI * 2); g.ellipse(w * 0.22, h * 0.12, w * 0.1, h * 0.14, -0.3, 0, Math.PI * 2); g.fillStyle = "#9fd08a"; g.fill(); g.lineWidth = 3; g.stroke();
  g.setLineDash([w * 0.03, w * 0.02]); g.beginPath(); g.moveTo(-w * 0.2, -h * 0.05); g.quadraticCurveTo(0, h * 0.3, w * 0.2, h * 0.1); g.lineWidth = w * 0.012; g.strokeStyle = "#c8323a"; g.stroke(); g.setLineDash([]);
  g.font = `900 ${w * 0.12}px Montserrat`; g.fillStyle = "#c8323a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("X", w * 0.2, h * 0.1);
  g.restore();
};
/** sextant-like brass instrument */
export const sextant = (g, x, y, s = 1, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -150); g.lineTo(-110, 60); g.arc(0, -150, 236, Math.PI * 0.62, Math.PI * 0.38, true); g.closePath(); g.fillStyle = "#d8a84a"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-40, -60); g.lineTo(40, -60); g.lineTo(0, -150); g.closePath(); g.fillStyle = "#f2d79a"; g.fill(); g.lineWidth = 5; g.stroke();
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.4 + i * Math.PI * 0.025; g.beginPath(); g.moveTo(Math.cos(a) * 210, -150 + Math.sin(a) * 210); g.lineTo(Math.cos(a) * 236, -150 + Math.sin(a) * 236); g.lineWidth = 3; g.stroke(); }
  g.beginPath(); g.roundRect(30, -120, 120, 34, 14); g.fillStyle = "#3a3440"; g.fill(); g.stroke();
  g.restore();
};
/** star compass: ring of 32 houses with marks, rotating highlight */
export const starCompass = (g, x, y, r, T = 0, k = 1) => {
  g.save(); g.translate(x, y); g.globalAlpha = clamp(k, 0, 1);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = "rgba(255,230,160,0.8)"; g.stroke();
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, on = Math.floor(T * 4) % 32 === i; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, on ? 16 : 9, 0, Math.PI * 2); g.fillStyle = on ? "#fff3b0" : "#c8b07a"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    if (i % 4 === 0) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); g.lineWidth = 2; g.strokeStyle = "rgba(255,230,160,0.35)"; g.stroke(); } }
  g.restore();
};
/** smartphone; txt on screen */
export const phone = (g, x, y, h, rot = 0, txt = "", scr = "#4fb3f0") => {
  const w = h * 0.5; g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * 0.14); g.fillStyle = "#1c1a22"; g.fill(); g.lineWidth = h * 0.02; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.roundRect(-w / 2 + w * 0.08, -h / 2 + w * 0.12, w * 0.84, h - w * 0.24, w * 0.06); g.fillStyle = scr; g.fill();
  if (txt) { g.fillStyle = "#fff"; g.font = `900 ${w * 0.15}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; txt.split("\n").forEach((l, i, a) => g.fillText(l, 0, (i - (a.length - 1) / 2) * w * 0.2)); }
  g.restore();
};

// ======================= (2026-11-26, bicycle-africa) =======================
/** wheel with spokes (spin = angle) */
const wheel = (g, x, y, r, spin, rim = "#2a2a30") => {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = r * 0.2; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.12; g.strokeStyle = rim; g.stroke();
  g.lineWidth = Math.max(1.5, r * 0.03); g.strokeStyle = "#8d949c";
  for (let i = 0; i < 8; i++) { const a = spin + (i * Math.PI) / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); g.stroke(); }
  g.beginPath(); g.arc(x, y, r * 0.1, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
};
/** 1930s touring bicycle in side view facing +x, ground at y; optional side-profile rider (r = {skin, shirt, pants, hat, hatCol}).
 *  T drives wheel spin + pedalling; bags = loaded panniers + bedroll; push = rider walks beside it (pass rider null and draw your own) */
export const bikeSide = (g, x, y, s, T = 0, r = null, o = {}) => {
  g.save(); g.translate(x, y); g.scale(s * (o.dir || 1), s);
  const R = 110, spin = o.still ? 0 : T * 7, wy = -R, bx = -180, fx = 190;
  const frame = o.frame ?? "#2f4a6a";
  wheel(g, bx, wy, R, spin); wheel(g, fx, wy, R, spin);
  const BB = [-10, -95], ST = [-60, -300], HT = [140, -290], HB = [130, -360];
  const tube = (a, b, w = 16) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = w + 8; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = frame; g.stroke(); };
  tube([bx, wy], BB); tube([bx, wy], ST); tube(BB, ST); tube(ST, HT); tube(BB, HT); tube(HT, [fx, wy], 14); tube(HT, HB, 12);
  // handlebar + saddle
  g.beginPath(); g.moveTo(HB[0] - 10, HB[1]); g.quadraticCurveTo(HB[0] + 40, HB[1] - 20, HB[0] + 60, HB[1] + 20); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = "#8d949c"; g.stroke();
  g.beginPath(); g.ellipse(ST[0] - 10, ST[1] - 14, 52, 16, 0, 0, Math.PI * 2); g.fillStyle = "#4a3020"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  if (o.bags !== false) { // rear rack bags + bedroll
    g.beginPath(); g.roundRect(bx - 110, wy - 150, 150, 110, 18); g.fillStyle = "#8a6a3a"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(bx - 100, wy - 110); g.lineTo(bx + 30, wy - 110); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.ellipse(bx - 35, wy - 175, 85, 30, 0, 0, Math.PI * 2); g.fillStyle = "#5a7a4a"; g.fill(); g.lineWidth = 7; g.stroke();
    g.beginPath(); g.roundRect(fx - 70, wy - 170, 80, 70, 12); g.fillStyle = "#8a6a3a"; g.fill(); g.lineWidth = 6; g.stroke();
  }
  // crank
  const ca = o.still ? 0.6 : T * 7, cr = 42;
  const P1 = [BB[0] + Math.cos(ca) * cr, BB[1] + Math.sin(ca) * cr], P2 = [BB[0] - Math.cos(ca) * cr, BB[1] - Math.sin(ca) * cr];
  g.beginPath(); g.arc(BB[0], BB[1], 26, 0, Math.PI * 2); g.fillStyle = "#c9ccd2"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  if (r) {
    const hip = [ST[0] - 4, ST[1] - 30], sk = r.skin ?? "#f3d2a8", lean = o.lean ?? 0.25;
    const knee = (p) => { const dx = p[0] - hip[0], dy = p[1] - hip[1], d = Math.hypot(dx, dy), L = 135, h = Math.sqrt(Math.max(0, L * L - (d / 2) * (d / 2)));
      return [hip[0] + dx / 2 + (dy / d) * h * -1 * -1, hip[1] + dy / 2 - (dx / d) * h * -1]; };
    const leg = (p, c) => { const k = knee(p); g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(k[0], k[1]); g.lineTo(p[0], p[1]); g.lineWidth = 40; g.strokeStyle = INK; g.stroke(); g.lineWidth = 30; g.strokeStyle = c; g.stroke();
      g.beginPath(); g.ellipse(p[0] + 14, p[1] + 6, 30, 14, 0, 0, Math.PI * 2); g.fillStyle = r.boots ?? "#3a2a1e"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); };
    leg(P2, shadeHex(r.pants ?? "#7a6a4a", 0.75));
    // torso leaning forward
    const sh = [hip[0] + 150 * Math.sin(lean) + 20, hip[1] - 220 * Math.cos(lean)];
    g.beginPath(); g.moveTo(hip[0] - 40, hip[1] + 10); g.quadraticCurveTo(hip[0] - 50, sh[1] + 30, sh[0] - 20, sh[1] - 10); g.lineTo(sh[0] + 45, sh[1] + 15); g.quadraticCurveTo(hip[0] + 70, hip[1] - 60, hip[0] + 40, hip[1] + 12); g.closePath();
    g.fillStyle = r.shirt ?? "#d8c08a"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    if (r.pack) { g.beginPath(); g.roundRect(hip[0] - 95, sh[1] + 20, 70, 130, 18); g.fillStyle = r.pack; g.fill(); g.lineWidth = 6; g.stroke(); }
    // arm to the handlebar
    g.beginPath(); g.moveTo(sh[0] + 10, sh[1] + 20); g.quadraticCurveTo(sh[0] + 70, sh[1] + 70, HB[0] + 30, HB[1] - 8); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 24; g.strokeStyle = shadeHex(r.shirt ?? "#d8c08a", 0.85); g.stroke();
    g.beginPath(); g.arc(HB[0] + 32, HB[1] - 8, 16, 0, Math.PI * 2); g.fillStyle = sk; g.fill(); g.lineWidth = 5; g.stroke();
    // head (profile bean) + nose + eye + hat
    const hx = sh[0] + 40, hy = sh[1] - 90 + (o.still ? 0 : 4 * Math.sin(T * 14));
    g.beginPath(); g.ellipse(hx, hy, 62, 74, 0.1, 0, Math.PI * 2); g.fillStyle = sk; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(hx + 62, hy + 8, 16, 13, 0, 0, Math.PI * 2); g.fillStyle = sk; g.fill(); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(hx + 28, hy - 6, 8, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(hx + 30, hy + 30, 14, 0.2, 1.6); g.lineWidth = 5; g.stroke();
    if (r.moustache) { g.beginPath(); g.ellipse(hx + 48, hy + 26, 20, 8, -0.2, 0, Math.PI * 2); g.fillStyle = r.moustache; g.fill(); g.lineWidth = 3; g.stroke(); }
    const hc = r.hatCol ?? "#c9a86a";
    if (r.hat === "safari") { g.beginPath(); g.ellipse(hx + 4, hy - 46, 105, 22, 0.05, 0, Math.PI * 2); g.fillStyle = hc; g.fill(); g.lineWidth = 6; g.stroke();
      g.beginPath(); g.ellipse(hx, hy - 62, 62, 46, 0, Math.PI, 0); g.closePath(); g.fillStyle = hc; g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = r.band ?? "#5a3a24"; g.fillRect(hx - 60, hy - 66, 120, 14); }
    else { g.beginPath(); g.ellipse(hx - 8, hy - 40, 62, 44, 0, Math.PI * 1.05, Math.PI * 2.1); g.fillStyle = r.hair ?? "#3a2a1e"; g.fill(); g.lineWidth = 6; g.stroke(); }
    leg(P1, r.pants ?? "#7a6a4a");
  }
  // pedals
  for (const p of [P1, P2]) { g.beginPath(); g.roundRect(p[0] - 22, p[1] - 6, 44, 12, 4); g.fillStyle = "#555"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  g.restore();
};
/** acacia (flat-topped savanna tree), base at y */
export const acacia = (g, x, y, h, col = "#6f8a3a", T = 0) => {
  g.save(); g.translate(x, y); const s = h / 400;
  g.beginPath(); g.moveTo(-14 * s, 0); g.lineTo(-8 * s, -220 * s); g.lineTo(-90 * s, -330 * s); g.lineTo(-70 * s, -340 * s); g.lineTo(0, -250 * s); g.lineTo(80 * s, -345 * s); g.lineTo(98 * s, -333 * s); g.lineTo(14 * s, -215 * s); g.lineTo(16 * s, 0); g.closePath();
  g.fillStyle = "#5a3a24"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  const sw = 4 * Math.sin(T * 1.3);
  g.beginPath(); g.ellipse(sw * s, -370 * s, 210 * s, 50 * s, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.stroke();
  g.beginPath(); g.ellipse(-60 * s + sw * s, -395 * s, 110 * s, 30 * s, 0, 0, Math.PI * 2); g.fillStyle = shadeHex(col, 1.12); g.fill(); g.lineWidth = 5; g.stroke();
  g.restore();
};
/** rolling dunes band from y down */
export const dunes = (g, y, T = 0, cols = ["#f2c27a", "#e8a95e", "#d98f48"], x0 = -1500, x1 = 2600) => {
  cols.forEach((c, i) => {
    const yy = y + i * 150; g.beginPath(); g.moveTo(x0, 4000);
    for (let x = x0; x <= x1; x += 40) g.lineTo(x, yy + 70 * Math.sin(x / (260 + i * 90) + i * 1.7) + 30 * Math.sin(x / 120 + i));
    g.lineTo(x1, 4000); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  });
};
/** cartoon lion, side view facing +x, feet at y; roar 0..1 opens the mouth */
export const lion = (g, x, y, s = 1, T = 0, roar = 0, dir = 1) => {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const ph = T * 6;
  for (const [lx, a] of [[-110, 0], [-70, 2], [80, 1], [120, 3]]) { g.beginPath(); g.roundRect(lx - 18, -110 + 6 * Math.sin(ph + a), 36, 110, 14); g.fillStyle = lx === -70 || lx === 120 ? "#c98a3a" : "#d99a48"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.moveTo(-150, -150); g.quadraticCurveTo(-240, -170 + 20 * Math.sin(ph), -250, -260); g.lineWidth = 20; g.strokeStyle = INK; g.stroke(); g.lineWidth = 11; g.strokeStyle = "#d99a48"; g.stroke();
  blob4(g, -252, -262, 22, 22, "#7a3a1e", 5);
  blob4(g, 0, -170, 175, 80, "#e8a95a", 6);
  // mane
  g.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2, rr = i % 2 ? 120 : 150; g.lineTo(150 + Math.cos(a) * rr, -260 + Math.sin(a) * rr); } g.closePath(); g.fillStyle = "#9a4a22"; g.fill(); g.lineWidth = 7; g.stroke();
  blob4(g, 165, -255, 92, 86, "#f2b464", 6);
  for (const ex of [110, 200]) blob4(g, ex, -335, 22, 20, "#e8a95a", 5);
  g.beginPath(); g.arc(140, -280, 9, 0, Math.PI * 2); g.arc(200, -280, 9, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.moveTo(125, -300); g.lineTo(152, -292); g.moveTo(215, -300); g.lineTo(188, -292); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  blob4(g, 172, -230, 50, 34, "#f6d39a", 5); g.beginPath(); g.moveTo(160, -250); g.lineTo(184, -250); g.lineTo(172, -236); g.closePath(); g.fillStyle = INK; g.fill();
  const m = clamp(roar, 0, 1);
  if (m > 0.05) { g.beginPath(); g.ellipse(172, -205, 34, 6 + 34 * m, 0, 0, Math.PI * 2); g.fillStyle = "#6a1a22"; g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = "#fff"; for (const tx of [150, 194]) { g.beginPath(); g.moveTo(tx - 8, -208 - 26 * m); g.lineTo(tx + 8, -208 - 26 * m); g.lineTo(tx, -190 - 26 * m); g.closePath(); g.fill(); g.lineWidth = 3; g.stroke(); } }
  else { g.beginPath(); g.moveTo(150, -212); g.quadraticCurveTo(172, -200, 194, -212); g.lineWidth = 5; g.stroke(); }
  g.restore();
};
/** dromedary camel, side view facing +x, feet at y; walk phase; optional rider colour block (seat) */
export const camel = (g, x, y, s = 1, phase = 0, col = "#d9a866", dir = 1) => {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const p = phase * Math.PI * 2, bob = -6 * Math.abs(Math.sin(p));
  const leg = (lx, a, c) => { g.beginPath(); g.moveTo(lx, -230 + bob); g.lineTo(lx + 22 * Math.sin(a), -110); g.lineTo(lx + 30 * Math.sin(a + 0.6), 0); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 15; g.strokeStyle = c; g.stroke(); };
  leg(-90, Math.sin(p + 1.4), shadeHex(col, 0.8)); leg(90, Math.sin(p + 2.8), shadeHex(col, 0.8));
  g.beginPath(); g.moveTo(-170, -250 + bob); g.quadraticCurveTo(-200, -200 + bob, -190, -160 + bob); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-180, -250 + bob); g.bezierCurveTo(-170, -330 + bob, -60, -440 + bob, 10, -350 + bob); g.bezierCurveTo(60, -300 + bob, 150, -310 + bob, 170, -260 + bob);
  g.quadraticCurveTo(160, -200 + bob, 0, -200 + bob); g.quadraticCurveTo(-150, -195 + bob, -180, -250 + bob); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 6);
  // neck + head
  g.beginPath(); g.moveTo(140, -280 + bob); g.quadraticCurveTo(230, -260 + bob, 240, -400 + bob); g.lineTo(290, -410 + bob); g.quadraticCurveTo(275, -240 + bob, 165, -225 + bob); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(285, -420 + bob, 58, 30, 0.15, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.arc(275, -432 + bob, 7, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(262, -440 + bob); g.lineTo(290, -444 + bob); g.lineWidth = 5; g.stroke();
  g.beginPath(); g.moveTo(320, -405 + bob); g.quadraticCurveTo(333, -398 + bob, 340, -410 + bob); g.lineWidth = 4; g.stroke();
  blob4(g, 248, -448 + bob, 10, 16, shadeHex(col, 0.85), 4);
  // saddle blanket on the hump
  g.beginPath(); g.moveTo(-80, -360 + bob); g.quadraticCurveTo(10, -420 + bob, 60, -330 + bob); g.lineTo(40, -270 + bob); g.lineTo(-90, -280 + bob); g.closePath(); g.fillStyle = "#b8323a"; g.fill(); ink(g, 5);
  g.fillStyle = "#f2c94a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-70 + i * 35, -278 + bob, 7, 0, Math.PI * 2); g.fill(); }
  leg(-60, Math.sin(p), col); leg(120, Math.sin(p + 3.4), col);
  g.restore();
  return (-380 + bob) * s;
};
/** small river boat with a palm-thatch cabin and a name on the bow; waterline at y */
export const riverBoat = (g, x, y, s = 1, T = 0, name = "MARYS", dir = 1) => {
  g.save(); g.translate(x, y + 6 * Math.sin(T * 2)); g.rotate(0.02 * Math.sin(T * 1.6)); g.scale(s * dir, s);
  g.beginPath(); g.moveTo(-330, -60); g.lineTo(330, -60); g.quadraticCurveTo(320, 30, 230, 40); g.lineTo(-250, 40); g.quadraticCurveTo(-330, 20, -330, -60); g.closePath();
  g.fillStyle = "#7a4a2a"; g.fill(); ink(g, 7); g.fillStyle = "#5a321c"; g.fillRect(-320, -30, 640, 12);
  g.beginPath(); g.moveTo(-200, -60); g.lineTo(-200, -210); g.lineTo(120, -210); g.lineTo(120, -60); g.fillStyle = "#c9a060"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-240, -200); g.quadraticCurveTo(-40, -300, 160, -200); g.closePath(); g.fillStyle = "#8a9a3a"; g.fill(); ink(g, 6);
  g.strokeStyle = "rgba(60,40,20,0.5)"; g.lineWidth = 4; for (let i = -180; i < 120; i += 34) { g.beginPath(); g.moveTo(i, -200); g.lineTo(i + 10, -70); g.stroke(); }
  g.beginPath(); g.roundRect(-150, -170, 70, 60, 6); g.fillStyle = "#3a2a1e"; g.fill(); ink(g, 4);
  g.save(); g.scale(dir, 1); g.font = "900 46px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f6f0d8"; g.fillText(name, dir * 230, -14); g.restore();
  g.restore();
};
/** mosquito with buzzing wings */
export const mosquito = (g, x, y, s = 1, T = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  const f = Math.sin(T * 90) * 0.5;
  for (const k of [-1, 1]) { g.save(); g.rotate(k * (0.6 + f)); g.beginPath(); g.ellipse(0, -40, 16, 40, 0, 0, Math.PI * 2); g.fillStyle = "rgba(220,240,255,0.7)"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.restore(); }
  g.beginPath(); g.ellipse(0, 0, 40, 14, 0.2, 0, Math.PI * 2); g.fillStyle = "#4a3a3a"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(42, -6, 14, 0, Math.PI * 2); g.fillStyle = "#4a3a3a"; g.fill(); g.stroke(); g.beginPath(); g.arc(48, -10, 6, 0, Math.PI * 2); g.fillStyle = "#e83a3a"; g.fill();
  g.beginPath(); g.moveTo(54, -2); g.lineTo(92, 14); g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-10 + i * 16, 8); g.lineTo(-30 + i * 22, 50); g.lineTo(-40 + i * 24, 60); g.lineWidth = 3; g.stroke(); }
  g.restore();
};
/** canvas tent, base at y */
export const tent = (g, x, y, s = 1, col = "#c9b27a", glow = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-220, 0); g.lineTo(0, -230); g.lineTo(220, 0); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(0, -170); g.lineTo(60, 0); g.closePath(); g.fillStyle = glow ? `rgba(255,190,90,${0.5 + 0.5 * glow})` : "#5a4a30"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(0, -230); g.lineTo(0, -270); g.lineWidth = 8; g.stroke();
  g.restore();
};
/** striped lighthouse (Cape Agulhas has a red/white one), base at y */
export const lighthouse = (g, x, y, h, T = 0) => {
  g.save(); g.translate(x, y); const s = h / 600;
  g.beginPath(); g.moveTo(-70 * s, 0); g.lineTo(-45 * s, -480 * s); g.lineTo(45 * s, -480 * s); g.lineTo(70 * s, 0); g.closePath(); g.fillStyle = "#f6f0e0"; g.fill(); ink(g, 7);
  g.save(); g.clip(); g.fillStyle = "#c8323a"; for (let i = 0; i < 4; i++) g.fillRect(-90 * s, (-100 - i * 120) * s, 180 * s, 60 * s); g.restore();
  g.beginPath(); g.moveTo(-70 * s, 0); g.lineTo(-45 * s, -480 * s); g.lineTo(45 * s, -480 * s); g.lineTo(70 * s, 0); g.closePath(); ink(g, 7);
  g.beginPath(); g.rect(-60 * s, -500 * s, 120 * s, 20 * s); g.fillStyle = "#3a3a44"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(-34 * s, -570 * s, 68 * s, 70 * s); g.fillStyle = "#ffe48a"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(-46 * s, -570 * s); g.lineTo(0, -620 * s); g.lineTo(46 * s, -570 * s); g.closePath(); g.fillStyle = "#c8323a"; g.fill(); ink(g, 5);
  const a = T * 1.5; g.save(); g.translate(0, -535 * s); g.rotate(Math.sin(a) * 0.5);
  const gr = g.createLinearGradient(0, 0, 700 * s, 0); gr.addColorStop(0, "rgba(255,240,170,0.55)"); gr.addColorStop(1, "rgba(255,240,170,0)");
  g.beginPath(); g.moveTo(0, 0); g.lineTo(700 * s, -110 * s); g.lineTo(700 * s, 110 * s); g.closePath(); g.fillStyle = gr; g.fill(); g.restore();
  g.restore();
};
/** whitewashed North-African town (Algiers): stacked cubes, arches, a minaret; base at y */
export const whiteTown = (g, y, T = 0, seed = 3) => {
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const w = 120 + rnd(i + row * 9, seed) * 90, h = 90 + rnd(i, row + seed) * 100, x = -120 + i * 150 + (row % 2) * 60, yy = y - row * 110;
    g.beginPath(); g.rect(x, yy - h, w, h); g.fillStyle = ["#fbf7ee", "#f1ebde", "#e8e0cf"][(i + row) % 3]; g.fill(); ink(g, 5);
    g.beginPath(); g.roundRect(x + w * 0.3, yy - h * 0.7, w * 0.22, h * 0.42, [14, 14, 0, 0]); g.fillStyle = "#2f6fb0"; g.fill(); ink(g, 3);
  }
  const mx = 820, my = y - 330; g.beginPath(); g.rect(mx - 40, my - 300, 80, 300); g.fillStyle = "#fbf7ee"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(mx - 52, my - 320, 104, 26); g.fill(); ink(g, 5); g.beginPath(); g.rect(mx - 26, my - 380, 52, 60); g.fillStyle = "#fbf7ee"; g.fill(); ink(g, 5);
  g.beginPath(); g.arc(mx, my - 380, 26, Math.PI, 0); g.fillStyle = "#3f9e6a"; g.fill(); ink(g, 5);
};
/** Africa outline (normalised [0..1] points) + helpers to place towns */
export const AFRICA = [[0.08, 0.12], [0.2, 0.07], [0.33, 0.08], [0.42, 0.12], [0.52, 0.13], [0.62, 0.12], [0.68, 0.14], [0.74, 0.27], [0.82, 0.37], [0.95, 0.41], [0.92, 0.47], [0.83, 0.57],
  [0.8, 0.66], [0.78, 0.74], [0.7, 0.82], [0.6, 0.93], [0.47, 0.975], [0.42, 0.93], [0.38, 0.8], [0.34, 0.66], [0.33, 0.55], [0.31, 0.47], [0.27, 0.43], [0.14, 0.43], [0.07, 0.38], [0.0, 0.3], [0.03, 0.2]];
export const africa = (g, X, Y, Wd, Hd, col = "#e8b35e", T = 0) => {
  g.beginPath(); AFRICA.forEach(([u, v], i) => (i ? g.lineTo(X + u * Wd, Y + v * Hd) : g.moveTo(X + u * Wd, Y + v * Hd))); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 9);
  g.save(); g.clip(); // green jungle belt + savanna band + sahara stays sand
  g.fillStyle = "rgba(90,150,70,0.85)"; g.beginPath(); g.ellipse(X + 0.5 * Wd, Y + 0.53 * Hd, 0.32 * Wd, 0.09 * Hd, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(170,170,80,0.6)"; g.fillRect(X, Y + 0.38 * Hd, Wd, 0.07 * Hd); g.fillRect(X, Y + 0.62 * Hd, Wd, 0.14 * Hd);
  g.restore();
  g.beginPath(); g.ellipse(X + 0.86 * Wd, Y + 0.72 * Hd, 0.035 * Wd, 0.09 * Hd, 0.3, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6); // Madagascar
};

// ---------------- (2026-11-27) fur-trade North set: Orkney, ships, palisade forts, birchbark canoes, snow, hearth ----------------
/** snowy spruce, base at (x, y), height h */
export const spruce = (g, x, y, h, col = "#1f4a3a", snow = true) => {
  g.beginPath(); g.rect(x - h * 0.04, y - h * 0.12, h * 0.08, h * 0.12); g.fillStyle = "#5a3a24"; g.fill(); ink(g, Math.max(2, h * 0.015));
  for (let i = 0; i < 4; i++) {
    const t = y - h * 0.1 - i * h * 0.22, w = h * (0.36 - i * 0.075), top = t - h * 0.32;
    g.beginPath(); g.moveTo(x - w, t); g.quadraticCurveTo(x - w * 0.4, t - h * 0.05, x, top); g.quadraticCurveTo(x + w * 0.4, t - h * 0.05, x + w, t);
    g.quadraticCurveTo(x, t + h * 0.04, x - w, t); g.closePath(); g.fillStyle = shadeHex(col, 1 + i * 0.06); g.fill(); ink(g, Math.max(2, h * 0.014));
    if (snow) { g.beginPath(); g.moveTo(x - w * 0.55, t - h * 0.1); g.quadraticCurveTo(x - w * 0.2, t - h * 0.16, x, top + h * 0.06);
      g.quadraticCurveTo(x + w * 0.25, t - h * 0.14, x + w * 0.5, t - h * 0.08); g.quadraticCurveTo(x, t - h * 0.05, x - w * 0.55, t - h * 0.1); g.fillStyle = "#f4f8fc"; g.fill(); }
  }
};
/** falling snow over the whole screen (screen space). amt 0..1, wind px/s */
export const snowfall = (g, T, amt = 1, wind = 60, W = 1080, H = 1920, seed = 3) => {
  g.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 160 * amt; i++) {
    const sp = 70 + rnd(i, seed) * 120, r = 3 + rnd(i, seed + 1) * 7, y = ((rnd(i, seed + 2) * H + T * sp) % (H + 40)) - 20;
    const x = ((rnd(i, seed + 3) * W + T * wind + 20 * Math.sin(T * 1.3 + i)) % (W + 40) + W + 40) % (W + 40) - 20;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};
/** snow ground with soft drifts */
export const snowGround = (g, y, col = "#eef3f8", x0 = -1500, x1 = 2600) => {
  g.beginPath(); g.moveTo(x0, 4000); for (let x = x0; x <= x1; x += 30) g.lineTo(x, y - 18 * Math.sin(x * 0.006) - 10 * Math.sin(x * 0.017 + 1)); g.lineTo(x1, 4000); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 5);
  for (let i = 0; i < 14; i++) { const x = x0 + rnd(i, 9) * (x1 - x0), yy = y + 60 + rnd(i, 8) * 500; g.beginPath(); g.ellipse(x, yy, 90, 10, 0, 0, Math.PI * 2); g.fillStyle = "rgba(120,150,190,0.18)"; g.fill(); }
};
/** wooden palisade fort: pointed log wall, corner bastion, gate, chimney smoke, pennant. s=1 → ~900 px wide. o: flag colour, gateOpen 0..1, sign text */
export const fort = (g, x, y, s, T = 0, o = {}) => {
  const flag = o.flag ?? "#c8323a"; g.save(); g.translate(x, y); g.scale(s, s);
  // buildings behind
  for (const [bx, bw, bh] of [[-300, 220, 170], [80, 260, 200]]) {
    g.beginPath(); g.rect(bx, -330 - bh * 0.2, bw, bh); g.fillStyle = "#9a6a44"; g.fill(); ink(g, 6);
    g.beginPath(); g.moveTo(bx - 20, -330 - bh * 0.2); g.lineTo(bx + bw / 2, -330 - bh * 0.2 - 110); g.lineTo(bx + bw + 20, -330 - bh * 0.2); g.closePath(); g.fillStyle = "#f2f6fa"; g.fill(); ink(g, 6);
  }
  for (let i = 0; i < 5; i++) { const k = ((T * 0.25 + i / 5) % 1); g.beginPath(); g.arc(160 + 40 * k + 10 * Math.sin(T + i), -620 - k * 260, 26 + k * 40, 0, Math.PI * 2); g.fillStyle = `rgba(220,225,232,${0.7 * (1 - k)})`; g.fill(); }
  g.beginPath(); g.rect(140, -640, 40, 120); g.fillStyle = "#8a8a90"; g.fill(); ink(g, 5);
  // flag pole + pennant
  g.beginPath(); g.moveTo(-60, -330); g.lineTo(-60, -760); g.lineWidth = 9; g.strokeStyle = "#5a3a24"; g.stroke();
  g.save(); g.translate(-56, -756); g.transform(1, 0.05 * Math.sin(T * 3), 0, 1, 0, 0); g.beginPath(); g.moveTo(0, 0);
  for (let i = 0; i <= 10; i++) g.lineTo(i * 18, i * 5 + 10 * Math.sin(T * 5 - i * 0.6)); for (let i = 10; i >= 0; i--) g.lineTo(i * 18, 90 - i * 4 + 10 * Math.sin(T * 5 - i * 0.6));
  g.closePath(); g.fillStyle = flag; g.fill(); ink(g, 5); g.restore();
  // pointed logs
  for (let i = -11; i <= 11; i++) { const lx = i * 40, top = -360 - 18 * ((i * 7) % 3);
    if (Math.abs(lx) < 70) continue;
    g.beginPath(); g.moveTo(lx - 20, 0); g.lineTo(lx - 20, top + 30); g.lineTo(lx, top); g.lineTo(lx + 20, top + 30); g.lineTo(lx + 20, 0); g.closePath();
    g.fillStyle = i % 2 ? "#8a5a34" : "#7a4e2c"; g.fill(); ink(g, 5);
    g.beginPath(); g.moveTo(lx - 20, top + 30); g.lineTo(lx, top + 18); g.lineTo(lx + 20, top + 30); g.fillStyle = "#f4f8fc"; g.fill(); }
  g.beginPath(); g.rect(-470, -170, 940, 22); g.fillStyle = "#5a3a24"; g.fill(); ink(g, 4);
  // gate
  const go = o.gateOpen ?? 0; g.beginPath(); g.rect(-70, -300, 140, 300); g.fillStyle = "#2a1c16"; g.fill(); ink(g, 6);
  if (o.inside) { g.fillStyle = "rgba(255,170,80,0.55)"; g.fillRect(-60, -290, 120, 290); }
  for (const sd of [-1, 1]) { g.save(); g.translate(sd * 70, 0); g.scale(1 - go * 0.8, 1); g.beginPath(); g.rect(sd > 0 ? -70 : 0, -300, 70, 300); g.fillStyle = "#6a4426"; g.fill(); ink(g, 6);
    for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(sd > 0 ? -70 : 0, -100 * k); g.lineTo(sd > 0 ? 0 : 70, -100 * k); g.lineWidth = 6; g.strokeStyle = "#3a2618"; g.stroke(); } g.restore(); }
  // corner bastion
  g.beginPath(); g.rect(300, -520, 200, 520); g.fillStyle = "#8a5a34"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(280, -520); g.lineTo(400, -640); g.lineTo(520, -520); g.closePath(); g.fillStyle = "#f2f6fa"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(375, -420, 50, 50); g.fillStyle = o.inside ? "#ffcf7a" : "#2a1c16"; g.fill(); ink(g, 4);
  if (o.sign) { g.beginPath(); g.rect(-190, -420, 380, 90); g.fillStyle = "#efe6d2"; g.fill(); ink(g, 6); g.fillStyle = INK; g.font = "900 46px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign, 0, -374); }
  g.restore();
};
/** birchbark canoe side view, water line at y. s=1 → ~900 px. o: paddlers [{skin, cap, jacket, hair?}], bales n, T, dir, stroke speed */
export const furCanoe = (g, x, y, s, T = 0, o = {}) => {
  const dir = o.dir ?? 1, pad = o.paddlers ?? [], sp = o.speed ?? 4;
  g.save(); g.translate(x, y + 5 * Math.sin(T * 2)); g.rotate(0.02 * Math.sin(T * 1.7)); g.scale(s * dir, s);
  // paddlers behind the gunwale
  pad.forEach((c, i) => {
    const px = -300 + i * (600 / Math.max(1, pad.length - 1 || 1)), ph = T * sp + i * 0.5, sw = Math.sin(ph);
    g.beginPath(); g.ellipse(px, -110, 46, 70, 0.1 * sw, 0, Math.PI * 2); g.fillStyle = c.jacket; g.fill(); ink(g, 6);
    g.beginPath(); g.ellipse(px + 6, -205, 40, 44, 0, 0, Math.PI * 2); g.fillStyle = c.skin; g.fill(); ink(g, 6);
    if (c.hair) { g.beginPath(); g.ellipse(px - 4, -228, 42, 26, 0, Math.PI, 0); g.fillStyle = c.hair; g.fill(); ink(g, 4); }
    if (c.cap) { g.beginPath(); g.moveTo(px - 42, -212); g.quadraticCurveTo(px - 40, -262, px + 4, -264); g.quadraticCurveTo(px + 48, -262, px + 48, -212); g.closePath(); g.fillStyle = c.cap; g.fill(); ink(g, 5);
      g.beginPath(); g.rect(px - 44, -222, 94, 16); g.fillStyle = shadeHex(c.cap, 0.8); g.fill(); ink(g, 3); g.beginPath(); g.arc(px + 4, -268, 12, 0, Math.PI * 2); g.fillStyle = "#f2eadc"; g.fill(); ink(g, 3); }
    g.fillStyle = INK; g.beginPath(); g.arc(px + 22, -208, 4.5, 0, Math.PI * 2); g.fill();
    if (c.beard) { g.beginPath(); g.ellipse(px + 10, -178, 30, 22, 0, 0, Math.PI); g.fillStyle = c.beard; g.fill(); ink(g, 3); }
    // paddle: sweeps from front (+x) to back (-x)
    const a = -0.5 + 0.9 * (0.5 + 0.5 * sw), hx = px + 40 + 60 * sw, hy = -140;
    g.save(); g.translate(hx, hy); g.rotate(a); g.beginPath(); g.moveTo(0, -80); g.lineTo(0, 170); g.lineWidth = 12; g.strokeStyle = "#a8743c"; g.stroke(); ink(g, 0.001);
    g.beginPath(); g.ellipse(0, 210, 22, 60, 0, 0, Math.PI * 2); g.fillStyle = "#c08a4a"; g.fill(); ink(g, 5); g.restore();
    g.beginPath(); g.moveTo(px + 20, -130); g.lineTo(hx, hy); g.lineWidth = 16; g.strokeStyle = shadeHex(c.jacket, 0.7); g.stroke();
  });
  for (let i = 0; i < (o.bales ?? 0); i++) bale(g, -120 + i * 120, -70, 0.55, i);
  // hull
  g.beginPath(); g.moveTo(-460, -150); g.quadraticCurveTo(-430, -60, -330, -40); g.lineTo(330, -40); g.quadraticCurveTo(430, -60, 460, -150);
  g.quadraticCurveTo(470, -60, 380, 10); g.quadraticCurveTo(0, 50, -380, 10); g.quadraticCurveTo(-470, -60, -460, -150); g.closePath();
  g.fillStyle = "#efe2c4"; g.fill(); ink(g, 7);
  g.save(); g.clip(); for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(i * 50, -40); g.lineTo(i * 52, 40); g.lineWidth = 3; g.strokeStyle = "#6a5a4a"; g.stroke(); }
  for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(-400 + rnd(i, 1) * 800, -20 + rnd(i, 2) * 40); g.lineTo(-380 + rnd(i, 1) * 800, -20 + rnd(i, 2) * 40); g.lineWidth = 4; g.strokeStyle = "#3a2e2a"; g.stroke(); } g.restore();
  g.beginPath(); g.moveTo(-440, -120); g.quadraticCurveTo(-400, -50, -330, -40); g.lineTo(330, -40); g.quadraticCurveTo(400, -50, 440, -120); g.lineWidth = 12; g.strokeStyle = "#8a5a34"; g.stroke();
  g.restore();
};
/** bale of furs tied with rope */
export const bale = (g, x, y, s = 1, seed = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(0.05 * (rnd(seed, 1) - 0.5));
  g.beginPath(); g.roundRect(-90, -70, 180, 140, 30); g.fillStyle = "#7a5232"; g.fill(); ink(g, 6);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-70 + i * 28, -60); g.quadraticCurveTo(-60 + i * 28, 0, -72 + i * 28, 60); g.lineWidth = 3; g.strokeStyle = "#4a3020"; g.stroke(); }
  for (const yy of [-30, 30]) { g.beginPath(); g.moveTo(-92, yy); g.lineTo(92, yy); g.lineWidth = 9; g.strokeStyle = "#d8c08a"; g.stroke(); }
  g.beginPath(); g.moveTo(0, -72); g.lineTo(0, 72); g.lineWidth = 9; g.strokeStyle = "#d8c08a"; g.stroke(); g.restore();
};
/** stretched beaver pelt on a willow hoop */
export const pelt = (g, x, y, s = 1) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 90, 110, 0, 0, Math.PI * 2); g.lineWidth = 10; g.strokeStyle = "#c8a070"; g.stroke();
  g.beginPath(); g.ellipse(0, 0, 70, 90, 0, 0, Math.PI * 2); g.fillStyle = "#7a4e2c"; g.fill(); ink(g, 5);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 70, Math.sin(a) * 90); g.lineTo(Math.cos(a) * 90, Math.sin(a) * 110); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } g.restore();
};
/** three-masted sailing ship (c. 1800), side view, waterline at y, facing right (dir -1 left). s=1 → ~800 px wide */
export const tallShip = (g, x, y, s, T = 0, o = {}) => {
  const dir = o.dir ?? 1; g.save(); g.translate(x, y + 8 * Math.sin(T * 1.4)); g.rotate(0.03 * Math.sin(T * 1.1)); g.scale(s * dir, s);
  for (const [mx, h] of [[-220, 520], [0, 620], [210, 500]]) {
    g.beginPath(); g.moveTo(mx, -60); g.lineTo(mx, -60 - h); g.lineWidth = 14; g.strokeStyle = "#5a3a24"; g.stroke();
    for (let k = 0; k < 3; k++) { const yy = -110 - k * h * 0.3, w = 120 - k * 24, bul = 26 + 6 * Math.sin(T * 2 + k + mx);
      g.beginPath(); g.moveTo(mx - w, yy - h * 0.24); g.lineTo(mx + w, yy - h * 0.24); g.quadraticCurveTo(mx + w + bul, yy - h * 0.12, mx + w, yy); g.lineTo(mx - w, yy); g.quadraticCurveTo(mx - w + bul, yy - h * 0.12, mx - w, yy - h * 0.24);
      g.fillStyle = o.sail ?? "#f4ecd8"; g.fill(); ink(g, 5); }
    g.save(); g.translate(mx, -60 - h); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, 12 + 6 * Math.sin(T * 6 + mx)); g.lineTo(0, 26); g.closePath(); g.fillStyle = o.flag ?? "#c8323a"; g.fill(); ink(g, 4); g.restore();
  }
  g.beginPath(); g.moveTo(330, -60); g.lineTo(520, -200); g.lineWidth = 9; g.strokeStyle = "#5a3a24"; g.stroke();
  g.beginPath(); g.moveTo(-400, -110); g.lineTo(360, -80); g.quadraticCurveTo(420, -80, 450, -110); g.quadraticCurveTo(400, 20, 300, 40); g.lineTo(-330, 40); g.quadraticCurveTo(-400, 0, -400, -110); g.closePath();
  g.fillStyle = o.hull ?? "#3a2a24"; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-395, -60); g.lineTo(420, -40); g.lineWidth = 18; g.strokeStyle = o.stripe ?? "#d8b04a"; g.stroke();
  for (let i = 0; i < 8; i++) { g.beginPath(); g.rect(-300 + i * 85, -74, 26, 22); g.fillStyle = "#1a1416"; g.fill(); }
  g.restore();
};
/** stone fireplace with a log fire, base at (x, y). s=1 → ~520 px wide */
export const hearth = (g, x, y, s, T = 0, flameH = 230) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  const glow = g.createRadialGradient(0, -120, 40, 0, -120, 700); glow.addColorStop(0, "rgba(255,170,70,0.45)"); glow.addColorStop(1, "rgba(255,170,70,0)"); g.fillStyle = glow; g.fillRect(-900, -900, 1800, 1300);
  g.beginPath(); g.rect(-260, -560, 520, 560); g.fillStyle = "#8a8790"; g.fill(); ink(g, 7);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const bx = -250 + c * 104 + (r % 2) * 52, by = -550 + r * 80; g.beginPath(); g.roundRect(bx, by, 96, 72, 14); g.fillStyle = shadeHex("#9a97a0", 0.9 + 0.2 * rnd(r * 7 + c, 3)); g.fill(); ink(g, 3); }
  g.beginPath(); g.moveTo(-170, 0); g.lineTo(-170, -260); g.quadraticCurveTo(0, -340, 170, -260); g.lineTo(170, 0); g.closePath(); g.fillStyle = "#1e1416"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-300, -600, 600, 50); g.fillStyle = "#6a4426"; g.fill(); ink(g, 6);
  for (const [lx, a] of [[-60, 0.3], [60, -0.3]]) { g.save(); g.translate(lx, -30); g.rotate(a); g.beginPath(); g.roundRect(-90, -18, 180, 36, 16); g.fillStyle = "#6a4426"; g.fill(); ink(g, 5); g.restore(); }
  flame(g, -30, -40, flameH * 0.8, T); flame(g, 40, -40, flameH, T + 1.3);
  g.beginPath(); g.rect(-320, 0, 640, 40); g.fillStyle = "#6f6c76"; g.fill(); ink(g, 6);
  g.restore();
};
/** interior wall of horizontal logs filling x0..x1, y0..y1 */
export const logWall = (g, x0, y0, x1, y1, col = "#8a5a34") => {
  for (let y = y0, i = 0; y < y1; y += 90, i++) { g.beginPath(); g.roundRect(x0, y, x1 - x0, 86, 40); g.fillStyle = shadeHex(col, 0.9 + 0.15 * rnd(i, 2)); g.fill(); ink(g, 5);
    g.beginPath(); g.ellipse(x0 + 60 + rnd(i, 3) * (x1 - x0 - 120), y + 43, 18, 10, 0, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = shadeHex(col, 0.6); g.stroke(); }
};
/** wooden wash tub with suds; base at (x, y) */
export const washtub = (g, x, y, s, T = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (let i = 0; i < 9; i++) { const k = (T * 0.6 + i / 9) % 1; g.beginPath(); g.arc(-150 + rnd(i, 1) * 300, -190 - k * 260, 14 + 16 * rnd(i, 2), 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; g.fill(); g.lineWidth = 3; g.strokeStyle = `rgba(36,23,38,${0.6 * (1 - k)})`; g.stroke(); }
  g.beginPath(); g.moveTo(-220, -190); g.lineTo(220, -190); g.lineTo(180, 0); g.lineTo(-180, 0); g.closePath(); g.fillStyle = "#a8743c"; g.fill(); ink(g, 7);
  for (const yy of [-150, -50]) { g.beginPath(); g.moveTo(-214 + (yy + 190) * 0.2, yy); g.lineTo(214 - (yy + 190) * 0.2, yy); g.lineWidth = 12; g.strokeStyle = "#5a5a66"; g.stroke(); }
  for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(-170 + i * 48, -195, 34 + 6 * Math.sin(T * 3 + i), Math.PI, 0); g.fillStyle = "#ffffff"; g.fill(); ink(g, 3); }
  g.restore();
};
/** knitted stocking */
export const stocking = (g, x, y, s = 1, col = "#c8323a", rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(-30, -110); g.lineTo(30, -110); g.lineTo(30, 30); g.quadraticCurveTo(80, 40, 80, 70); g.quadraticCurveTo(70, 100, 0, 95); g.quadraticCurveTo(-34, 90, -30, 40); g.closePath();
  g.fillStyle = col; g.fill(); ink(g, 5); g.beginPath(); g.rect(-34, -124, 68, 30); g.fillStyle = "#f2eadc"; g.fill(); ink(g, 4);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-28, -70 + i * 30); g.lineTo(28, -70 + i * 30); g.lineWidth = 3; g.strokeStyle = shadeHex(col, 0.7); g.stroke(); } g.restore();
};
/** Orkney stone cottage with a roped turf roof, base at (x, y) */
export const croft = (g, x, y, s = 1, lit = false) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-200, -200, 400, 200); g.fillStyle = "#a9a49a"; g.fill(); ink(g, 6);
  for (let i = 0; i < 16; i++) { g.beginPath(); g.roundRect(-190 + (i % 5) * 78 + ((i / 5 | 0) % 2) * 30, -190 + (i / 5 | 0) * 60, 60, 46, 12); g.lineWidth = 3; g.strokeStyle = "#6a665e"; g.stroke(); }
  g.beginPath(); g.moveTo(-230, -190); g.quadraticCurveTo(-200, -330, 0, -340); g.quadraticCurveTo(200, -330, 230, -190); g.closePath(); g.fillStyle = "#8a7a3a"; g.fill(); ink(g, 6);
  for (let i = 0; i < 5; i++) { const rx = -150 + i * 75; g.beginPath(); g.moveTo(rx * 0.3, -338); g.quadraticCurveTo(rx * 0.9, -280, rx * 1.1, -200); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(rx * 1.1, -186, 14, 0, Math.PI * 2); g.fillStyle = "#8a8790"; g.fill(); ink(g, 3); }
  g.beginPath(); g.rect(-40, -130, 80, 130); g.fillStyle = "#4a3020"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(80, -140, 70, 60); g.fillStyle = lit ? "#ffd07a" : "#2a2a36"; g.fill(); ink(g, 5);
  g.restore();
};
/** ring of standing stones (Orkney), centre base at (x, y) */
export const standingStones = (g, x, y, s = 1) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  [[-320, 0.9, 260], [-180, 0.7, 330], [-40, 0.55, 300], [100, 0.65, 360], [240, 0.8, 280], [360, 1, 240]].forEach(([sx, k, h], i) => {
    const yy = 40 * (1 - k); g.beginPath(); g.moveTo(sx - 34 * k, yy); g.lineTo(sx - 28 * k, yy - h * k); g.lineTo(sx + 6 * k, yy - h * k - 30 * k); g.lineTo(sx + 32 * k, yy - h * k + 10); g.lineTo(sx + 36 * k, yy); g.closePath();
    g.fillStyle = shadeHex("#8f8a8a", 0.85 + 0.25 * rnd(i, 4)); g.fill(); ink(g, 5);
    g.beginPath(); g.ellipse(sx + 8 * k, yy - h * k * 0.6, 10 * k, 22 * k, 0, 0, Math.PI * 2); g.fillStyle = "#9ab06a"; g.fill(); });
  g.restore();
};
/** swaddled baby in a blanket (for 'hold' poses), centred at (x, y) */
export const babyBundle = (g, x, y, s = 1, T = 0, col = "#efe6d2") => {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.3 + 0.05 * Math.sin(T * 2));
  g.beginPath(); g.ellipse(0, 0, 95, 52, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(-55, -6, 40, 38, 0, 0, Math.PI * 2); g.fillStyle = "#f6d8bc"; g.fill(); ink(g, 5);
  g.beginPath(); g.arc(-66, -8, 9, 0.2, Math.PI - 0.2); g.moveTo(-40, -8); g.arc(-46, -8, 9, 0.2, Math.PI - 0.2); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(-56, 12, 6, 0, Math.PI); g.stroke();
  g.beginPath(); g.ellipse(-60, 6, 7, 4, 0, 0, Math.PI * 2); g.fillStyle = "rgba(240,120,120,0.5)"; g.fill();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-10 + i * 30, -46); g.quadraticCurveTo(0 + i * 30, 0, -12 + i * 30, 46); g.lineWidth = 3; g.strokeStyle = "#c8b89a"; g.stroke(); }
  g.restore();
};
/** stylised North Atlantic map: North America (with Hudson Bay) on the left, Scotland + Orkney on the right. Normalised to (x, y, w, h) */
export const NAMER = [[0, 0.08], [0.18, 0.05], [0.3, 0.12], [0.33, 0.2], [0.26, 0.24], [0.2, 0.3], [0.22, 0.44], [0.27, 0.5], [0.3, 0.42], [0.36, 0.4], [0.42, 0.3], [0.45, 0.36], [0.47, 0.5],
  [0.42, 0.56], [0.44, 0.62], [0.38, 0.66], [0.34, 0.74], [0.3, 0.82], [0.2, 0.9], [0.12, 0.98], [0, 1]];
export const HBAY = [[0.12, 0.22], [0.2, 0.24], [0.2, 0.3], [0.22, 0.44], [0.16, 0.52], [0.13, 0.5], [0.08, 0.4], [0.07, 0.3]];
export const SCOT = [[0.86, 0.36], [0.9, 0.33], [0.93, 0.36], [0.92, 0.44], [0.95, 0.5], [0.93, 0.56], [0.95, 0.64], [0.9, 0.7], [0.86, 0.64], [0.84, 0.54], [0.86, 0.46], [0.83, 0.42]];
export const atlantic = (g, x, y, w, h, T = 0, col = "#d9cfae") => {
  const P = (pts) => { g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(x + u * w, y + v * h) : g.moveTo(x + u * w, y + v * h))); g.closePath(); };
  g.save(); g.lineJoin = "round"; P(NAMER); g.fillStyle = col; g.fill(); ink(g, 7); P(HBAY); g.fillStyle = "#6f9fc4"; g.fill(); ink(g, 6);
  P(SCOT); g.fillStyle = col; g.fill(); ink(g, 6);
  for (const [u, v, r] of [[0.9, 0.29, 0.012], [0.92, 0.28, 0.009], [0.88, 0.27, 0.008]]) { g.beginPath(); g.ellipse(x + u * w, y + v * h, r * w * 1.4, r * h * 0.9, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 4); }
  for (let i = 0; i < 6; i++) { const yy = y + h * (0.2 + i * 0.13), xx = x + w * (0.6 + 0.05 * Math.sin(i)); g.beginPath(); g.moveTo(xx - 40, yy); g.quadraticCurveTo(xx - 20, yy - 14 + 4 * Math.sin(T * 2 + i), xx, yy); g.quadraticCurveTo(xx + 20, yy + 14, xx + 40, yy); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,0.5)"; g.stroke(); }
  g.restore();
};
/** wall clock face with moving hands; k 0..1 = one full turn of the minute hand */
export const clockFace = (g, x, y, r, k = 0) => {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "#f4ecd8"; g.fill(); ink(g, r * 0.07);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); g.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); g.lineWidth = r * 0.05; g.strokeStyle = INK; g.stroke(); }
  const m = -Math.PI / 2 + k * Math.PI * 2, hh = -Math.PI / 2 + (k / 12) * Math.PI * 2 + Math.PI * 0.3;
  g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(hh) * r * 0.45, y + Math.sin(hh) * r * 0.45); g.lineWidth = r * 0.09; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(m) * r * 0.72, y + Math.sin(m) * r * 0.72); g.lineWidth = r * 0.06; g.strokeStyle = "#c8323a"; g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.07, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  // arc swept
  g.beginPath(); g.arc(x, y, r * 0.6, -Math.PI / 2, m); g.lineWidth = r * 0.08; g.strokeStyle = "rgba(255,154,60,0.45)"; g.stroke();
};

// ================= (2026-11-28) evolution-letter additions: Victorian science + Malay-archipelago naturalist =================
/** birdwing butterfly (flapping): fore = forewing colour, hind = hindwing colour; dir rotates the whole body */
export const birdwing = (g, x, y, s = 1, T = 0, hind = "#ffa51f", fore = "#1c1a22", rot = 0) => {
  const f = 0.25 + 0.75 * Math.abs(Math.cos(T * 11 + x * 0.01));
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const k of [-1, 1]) { g.save(); g.scale(k * f, 1);
    g.beginPath(); g.moveTo(0, -6); g.bezierCurveTo(30, -70, 110, -86, 128, -54); g.bezierCurveTo(118, -20, 60, -4, 0, 4); g.fillStyle = fore; g.fill(); ink(g, 4);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(10, -6); g.lineTo(70 + i * 20, -60 + i * 12); g.lineWidth = 2; g.strokeStyle = "#5a5a6a"; g.stroke(); }
    g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(50, 0, 96, 24, 84, 64); g.bezierCurveTo(60, 86, 18, 60, 0, 22); g.fillStyle = hind; g.fill(); ink(g, 4);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(30 + i * 18, 40 + i * 6, 5, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
    g.restore(); }
  g.beginPath(); g.ellipse(0, 6, 8, 34, 0, 0, Math.PI * 2); g.fillStyle = "#2a2226"; g.fill(); ink(g, 3);
  g.beginPath(); g.ellipse(0, 18, 6, 18, 0, 0, Math.PI * 2); g.fillStyle = "#ffd23a"; g.fill(); ink(g, 2);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 3, -26); g.quadraticCurveTo(k * 14, -50, k * 22, -56); ink(g, 2.5); g.beginPath(); g.arc(k * 22, -56, 4, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
  g.restore();
};
/** cartoon beetle seen from above; horn = 0..1 horn length, legs wiggle with T */
export const beetle = (g, x, y, s = 1, col = "#3f8a4a", horn = 0, T = 0, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const w = 6 * Math.sin(T * 14 + i * 2 + k); g.beginPath(); g.moveTo(k * 30, -16 + i * 22); g.lineTo(k * 58, -26 + i * 26 + w); g.lineTo(k * 66, -12 + i * 28 + w); ink(g, 5); }
  if (horn > 0) { g.beginPath(); g.moveTo(-8, -58); g.quadraticCurveTo(-6, -58 - 90 * horn, 10, -70 - 110 * horn); g.quadraticCurveTo(6, -58 - 60 * horn, 8, -58); g.closePath(); g.fillStyle = shadeHex(col, 0.7); g.fill(); ink(g, 4); }
  g.beginPath(); g.ellipse(0, -52, 20, 16, 0, 0, Math.PI * 2); g.fillStyle = shadeHex(col, 0.6); g.fill(); ink(g, 4);
  g.beginPath(); g.ellipse(0, 8, 38, 52, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(0, -42); g.lineTo(0, 58); ink(g, 3);
  g.beginPath(); g.ellipse(-14, -14, 8, 16, 0.3, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.35)"; g.fill();
  g.restore();
};
/** big tropical leaf (banana / fern-like), base at (x,y), length L, angle a (radians, 0 = up), sway with T */
export const leaf = (g, x, y, L, a, col = "#2f8a4a", T = 0) => {
  g.save(); g.translate(x, y); g.rotate(a + 0.05 * Math.sin(T * 1.6 + x * 0.013)); const w = L * 0.28;
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -L * 0.3, -w * 0.9, -L * 0.8, 0, -L); g.bezierCurveTo(w * 0.9, -L * 0.8, w, -L * 0.3, 0, 0); g.fillStyle = col; g.fill(); ink(g, 4);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * 0.96); g.lineWidth = 3; g.strokeStyle = shadeHex(col, 0.65); g.stroke();
  for (let i = 1; i < 7; i++) for (const k of [-1, 1]) { const yy = -L * (i / 7.5); g.beginPath(); g.moveTo(0, yy); g.lineTo(k * w * 0.7 * Math.sin((i / 7) * Math.PI), yy - L * 0.08); g.lineWidth = 2; g.strokeStyle = shadeHex(col, 0.75); g.stroke(); }
  g.restore();
};
/** layered jungle wall: rows of leaves from a base line (cols = far→near) */
export const jungle = (g, y, T = 0, cols = ["#1f5a3a", "#2f7a46", "#3f9a52"], dens = 1, x0 = -300, x1 = 1400) => {
  cols.forEach((c, r) => { const n = Math.round((10 + r * 2) * dens); for (let i = 0; i < n; i++) { const x = x0 + ((i + rnd(i, r) * 0.6) / n) * (x1 - x0), L = 260 + r * 90 + rnd(i, r + 5) * 140;
    leaf(g, x, y + r * 70, L, (rnd(i, r + 9) - 0.5) * 1.6, c, T + r); } });
};
/** volcanic island (Ternate-like cone) with a smoke plume and a beach */
export const volcanoIsle = (g, x, y, w, T = 0) => {
  const h = w * 0.55;
  for (let i = 0; i < 5; i++) { const k = ((T * 0.25 + i / 5) % 1); g.beginPath(); g.arc(x + w * 0.03 + 40 * k + 20 * Math.sin(i), y - h - 30 - k * 260, 30 + k * 70, 0, Math.PI * 2); g.fillStyle = `rgba(235,230,225,${0.75 * (1 - k)})`; g.fill(); }
  g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.2, y - h * 0.6, x - w * 0.06, y - h); g.lineTo(x + w * 0.07, y - h); g.quadraticCurveTo(x + w * 0.22, y - h * 0.6, x + w / 2, y); g.closePath();
  const gr = g.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, "#7a6a5a"); gr.addColorStop(0.35, "#4f8a4a"); gr.addColorStop(1, "#2f6a3a"); g.fillStyle = gr; g.fill(); ink(g, 6);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x - w * 0.04 + i * w * 0.02, y - h + 10); g.lineTo(x - w * (0.25 - i * 0.12), y - h * 0.25); g.lineWidth = 3; g.strokeStyle = "rgba(30,60,30,0.35)"; g.stroke(); }
  g.beginPath(); g.ellipse(x, y, w * 0.56, w * 0.05, 0, Math.PI, 0); g.fillStyle = "#f2d9a0"; g.fill(); ink(g, 5);
};
/** palm-thatch hut on stilts */
export const stiltHut = (g, x, y, s = 1, glow = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const k of [-140, -50, 50, 140]) { g.beginPath(); g.rect(k - 8, -150, 16, 150); g.fillStyle = "#7a5232"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-180, -170, 360, 24); g.fillStyle = "#9a6a3e"; g.fill(); ink(g, 4);
  g.beginPath(); g.rect(-160, -330, 320, 160); g.fillStyle = "#c8a06a"; g.fill(); ink(g, 5);
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-160 + i * 40, -330); g.lineTo(-160 + i * 40, -170); g.lineWidth = 2; g.strokeStyle = "#8a6a3a"; g.stroke(); }
  g.beginPath(); g.rect(-40, -300, 80, 100); g.fillStyle = glow ? `rgba(255,200,110,${0.6 + 0.4 * glow})` : "#3a2a1e"; g.fill(); ink(g, 4);
  g.beginPath(); g.moveTo(-220, -320); g.lineTo(0, -470); g.lineTo(220, -320); g.closePath(); g.fillStyle = "#b8904a"; g.fill(); ink(g, 5);
  for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(-200 + i * 44, -326); g.lineTo(-180 + i * 40, -360 - (i < 5 ? i : 9 - i) * 22); g.lineWidth = 2.5; g.strokeStyle = "#8a6a2a"; g.stroke(); }
  g.restore();
};
/** Victorian room backdrop: damask wallpaper, dado rail, wainscot and floorboards. wall colour, floor y */
export const victorianRoom = (g, wall = "#7a2a36", floorY = 1500, T = 0, x0 = -800, x1 = 1900) => {
  g.fillStyle = wall; g.fillRect(x0, -1200, x1 - x0, floorY + 1200);
  g.fillStyle = shadeHex(wall, 1.18);
  for (let r = -6; r < 16; r++) for (let c = -6; c < 16; c++) { const xx = c * 120 + (r % 2) * 60, yy = r * 120; if (yy > floorY - 360) continue;
    g.beginPath(); g.moveTo(xx, yy - 30); g.quadraticCurveTo(xx + 22, yy, xx, yy + 30); g.quadraticCurveTo(xx - 22, yy, xx, yy - 30); g.fill(); g.beginPath(); g.arc(xx, yy, 6, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#4a2a1e"; g.fillRect(x0, floorY - 340, x1 - x0, 340); g.fillStyle = "#c8a040"; g.fillRect(x0, floorY - 352, x1 - x0, 14);
  for (let i = 0; i < 24; i++) { g.beginPath(); g.rect(x0 + 40 + i * 140, floorY - 300, 100, 240); g.lineWidth = 4; g.strokeStyle = "#2e1a12"; g.stroke(); }
  g.fillStyle = "#6a4426"; g.fillRect(x0, floorY, x1 - x0, 3000);
  for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(x0, floorY + i * 50 + i * i * 4); g.lineTo(x1, floorY + i * 50 + i * i * 4); g.lineWidth = 3; g.strokeStyle = "#4a2e1a"; g.stroke(); }
};
/** gilt picture frame with a tiny landscape or a portrait silhouette */
export const frame = (g, x, y, w, h, kind = "portrait", col = "#d8b04a") => {
  g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.fillStyle = col; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(x - w / 2 + 16, y - h / 2 + 16, w - 32, h - 32); g.fillStyle = kind === "portrait" ? "#3a3a4a" : "#8fb0c8"; g.fill(); ink(g, 3);
  if (kind === "portrait") { g.beginPath(); g.arc(x, y - h * 0.1, w * 0.17, 0, Math.PI * 2); g.fillStyle = "#c8a890"; g.fill(); g.beginPath(); g.ellipse(x, y + h * 0.32, w * 0.3, h * 0.2, 0, Math.PI, 0); g.fillStyle = "#1e1e26"; g.fill(); }
  else { g.beginPath(); g.moveTo(x - w / 2 + 16, y + h * 0.2); g.quadraticCurveTo(x, y - h * 0.1, x + w / 2 - 16, y + h * 0.15); g.lineTo(x + w / 2 - 16, y + h / 2 - 16); g.lineTo(x - w / 2 + 16, y + h / 2 - 16); g.fillStyle = "#5a8a4a"; g.fill(); }
};
/** wooden lectern / speaker's podium */
export const lectern = (g, x, y, s = 1, col = "#6a3e22") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-150, -380); g.lineTo(150, -380); g.lineTo(120, 0); g.lineTo(-120, 0); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(-90, -320, 180, 240); g.lineWidth = 5; g.strokeStyle = shadeHex(col, 0.7); g.stroke();
  g.beginPath(); g.moveTo(-190, -440); g.lineTo(190, -440); g.lineTo(160, -380); g.lineTo(-160, -380); g.closePath(); g.fillStyle = shadeHex(col, 1.2); g.fill(); ink(g, 6);
  g.beginPath(); g.arc(0, -210, 34, 0, Math.PI * 2); g.fillStyle = "#c8a040"; g.fill(); ink(g, 4);
  g.restore();
};
/** bookcase full of coloured spines */
export const bookcase = (g, x, y, w, h, seed = 1) => {
  g.beginPath(); g.rect(x, y, w, h); g.fillStyle = "#4a2a1a"; g.fill(); ink(g, 6);
  const rows = Math.floor(h / 170);
  for (let r = 0; r < rows; r++) { const yb = y + 20 + (r + 1) * ((h - 40) / rows); let xx = x + 20; let i = 0;
    while (xx < x + w - 40) { const bw = 22 + rnd(i + r * 30, seed) * 26, bh = 100 + rnd(i + r * 30, seed + 1) * 40;
      g.beginPath(); g.rect(xx, yb - bh - 14, bw, bh); g.fillStyle = ["#8a2a2a", "#2a4a6a", "#3a6a3a", "#8a6a2a", "#5a3a6a", "#2a2a2a"][Math.floor(rnd(i + r * 30, seed + 2) * 6)]; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#d8b04a"; g.fillRect(xx + 4, yb - bh + 6, bw - 8, 5); xx += bw + 2; i++; }
    g.fillStyle = "#6a3e22"; g.fillRect(x + 10, yb - 14, w - 20, 16); }
};
/** envelope: open 0..1 lifts the flap; seal = wax colour or null; addr text on the front */
export const envelope = (g, x, y, s = 1, open = 0, seal = "#b8202a", addr = "", rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); const w = 300, h = 190;
  g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#efe2c4"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(0, 0); g.lineTo(w / 2, h / 2); g.lineWidth = 2.5; g.strokeStyle = "#a8906a"; g.stroke();
  g.beginPath(); g.rect(w / 2 - 70, -h / 2 + 14, 54, 64); g.fillStyle = "#c8323a"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(w / 2 - 43, -h / 2 + 46, 16, 0, Math.PI * 2); g.fillStyle = "#f2d6c0"; g.fill();
  if (addr) { g.fillStyle = "#1e2a4a"; g.font = "italic 700 30px 'Noto Serif CJK SC', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(addr, -20, 30); }
  const fy = lerp(1, -1, clamp(open, 0, 1));
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, -h / 2 + fy * 110); g.lineTo(w / 2, -h / 2); g.closePath(); g.fillStyle = open > 0.5 ? "#d8c8a4" : "#e8d8b4"; g.fill(); ink(g, 4);
  if (seal && open < 0.3) { g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 26 + (i % 2) * 4; g.lineTo(Math.cos(a) * r, -h / 2 + 100 + Math.sin(a) * r); } g.closePath(); g.fillStyle = seal; g.fill(); ink(g, 3); }
  if (open > 0.4) { const k = clamp((open - 0.4) / 0.6, 0, 1); g.beginPath(); g.rect(-w / 2 + 24, -h / 2 + 10 - 120 * k, w - 48, 150); g.fillStyle = "#faf4e4"; g.fill(); ink(g, 3);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-w / 2 + 44, -h / 2 + 30 - 120 * k + i * 26); g.lineTo(w / 2 - 50 - (i % 2) * 40, -h / 2 + 30 - 120 * k + i * 26); g.lineWidth = 3; g.strokeStyle = "#5a6a8a"; g.stroke(); } }
  g.restore();
};
/** cloth-bound Victorian book (front cover); title lines split with \n */
export const book = (g, x, y, s = 1, title = "", col = "#2f5a3a", rot = 0, gold = "#e8c45a") => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); const w = 300, h = 420;
  g.beginPath(); g.rect(-w / 2 + 14, -h / 2 + 10, w, h); g.fillStyle = "#f2ead6"; g.fill(); ink(g, 4);
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44); g.lineWidth = 4; g.strokeStyle = gold; g.stroke();
  g.fillStyle = gold; g.textAlign = "center"; g.textBaseline = "middle"; const lines = title.split("\n"); const fs = lines.length > 3 ? 34 : 42; g.font = `900 ${fs}px Montserrat`;
  lines.forEach((l, i) => g.fillText(l, 0, -h * 0.18 + (i - (lines.length - 1) / 2) * fs * 1.25));
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-60 + i * 60, h * 0.26); g.lineTo(-60 + i * 60, h * 0.36); g.lineWidth = 3; g.stroke(); }
  g.beginPath(); g.moveTo(-70, h * 0.26); g.lineTo(70, h * 0.26); g.lineWidth = 3; g.strokeStyle = gold; g.stroke();
  g.restore();
};
/** chirping cricket (the "awkward silence" gag): side view, legs rub with T */
export const cricket = (g, x, y, s = 1, T = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s); const r = 0.25 * Math.sin(T * 40);
  g.beginPath(); g.ellipse(0, 0, 70, 26, -0.05, 0, Math.PI * 2); g.fillStyle = "#4a3a24"; g.fill(); ink(g, 4);
  g.beginPath(); g.ellipse(-8, -8, 56, 18, -0.08, 0, Math.PI * 2); g.fillStyle = "#6a5230"; g.fill(); ink(g, 3);
  g.beginPath(); g.arc(70, -4, 20, 0, Math.PI * 2); g.fillStyle = "#4a3a24"; g.fill(); ink(g, 4); g.beginPath(); g.arc(78, -10, 6, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(80, -10, 3, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.moveTo(84, -18); g.quadraticCurveTo(140, -90, 200, -70); g.moveTo(80, -20); g.quadraticCurveTo(120, -110, 170, -110); ink(g, 3);
  g.save(); g.translate(-20, 6); g.rotate(-0.9 + r); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -10); g.lineTo(-110, 50); ink(g, 6); g.restore();
  for (const k of [20, 50]) { g.beginPath(); g.moveTo(k, 18); g.lineTo(k + 10, 50); ink(g, 4); }
  g.restore();
};
/** empty spot-lit chair with a name card */
export const chair = (g, x, y, s = 1, name = "", col = "#7a2a36") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(0, 0, 160, 34, 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,240,200,0.25)"; g.fill();
  for (const k of [-90, 90]) { g.beginPath(); g.rect(k - 9, -170, 18, 170); g.fillStyle = "#4a2a1a"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-100, -440, 200, 280); g.fillStyle = "#5a321e"; g.fill(); ink(g, 5); g.beginPath(); g.roundRect(-76, -416, 152, 230, 30); g.fillStyle = col; g.fill(); ink(g, 4);
  g.beginPath(); g.roundRect(-120, -200, 240, 50, 14); g.fillStyle = col; g.fill(); ink(g, 5);
  if (name) { g.beginPath(); g.rect(-110, -120, 220, 62); g.fillStyle = "#f6efd9"; g.fill(); ink(g, 4); g.fillStyle = INK; g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 0, -87); }
  g.restore();
};
/** "tree of life" ink sketch that draws itself (k 0..1), branching from (x,y) upward */
export const treeOfLife = (g, x, y, s = 1, k = 1, col = "#2a2a4a", seed = 3) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = "round"; g.strokeStyle = col;
  const br = (x0, y0, a, L, d) => { const kk = clamp(k * 5 - d, 0, 1); if (kk <= 0) return; const x1 = x0 + Math.sin(a) * L * kk, y1 = y0 - Math.cos(a) * L * kk;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = Math.max(3, 16 - d * 3); g.stroke();
    if (kk >= 1 && d < 4) { br(x1, y1, a - 0.42 - rnd(d + seed, x0) * 0.2, L * 0.72, d + 1); br(x1, y1, a + 0.38 + rnd(d + seed, y0) * 0.2, L * 0.7, d + 1); }
    else if (kk >= 1) { g.beginPath(); g.arc(x1, y1, 9, 0, Math.PI * 2); g.fillStyle = ["#e84a6a", "#ffa51f", "#3f9a52", "#4a8ad8"][Math.floor(rnd(x1, y1) * 4)]; g.fill(); } };
  br(0, 0, 0, 260, 0); g.restore();
};
/** pinned-specimen box (glass-top insect drawer) */
export const specimenBox = (g, x, y, w, h, T = 0) => {
  g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.fillStyle = "#6a3e22"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(x - w / 2 + 20, y - h / 2 + 20, w - 40, h - 40); g.fillStyle = "#f4ecd8"; g.fill(); ink(g, 3);
  const cols = ["#ffa51f", "#3fa0d8", "#3f8a4a", "#e84a6a", "#8a4ad8", "#d8b04a"];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const px = x - w / 2 + 20 + (c + 0.5) * ((w - 40) / 3), py = y - h / 2 + 20 + (r + 0.5) * ((h - 40) / 2);
    if ((r + c) % 2) beetle(g, px, py, 0.5, cols[(r * 3 + c) % 6], c * 0.4, 0); else birdwing(g, px, py, 0.42, 0.3, cols[(r * 3 + c) % 6]); }
  g.fillStyle = "rgba(200,230,255,0.15)"; g.fillRect(x - w / 2 + 20, y - h / 2 + 20, w - 40, h - 40);
};

// ---------------- (2026-11-29, herring-fort) Hundred Years' War supply convoy ----------------
/** silver herring in side view (head right); wink 0..1 closes the eye, flap wiggles the tail */
export const herring = (g, x, y, s = 1, rot = 0, T = 0, wink = 0, col = "#b8c8d8") => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); const w = 0.25 * Math.sin(T * 9 + x * 0.01);
  g.save(); g.translate(-78, 0); g.rotate(w); g.beginPath(); g.moveTo(8, 0); g.lineTo(-40, -30); g.quadraticCurveTo(-30, 0, -40, 30); g.closePath(); g.fillStyle = shadeHex(col, 0.85); g.fill(); ink(g, 5); g.restore();
  g.beginPath(); g.moveTo(-82, 0); g.bezierCurveTo(-40, -40, 50, -38, 92, -4); g.quadraticCurveTo(96, 2, 90, 8); g.bezierCurveTo(50, 34, -40, 36, -82, 0); g.closePath();
  const gr = g.createLinearGradient(0, -36, 0, 36); gr.addColorStop(0, "#5f7f9f"); gr.addColorStop(0.45, col); gr.addColorStop(1, "#f2f6fa"); g.fillStyle = gr; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(40, -24); g.quadraticCurveTo(30, 0, 40, 24); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-10, -30); g.lineTo(0, -48); g.lineTo(20, -32); g.fillStyle = shadeHex(col, 0.8); g.fill(); ink(g, 3);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-40 + i * 18, 2, 8, -0.6, 0.6); g.lineWidth = 2; g.strokeStyle = "rgba(40,60,90,0.45)"; g.stroke(); }
  g.beginPath(); g.arc(62, -8, 11, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 3);
  if (wink > 0.5) { g.beginPath(); g.moveTo(53, -8); g.quadraticCurveTo(62, -2, 71, -8); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  else { g.beginPath(); g.arc(64, -8, 5, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
  g.beginPath(); g.moveTo(92, 2); g.lineTo(80, 6); ink(g, 3);
  g.restore();
};
/** wooden herring barrel (upright); fish = how many herring tails/heads poke out of the top, open 0..1 bursts the staves */
export const barrel = (g, x, y, s = 1, fish = 3, T = 0, open = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (open > 0) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.45, r = 260 * open; g.save(); g.translate(Math.cos(a) * r, -110 + Math.sin(a) * r + 300 * open * open); g.rotate(a + open * 4); g.beginPath(); g.roundRect(-14, -60, 28, 120, 8); g.fillStyle = "#b07a42"; g.fill(); ink(g, 4); g.restore(); }
    for (let i = 0; i < fish + 2; i++) { const a = -Math.PI / 2 + (i - (fish + 1) / 2) * 0.55, r = 340 * open; herring(g, Math.cos(a) * r, -120 + Math.sin(a) * r + 380 * open * open, 0.9, a + open * 6, T + i); }
    g.restore(); return; }
  for (let i = 0; i < fish; i++) { const k = i - (fish - 1) / 2; herring(g, k * 34, -236 - 10 * Math.abs(k), 0.62, -Math.PI / 2 + k * 0.25, T + i); }
  g.beginPath(); g.moveTo(-86, -220); g.quadraticCurveTo(-112, -110, -86, 0); g.lineTo(86, 0); g.quadraticCurveTo(112, -110, 86, -220); g.closePath();
  const gr = g.createLinearGradient(-110, 0, 110, 0); gr.addColorStop(0, "#8a5a2e"); gr.addColorStop(0.5, "#c89058"); gr.addColorStop(1, "#7a4c26"); g.fillStyle = gr; g.fill(); ink(g, 6);
  for (const k of [-50, 0, 50]) { g.beginPath(); g.moveTo(k, -218); g.quadraticCurveTo(k * 1.25, -110, k, -2); g.lineWidth = 3; g.strokeStyle = "rgba(60,30,10,0.5)"; g.stroke(); }
  for (const yy of [-190, -40]) { g.beginPath(); g.moveTo(-96, yy); g.quadraticCurveTo(0, yy + 14, 96, yy); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#6a6f78"; g.stroke(); }
  g.beginPath(); g.ellipse(0, -220, 86, 20, 0, 0, Math.PI * 2); g.fillStyle = "#5a3a1e"; g.fill(); ink(g, 5);
  g.restore();
};
/** two-wheeled supply cart seen from the side, loaded with barrels; phase rolls the wheels; dir = ±1 */
export const cart = (g, x, y, s = 1, phase = 0, load = 3, T = 0, dir = 1, smash = 0) => {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.beginPath(); g.moveTo(170, -130); g.lineTo(380, -110); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#8a5a2e"; g.stroke();
  for (let i = 0; i < load; i++) barrel(g, -110 + i * 110, -150, 0.5, 2, T + i, smash > 0 && i === 1 ? smash : 0);
  g.beginPath(); g.rect(-200, -170, 400, 50); g.fillStyle = "#9a6a38"; g.fill(); ink(g, 6);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-200 + i * 100, -170); g.lineTo(-200 + i * 100, -120); g.lineWidth = 3; g.strokeStyle = "rgba(60,30,10,0.6)"; g.stroke(); }
  g.save(); g.translate(0, -90); g.beginPath(); g.arc(0, 0, 90, 0, Math.PI * 2); g.fillStyle = "#6a4422"; g.fill(); ink(g, 7);
  g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.fillStyle = "#c8a070"; g.fill(); ink(g, 4);
  g.rotate(phase * Math.PI * 2); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.lineWidth = 9; g.strokeStyle = "#6a4422"; g.stroke(); }
  g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fillStyle = "#3a2a1a"; g.fill(); ink(g, 4); g.restore();
  g.restore();
};
/** early 15th-c. bombard on a wooden bed, muzzle right; fire 0..1 = flash + smoke puff + recoil */
export const bombard = (g, x, y, s = 1, fire = 0, dir = 1) => {
  g.save(); g.translate(x, y); g.scale(s * dir, s); const rc = fire > 0 && fire < 1 ? -30 * Math.sin(fire * Math.PI) : 0;
  g.beginPath(); g.moveTo(-230, 0); g.lineTo(220, 0); g.lineTo(200, -60); g.lineTo(-210, -60); g.closePath(); g.fillStyle = "#7a4c26"; g.fill(); ink(g, 6);
  for (const k of [-150, 140]) { g.beginPath(); g.arc(k, 0, 44, 0, Math.PI * 2); g.fillStyle = "#5a3a1e"; g.fill(); ink(g, 5); }
  g.save(); g.translate(rc, -110); g.rotate(-0.12);
  g.beginPath(); g.roundRect(-220, -52, 300, 104, 30); g.fillStyle = "#4a4e56"; g.fill(); ink(g, 7);
  g.beginPath(); g.roundRect(60, -74, 190, 148, 26); g.fillStyle = "#5a5f68"; g.fill(); ink(g, 7);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-190 + i * 60, -54); g.lineTo(-190 + i * 60, 54); g.lineWidth = 10; g.strokeStyle = "#2f3238"; g.stroke(); }
  g.beginPath(); g.ellipse(250, 0, 20, 62, 0, 0, Math.PI * 2); g.fillStyle = "#1a1a1e"; g.fill(); ink(g, 5);
  if (fire > 0 && fire < 1) {
    const k = fire; for (let i = 0; i < 6; i++) puff(g, 300 + 260 * k + i * 50 * k, -20 + (i % 2 ? -1 : 1) * 40 * k, 70 + 90 * k, 1 - k * 0.8, "#e8e2d8");
    if (k < 0.35) burst(g, 290, 0, 30, 220, k / 0.35, "#ffd24a", 10);
  }
  g.restore(); g.restore();
};
/** sharpened wooden stake planted at (x,y), tip pointing along rot (0 = straight up) */
export const stake = (g, x, y, s = 1, rot = 0.5) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -230); g.lineTo(0, -290); g.lineTo(14, -230); g.lineTo(14, 0); g.closePath(); g.fillStyle = "#b8864a"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(-14, -230); g.lineTo(0, -290); g.lineTo(14, -230); g.closePath(); g.fillStyle = "#e8c890"; g.fill(); ink(g, 4);
  g.restore();
};
/** English longbow + nocked arrow held vertically at (x,y); draw 0..1 pulls the string back (to the left) */
export const longbow = (g, x, y, s = 1, draw = 0, arrow = true) => {
  g.save(); g.translate(x, y); g.scale(s, s); const pull = 90 * draw;
  g.beginPath(); g.moveTo(0, -300); g.quadraticCurveTo(110 - pull * 0.3, 0, 0, 300); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#9a6a38"; g.stroke();
  g.beginPath(); g.moveTo(0, -300); g.lineTo(-pull, 0); g.lineTo(0, 300); g.lineWidth = 3; g.strokeStyle = "#f2efe6"; g.stroke();
  if (arrow) { g.beginPath(); g.moveTo(-pull, 0); g.lineTo(200, 0); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(200, -14); g.lineTo(236, 0); g.lineTo(200, 14); g.closePath(); g.fillStyle = "#8a9098"; g.fill(); ink(g, 3);
    g.beginPath(); g.moveTo(-pull, 0); g.lineTo(-pull - 30, -16); g.lineTo(-pull + 20, 0); g.lineTo(-pull - 30, 16); g.closePath(); g.fillStyle = "#f2efe6"; g.fill(); ink(g, 2); }
  g.restore();
};
/** flying arrow along its heading (a = angle) */
export const arrowFly = (g, x, y, a, s = 1) => {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.beginPath(); g.moveTo(-90, 0); g.lineTo(80, 0); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = "#b8864a"; g.stroke();
  g.beginPath(); g.moveTo(80, -12); g.lineTo(112, 0); g.lineTo(80, 12); g.closePath(); g.fillStyle = "#8a9098"; g.fill(); ink(g, 3);
  g.beginPath(); g.moveTo(-90, 0); g.lineTo(-115, -16); g.lineTo(-70, 0); g.lineTo(-115, 16); g.closePath(); g.fillStyle = "#f2efe6"; g.fill(); ink(g, 2);
  g.restore();
};
/** heraldic pennon/standard on a pole: kind "george" (white + red cross), "france" (blue + gold lilies), "scot" (blue + white saltire) */
export const standard = (g, x, y, h, kind, T = 0, s = 1, fallen = 0) => {
  g.save(); g.translate(x, y); g.rotate(fallen * 1.35); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = "#8a5a2e"; g.stroke();
  const fw = 260, fh = 170, wv = (i) => 14 * Math.sin(T * 4 + i * 0.9);
  const shape = () => { g.beginPath(); g.moveTo(0, -h); for (let i = 0; i <= 6; i++) g.lineTo((fw * i) / 6, -h + wv(i)); for (let i = 6; i >= 0; i--) g.lineTo((fw * i) / 6, -h + fh + wv(i)); g.closePath(); };
  const base = kind === "george" ? "#f4f1ea" : "#2f4fa8"; shape(); g.fillStyle = base; g.fill();
  g.save(); shape(); g.clip();
  if (kind === "george") { g.fillStyle = "#d8262e"; g.fillRect(fw * 0.4, -h - 30, fw * 0.2, fh + 60); g.fillRect(-10, -h + fh * 0.4, fw + 20, fh * 0.22); }
  if (kind === "scot") { g.strokeStyle = "#f4f1ea"; g.lineWidth = 34; g.beginPath(); g.moveTo(0, -h); g.lineTo(fw, -h + fh); g.moveTo(fw, -h); g.lineTo(0, -h + fh); g.stroke(); }
  if (kind === "france") for (let i = 0; i < 3; i++) fleur(g, fw * (0.22 + i * 0.28), -h + fh * (i === 1 ? 0.72 : 0.5) + wv(i * 2), 52, "#f2c84a");
  g.restore(); shape(); ink(g, 6);
  g.restore();
};

// ======================= (2026-11-30, goldfish-gulp) =======================
/** cartoon goldfish (orange, big flowing tail, round eye); flop 0..1 = wriggling hard (held by the tail), wink, scared */
export const goldfish = (g, x, y, s = 1, rot = 0, T = 0, o = {}) => {
  const { flop = 0, wink = 0, scared = 0, col = "#ff8a1f" } = o;
  g.save(); g.translate(x, y); g.rotate(rot + flop * 0.35 * Math.sin(T * 22)); g.scale(s, s);
  const w = (0.3 + flop * 0.5) * Math.sin(T * (8 + flop * 14) + x * 0.01);
  g.save(); g.translate(-46, 0); g.rotate(w);
  g.beginPath(); g.moveTo(6, 0); g.bezierCurveTo(-30, -60, -80, -70, -92, -34); g.quadraticCurveTo(-60, -10, -70, 0); g.quadraticCurveTo(-60, 10, -92, 36); g.bezierCurveTo(-80, 70, -30, 60, 6, 0); g.closePath();
  g.fillStyle = shadeHex(col, 1.12); g.fill(); ink(g, 5);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-40, k * 28, -74, k * 40); g.lineWidth = 2.5; g.strokeStyle = shadeHex(col, 0.75); g.stroke(); }
  g.restore();
  g.beginPath(); g.moveTo(-4, -40); g.quadraticCurveTo(10, -72 - 6 * Math.sin(T * 6), 34, -44); g.closePath(); g.fillStyle = shadeHex(col, 1.08); g.fill(); ink(g, 4);
  g.beginPath(); g.ellipse(10, 0, 62, 44, 0, 0, Math.PI * 2);
  const gr = g.createLinearGradient(0, -44, 0, 44); gr.addColorStop(0, shadeHex(col, 0.85)); gr.addColorStop(0.5, col); gr.addColorStop(1, "#ffd9a0"); g.fillStyle = gr; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(16, 18); g.quadraticCurveTo(0, 40 + 6 * Math.sin(T * 7), -14, 30); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-14 + i * 16, 4, 9, -0.7, 0.7); g.lineWidth = 2; g.strokeStyle = "rgba(150,60,0,0.45)"; g.stroke(); }
  const er = 15 + scared * 5; g.beginPath(); g.arc(42, -10, er, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 3.5);
  if (wink > 0.5) { g.beginPath(); g.moveTo(30, -10); g.quadraticCurveTo(42, -2, 54, -10); g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke(); }
  else { g.beginPath(); g.arc(46, -10, scared ? 4 : 7, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
  if (scared) { g.beginPath(); g.moveTo(30, -30); g.lineTo(56, -36); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); if (scared) g.ellipse(68, 8, 6, 8, 0, 0, Math.PI * 2); else g.arc(66, 10, 6, -0.4, 1.6); g.lineWidth = 4; g.strokeStyle = INK; if (scared) { g.fillStyle = "#6a1a1a"; g.fill(); } g.stroke();
  g.restore();
};
/** round glass fishbowl at (x, base y), radius r; fish = number of goldfish swimming; level 0..1 water */
export const fishbowl = (g, x, y, r, T = 0, fish = 2, level = 0.8, sand = "#e8cf8a") => {
  g.save(); g.translate(x, y - r * 0.95);
  const neck = r * 0.62, top = -r * 0.82;
  g.beginPath(); g.arc(0, 0, r, -Math.PI / 2 + Math.asin(neck / r) * 0 - 0.9 + 0.9, 0); g.closePath();
  const bowl = () => { g.beginPath(); g.moveTo(-neck, top); g.bezierCurveTo(-r * 1.35, -r * 0.4, -r * 1.25, r * 0.95, 0, r * 0.95); g.bezierCurveTo(r * 1.25, r * 0.95, r * 1.35, -r * 0.4, neck, top); g.closePath(); };
  bowl(); g.fillStyle = "rgba(210,240,255,0.35)"; g.fill();
  g.save(); bowl(); g.clip();
  const wl = lerp(r * 0.95, top, level); g.beginPath(); g.moveTo(-r * 1.5, wl);
  for (let i = 0; i <= 20; i++) g.lineTo(-r * 1.5 + i * r * 0.15, wl + Math.sin(T * 3 + i) * r * 0.02); g.lineTo(r * 1.5, r * 1.2); g.lineTo(-r * 1.5, r * 1.2); g.closePath();
  g.fillStyle = "rgba(90,190,230,0.55)"; g.fill();
  g.beginPath(); g.ellipse(0, r * 0.95, r * 1.0, r * 0.22, 0, 0, Math.PI * 2); g.fillStyle = sand; g.fill();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-r * 0.5 + i * r * 0.4, r * 0.9); g.quadraticCurveTo(-r * 0.6 + i * r * 0.4 + Math.sin(T * 2 + i) * r * 0.1, r * 0.5, -r * 0.45 + i * r * 0.4, r * 0.25); g.lineWidth = r * 0.06; g.strokeStyle = "#3f9a4a"; g.stroke(); }
  for (let i = 0; i < fish; i++) { const a = T * (0.8 + i * 0.3) + i * 2.4, fx = Math.sin(a) * r * 0.5, fy = r * 0.1 + Math.cos(a * 1.3) * r * 0.25; goldfish(g, fx, fy, r * 0.0042, 0, T + i, {}); g.save(); if (Math.cos(a) < 0) {} g.restore(); }
  for (let i = 0; i < 5; i++) { const k = ((T * 0.5 + i * 0.21) % 1); g.beginPath(); g.arc(-r * 0.3 + i * r * 0.15, lerp(r * 0.8, wl, k), r * 0.03 + i * 1.5, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.8)"; g.stroke(); }
  g.restore();
  bowl(); ink(g, Math.max(4, r * 0.03));
  g.beginPath(); g.ellipse(0, top, neck, r * 0.08, 0, 0, Math.PI * 2); g.lineWidth = Math.max(4, r * 0.03); g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(-r * 0.55, -r * 0.2, r * 0.1, r * 0.32, 0.4, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.55)"; g.fill();
  g.restore();
};
/** felt college pennant (triangle) pointing +x from a stick at x,y; length L */
export const pennant = (g, x, y, L, txt, col, txtCol = "#fff", T = 0, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); const h = L * 0.36, wv = (i) => Math.sin(T * 5 + i * 0.8) * L * 0.02;
  g.beginPath(); g.moveTo(0, -h / 2 + wv(0)); for (let i = 1; i <= 8; i++) { const k = i / 8; g.lineTo(L * k, lerp(-h / 2, 0, k) + wv(i)); }
  for (let i = 8; i >= 0; i--) { const k = i / 8; g.lineTo(L * k, lerp(h / 2, 0, k) + wv(i)); } g.closePath();
  g.fillStyle = col; g.fill(); ink(g, Math.max(4, L * 0.012));
  g.beginPath(); g.rect(-L * 0.06, -h / 2 - 4, L * 0.07, h + 8); g.fillStyle = "#f6f0dc"; g.fill(); ink(g, 3);
  g.save(); g.translate(L * 0.4, wv(3)); g.rotate(0); let fs = h * 0.42; g.font = `900 ${fs}px Georgia, serif`; const mw = g.measureText(txt).width; if (mw > L * 0.62) { fs *= L * 0.62 / mw; g.font = `900 ${fs}px Georgia, serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = txtCol; g.fillText(txt, 0, 2); g.restore();
  g.restore();
};
/** white lab mouse, side view facing +x (sniffing whiskers) */
export const mouse = (g, x, y, s = 1, T = 0, col = "#f4f2ee") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, 10); g.bezierCurveTo(-120, 0, -140, -40, -170, -20 + 6 * Math.sin(T * 6)); g.lineWidth = 5; g.strokeStyle = "#e8a0a8"; g.stroke();
  g.beginPath(); g.moveTo(-70, 20); g.bezierCurveTo(-70, -60, 40, -70, 80, 0); g.quadraticCurveTo(60, 24, 0, 24); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 5);
  g.beginPath(); g.arc(20, -42, 22, 0, Math.PI * 2); g.fillStyle = "#f8c8d0"; g.fill(); ink(g, 4);
  g.beginPath(); g.arc(52, -14, 6, 0, Math.PI * 2); g.fillStyle = "#c8203a"; g.fill();
  g.beginPath(); g.arc(84, 2, 7, 0, Math.PI * 2); g.fillStyle = "#f08898"; g.fill(); ink(g, 3);
  g.lineWidth = 2; g.strokeStyle = INK; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(78, 4); g.lineTo(112, 4 + k * 12 + 3 * Math.sin(T * 20)); g.stroke(); }
  for (const k of [-30, 30]) { g.beginPath(); g.ellipse(k, 24, 12, 6, 0, 0, Math.PI * 2); g.fillStyle = "#f8c8d0"; g.fill(); ink(g, 3); }
  g.restore();
};
/** wriggling earthworm */
export const worm = (g, x, y, s = 1, T = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s); const pts = [];
  for (let i = 0; i <= 14; i++) pts.push([-90 + i * 13, 16 * Math.sin(i * 0.7 + T * 8)]);
  g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineCap = "round"; g.lineJoin = "round";
  g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = "#e08a8a"; g.stroke();
  g.beginPath(); g.arc(pts[14][0] - 4, pts[14][1] - 3, 2.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.restore();
};
/** 78-rpm shellac phonograph record (spin angle, label colour, label text) */
export const record78 = (g, x, y, r, spin = 0, label = "#c8202a", txt = "SWING", bite = 0) => {
  g.save(); g.translate(x, y); g.rotate(spin);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
  if (bite > 0) { g.restore(); g.save(); g.translate(x, y); g.rotate(spin); g.beginPath(); g.arc(0, 0, r, 0.3, Math.PI * 2 - 0.1); g.arc(r * 0.95, -r * 0.1, r * 0.3 * bite, -Math.PI * 0.2, Math.PI * 1.3, true); g.closePath(); }
  g.fillStyle = "#1a1a1e"; g.fill(); ink(g, Math.max(3, r * 0.03));
  for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(0, 0, r * (0.42 + i * 0.1), 0.2, 1.4); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.25)"; g.stroke(); }
  g.beginPath(); g.arc(0, 0, r * 0.36, 0, Math.PI * 2); g.fillStyle = label; g.fill(); ink(g, 3);
  g.fillStyle = "#fff"; g.font = `900 ${r * 0.13}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, -r * 0.14);
  g.beginPath(); g.arc(0, 0, r * 0.04, 0, Math.PI * 2); g.fillStyle = "#e8e0c8"; g.fill();
  g.restore();
};
/** 1930s typewriter, front view, base y; keys bounce with T */
export const typewriter = (g, x, y, s = 1, T = 0, sheet = "") => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-150, -360 + 0, 300, 200); g.fillStyle = "#f6f2e4"; g.fill(); ink(g, 4);
  if (sheet) { g.fillStyle = INK; g.font = "900 34px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; sheet.split("\n").forEach((l, i) => g.fillText(l, 0, -320 + i * 42)); }
  g.beginPath(); g.roundRect(-230, -190, 460, 60, 30); g.fillStyle = "#2a2a30"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(-210, -140); g.lineTo(210, -140); g.lineTo(250, 0); g.lineTo(-250, 0); g.closePath(); g.fillStyle = "#3a3a44"; g.fill(); ink(g, 5);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9 - r; c++) { const kx = -170 + r * 22 + c * 42, ky = -100 + r * 34, b = (Math.floor(T * 12) % 9) === c && (Math.floor(T * 12) % 3) === r ? 5 : 0;
    g.beginPath(); g.arc(kx, ky + b, 14, 0, Math.PI * 2); g.fillStyle = "#f0ead8"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.roundRect(-140, -30, 280, 20, 10); g.fillStyle = "#f0ead8"; g.fill(); ink(g, 3);
  g.restore();
};

// ---------------- (2026-12-01) poop-spy: Vietnam-era spy gadgets ----------------
/** fake animal dropping with a hidden transmitter. kind "tiger" = long dark grainy log (CIA seismic sensor);
 *  kind "dog" = caramel coil crusted with green moss (T-1151). o: antenna 0..1, led, open 0..1 (lid lifts → electronics),
 *  flies n, stink 0..1, eyes ("open"|"wink"), shine. Sits on the ground at y; s=1 → ~240 px wide. */
export const dropping = (g, x, y, s = 1, kind = "tiger", T = 0, o = {}) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 0, 4, 140, 0.25);
  const tiger = kind === "tiger", base = tiger ? "#5a3a22" : "#a8743e", hi = tiger ? "#7a5432" : "#c8945a";
  const open = clamp(o.open ?? 0, 0, 1);
  // insides (drawn first, revealed when the lid lifts)
  if (open > 0) {
    g.beginPath(); g.roundRect(-110, -62, 220, 56, 20); g.fillStyle = "#8a9098"; g.fill(); ink(g, 5);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-96 + i * 40, -54, 34, 40, 6); g.fillStyle = ["#3f6ad8", "#e0a020", "#3f6ad8", "#e0a020"][i]; g.fill(); ink(g, 3); }
    g.beginPath(); g.roundRect(66, -56, 34, 44, 4); g.fillStyle = "#2f8a4a"; g.fill(); ink(g, 3);
    for (let i = 0; i < 4; i++) { g.fillStyle = "#e8c050"; g.fillRect(72 + (i % 2) * 14, -50 + Math.floor(i / 2) * 18, 8, 8); }
    g.beginPath(); g.moveTo(80, -56); g.bezierCurveTo(70, -90, 110, -100, 100, -130); g.lineWidth = 3; g.strokeStyle = "#d8202a"; g.stroke();
  }
  const lid = (fn) => { g.save(); if (open > 0) { g.translate(-120, -20); g.rotate(-0.5 * easeOut(open)); g.translate(120, 20 - 70 * open); } fn(); g.restore(); };
  const grain = (cx, cy, rx, ry, seed) => { for (let i = 0; i < 14; i++) { const a = rnd(i, seed) * 6.28, r = Math.sqrt(rnd(i, seed + 1)); g.beginPath(); g.arc(cx + Math.cos(a) * rx * r * 0.85, cy + Math.sin(a) * ry * r * 0.8, 3 + rnd(i, seed + 2) * 3, 0, Math.PI * 2); g.fillStyle = i % 3 ? hi : shadeHex(base, 0.7); g.fill(); } };
  if (tiger) {
    const segs = [[-80, -34, 62, 34, -0.15], [0, -40, 70, 38, 0.05], [82, -32, 58, 31, 0.2]];
    const draw = (from, to) => segs.slice(from, to).forEach(([sx, sy, rx, ry, rot], i) => { g.beginPath(); g.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = base; g.fill(); ink(g, 6); grain(sx, sy, rx, ry, i * 7 + 3); });
    if (open > 0) lid(() => draw(0, 3)); else draw(0, 3);
  } else {
    const tiers = [[0, -26, 96, 30], [6, -62, 74, 26], [-2, -94, 50, 22]];
    const drawT = () => tiers.forEach(([tx, ty, rx, ry], i) => { g.beginPath(); g.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = i % 2 ? hi : base; g.fill(); ink(g, 6); grain(tx, ty, rx, ry, i * 5 + 11);
      for (let j = 0; j < 6; j++) { const a = rnd(j, i + 40) * 6.28; g.beginPath(); g.ellipse(tx + Math.cos(a) * rx * 0.7, ty + Math.sin(a) * ry * 0.55, 10 + rnd(j, i + 41) * 8, 6 + rnd(j, i + 42) * 4, a, 0, Math.PI * 2); g.fillStyle = j % 2 ? "#6a8a3a" : "#4f7a2e"; g.fill(); } });
    if (open > 0) lid(drawT); else drawT();
    g.beginPath(); g.moveTo(-4, -114); g.quadraticCurveTo(10, -136, -6, -146); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = hi; g.stroke();
  }
  if (o.shine) { g.beginPath(); g.ellipse(-40, tiger ? -56 : -76, 22, 8, -0.3, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.45)"; g.fill(); }
  if (o.eyes) { const ey = tiger ? -48 : -66; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 26, ey, 15, 19, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 4);
      if (o.eyes === "wink" && k > 0) { g.beginPath(); g.moveTo(k * 26 - 12, ey + 2); g.quadraticCurveTo(k * 26, ey - 8, k * 26 + 12, ey + 2); g.fillStyle = base; g.fill(); ink(g, 4); }
      else { g.beginPath(); g.arc(k * 26 + 3, ey + 3, 7, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); } } }
  const ant = clamp(o.antenna ?? 0, 0, 1);
  if (ant > 0) { const ax = tiger ? 60 : 0, ay = tiger ? -66 : -110, top = ay - 170 * ant;
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + 6 * Math.sin(T * 3), top); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = "#c8ccd4"; g.stroke();
    const on = o.led === undefined ? (Math.floor(T * 4) % 2 === 0) : o.led;
    if (on) { const gr = g.createRadialGradient(ax, top, 4, ax, top, 40); gr.addColorStop(0, "rgba(255,80,60,0.8)"); gr.addColorStop(1, "rgba(255,80,60,0)"); g.fillStyle = gr; g.beginPath(); g.arc(ax + 6 * Math.sin(T * 3), top, 40, 0, Math.PI * 2); g.fill(); }
    blob4(g, ax + 6 * Math.sin(T * 3), top, 12, 12, on ? "#ff4a3a" : "#7a2a2a", 4); }
  const st = clamp(o.stink ?? 0, 0, 1);
  if (st > 0) for (let i = 0; i < 3; i++) { const sx = -60 + i * 60, ph = T * 3 + i; g.beginPath(); for (let j = 0; j <= 12; j++) { const yy = -110 - j * 14; g.lineTo(sx + 14 * Math.sin(ph + j * 0.7), yy); } g.globalAlpha = st * 0.8; g.lineWidth = 8; g.strokeStyle = "#8ab84a"; g.lineCap = "round"; g.stroke(); g.globalAlpha = 1; }
  for (let i = 0; i < (o.flies ?? 0); i++) { const a = T * (3 + i) + i * 2, fx = Math.cos(a) * (110 + 20 * i), fy = -140 + Math.sin(a * 1.3) * 50 - i * 20;
    g.fillStyle = "rgba(255,255,255,0.7)"; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(fx + k * 7, fy - 8 + 3 * Math.sin(T * 40), 7, 4, k * 0.5, 0, Math.PI * 2); g.fill(); }
    blob4(g, fx, fy, 7, 6, "#2a2a30", 2); }
  g.restore();
};
/** expanding radio rings from a point (screen-ish units) */
export const radioRings = (g, x, y, T, col = "#7dffb0", n = 3, r = 220, a0 = -2.4, a1 = -0.74) => {
  g.save(); g.lineCap = "round";
  for (let i = 0; i < n; i++) { const k = (T * 1.2 + i / n) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.arc(x, y, 30 + k * r, a0, a1); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = col; g.stroke(); }
  g.restore();
};
/** Bengal tiger, side view facing +x (dir −1 flips); walk phase; o.look ("calm"|"sniff"|"shock"); s=1 → ~620 px long */
export const tiger = (g, x, y, s = 1, T = 0, o = {}) => {
  const dir = o.dir ?? 1, ph = (o.phase ?? T * 1.4) * Math.PI * 2, bob = -6 * Math.abs(Math.sin(ph));
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  const OR = "#f08a2a", BL = "#1f1a1c", WH = "#fbf3e4";
  const leg = (lx, a, c) => { g.beginPath(); g.moveTo(lx, -170 + bob); g.lineTo(lx + 26 * Math.sin(a), -70); g.lineTo(lx + 30 * Math.sin(a + 0.5), 0); g.lineWidth = 46; g.strokeStyle = INK; g.stroke(); g.lineWidth = 34; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.ellipse(lx + 30 * Math.sin(a + 0.5) + 8, -4, 28, 14, 0, 0, Math.PI * 2); g.fillStyle = WH; g.fill(); ink(g, 5); };
  leg(-170, Math.sin(ph + Math.PI), shadeHex(OR, 0.8)); leg(150, Math.sin(ph), shadeHex(OR, 0.8));
  // tail
  g.beginPath(); g.moveTo(-250, -200 + bob); g.bezierCurveTo(-340, -190, -330 + 20 * Math.sin(T * 2), -330, -400, -320 + 10 * Math.sin(T * 2.5)); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = OR; g.stroke();
  g.beginPath(); g.arc(-400, -320 + 10 * Math.sin(T * 2.5), 14, 0, Math.PI * 2); g.fillStyle = BL; g.fill();
  // body
  g.save(); g.beginPath(); g.ellipse(-20, -200 + bob, 260, 100, 0, 0, Math.PI * 2); g.fillStyle = OR; g.fill(); ink(g, 7); g.clip();
  g.beginPath(); g.ellipse(-20, -120 + bob, 220, 40, 0, 0, Math.PI * 2); g.fillStyle = WH; g.fill();
  for (let i = 0; i < 9; i++) { const sx = -230 + i * 52; g.beginPath(); g.moveTo(sx, -310 + bob); g.quadraticCurveTo(sx + 26, -240 + bob, sx + 6, -180 + bob); g.quadraticCurveTo(sx + 18, -240 + bob, sx + 22, -310 + bob); g.closePath(); g.fillStyle = BL; g.fill(); }
  g.restore(); g.beginPath(); g.ellipse(-20, -200 + bob, 260, 100, 0, 0, Math.PI * 2); ink(g, 7);
  leg(-110, Math.sin(ph), OR); leg(200, Math.sin(ph + Math.PI), OR);
  // head
  const hx = 250, hy = -260 + bob + (o.look === "sniff" ? 70 + 8 * Math.sin(T * 8) : 0);
  for (const ex of [-50, 40]) { blob4(g, hx + ex, hy - 85, 30, 30, OR, 6); blob4(g, hx + ex, hy - 85, 14, 14, BL, 0); }
  blob4(g, hx, hy, 105, 95, OR, 7);
  g.save(); g.beginPath(); g.ellipse(hx, hy, 105, 95, 0, 0, Math.PI * 2); g.clip();
  for (const [sx, sy, r] of [[-70, -40, -0.4], [-60, 10, -0.2], [0, -80, 0], [-30, -78, 0.1]]) { g.save(); g.translate(hx + sx, hy + sy); g.rotate(r); g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(0, -12, 30, 0); g.quadraticCurveTo(0, 6, -40, 0); g.fillStyle = BL; g.fill(); g.restore(); }
  g.restore();
  blob4(g, hx + 50, hy + 34, 64, 44, WH, 5);
  g.beginPath(); g.moveTo(hx + 62, hy + 8); g.lineTo(hx + 96, hy + 8); g.lineTo(hx + 79, hy + 28); g.closePath(); g.fillStyle = "#d86a7a"; g.fill(); ink(g, 4);
  const shock = o.look === "shock";
  for (const ex of [10, 70]) { blob4(g, hx + ex, hy - 30, shock ? 18 : 14, shock ? 22 : 16, "#f6e27a", 4); g.beginPath(); g.ellipse(hx + ex + 3, hy - 30, 4, shock ? 6 : 12, 0, 0, Math.PI * 2); g.fillStyle = BL; g.fill(); }
  if (shock) { g.beginPath(); g.ellipse(hx + 78, hy + 58, 16, 14, 0, 0, Math.PI * 2); g.fillStyle = "#6a1a22"; g.fill(); ink(g, 4); }
  else { g.beginPath(); g.moveTo(hx + 56, hy + 50); g.quadraticCurveTo(hx + 79, hy + 64, hx + 102, hy + 50); ink(g, 4); }
  for (const k of [-1, 1]) for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(hx + 60 + (k > 0 ? 40 : 0), hy + 30 + j * 10); g.lineTo(hx + 60 + (k > 0 ? 40 : 0) + k * 60, hy + 22 + j * 14); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
  g.restore();
};
/** macaque sitting, front view; s=1 → ~300 px tall */
export const monkey = (g, x, y, s = 1, T = 0, o = {}) => {
  g.save(); g.translate(x, y); g.scale(s, s); const B = "#8a5a32", F = "#e8c09a";
  g.beginPath(); g.moveTo(60, -30); g.bezierCurveTo(180, -20, 170 + 20 * Math.sin(T * 2), -200, 110, -190); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = B; g.stroke();
  blob4(g, 0, -80, 80, 80, B, 6); blob4(g, 0, -60, 46, 50, F, 4);
  for (const k of [-1, 1]) { blob4(g, k * 60, -10, 34, 20, B, 5); g.save(); g.translate(k * 70, -120); g.rotate(k * (0.3 + 0.15 * Math.sin(T * 3))); g.beginPath(); g.roundRect(-14, 0, 28, 90, 14); g.fillStyle = B; g.fill(); ink(g, 5); g.restore(); }
  blob4(g, 0, -205, 72, 66, B, 6); for (const k of [-1, 1]) blob4(g, k * 74, -205, 20, 24, F, 4);
  blob4(g, 0, -192, 52, 46, F, 4); eyes2(g, 0, -205, 18, 7);
  if (o.shock) { g.beginPath(); g.ellipse(0, -170, 12, 14, 0, 0, Math.PI * 2); g.fillStyle = "#6a1a22"; g.fill(); ink(g, 3); } else { g.beginPath(); g.moveTo(-14, -172); g.quadraticCurveTo(0, -162, 14, -172); ink(g, 4); }
  g.restore();
};
/** 1960s military cargo truck, side view facing +x; spinning wheels; o.lights (night headlight beam), o.col; s=1 → ~620 px long */
export const truck = (g, x, y, s = 1, T = 0, o = {}) => {
  const dir = o.dir ?? 1, col = o.col ?? "#5a6440", bob = 3 * Math.sin(T * 18);
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  if (o.lights) { const gr = g.createLinearGradient(300, 0, 900, 0); gr.addColorStop(0, "rgba(255,240,170,0.55)"); gr.addColorStop(1, "rgba(255,240,170,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(290, -150 + bob); g.lineTo(900, -260); g.lineTo(900, 20); g.closePath(); g.fill(); }
  shadow(g, 0, 0, 330, 0.3);
  g.beginPath(); g.roundRect(-310, -330 + bob, 400, 230, 24); g.fillStyle = o.canvas ?? "#7a7a52"; g.fill(); ink(g, 7);
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-310 + i * 100, -330 + bob); g.lineTo(-310 + i * 100, -100 + bob); g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,0.25)"; g.stroke(); }
  g.beginPath(); g.rect(-320, -110 + bob, 640, 40); g.fillStyle = shadeHex(col, 0.8); g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(110, -110 + bob); g.lineTo(110, -290 + bob); g.lineTo(220, -290 + bob); g.lineTo(240, -200 + bob); g.lineTo(310, -190 + bob); g.lineTo(316, -110 + bob); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(130, -270 + bob); g.lineTo(205, -270 + bob); g.lineTo(220, -205 + bob); g.lineTo(130, -205 + bob); g.closePath(); g.fillStyle = "#9ab4c0"; g.fill(); ink(g, 5);
  blob4(g, 306, -160 + bob, 12, 16, o.lights ? "#fff6c0" : "#d8d8c0", 4);
  g.fillStyle = "#f2f0e0"; g.font = "900 46px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; if (o.star !== false) { g.save(); g.translate(170, -150 + bob); if (dir < 0) g.scale(-1, 1); g.fillText("★", 0, 0); g.restore(); }
  for (const wx of [-220, -110, 220]) { g.save(); g.translate(wx, -50); g.beginPath(); g.arc(0, 0, 54, 0, Math.PI * 2); g.fillStyle = "#26262a"; g.fill(); ink(g, 6); g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.fillStyle = "#7a7a72"; g.fill(); ink(g, 4);
    g.rotate(T * 9); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.lineWidth = 4; g.stroke(); } g.restore(); }
  g.restore();
};
/** 1960s single-engine propeller attack plane, side view facing +x; spinning prop; s=1 → ~700 px long */
export const plane = (g, x, y, s = 1, T = 0, o = {}) => {
  const dir = o.dir ?? 1, col = o.col ?? "#8a9488";
  g.save(); g.translate(x, y); g.scale(s * dir, s); g.rotate(o.bank ?? 0);
  g.beginPath(); g.moveTo(-330, -30); g.lineTo(-380, -150); g.lineTo(-300, -150); g.lineTo(-220, -30); g.closePath(); g.fillStyle = shadeHex(col, 0.85); g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(320, -40); g.bezierCurveTo(300, -110, 100, -100, -340, -40); g.lineTo(-340, 0); g.bezierCurveTo(100, 40, 300, 40, 320, 10); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.ellipse(40, -70, 90, 42, 0, Math.PI, 0); g.closePath(); g.fillStyle = "#a8d0e8"; g.fill(); ink(g, 5); g.beginPath(); g.moveTo(20, -108); g.lineTo(20, -70); ink(g, 3);
  g.beginPath(); g.ellipse(0, 6, 210, 26, 0.03, 0, Math.PI * 2); g.fillStyle = shadeHex(col, 0.75); g.fill(); ink(g, 6);
  g.beginPath(); g.arc(-150, -18, 30, 0, Math.PI * 2); g.fillStyle = "#24408a"; g.fill(); ink(g, 4); g.fillStyle = "#fff"; g.font = "900 40px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("★", -150, -16);
  g.beginPath(); g.ellipse(330, -15, 26, 34, 0, 0, Math.PI * 2); g.fillStyle = "#4a4a4a"; g.fill(); ink(g, 5);
  g.beginPath(); g.ellipse(345, -15, 12, 130, 0, 0, Math.PI * 2); g.fillStyle = "rgba(220,220,220,0.35)"; g.fill();
  const a = T * 40; g.beginPath(); g.moveTo(345, -15 + Math.sin(a) * 130); g.lineTo(345, -15 - Math.sin(a) * 130); g.lineWidth = 10; g.strokeStyle = "rgba(30,30,30,0.6)"; g.stroke();
  for (const bx of [-60, 60]) { g.beginPath(); g.roundRect(bx - 40, 30, 80, 22, 10); g.fillStyle = "#5a5e58"; g.fill(); ink(g, 4); }
  g.restore();
};
/** rescue helicopter, side view facing +x; o.cable = hoist cable length (px) with a sling seat */
export const heli = (g, x, y, s = 1, T = 0, o = {}) => {
  const dir = o.dir ?? 1, col = o.col ?? "#4f6a3a";
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  if (o.cable) { g.beginPath(); g.moveTo(60, 70); g.lineTo(60 + 6 * Math.sin(T * 2), 70 + o.cable); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.roundRect(40 + 6 * Math.sin(T * 2), 60 + o.cable, 40, 30, 8); g.fillStyle = "#e8c020"; g.fill(); ink(g, 4); }
  g.beginPath(); g.moveTo(-120, -20); g.lineTo(-460, -40); g.lineTo(-460, -10); g.lineTo(-120, 30); g.closePath(); g.fillStyle = shadeHex(col, 0.9); g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-470, -40); g.lineTo(-500, -110); g.lineTo(-450, -110); g.lineTo(-440, -30); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 5);
  g.save(); g.translate(-470, -60); g.rotate(T * 30); g.beginPath(); g.moveTo(-50, 0); g.lineTo(50, 0); g.lineWidth = 8; g.strokeStyle = "rgba(30,30,30,0.6)"; g.stroke(); g.restore();
  g.beginPath(); g.roundRect(-180, -110, 380, 190, [80, 120, 60, 40]); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.roundRect(60, -90, 120, 80, [10, 60, 10, 10]); g.fillStyle = "#a8d0e8"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(-80, -60, 100, 90); g.fillStyle = shadeHex(col, 0.6); g.fill(); ink(g, 4);
  g.fillStyle = "#f2f0e0"; g.font = "900 34px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(-120, 10); if (dir < 0) g.scale(-1, 1); g.fillText("RESCUE", 0, 0); g.restore();
  g.beginPath(); g.rect(-20, -140, 40, 30); g.fillStyle = "#3a3a3a"; g.fill(); ink(g, 4);
  const L = 420 * Math.cos(T * 26); g.beginPath(); g.moveTo(-L, -148); g.lineTo(L, -148); g.lineWidth = 12; g.strokeStyle = "rgba(30,30,30,0.7)"; g.stroke();
  g.beginPath(); g.ellipse(0, -148, 440, 14, 0, 0, Math.PI * 2); g.fillStyle = "rgba(200,200,200,0.25)"; g.fill();
  for (const sx of [-110, 130]) { g.beginPath(); g.moveTo(sx, 80); g.lineTo(sx - 10, 110); ink(g, 5); } g.beginPath(); g.moveTo(-160, 110); g.lineTo(190, 110); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.restore();
};
/** 1960s field radio receiver console: green phosphor scope showing coded pulses, dials, speaker; w = width */
export const receiver = (g, x, y, w, T = 0, o = {}) => {
  g.save(); g.translate(x, y); const h = w * 0.62, s = w / 600;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 18 * s); g.fillStyle = o.col ?? "#5a6450"; g.fill(); ink(g, 7);
  g.beginPath(); g.roundRect(-w / 2 + 30 * s, -h / 2 + 30 * s, w * 0.6, h * 0.62, 14 * s); g.fillStyle = "#0a1a10"; g.fill(); ink(g, 6);
  const sx0 = -w / 2 + 40 * s, sw = w * 0.6 - 20 * s, sy = -h / 2 + 30 * s + h * 0.31;
  g.save(); g.beginPath(); g.rect(sx0, -h / 2 + 34 * s, sw, h * 0.6); g.clip();
  g.strokeStyle = "rgba(90,255,150,0.18)"; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(sx0 + (i * sw) / 8, -h / 2); g.lineTo(sx0 + (i * sw) / 8, h / 2); g.stroke(); }
  g.beginPath(); for (let i = 0; i <= 120; i++) { const xx = sx0 + (i / 120) * sw, ph = i / 120 * 6 - T * 3, code = ((Math.floor(ph) % 3 + 3) % 3) !== 1 && (ph % 1 + 1) % 1 < (Math.floor(ph) % 2 ? 0.25 : 0.6);
    g.lineTo(xx, sy - (code && o.signal !== false ? 60 * s : 0) + 3 * Math.sin(i * 1.7 + T * 20)); }
  g.lineWidth = 6 * s; g.strokeStyle = "#5aff96"; g.shadowColor = "#5aff96"; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0; g.restore();
  for (let i = 0; i < 2; i++) { const dx = w * 0.3, dy = -h / 2 + 90 * s + i * 120 * s; blob4(g, dx, dy, 40 * s, 40 * s, "#2a2a2a", 5); g.save(); g.translate(dx, dy); g.rotate(T * (i ? -0.8 : 0.6) + i); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -32 * s); g.lineWidth = 5 * s; g.strokeStyle = "#f2f0e0"; g.stroke(); g.restore(); }
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.18, h * 0.22 + i * 14 * s); g.lineTo(w * 0.42, h * 0.22 + i * 14 * s); g.lineWidth = 6 * s; g.strokeStyle = "#2a2e26"; g.stroke(); }
  const on = Math.floor(T * 4) % 2 === 0; blob4(g, -w / 2 + 60 * s, h / 2 - 50 * s, 16 * s, 16 * s, on ? "#ff4a3a" : "#5a2222", 4);
  g.fillStyle = "#f2f0e0"; g.font = `900 ${30 * s}px Montserrat`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(o.label ?? "SIGNAL", -w / 2 + 90 * s, h / 2 - 48 * s);
  g.restore();
};

// ======================= (2026-12-02) pringles-court additions =======================
/** saddle-shaped stacked crisp (generic, no brand): golden oval with a wavy saddle rim + seasoning dots.
 *  opts: rot, eyes ("open"|"shock"|"happy"|"sad"|"squint"|null), mouth ("o"|"smile"|"frown"|"grin"|null), arms (boxing gloves 0..1 = punch), legs, col */
export function crisp(g, x, y, s, T = 0, o = {}) {
  const { rot = 0, eyes = null, mouth = null, gloves = 0, legs = false, col = "#f2b437", blink = false, cheer = false } = o;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (legs) { g.lineCap = "round"; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 40, 70); g.lineTo(k * 52, 175); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(k * 62, 180, 30, 14, 0, 0, Math.PI * 2); g.fillStyle = "#3a2a2a"; g.fill(); ink(g, 5); } }
  const arm = (k, ext, up) => { g.beginPath(); g.moveTo(k * 120, 0); g.quadraticCurveTo(k * (150 + ext * 40), up ? -80 : 20, k * (170 + ext * 90), up ? -150 : -10 - ext * 10); g.lineWidth = 16; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(k * (178 + ext * 90), up ? -165 : -14 - ext * 10, 42, 0, Math.PI * 2); g.fillStyle = "#d8262e"; g.fill(); ink(g, 6); g.beginPath(); g.arc(k * (165 + ext * 90), up ? -150 : 0 - ext * 10, 16, 0, Math.PI * 2); g.fillStyle = "#f2f2f2"; g.fill(); ink(g, 4); };
  if (gloves || cheer) { arm(-1, cheer ? 0 : 0.2, cheer); arm(1, cheer ? 0 : gloves, cheer); }
  const rim = (k) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, sx = Math.cos(a) * 130, sy = Math.sin(a) * 88; pts.push([sx, sy - 22 * Math.cos(2 * a) * k]); } return pts; };
  const P = rim(1); g.beginPath(); P.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
  const gr = g.createLinearGradient(-130, -100, 130, 100); gr.addColorStop(0, shadeHex(col, 1.12)); gr.addColorStop(0.5, col); gr.addColorStop(1, shadeHex(col, 0.78)); g.fillStyle = gr; g.fill(); ink(g, 8);
  g.save(); g.clip(); g.beginPath(); g.ellipse(0, 30, 150, 50, 0, 0, Math.PI); g.fillStyle = "rgba(150,80,10,0.18)"; g.fill();
  for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((rnd(i, 1) - 0.5) * 230, (rnd(i, 2) - 0.5) * 150, 3 + rnd(i, 3) * 4, 0, Math.PI * 2); g.fillStyle = i % 3 ? "rgba(170,90,20,0.45)" : "rgba(255,240,190,0.6)"; g.fill(); }
  g.beginPath(); g.moveTo(-110, -30); g.quadraticCurveTo(0, -70, 110, -30); g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,0.35)"; g.stroke(); g.restore();
  if (eyes) {
    for (const k of [-1, 1]) { const ex = k * 42, ey = -12;
      if (blink || eyes === "squint") { g.beginPath(); g.moveTo(ex - 18, ey); g.lineTo(ex + 18, ey); ink(g, 7); continue; }
      if (eyes === "happy") { g.beginPath(); g.arc(ex, ey + 6, 16, Math.PI * 1.1, Math.PI * 1.9); ink(g, 7); continue; }
      const r = eyes === "shock" ? 24 : 19; g.beginPath(); g.ellipse(ex, ey, r * 0.8, r, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 5);
      g.beginPath(); g.arc(ex + 3, ey + 2, eyes === "shock" ? 6 : 8, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
      if (eyes === "sad") { g.beginPath(); g.moveTo(ex - 20, ey - 26 + k * 6); g.lineTo(ex + 20, ey - 26 - k * 6); ink(g, 6); }
    }
    if (mouth === "o") { g.beginPath(); g.ellipse(0, 36, 14, 18, 0, 0, Math.PI * 2); g.fillStyle = "#6a1e1e"; g.fill(); ink(g, 5); }
    else if (mouth === "smile" || mouth === "grin") { g.beginPath(); g.arc(0, 22, 30, 0.15 * Math.PI, 0.85 * Math.PI); if (mouth === "grin") { g.closePath(); g.fillStyle = "#6a1e1e"; g.fill(); } ink(g, 6); }
    else if (mouth === "frown") { g.beginPath(); g.arc(0, 56, 26, 1.2 * Math.PI, 1.8 * Math.PI); ink(g, 6); }
  }
  g.restore();
}
/** generic crisp tube (no logo): coloured can, silver lid / foil, a stack of crisps peeking out when open (0..1), centred label text */
export function crispTube(g, x, y, s, T = 0, o = {}) {
  const { col = "#d42a2a", open = 0, label = "", label2 = "", lc = "#fff", tilt = 0 } = o;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  const w = 150, h = 520;
  if (open > 0) { for (let i = 0; i < 4; i++) crisp(g, 0, -h - 20 - i * 26 * open + 60 * (1 - open), 0.5, T, { col: "#f2b437" }); }
  g.beginPath(); g.ellipse(0, 0, w, 40, 0, 0, Math.PI); g.lineTo(-w, -h); g.lineTo(w, -h); g.closePath();
  const gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, shadeHex(col, 0.7)); gr.addColorStop(0.35, shadeHex(col, 1.15)); gr.addColorStop(1, shadeHex(col, 0.6)); g.fillStyle = gr; g.fill(); ink(g, 9);
  g.beginPath(); g.ellipse(0, 0, w, 40, 0, 0, Math.PI); g.fillStyle = "#b8bcc4"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-w, -h + 60, 2 * w, 26); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill(); g.beginPath(); g.rect(-w, -140, 2 * w, 18); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill();
  g.beginPath(); g.ellipse(0, -h, w, 40, 0, 0, Math.PI * 2); g.fillStyle = open > 0 ? "#3a2420" : "#c8ccd4"; g.fill(); ink(g, 8);
  if (!open) { g.beginPath(); g.ellipse(0, -h, w * 0.8, 28, 0, 0, Math.PI * 2); ink(g, 3); }
  if (label) { g.save(); g.translate(0, -h * 0.55); g.font = `900 ${Math.min(80, 260 / Math.max(3, label.length) * 1.9)}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(label, 0, 0); g.fillStyle = lc; g.fillText(label, 0, 0);
    if (label2) { g.font = "900 40px Montserrat"; g.lineWidth = 8; g.strokeText(label2, 0, 70); g.fillText(label2, 0, 70); } g.restore(); }
  crisp(g, 0, -h * 0.25, 0.42, T, {});
  g.restore();
}
/** cartoon potato: lumpy brown body, eye-spots, optional face (eyes "open"|"shock"|"happy"|"sad"), sprout */
export function potato(g, x, y, s, T = 0, o = {}) {
  const { face = null, mouth = null, rot = 0, col = "#c8955a", glow = 0 } = o;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (glow) { const gr = g.createRadialGradient(0, 0, 40, 0, 0, 260); gr.addColorStop(0, `rgba(255,240,170,${0.6 * glow})`); gr.addColorStop(1, "rgba(255,240,170,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 260, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2, r = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7); g.lineTo(Math.cos(a) * 150 * r, Math.sin(a) * 105 * r); } g.closePath();
  const gr = g.createRadialGradient(-50, -40, 10, 0, 0, 170); gr.addColorStop(0, shadeHex(col, 1.18)); gr.addColorStop(1, shadeHex(col, 0.8)); g.fillStyle = gr; g.fill(); ink(g, 8);
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc((rnd(i, 5) - 0.5) * 230, (rnd(i, 6) - 0.5) * 150, 5, 0, Math.PI * 2); g.fillStyle = "rgba(90,50,20,0.5)"; g.fill(); }
  if (face) {
    for (const k of [-1, 1]) { const ex = k * 40, ey = -18;
      if (face === "happy") { g.beginPath(); g.arc(ex, ey + 6, 15, Math.PI * 1.1, Math.PI * 1.9); ink(g, 7); continue; }
      const r = face === "shock" ? 22 : 17; g.beginPath(); g.ellipse(ex, ey, r * 0.8, r, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 5); g.beginPath(); g.arc(ex + 2, ey + 2, 7, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
      if (face === "sad") { g.beginPath(); g.moveTo(ex - 18, ey - 24 + k * 6); g.lineTo(ex + 18, ey - 24 - k * 6); ink(g, 6); } }
    if (mouth === "o") { g.beginPath(); g.ellipse(0, 34, 13, 17, 0, 0, Math.PI * 2); g.fillStyle = "#5a1e1e"; g.fill(); ink(g, 5); }
    else if (mouth === "frown") { g.beginPath(); g.arc(0, 56, 24, 1.2 * Math.PI, 1.8 * Math.PI); ink(g, 6); }
    else { g.beginPath(); g.arc(0, 18, 26, 0.15 * Math.PI, 0.85 * Math.PI); ink(g, 6); }
  }
  g.restore();
}
/** wooden judge's gavel; strike 0 (raised) .. 1 (hit). Draw at the block position (x, y). */
export function gavel(g, x, y, s, strike = 1, block = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (block) { g.beginPath(); g.ellipse(0, 20, 110, 30, 0, 0, Math.PI * 2); g.fillStyle = "#5a321a"; g.fill(); ink(g, 6); g.beginPath(); g.ellipse(0, 6, 110, 30, 0, 0, Math.PI * 2); g.fillStyle = "#8a5228"; g.fill(); ink(g, 6); }
  g.translate(150, -10); g.rotate(-1.0 * (1 - clamp(strike, 0, 1)));
  g.beginPath(); g.roundRect(-10, -14, 230, 28, 12); g.fillStyle = "#9a5e2e"; g.fill(); ink(g, 6);
  g.save(); g.translate(-60, -40); g.beginPath(); g.roundRect(-55, -16, 110, 120, 22); g.fillStyle = "#7a4220"; g.fill(); ink(g, 7); g.fillStyle = "#c8a04a"; g.fillRect(-55, 6, 110, 12); g.fillRect(-55, 66, 110, 12); g.restore();
  g.restore();
}
/** British courtroom backdrop: oak panelling, raised judge's bench, generic crest (scales of justice), green-leather benches. */
export function courtroom(g, T = 0, o = {}) {
  const { W = 1080, H = 1920, bench = true, benchY = 1080, dim = 0 } = o;
  g.fillStyle = "#5a3820"; g.fillRect(-600, -600, W + 1200, H + 1200);
  for (let i = -3; i < 9; i++) { const x = i * 180; g.beginPath(); g.roundRect(x + 18, 120, 144, 420, 10); g.fillStyle = "#6e4628"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#3a2010"; g.stroke(); g.beginPath(); g.roundRect(x + 18, 580, 144, 330, 10); g.fillStyle = "#6e4628"; g.fill(); g.stroke(); }
  g.fillStyle = "#3a2010"; g.fillRect(-600, 930, W + 1200, 26);
  // crest: navy disc with a gold balance
  g.save(); g.translate(W / 2, 330); g.beginPath(); g.arc(0, 0, 150, 0, Math.PI * 2); g.fillStyle = "#1f2a4a"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#c8a04a"; g.stroke();
  g.strokeStyle = "#e8c860"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -90); g.lineTo(0, 80); g.moveTo(-90, -50); g.lineTo(90, -50); g.moveTo(-50, 80); g.lineTo(50, 80); g.stroke();
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 90, -50); g.lineTo(k * 120, 20); g.lineTo(k * 60, 20); g.closePath(); g.stroke(); g.beginPath(); g.arc(k * 90, 20, 32, 0, Math.PI); g.fillStyle = "#e8c860"; g.fill(); }
  g.restore();
  if (bench) { g.beginPath(); g.rect(-600, benchY, W + 1200, 260); g.fillStyle = "#7a4a26"; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    for (let i = -3; i < 9; i++) { g.beginPath(); g.roundRect(i * 180 + 24, benchY + 40, 132, 180, 8); g.lineWidth = 5; g.strokeStyle = "#4a2a14"; g.stroke(); }
    g.fillStyle = "#3a6a4a"; g.fillRect(-600, benchY - 16, W + 1200, 22); }
  if (dim) { g.fillStyle = `rgba(10,8,20,${dim})`; g.fillRect(-600, -600, W + 1200, H + 1200); }
}
/** boxing ring: dark arena, spotlight cone, blue canvas, three ropes, corner posts */
export function boxingRing(g, T = 0, o = {}) {
  const { W = 1080, H = 1920, floor = 1350, col = "#2a5bd7" } = o;
  g.fillStyle = "#0d0c18"; g.fillRect(-600, -600, W + 1200, H + 1200);
  for (let i = 0; i < 40; i++) { const x = rnd(i, 4) * W, y = 300 + rnd(i, 5) * 700; g.beginPath(); g.arc(x, y, 2 + rnd(i, 6) * 2, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(T * 3 + i))})`; g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, floor); gr.addColorStop(0, "rgba(255,250,220,0.0)"); gr.addColorStop(1, "rgba(255,250,220,0.28)"); g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2 - 60, -50); g.lineTo(W / 2 + 60, -50); g.lineTo(W + 200, floor); g.lineTo(-200, floor); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-300, floor); g.lineTo(W + 300, floor); g.lineTo(W + 300, H + 300); g.lineTo(-300, H + 300); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 8);
  g.fillStyle = shadeHex(col, 0.7); g.fillRect(-300, floor + 230, W + 600, H);
  for (const px of [60, W - 60]) { g.beginPath(); g.rect(px - 22, floor - 520, 44, 560); g.fillStyle = "#c8ccd4"; g.fill(); ink(g, 6); g.beginPath(); g.rect(px - 30, floor - 540, 60, 40); g.fillStyle = px < W / 2 ? "#d8262e" : "#2a4ad8"; g.fill(); ink(g, 6); }
  ["#e8303a", "#f2f2f2", "#2a4ad8"].forEach((c, i) => { const y = floor - 420 + i * 130; g.beginPath(); g.moveTo(60, y); g.quadraticCurveTo(W / 2, y + 30 + 6 * Math.sin(T * 2 + i), W - 60, y); g.lineWidth = 20; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = c; g.stroke(); });
}
/** brass boxing bell on a wooden plaque; ring 0..1 (hammer + vibration lines) */
export function ringBell(g, x, y, s, T = 0, ring = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); const j = ring > 0 && ring < 1 ? 6 * Math.sin(T * 90) * (1 - ring) : 0; g.translate(j, 0);
  g.beginPath(); g.roundRect(-150, -150, 300, 300, 30); g.fillStyle = "#7a4a26"; g.fill(); ink(g, 8);
  g.beginPath(); g.arc(0, 0, 120, 0, Math.PI * 2); const gr = g.createRadialGradient(-40, -40, 10, 0, 0, 130); gr.addColorStop(0, "#fff2b0"); gr.addColorStop(0.6, "#e0b040"); gr.addColorStop(1, "#a07020"); g.fillStyle = gr; g.fill(); ink(g, 8);
  g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fillStyle = "#a07020"; g.fill(); ink(g, 5);
  if (ring > 0 && ring < 1) { g.lineCap = "round"; for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { g.beginPath(); g.arc(0, 0, 160 + i * 40, k > 0 ? -0.5 : Math.PI - 0.5, k > 0 ? 0.5 : Math.PI + 0.5); g.lineWidth = 10; g.strokeStyle = `rgba(255,240,180,${1 - ring})`; g.stroke(); } }
  g.restore();
}
/** marble bust of a bearded ancient philosopher (generic) on a plinth */
export function bust(g, x, y, s, T = 0, o = {}) {
  const { col = "#e8e4dc", eyes = "blank" } = o, dk = shadeHex(col, 0.8);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-150, 0, 300, 70); g.fillStyle = dk; g.fill(); ink(g, 7); g.beginPath(); g.rect(-120, 70, 240, 260); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-200, 0); g.quadraticCurveTo(-190, -170, -70, -200); g.lineTo(70, -200); g.quadraticCurveTo(190, -170, 200, 0); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-170, -40); g.quadraticCurveTo(-60, -120, 40, -190); g.lineWidth = 5; g.strokeStyle = dk; g.stroke();
  g.beginPath(); g.ellipse(0, -330, 105, 135, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-100, -330); g.quadraticCurveTo(-110, -170, 0, -150); g.quadraticCurveTo(110, -170, 100, -330); g.quadraticCurveTo(60, -250, 0, -260); g.quadraticCurveTo(-60, -250, -100, -330); g.fillStyle = shadeHex(col, 0.92); g.fill(); ink(g, 6);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-60 + i * 24, -220 + (i % 2) * 18, 14, 0, Math.PI); g.lineWidth = 4; g.strokeStyle = dk; g.stroke(); }
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-90 + i * 30, -440 + Math.abs(i - 3) * 8, 22, Math.PI, 0); g.lineWidth = 5; g.strokeStyle = dk; g.stroke(); }
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 55, -350); g.quadraticCurveTo(k * 35, -362, k * 15, -350); ink(g, 5); if (eyes !== "blank") { g.beginPath(); g.arc(k * 35, -340, 6, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); } }
  g.beginPath(); g.moveTo(0, -330); g.lineTo(-10, -290); g.lineTo(6, -288); ink(g, 5);
  g.restore();
}
/** generic clock tower (Westminster-style silhouette) for "Britain" */
export function clockTower(g, x, y, s, T = 0, col = "#d8b878") {
  g.save(); g.translate(x, y); g.scale(s, s); const dk = shadeHex(col, 0.75);
  g.beginPath(); g.rect(-90, -900, 180, 900); g.fillStyle = col; g.fill(); ink(g, 8);
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-90, -100 * i); g.lineTo(90, -100 * i); g.lineWidth = 3; g.strokeStyle = dk; g.stroke(); for (const k of [-45, 0, 45]) { g.beginPath(); g.rect(k - 12, -100 * i - 80, 24, 60); g.fillStyle = dk; g.fill(); } }
  g.beginPath(); g.rect(-110, -1180, 220, 280); g.fillStyle = col; g.fill(); ink(g, 8);
  g.beginPath(); g.arc(0, -1040, 90, 0, Math.PI * 2); g.fillStyle = "#f6f0dc"; g.fill(); ink(g, 7);
  const hh = T * 0.2, mm = T * 2.4; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -1040); g.lineTo(Math.sin(hh) * 50, -1040 - Math.cos(hh) * 50); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(0, -1040); g.lineTo(Math.sin(mm) * 75, -1040 - Math.cos(mm) * 75); g.lineWidth = 7; g.stroke();
  g.beginPath(); g.moveTo(-110, -1180); g.lineTo(-70, -1330); g.lineTo(70, -1330); g.lineTo(110, -1180); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 8);
  g.beginPath(); g.moveTo(-70, -1330); g.lineTo(0, -1560); g.lineTo(70, -1330); g.closePath(); g.fillStyle = "#4a5a6a"; g.fill(); ink(g, 8);
  g.restore();
}
/** shopping basket of everyday food (bread, apple, milk, cheese) */
export function foodBasket(g, x, y, s, T = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(-70, -150, 70, 110, -0.3, 0, Math.PI * 2); g.fillStyle = "#d89a4a"; g.fill(); ink(g, 7); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-120 + i * 25, -200 + i * 30); g.lineTo(-80 + i * 25, -220 + i * 30); ink(g, 4); }
  g.beginPath(); g.rect(20, -300, 90, 200); g.fillStyle = "#f6f6f2"; g.fill(); ink(g, 7); g.beginPath(); g.moveTo(20, -300); g.lineTo(45, -340); g.lineTo(85, -340); g.lineTo(110, -300); g.closePath(); g.fillStyle = "#2a6ad8"; g.fill(); ink(g, 6);
  g.beginPath(); g.arc(140, -110, 60, 0, Math.PI * 2); g.fillStyle = "#d8262e"; g.fill(); ink(g, 7); g.beginPath(); g.moveTo(140, -170); g.lineTo(150, -200); ink(g, 6);
  g.beginPath(); g.moveTo(-20, -60); g.lineTo(90, -150); g.lineTo(90, -60); g.closePath(); g.fillStyle = "#f2c84a"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-200, -100); g.lineTo(220, -100); g.lineTo(180, 120); g.lineTo(-160, 120); g.closePath(); g.fillStyle = "#c88a3a"; g.fill(); ink(g, 8);
  for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-190 + i * 62, -100); g.lineTo(-155 + i * 52, 120); g.lineWidth = 4; g.strokeStyle = "#8a5a20"; g.stroke(); }
  g.beginPath(); g.moveTo(-170, -100); g.quadraticCurveTo(10, -420, 190, -100); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#c88a3a"; g.stroke();
  g.restore();
}
/** generic 1970s potato-chip bag (crinkled top, window, text) */
export function chipBag(g, x, y, s, T = 0, o = {}) {
  const { col = "#f2a020", label = "CHIPS", lc = "#fff", rot = 0 } = o;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(-130, -260); for (let i = 0; i <= 10; i++) g.lineTo(-130 + i * 26, -260 - (i % 2) * 16); g.lineTo(140, 200); g.quadraticCurveTo(0, 230, -140, 200); g.closePath();
  const gr = g.createLinearGradient(-140, 0, 140, 0); gr.addColorStop(0, shadeHex(col, 0.8)); gr.addColorStop(0.4, shadeHex(col, 1.15)); gr.addColorStop(1, shadeHex(col, 0.75)); g.fillStyle = gr; g.fill(); ink(g, 8);
  g.beginPath(); g.ellipse(0, 60, 90, 70, 0, 0, Math.PI * 2); g.fillStyle = "#fff6d8"; g.fill(); ink(g, 5);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(-40 + i * 28, 50 + (i % 2) * 22); g.rotate(i); g.beginPath(); g.ellipse(0, 0, 32, 20, 0, 0, Math.PI * 2); g.fillStyle = "#f2c050"; g.fill(); ink(g, 3); g.restore(); }
  g.font = "900 64px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(label, 0, -120); g.fillStyle = lc; g.fillText(label, 0, -120);
  g.restore();
}
/** 1970s supermarket aisle: orange/avocado shelves stocked with bags, checkerboard floor */
export function supermarket70s(g, T = 0, o = {}) {
  const { W = 1080, H = 1920 } = o;
  g.fillStyle = "#f2e2b0"; g.fillRect(-600, -600, W + 1200, H + 1200);
  g.fillStyle = "#e8a040"; g.fillRect(-600, 140, W + 1200, 90); g.font = "900 70px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("SNACKS · AISLE 7", W / 2, 186);
  for (let r = 0; r < 4; r++) { const y = 380 + r * 260; g.fillStyle = "#8a9a3a"; g.fillRect(-600, y + 170, W + 1200, 34); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-600, y + 170, W + 1200, 34);
    for (let i = -2; i < 9; i++) { const c = ["#e8603a", "#f2b030", "#5a9ad8", "#c84a8a"][(i + r + 8) % 4]; g.beginPath(); g.roundRect(i * 140 + 10, y + 20, 110, 150, 12); g.fillStyle = c; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(i * 140 + 65, y + 100, 30, 24, 0, 0, Math.PI * 2); g.fillStyle = "#fff6d8"; g.fill(); } }
  for (let r = 0; r < 6; r++) for (let c = -2; c < 9; c++) { g.fillStyle = (r + c) % 2 ? "#e8dcc0" : "#7a6a4a"; g.fillRect(c * 150, 1450 + r * 110, 150, 110); }
}
/** classic gold-on-green flip-tile vote board: columns of labels with counts and a highlight */
export function voteBoard(g, x, y, s, T = 0, o = {}) {
  const { labels = ["A", "B", "C"], hi = -1, cols = ["#f2b437", "#d42a2a", "#5a9ad8"] } = o;
  g.save(); g.translate(x, y); g.scale(s, s); const n = labels.length, cw = 300;
  g.beginPath(); g.roundRect(-cw * n / 2 - 30, -230, cw * n + 60, 460, 30); g.fillStyle = "#1a2a22"; g.fill(); ink(g, 10);
  for (let i = 0; i < n; i++) { const cx = -cw * n / 2 + cw * (i + 0.5); const on = i === hi || (hi === -2 && Math.floor(T * 3) % n === i);
    g.beginPath(); g.roundRect(cx - 130, -190, 260, 380, 20); g.fillStyle = on ? cols[i % cols.length] : "#2a3a32"; g.fill(); g.lineWidth = 6; g.strokeStyle = on ? "#fff" : "#4a5a52"; g.stroke();
    g.font = `900 ${Math.min(66, 400 / labels[i].length)}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = on ? INK : "#e8e0c0"; g.fillText(labels[i], cx, -40);
    g.font = "900 110px Montserrat"; g.fillText(String.fromCharCode(65 + i), cx, 90); }
  g.restore();
}

// ================= (ebay-town, 2026-12-03) small-town California + early-2000s web =================
/** tall coastal redwood: straight rust-red fluted trunk, narrow drooping layered crown. h = total height */
export function redwood(g, x, y, h, T = 0, o = {}) {
  const { col = "#2e5a3a", trunk = "#9a4a2e", sway = 0.012 } = o;
  g.save(); g.translate(x, y); g.rotate(sway * Math.sin(T * 0.9 + x * 0.01));
  const tw = h * 0.055;
  g.beginPath(); g.moveTo(-tw, 0); g.lineTo(-tw * 0.35, -h * 0.98); g.lineTo(tw * 0.35, -h * 0.98); g.lineTo(tw, 0); g.closePath(); g.fillStyle = trunk; g.fill(); ink(g, Math.max(2, h * 0.008));
  g.strokeStyle = shadeHex(trunk, 0.7); g.lineWidth = Math.max(1.5, h * 0.004); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * tw * 0.5, 0); g.lineTo(i * tw * 0.15, -h * 0.6); g.stroke(); }
  for (let i = 0; i < 7; i++) { const yy = -h * (0.32 + i * 0.1), w = h * (0.2 - i * 0.022);
    g.beginPath(); g.moveTo(-w, yy + h * 0.03); g.quadraticCurveTo(-w * 0.5, yy - h * 0.07, 0, yy - h * 0.1); g.quadraticCurveTo(w * 0.5, yy - h * 0.07, w, yy + h * 0.03);
    g.quadraticCurveTo(0, yy - h * 0.01, -w, yy + h * 0.03); g.closePath(); g.fillStyle = shadeHex(col, 0.85 + (i % 2) * 0.18); g.fill(); ink(g, Math.max(2, h * 0.006)); }
  g.restore();
}
/** animated river band across the screen (x0..x1), top y, height hh */
export function river(g, x0, x1, y, hh, T = 0, col = "#3a9ad0") {
  g.beginPath(); g.moveTo(x0, y); for (let x = x0; x <= x1; x += 40) g.lineTo(x, y + 8 * Math.sin(x * 0.01 + T)); g.lineTo(x1, y + hh); g.lineTo(x0, y + hh); g.closePath();
  const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, shadeHex(col, 1.15)); gr.addColorStop(1, shadeHex(col, 0.8)); g.fillStyle = gr; g.fill(); ink(g, 5);
  g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 6; g.lineCap = "round";
  for (let i = 0; i < 14; i++) { const xx = x0 + ((rnd(i, 7) * (x1 - x0) + T * 60) % (x1 - x0)), yy = y + 20 + rnd(i, 8) * (hh - 40); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 50, yy); g.stroke(); }
}
/** clapboard cottage with porch, chimney smoke. o: col, roof, door, lit (window glow 0..1), smoke, sign */
export function cottage(g, x, y, s, T = 0, o = {}) {
  const { col = "#f2e2c0", roof = "#7a3a2a", door = "#3a6a8a", lit = 0, smoke = true, sign = "" } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (smoke) for (let i = 0; i < 4; i++) { const k = (T * 0.5 + i / 4) % 1; g.beginPath(); g.arc(70 + k * 40, -330 - k * 200, 18 + k * 30, 0, Math.PI * 2); g.fillStyle = `rgba(240,240,240,${0.7 * (1 - k)})`; g.fill(); }
  g.beginPath(); g.rect(55, -320, 40, 90); g.fillStyle = "#8a4a3a"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(-130, -200, 260, 200); g.fillStyle = col; g.fill(); ink(g, 6);
  g.strokeStyle = shadeHex(col, 0.85); g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(-128, -200 + i * 25); g.lineTo(128, -200 + i * 25); g.stroke(); }
  g.beginPath(); g.moveTo(-160, -195); g.lineTo(0, -310); g.lineTo(160, -195); g.closePath(); g.fillStyle = roof; g.fill(); ink(g, 6);
  for (const wx of [-80, 80]) { g.beginPath(); g.rect(wx - 30, -160, 60, 55); g.fillStyle = lit ? `rgb(${255},${220 + 20 * lit | 0},${120})` : "#bfe0f2"; g.fill(); ink(g, 4); g.beginPath(); g.moveTo(wx, -160); g.lineTo(wx, -105); g.moveTo(wx - 30, -132); g.lineTo(wx + 30, -132); ink(g, 3); }
  g.beginPath(); g.rect(-28, -95, 56, 95); g.fillStyle = door; g.fill(); ink(g, 4);
  g.beginPath(); g.rect(-150, -70, 300, 16); g.fillStyle = shadeHex(roof, 1.2); g.fill(); ink(g, 4);
  for (const px of [-140, 140]) { g.beginPath(); g.rect(px - 6, -60, 12, 60); g.fillStyle = "#f6f0dc"; g.fill(); ink(g, 3); }
  if (sign) { g.font = "900 34px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillText(sign, 0, -225); }
  g.restore();
}
/** false-front wooden post office with flag on a pole (flag waves) */
export function postOffice(g, x, y, s, T = 0, o = {}) {
  const { col = "#d8a46a", trim = "#f6f0dc" } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(-200, -320, 400, 320); g.fillStyle = col; g.fill(); ink(g, 7);
  g.strokeStyle = shadeHex(col, 0.82); g.lineWidth = 3; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(-198, -320 + i * 26); g.lineTo(198, -320 + i * 26); g.stroke(); }
  g.beginPath(); g.roundRect(-170, -300, 340, 80, 8); g.fillStyle = trim; g.fill(); ink(g, 5);
  g.font = "900 50px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#2a3a6a"; g.fillText("POST OFFICE", 0, -258);
  g.beginPath(); g.rect(-50, -170, 100, 170); g.fillStyle = "#5a3424"; g.fill(); ink(g, 5);
  for (const wx of [-125, 125]) { g.beginPath(); g.rect(wx - 45, -180, 90, 100); g.fillStyle = "#bfe0f2"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-230, -14, 460, 14); g.fillStyle = "#8a5a3a"; g.fill(); ink(g, 4);
  // flag pole + waving stripes
  g.beginPath(); g.moveTo(240, 0); g.lineTo(240, -520); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#d8d8d8"; g.stroke();
  for (let r = 0; r < 7; r++) { g.beginPath(); for (let i = 0; i <= 10; i++) { const fx = 246 + i * 16, fy = -510 + r * 14 + 8 * Math.sin(T * 6 - i * 0.6) * (i / 10); i ? g.lineTo(fx, fy) : g.moveTo(fx, fy); }
    for (let i = 10; i >= 0; i--) { const fx = 246 + i * 16, fy = -496 + r * 14 + 8 * Math.sin(T * 6 - i * 0.6) * (i / 10); g.lineTo(fx, fy); } g.closePath(); g.fillStyle = r % 2 ? "#ffffff" : "#c8323a"; g.fill(); }
  g.beginPath(); for (let i = 0; i <= 5; i++) { const fx = 246 + i * 16, fy = -510 + 8 * Math.sin(T * 6 - i * 0.6) * (i / 10); i ? g.lineTo(fx, fy) : g.moveTo(fx, fy); } for (let i = 5; i >= 0; i--) { const fx = 246 + i * 16, fy = -468 + 8 * Math.sin(T * 6 - i * 0.6) * (i / 10); g.lineTo(fx, fy); } g.closePath(); g.fillStyle = "#2a3a8a"; g.fill();
  g.restore();
}
/** rounded tombstone with a cross / RIP */
export function tombstone(g, x, y, s, rot = 0, txt = "RIP") {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -110); g.arc(0, -110, 60, Math.PI, 0); g.lineTo(60, 0); g.closePath(); g.fillStyle = "#b8bcc8"; g.fill(); ink(g, 6);
  g.font = "900 34px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#6a6e7a"; g.fillText(txt, 0, -95); g.restore();
}
/** old steel truss bridge from x0 to x1 at deck y */
export function trussBridge(g, x0, x1, y, h = 160, col = "#5a6a7a") {
  g.lineJoin = "round"; const n = Math.max(3, Math.round((x1 - x0) / 140)), dx = (x1 - x0) / n;
  g.beginPath(); g.rect(x0, y, x1 - x0, 26); g.fillStyle = "#6a4a30"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + dx, y - h); g.lineTo(x1 - dx, y - h); g.lineTo(x1, y);
  for (let i = 1; i < n; i++) { g.moveTo(x0 + i * dx, y); g.lineTo(x0 + i * dx, y - h); }
  for (let i = 1; i < n - 1; i++) { g.moveTo(x0 + i * dx, y - h); g.lineTo(x0 + (i + 1) * dx, y); g.moveTo(x0 + i * dx, y); g.lineTo(x0 + (i + 1) * dx, y - h); }
  g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = col; g.stroke();
}
/** early-2000s beige CRT monitor on a desk with keyboard; draw(gg, sx, sy, sw, sh) paints the screen (clipped) */
export function crt(g, x, y, s, T = 0, draw = null, o = {}) {
  const { kb = true } = o;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-250, -120); g.lineTo(250, -120); g.lineTo(190, 160); g.lineTo(-190, 160); g.closePath(); g.fillStyle = "#c8bfa4"; g.fill(); ink(g, 8);
  g.beginPath(); g.roundRect(-340, -540, 680, 520, 36); g.fillStyle = "#e2dac2"; g.fill(); ink(g, 9);
  g.beginPath(); g.roundRect(-290, -495, 580, 420, 26); g.fillStyle = "#1a1c22"; g.fill(); ink(g, 6);
  g.save(); g.beginPath(); g.roundRect(-270, -478, 540, 386, 20); g.clip(); g.fillStyle = "#f6f6f2"; g.fillRect(-270, -478, 540, 386);
  if (draw) draw(g, -270, -478, 540, 386); const gl = g.createLinearGradient(-270, -478, 270, -92); gl.addColorStop(0, "rgba(255,255,255,0.22)"); gl.addColorStop(0.5, "rgba(255,255,255,0)"); g.fillStyle = gl; g.fillRect(-270, -478, 540, 386);
  g.fillStyle = "rgba(0,0,0,0.05)"; for (let i = 0; i < 386; i += 6) g.fillRect(-270, -478 + i, 540, 2); g.restore();
  g.beginPath(); g.arc(250, -50, 9, 0, Math.PI * 2); g.fillStyle = Math.floor(T * 2) % 2 ? "#5af07a" : "#2aa04a"; g.fill(); ink(g, 3);
  g.beginPath(); g.rect(-120, -20, 240, 60); g.fillStyle = "#d2c9ae"; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(0, 50, 220, 30, 0, 0, Math.PI * 2); g.fillStyle = "#d2c9ae"; g.fill(); ink(g, 6);
  if (kb) { g.beginPath(); g.roundRect(-330, 90, 520, 110, 14); g.fillStyle = "#ddd5bc"; g.fill(); ink(g, 6);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 13; c++) { g.beginPath(); g.roundRect(-315 + c * 38, 104 + r * 30, 32, 24, 4); g.fillStyle = "#f0e8d2"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#8a8270"; g.stroke(); }
    g.beginPath(); g.ellipse(270, 150, 42, 58, 0, 0, Math.PI * 2); g.fillStyle = "#e2dac2"; g.fill(); ink(g, 5); g.beginPath(); g.moveTo(270, 92); g.lineTo(270, 130); ink(g, 3); }
  g.restore();
}
/** generic early-2000s auction web page (no real brand). o: title, bid, time, btn, press 0..1, thumb(gg,x,y,w,h), url, sold */
export function auctionPage(g, x, y, w, h, T = 0, o = {}) {
  const { title = "FOR SALE: ONE TOWN", bid = "$0", time = "2d 4h", btn = "BID NOW", press = 0, thumb = null, url = "www.online-auction.com", head = "ONLINE AUCTION", sold = 0, bidCol = "#1e9a3a" } = o;
  g.save(); g.translate(x, y);
  g.fillStyle = "#c8ccd8"; g.fillRect(0, 0, w, h * 0.09); g.fillStyle = INK; g.fillRect(0, h * 0.09 - 3, w, 3);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(h * 0.045 + i * h * 0.05, h * 0.045, h * 0.016, 0, Math.PI * 2); g.fillStyle = ["#e05a4a", "#e8b43a", "#5ab45a"][i]; g.fill(); }
  g.beginPath(); g.roundRect(h * 0.2, h * 0.018, w - h * 0.24, h * 0.055, 6); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#8a8e9a"; g.stroke();
  g.font = `600 ${h * 0.033}px Montserrat`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#3a3e4a"; g.fillText(url, h * 0.22, h * 0.046);
  g.fillStyle = "#1a3a9a"; g.fillRect(0, h * 0.09, w, h * 0.11); g.font = `900 ${h * 0.065}px Montserrat`; g.fillStyle = "#ffe14a"; g.fillText(head, w * 0.04, h * 0.147);
  g.fillStyle = "#fff"; g.fillRect(0, h * 0.2, w, h * 0.8);
  g.font = `900 ${Math.min(h * 0.062, (w * 0.92) / (title.length * 0.62))}px Montserrat`; g.fillStyle = "#1a3a9a"; g.fillText(title, w * 0.04, h * 0.27);
  const tx = w * 0.04, ty = h * 0.33, tw = w * 0.46, th = h * 0.42; g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip(); g.fillStyle = "#9ad0f0"; g.fillRect(tx, ty, tw, th); if (thumb) thumb(g, tx, ty, tw, th); g.restore(); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(tx, ty, tw, th);
  const rx = w * 0.55; g.font = `700 ${h * 0.04}px Montserrat`; g.fillStyle = "#4a4e5a"; g.fillText("Current bid:", rx, h * 0.37);
  g.font = `900 ${Math.min(h * 0.075, (w * 0.42) / (bid.length * 0.6))}px Montserrat`; g.fillStyle = bidCol; g.fillText(bid, rx, h * 0.45);
  g.font = `700 ${h * 0.04}px Montserrat`; g.fillStyle = "#4a4e5a"; g.fillText("Time left: ", rx, h * 0.54); g.fillStyle = "#c82a2a"; g.fillText(time, rx + g.measureText("Time left: ").width, h * 0.54);
  const bs = 1 - 0.08 * clamp(press, 0, 1); g.save(); g.translate(rx + w * 0.2, h * 0.66); g.scale(bs, bs);
  g.beginPath(); g.roundRect(-w * 0.19, -h * 0.055, w * 0.38, h * 0.11, h * 0.03); g.fillStyle = press > 0 ? "#ffb02a" : "#ffd23a"; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.font = `900 ${h * 0.05}px Montserrat`; g.textAlign = "center"; g.fillStyle = INK; g.fillText(btn, 0, 2); g.restore();
  g.textAlign = "left"; g.fillStyle = "#c8ccd8"; for (let i = 0; i < 3; i++) g.fillRect(w * 0.04, h * (0.8 + i * 0.055), w * (0.9 - i * 0.18), h * 0.025);
  if (sold > 0) { g.save(); g.translate(w * 0.5, h * 0.55); g.rotate(-0.18); const k = sold < 1 ? lerp(2.2, 1, easeOut(sold)) : 1; g.scale(k, k); g.globalAlpha = clamp(sold * 2, 0, 1);
    g.font = `900 ${h * 0.16}px Montserrat`; g.textAlign = "center"; const sw = g.measureText("SOLD!").width + 60; g.lineWidth = 12; g.strokeStyle = "#d8323a"; g.strokeRect(-sw / 2, -h * 0.11, sw, h * 0.22); g.fillStyle = "#d8323a"; g.fillText("SOLD!", 0, 6); g.restore(); }
  g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(0, 0, w, h);
  g.restore();
}
/** white mouse-pointer arrow (Win98 style); click 0..1 draws click rings */
export function cursorArrow(g, x, y, s, click = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (click > 0 && click < 1) { g.globalAlpha = 1 - click; g.lineWidth = 6; g.strokeStyle = "#ffe14a"; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(0, 0, 20 + click * (60 + i * 40), 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1; }
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineTo(22, 70); g.lineTo(38, 104); g.lineTo(52, 97); g.lineTo(36, 64); g.lineTo(64, 64); g.closePath(); g.fillStyle = "#fff"; g.fill(); ink(g, 6);
  g.restore();
}
/** realtor-style FOR SALE sign on a post (sign swings; pop 0..1 = hammered in from above) */
export function forSale(g, x, y, s, T = 0, o = {}) {
  const { txt = "FOR SALE", sub = "", col = "#d8323a", swing = 1, pop = 1 } = o;
  if (pop <= 0) return; g.save(); g.translate(x, y - (1 - clamp(pop, 0, 1)) * 500); g.scale(s, s);
  g.beginPath(); g.rect(-14, -420, 28, 420); g.fillStyle = "#f6f0dc"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(-14, -400, 230, 24); g.fillStyle = "#f6f0dc"; g.fill(); ink(g, 5);
  g.save(); g.translate(110, -376); g.rotate(0.08 * swing * Math.sin(T * 3));
  for (const hx of [-80, 80]) { g.beginPath(); g.moveTo(hx, 0); g.lineTo(hx, 30); ink(g, 4); }
  g.beginPath(); g.roundRect(-150, 30, 300, 190, 10); g.fillStyle = "#fff"; g.fill(); ink(g, 7); g.beginPath(); g.roundRect(-136, 44, 272, 162, 6); g.lineWidth = 6; g.strokeStyle = col; g.stroke();
  g.font = `900 ${txt.length > 8 ? 46 : 54}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; const ws = txt.split(" "); if (ws.length === 2) { g.fillText(ws[0], 0, 100); g.fillText(ws[1], 0, 152); } else g.fillText(txt, 0, 125);
  if (sub) { g.font = "800 28px Montserrat"; g.fillStyle = INK; g.fillText(sub, 0, 190); }
  g.restore(); g.restore();
}
/** swinging paper price tag with string; txt big */
export function priceTag(g, x, y, s, T = 0, txt = "$1", o = {}) {
  const { col = "#ffe14a", tc = INK, rot = 0 } = o;
  g.save(); g.translate(x, y); g.rotate(rot + 0.1 * Math.sin(T * 2.4)); g.scale(s, s);
  g.font = "900 110px Montserrat"; const w = Math.max(260, g.measureText(txt).width + 120);
  g.beginPath(); g.moveTo(-w / 2, -40); g.lineTo(-w / 2 + 70, -70); g.lineTo(w / 2, -70); g.lineTo(w / 2, 110); g.lineTo(-w / 2 + 70, 110); g.lineTo(-w / 2, 80); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 8);
  g.beginPath(); g.arc(-w / 2 + 40, 20, 14, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 4);
  g.beginPath(); g.moveTo(-w / 2 + 40, 20); g.quadraticCurveTo(-w / 2 - 20, -90, -w / 2 + 10, -200); ink(g, 5);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = tc; g.fillText(txt, 30, 22); g.restore();
}
/** green highway town sign: name + POP. line */
export function townSign(g, x, y, s, name = "TOWN", pop = "") {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const px of [-150, 150]) { g.beginPath(); g.rect(px - 10, -120, 20, 340); g.fillStyle = "#9aa0aa"; g.fill(); ink(g, 5); }
  g.font = "800 84px Montserrat"; const w = Math.max(460, g.measureText(name).width + 90);
  g.beginPath(); g.roundRect(-w / 2, -330, w, pop ? 260 : 170, 22); g.fillStyle = "#1f7a4a"; g.fill(); ink(g, 8); g.beginPath(); g.roundRect(-w / 2 + 14, -316, w - 28, (pop ? 260 : 170) - 28, 14); g.lineWidth = 6; g.strokeStyle = "#fff"; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(name, 0, -240); if (pop) { g.font = "800 64px Montserrat"; g.fillText(pop, 0, -140); }
  g.restore();
}
/** open empty wallet with a little moth fluttering out (open 0..1) */
export function wallet(g, x, y, s, T = 0, open = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.roundRect(-150, -10, 300, 170, 20); g.fillStyle = "#6a3a22"; g.fill(); ink(g, 7);
  g.save(); g.translate(0, -10); g.scale(1, Math.cos(clamp(open, 0, 1) * 2.6)); g.beginPath(); g.roundRect(-150, -170, 300, 170, 20); g.fillStyle = "#7a4a2a"; g.fill(); ink(g, 7); g.restore();
  g.beginPath(); g.roundRect(-120, 10, 240, 40, 8); g.fillStyle = "#4a2414"; g.fill();
  if (open > 0.5) { const k = (T * 0.8) % 1, mx = 40 * Math.sin(T * 5), my = -60 - k * 260; g.save(); g.translate(mx, my); const f = Math.abs(Math.sin(T * 18));
    g.beginPath(); g.ellipse(-22, 0, 24, 16 * f + 3, -0.3, 0, Math.PI * 2); g.ellipse(22, 0, 24, 16 * f + 3, 0.3, 0, Math.PI * 2); g.fillStyle = "#d8ccb0"; g.fill(); ink(g, 3); g.beginPath(); g.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2); g.fillStyle = "#8a7a5a"; g.fill(); ink(g, 3); g.restore(); }
  g.restore();
}
/** California outline, normalised 0..1 (x: west→east, y: north→south) */
export const CALI = [[0.02, 0.0], [0.47, 0.0], [0.47, 0.37], [0.97, 0.79], [0.98, 0.82], [0.93, 0.87], [0.9, 0.99], [0.62, 1.0], [0.6, 0.95], [0.52, 0.88], [0.43, 0.84], [0.36, 0.8], [0.33, 0.73], [0.25, 0.67], [0.2, 0.6], [0.18, 0.52], [0.13, 0.47], [0.1, 0.42], [0.1, 0.36], [0.06, 0.3], [0.06, 0.22], [0.0, 0.14], [0.03, 0.07]];
export function california(g, x, y, w, h, col = "#e8c46a") {
  g.beginPath(); CALI.forEach(([a, b], i) => (i ? g.lineTo(x + a * w, y + b * h) : g.moveTo(x + a * w, y + b * h))); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 8);
}

// ================= (2026-12-04) hatpin-panic additions: Edwardian America 1903-1910 =================
/** a long steel HATPIN (jewelled head at x,y; shaft runs `len` px along angle `rot`); glint 0..1 runs a shine along it */
export function hatpin(g, x, y, len, rot = 0, head = "#b98cff", glint = -1, s = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.lineCap = "round";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.lineWidth = 16 * s; g.strokeStyle = INK; g.stroke();
  const gr = g.createLinearGradient(0, -6 * s, 0, 6 * s); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#b8c0cc"); gr.addColorStop(1, "#7a828e");
  g.beginPath(); g.moveTo(0, 0); g.lineTo(len - 4 * s, 0); g.lineWidth = 8 * s; g.strokeStyle = gr; g.stroke();
  g.beginPath(); g.moveTo(len - 30 * s, -4 * s); g.lineTo(len + 10 * s, 0); g.lineTo(len - 30 * s, 4 * s); g.fillStyle = "#e8ecf2"; g.fill(); g.lineWidth = 3 * s; g.strokeStyle = INK; g.stroke();
  if (glint >= 0 && glint <= 1) { const gx = glint * len; const rg = g.createRadialGradient(gx, 0, 0, gx, 0, 60 * s); rg.addColorStop(0, "rgba(255,255,255,0.95)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(gx - 60 * s, -60 * s, 120 * s, 120 * s);
    g.strokeStyle = "#fff"; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(gx - 40 * s, 0); g.lineTo(gx + 40 * s, 0); g.moveTo(gx, -40 * s); g.lineTo(gx, 40 * s); g.stroke(); }
  // jewelled head: faceted bead + collar
  g.beginPath(); g.ellipse(4 * s, 0, 10 * s, 13 * s, 0, 0, Math.PI * 2); g.fillStyle = "#d8a840"; g.fill(); ink(g, 4 * s);
  g.beginPath(); g.arc(-22 * s, 0, 26 * s, 0, Math.PI * 2); g.fillStyle = head; g.fill(); ink(g, 5 * s);
  g.beginPath(); g.moveTo(-22 * s, -26 * s); g.lineTo(-22 * s, 26 * s); g.moveTo(-48 * s, 0); g.lineTo(4 * s, 0); g.lineWidth = 2 * s; g.strokeStyle = "rgba(36,23,38,0.35)"; g.stroke();
  g.beginPath(); g.arc(-31 * s, -9 * s, 7 * s, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.8)"; g.fill();
  g.restore();
}
/** wooden measuring ruler (inch ticks), x,y = left end, w px long = `inches` inches; mark = inch to highlight in red */
export function ruler(g, x, y, w, inches = 12, mark = -1, s = 1) {
  g.save(); g.translate(x, y); g.beginPath(); g.roundRect(0, -40 * s, w, 80 * s, 8 * s); g.fillStyle = "#e8c878"; g.fill(); ink(g, 6 * s);
  for (let i = 0; i <= inches * 4; i++) { const xx = (i / (inches * 4)) * w, big = i % 4 === 0; g.beginPath(); g.moveTo(xx, -40 * s); g.lineTo(xx, -40 * s + (big ? 34 : i % 2 ? 12 : 20) * s); g.lineWidth = (big ? 4 : 2.5) * s; g.strokeStyle = INK; g.stroke();
    if (big && i > 0 && i < inches * 4) { g.font = `900 ${22 * s}px Montserrat`; g.textAlign = "center"; g.fillStyle = i / 4 === mark ? "#c8323a" : INK; g.fillText(String(i / 4), xx, 22 * s); } }
  g.restore();
}
/** cast-iron gas street lamp with a warm glow; base at x,y */
export function gaslamp(g, x, y, s = 1, T = 0, lit = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (lit) { const r = g.createRadialGradient(0, -520, 10, 0, -520, 260); r.addColorStop(0, `rgba(255,214,140,${0.55 * lit + 0.05 * Math.sin(T * 9)})`); r.addColorStop(1, "rgba(255,214,140,0)"); g.fillStyle = r; g.fillRect(-260, -780, 520, 520); }
  g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.lineTo(18, -40); g.lineTo(-18, -40); g.closePath(); g.fillStyle = "#2a3a34"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(-10, -440, 20, 400); g.fillStyle = "#2a3a34"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-40, -450); g.lineTo(40, -450); g.lineTo(54, -580); g.lineTo(-54, -580); g.closePath(); g.fillStyle = lit ? "#ffe4a0" : "#9aa8a4"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(0, -450); g.lineTo(0, -580); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-66, -580); g.lineTo(66, -580); g.lineTo(0, -630); g.closePath(); g.fillStyle = "#2a3a34"; g.fill(); ink(g, 6);
  g.beginPath(); g.arc(0, -640, 12, 0, Math.PI * 2); g.fillStyle = "#2a3a34"; g.fill(); ink(g, 5);
  g.restore();
}
/** row of New York brownstones / shopfronts along a street; ground line y. pal = facade colours */
export function brownstones(g, y, T = 0, seed = 3, dusk = 0, pal = ["#a8664a", "#8a5a4a", "#c08a6a", "#9a7a6a", "#b0705a"]) {
  for (let i = -1; i < 7; i++) {
    const x = i * 180 - 20, w = 180, h = 620 + rnd(seed + i, 1) * 260, c = pal[(i + 7) % pal.length];
    g.beginPath(); g.rect(x, y - h, w, h); g.fillStyle = c; g.fill(); ink(g, 6);
    g.beginPath(); g.rect(x - 8, y - h - 26, w + 16, 30); g.fillStyle = shadeHex(c, 0.75); g.fill(); ink(g, 5);
    for (let r = 0; r < Math.floor((h - 180) / 140); r++) for (let k = 0; k < 2; k++) { const wx = x + 34 + k * 70, wy = y - h + 60 + r * 140;
      g.beginPath(); g.rect(wx, wy, 44, 84); g.fillStyle = dusk ? (rnd(i * 9 + r * 3 + k, 2) > 0.4 ? "#ffd88a" : "#3a3048") : "#cfe4ee"; g.fill(); ink(g, 4);
      g.beginPath(); g.arc(wx + 22, wy, 22, Math.PI, 0); g.fillStyle = shadeHex(c, 0.8); g.fill(); ink(g, 4); }
    g.beginPath(); g.rect(x + 50, y - 150, 80, 150); g.fillStyle = "#3a2a24"; g.fill(); ink(g, 5);
    g.beginPath(); g.rect(x + 30, y - 40, 120, 40); g.fillStyle = "#9a8a7a"; g.fill(); ink(g, 4);
  }
}
/** a 1902 "flatiron" wedge skyscraper (generic: wedge prow, cornice, many windows), base centre x,y */
export function flatiron(g, x, y, s = 1, dusk = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -900); g.lineTo(60, -930); g.lineTo(200, -900); g.lineTo(200, 0); g.closePath(); g.fillStyle = "#e8dcc4"; g.fill(); ink(g, 7);
  g.beginPath(); g.moveTo(-60, 0); g.lineTo(-60, -900); g.lineTo(-20, -910); g.lineTo(-20, 0); g.closePath(); g.fillStyle = "#c8b89c"; g.fill(); ink(g, 5);
  g.beginPath(); g.rect(-72, -940, 284, 36); g.fillStyle = "#b8a888"; g.fill(); ink(g, 6);
  for (let r = 0; r < 18; r++) for (let k = 0; k < 5; k++) { g.beginPath(); g.rect(-6 + k * 40, -870 + r * 46, 22, 30); g.fillStyle = dusk && rnd(r * 5 + k, 7) > 0.5 ? "#ffd88a" : "#5a6a7a"; g.fill(); }
  g.restore();
}
/** horse-drawn Fifth Avenue "stage" (omnibus) in side view, rolling: body colour col, faces = passengers drawn by callback(g, windowsX[]) */
export function stage(g, x, y, s = 1, T = 0, col = "#2a5a3a", inside = null, roll = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const ph = roll ? T * 1.6 : 0;
  horse(g, 520, 10, 0.9, ph % 1, "#7a4a2a", 1);
  g.beginPath(); g.moveTo(330, -190); g.lineTo(460, -200); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.roundRect(-380, -520, 720, 380, 26); g.fillStyle = col; g.fill(); ink(g, 8);
  g.beginPath(); g.rect(-400, -540, 760, 34); g.fillStyle = "#d8a840"; g.fill(); ink(g, 6);
  g.font = "900 40px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#d8a840"; g.fillText("FIFTH AVENUE", -20, -180);
  const wx = [-300, -160, -20, 120, 260];
  for (const w of wx) { g.beginPath(); g.roundRect(w - 52, -470, 104, 200, 12); g.fillStyle = "#f6e6c0"; g.fill(); ink(g, 6); }
  if (inside) { g.save(); g.beginPath(); for (const w of wx) g.roundRect(w - 52, -470, 104, 200, 12); g.clip(); inside(g, wx); g.restore(); for (const w of wx) { g.beginPath(); g.roundRect(w - 52, -470, 104, 200, 12); ink(g, 6); } }
  for (const [wx2, r] of [[-250, 120], [230, 120]]) { g.save(); g.translate(wx2, -70); g.rotate(ph * 2); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = "#c8323a"; g.fill(); ink(g, 8);
    g.beginPath(); g.arc(0, 0, r - 22, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 4); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * (r - 22), Math.sin(a) * (r - 22)); g.lineWidth = 7; g.strokeStyle = "#d8a840"; g.stroke(); }
    g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.fillStyle = "#d8a840"; g.fill(); ink(g, 4); g.restore(); }
  g.restore();
}
/** sunflower (Kansas): head at x,y, sway with T */
export function sunflower(g, x, y, s = 1, T = 0, stem = 500) {
  g.save(); g.translate(x, y); g.rotate(0.06 * Math.sin(T * 1.6 + x)); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, stem * 0.5, 0, stem); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = "#4a8a3a"; g.stroke();
  g.beginPath(); g.ellipse(26, stem * 0.45, 46, 20, -0.5, 0, Math.PI * 2); g.fillStyle = "#4a8a3a"; g.fill(); ink(g, 4);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.save(); g.rotate(a); g.beginPath(); g.ellipse(70, 0, 40, 15, 0, 0, Math.PI * 2); g.fillStyle = i % 2 ? "#f6c42a" : "#ffd84a"; g.fill(); ink(g, 4); g.restore(); }
  g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.fillStyle = "#6a3a1a"; g.fill(); ink(g, 5);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 6 + i * 2.6; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 4, 0, Math.PI * 2); g.fillStyle = "#3a2010"; g.fill(); }
  g.restore();
}
/** cartoon kangaroo in side view (hop 0..1 phase), facing dir */
export function kangaroo(g, x, y, s = 1, hop = 0, dir = 1) {
  g.save(); g.translate(x, y - Math.sin(hop * Math.PI) * 120 * s); g.scale(s * dir, s); const c = "#c8865a";
  g.beginPath(); g.moveTo(-60, -120); g.quadraticCurveTo(-200, -60, -280, 10); g.lineWidth = 44; g.strokeStyle = INK; g.stroke(); g.lineWidth = 32; g.strokeStyle = c; g.stroke();
  g.beginPath(); g.ellipse(-20, -40, 90, 34, 0.1, 0, Math.PI * 2); g.fillStyle = c; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-10, -10); g.lineTo(90, 0); g.lineWidth = 30; g.strokeStyle = INK; g.stroke(); g.lineWidth = 20; g.strokeStyle = shadeHex(c, 0.85); g.stroke();
  g.beginPath(); g.ellipse(0, -170, 80, 120, 0.35, 0, Math.PI * 2); g.fillStyle = c; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(20, -150, 40, 70, 0.35, 0, Math.PI * 2); g.fillStyle = "#e8c09a"; g.fill();
  g.beginPath(); g.moveTo(60, -230); g.lineTo(110, -200); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = c; g.stroke();
  g.beginPath(); g.ellipse(80, -310, 70, 42, 0.25, 0, Math.PI * 2); g.fillStyle = c; g.fill(); ink(g, 6);
  for (const [ex, r] of [[40, -0.25], [70, 0.05]]) { g.beginPath(); g.ellipse(ex, -370, 16, 46, r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); ink(g, 5); }
  g.beginPath(); g.arc(100, -320, 8, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(103, -323, 3, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
  g.beginPath(); g.arc(146, -298, 9, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.restore();
}
/** normalised Australia outline (0..1 box) and painter */
export const AUSTRALIA = [[0.02, 0.42], [0.1, 0.3], [0.25, 0.22], [0.33, 0.1], [0.45, 0.12], [0.5, 0.02], [0.6, 0.08], [0.66, 0.2], [0.72, 0.18], [0.76, 0.0], [0.84, 0.16], [0.88, 0.34], [0.98, 0.5], [1.0, 0.66], [0.92, 0.82], [0.84, 0.92], [0.72, 0.95], [0.64, 0.86], [0.56, 0.74], [0.46, 0.78], [0.3, 0.74], [0.14, 0.8], [0.04, 0.74], [0.0, 0.58]];
export function australia(g, x, y, w, h, col = "#e8b86a") {
  g.beginPath(); AUSTRALIA.forEach(([a, b], i) => (i ? g.lineTo : g.moveTo).call(g, x + a * w, y + b * h)); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 8);
  g.beginPath(); g.ellipse(x + 0.86 * w, y + 1.06 * h, 0.06 * w, 0.05 * h, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6); // Tasmania
}
/** city-council chamber 1910: plum walls, green-shaded lamps, a public GALLERY balcony across the top (galleryY), councillors' desks */
export function councilRoom(g, W, H, T = 0, galleryY = 700, col = "#4a2a44") {
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(255,230,200,0.06)"; g.fillRect(i * 170 + 30, 0, 90, H); }
  g.fillStyle = shadeHex(col, 0.7); g.fillRect(0, galleryY + 40, W, 60);
  g.beginPath(); g.rect(-10, galleryY, W + 20, 50); g.fillStyle = "#d8a840"; g.fill(); ink(g, 6);
  for (let i = 0; i < 18; i++) { g.beginPath(); g.rect(i * 64 + 8, galleryY + 50, 22, 70); g.fillStyle = "#c89a3a"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-10, galleryY + 120, W + 20, 30); g.fillStyle = "#d8a840"; g.fill(); ink(g, 6);
  g.fillStyle = "#2a3a30"; g.fillRect(0, H - 420, W, 420);
}

// ---------------- (2026-12-05) Elizabethan London bakery set (bun-ban): hot cross bun, bun net, Tudor street, market stall,
// brick bake oven, coffin, churchyard, holly, candle, pub interior ----------------
/** glossy hot cross bun centred at (x, y), radius r. o: expr (null = no face | "happy" | "shock" | "wink" | "smug" | "scared" | "sleep"),
 *  glow 0..1 (magic aura), mold 0..1 (green fuzz), old 0..1 (dark, hard, cracked), rot, bounce (squash), look (-1..1) */
export function bun(g, x, y, r, T = 0, o = {}) {
  const old = o.old ?? 0, mold = o.mold ?? 0, glow = o.glow ?? 0, sq = 1 + 0.06 * (o.bounce ?? 0) * Math.sin(T * 9);
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(1 / Math.sqrt(sq), sq);
  if (glow > 0) { const gr = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.4); gr.addColorStop(0, `rgba(255,236,150,${0.75 * glow})`); gr.addColorStop(1, "rgba(255,236,150,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 2.4, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 10; i++) { const a = i * 0.63 + T * 0.8, rr = r * (1.25 + 0.2 * Math.sin(T * 3 + i)); g.save(); g.translate(Math.cos(a) * rr, Math.sin(a) * rr * 0.8); g.rotate(T * 2 + i);
      const k = (0.5 + 0.5 * Math.sin(T * 5 + i * 1.7)) * glow * r / 90; g.scale(k, k); g.beginPath(); for (let j = 0; j < 8; j++) { const q = j % 2 ? 5 : 16, aa = j * Math.PI / 4; g.lineTo(Math.cos(aa) * q, Math.sin(aa) * q); }
      g.closePath(); g.fillStyle = "#fff6b8"; g.fill(); g.restore(); } }
  const top = old ? shadeHex("#c27a38", 1 - 0.5 * old) : "#d88a3e", bot = old ? shadeHex("#8a4a1e", 1 - 0.45 * old) : "#9a5420";
  g.beginPath(); g.ellipse(0, r * 0.62, r * 0.98, r * 0.14, 0, 0, Math.PI * 2); g.fillStyle = "rgba(36,23,38,0.25)"; g.fill();
  const body = () => { g.beginPath(); g.moveTo(-r, r * 0.45); g.bezierCurveTo(-r * 1.08, -r * 0.35, -r * 0.55, -r * 0.82, 0, -r * 0.82); g.bezierCurveTo(r * 0.55, -r * 0.82, r * 1.08, -r * 0.35, r, r * 0.45);
    g.quadraticCurveTo(r * 0.9, r * 0.62, 0, r * 0.62); g.quadraticCurveTo(-r * 0.9, r * 0.62, -r, r * 0.45); g.closePath(); };
  body(); const gr = g.createLinearGradient(-r * 0.4, -r * 0.8, r * 0.3, r * 0.6); gr.addColorStop(0, shadeHex(top, 1.18)); gr.addColorStop(0.55, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fill();
  g.save(); body(); g.clip();
  for (let i = 0; i < 9; i++) { const rx = (rnd(i, 7) - 0.5) * 1.6 * r, ry = (rnd(i, 8) - 0.6) * 1.1 * r; g.beginPath(); g.ellipse(rx, ry, r * 0.07, r * 0.05, rnd(i, 9) * 3, 0, Math.PI * 2); g.fillStyle = "#3a1a14"; g.fill(); }
  if (old) { g.strokeStyle = "rgba(30,15,10,0.6)"; g.lineWidth = r * 0.03; for (let i = 0; i < 4; i++) { g.beginPath(); const sx = (rnd(i, 3) - 0.5) * r * 1.4, sy = (rnd(i, 4) - 0.5) * r * 0.8; g.moveTo(sx, sy); g.lineTo(sx + r * 0.15, sy + r * 0.1); g.lineTo(sx + r * 0.1, sy + r * 0.25); g.stroke(); } }
  // piped cross following the dome
  const cross = () => { g.beginPath(); g.moveTo(-r * 0.97, r * 0.05); g.quadraticCurveTo(0, -r * 0.42, r * 0.97, r * 0.05); g.moveTo(0, -r * 0.82); g.quadraticCurveTo(r * 0.06, -r * 0.1, 0, r * 0.62); };
  cross(); g.lineCap = "round"; g.lineWidth = r * 0.24; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.16; g.strokeStyle = old ? "#d8c8a0" : "#fbf3dc"; g.stroke();
  g.lineWidth = r * 0.05; g.strokeStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.moveTo(-r * 0.7, -r * 0.1); g.quadraticCurveTo(-r * 0.4, -r * 0.26, -r * 0.15, -r * 0.3); g.stroke();
  if (!old) { g.beginPath(); g.ellipse(-r * 0.45, -r * 0.48, r * 0.22, r * 0.09, -0.5, 0, Math.PI * 2); g.fillStyle = "rgba(255,250,230,0.55)"; g.fill(); }
  if (mold > 0) for (let i = 0; i < 16; i++) { if (rnd(i, 11) > mold) continue; const mx = (rnd(i, 12) - 0.5) * 1.7 * r, my = (rnd(i, 13) - 0.55) * 1.2 * r, mr = r * (0.08 + 0.12 * rnd(i, 14)) * Math.min(1, mold * 1.5);
    g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2, q = mr * (j % 2 ? 0.7 : 1.1); g.lineTo(mx + Math.cos(a) * q, my + Math.sin(a) * q); } g.closePath(); g.fillStyle = j3(i); g.fill(); }
  g.restore();
  body(); ink(g, Math.max(3, r * 0.06));
  if (o.expr) { const e = o.expr, lk = (o.look ?? 0) * r * 0.05, ey = r * 0.2, ex = r * 0.36, eR = r * 0.1;
    for (const sd of [-1, 1]) { const cx = sd * ex;
      if (e === "happy" || (e === "wink" && sd > 0)) { g.beginPath(); g.arc(cx, ey + eR * 0.4, eR, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = r * 0.05; g.strokeStyle = INK; g.stroke(); }
      else if (e === "sleep") { g.beginPath(); g.arc(cx, ey - eR * 0.2, eR, Math.PI * 0.15, Math.PI * 0.85); g.lineWidth = r * 0.05; g.strokeStyle = INK; g.stroke(); }
      else if (e === "smug") { g.beginPath(); g.ellipse(cx, ey, eR, eR * 1.2, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, r * 0.035); g.beginPath(); g.arc(cx + lk, ey + eR * 0.3, eR * 0.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
        g.beginPath(); g.rect(cx - eR * 1.2, ey - eR * 1.4, eR * 2.4, eR * 1.1); g.fillStyle = top; g.fill(); g.beginPath(); g.moveTo(cx - eR * 1.1, ey - eR * 0.3); g.lineTo(cx + eR * 1.1, ey - eR * 0.3); ink(g, r * 0.04); }
      else { const big = e === "shock" || e === "scared" ? 1.35 : 1; g.beginPath(); g.ellipse(cx, ey, eR * big, eR * 1.25 * big, 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, r * 0.035);
        g.beginPath(); g.arc(cx + lk, ey + eR * 0.15, eR * (e === "shock" ? 0.38 : 0.55), 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(cx + lk - eR * 0.2, ey - eR * 0.15, eR * 0.17, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); }
    }
    g.lineWidth = r * 0.045; g.strokeStyle = INK; g.fillStyle = "#7a2a2a"; const my = r * 0.42;
    if (e === "shock" || e === "scared") { g.beginPath(); g.ellipse(0, my, r * 0.09, r * 0.12, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (e === "sleep") { g.beginPath(); g.arc(0, my - r * 0.02, r * 0.06, 0, Math.PI); g.stroke(); }
    else { g.beginPath(); g.arc(0, my - r * 0.08, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (e !== "sleep") for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * r * 0.58, r * 0.36, r * 0.1, r * 0.055, 0, 0, Math.PI * 2); g.fillStyle = "rgba(230,90,90,0.35)"; g.fill(); }
  }
  g.restore();
  function j3(i) { return ["#7aa84a", "#9ac85a", "#5a8a3a", "#c8e08a"][i % 4]; }
}
/** rope net of old blackened buns hanging from a beam hook at (x, y); n buns, swings with T */
export function bunNet(g, x, y, s, n = 9, T = 0, fresh = -1) {
  g.save(); g.translate(x, y); g.rotate(0.05 * Math.sin(T * 1.6)); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineWidth = 8; g.strokeStyle = "#8a6a3a"; g.stroke();
  const rows = [[0], [-1, 1], [-2, 0, 2], [-1.5, -0.5, 0.5, 1.5]]; let k = 0;
  for (let ri = rows.length - 1; ri >= 0; ri--) for (const cx of rows[ri]) { if (k >= n) break; const isF = k === fresh; bun(g, cx * 62, 150 + ri * 70, 44, T, { old: isF ? 0 : 0.6 + 0.35 * rnd(k, 2), rot: (rnd(k, 3) - 0.5) * 0.6, expr: isF ? "happy" : null }); k++; }
  g.strokeStyle = "rgba(240,225,180,0.85)"; g.lineWidth = 3;
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(i * 40, 200, i * 30, 400); g.stroke(); }
  for (let j = 0; j < 5; j++) { const yy = 150 + j * 60, w = 40 + j * 40; g.beginPath(); g.moveTo(-w, yy); g.quadraticCurveTo(0, yy + 25, w, yy); g.stroke(); }
  g.restore();
}
/** row of Elizabethan timber-framed houses with jettied upper storeys along a cobbled street; ground line at y. o: dusk 0..1 (lit windows), night, seed, x0, x1 */
export function tudorStreet(g, y, T = 0, o = {}) {
  const x0 = o.x0 ?? -300, x1 = o.x1 ?? 1400, dusk = o.dusk ?? 0, seed = o.seed ?? 2;
  const plas = ["#f2e6c8", "#e9d6ae", "#f4ead2", "#e2cfa6"], roofs = ["#8a4a32", "#7a3e2a", "#94583a", "#6a3a2a"];
  let x = x0, i = 0;
  while (x < x1) { const w = 240 + 80 * rnd(i, seed), h1 = 230 + 40 * rnd(i, seed + 1), h2 = 220 + 50 * rnd(i, seed + 2), jet = 26, beam = "#3a2620", pl = plas[i % 4];
    const yb = y, y1 = yb - h1, y2 = y1 - h2;
    g.beginPath(); g.rect(x, y1, w, h1); g.fillStyle = pl; g.fill(); ink(g, 5);
    g.beginPath(); g.rect(x - jet, y2, w + 2 * jet, h2); g.fillStyle = shadeHex(pl, 1.02); g.fill(); ink(g, 5);
    g.beginPath(); g.moveTo(x - jet - 18, y2 + 4); g.lineTo(x + w / 2, y2 - 230 - 40 * rnd(i, seed + 3)); g.lineTo(x + w + jet + 18, y2 + 4); g.closePath(); g.fillStyle = roofs[i % 4]; g.fill(); ink(g, 6);
    g.strokeStyle = shadeHex(roofs[i % 4], 0.8); g.lineWidth = 3; for (let k = 1; k < 6; k++) { const yy = y2 - k * 36; g.beginPath(); g.moveTo(x - jet + k * 20, yy); g.lineTo(x + w + jet - k * 20, yy); g.stroke(); }
    g.strokeStyle = beam; g.lineWidth = 14; g.lineCap = "butt";
    for (const [ya, yb2, xa, wa] of [[y1, yb, x, w], [y2, y1, x - jet, w + 2 * jet]]) { g.beginPath(); g.moveTo(xa, ya + 7); g.lineTo(xa + wa, ya + 7); g.moveTo(xa, yb2 - 7); g.lineTo(xa + wa, yb2 - 7);
      for (let k = 0; k <= 3; k++) { const bx = xa + 7 + k * (wa - 14) / 3; g.moveTo(bx, ya); g.lineTo(bx, yb2); } g.stroke();
      g.lineWidth = 10; g.beginPath(); g.moveTo(xa + 7, yb2 - 7); g.lineTo(xa + (wa - 14) / 3, ya + 7); g.moveTo(xa + wa - 7, yb2 - 7); g.lineTo(xa + wa - (wa - 14) / 3, ya + 7); g.stroke(); g.lineWidth = 14; }
    const win = (wx, wy, ww, wh) => { g.beginPath(); g.rect(wx, wy, ww, wh); g.fillStyle = dusk > 0 ? `rgb(255,${200 + 30 * dusk | 0},${110})` : "#a8c8d8"; g.fill(); ink(g, 4);
      g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); g.strokeStyle = "rgba(40,30,30,0.55)"; g.lineWidth = 2; for (let d = -wh; d < ww + wh; d += 16) { g.beginPath(); g.moveTo(wx + d, wy); g.lineTo(wx + d + wh, wy + wh); g.moveTo(wx + d + wh, wy); g.lineTo(wx + d, wy + wh); g.stroke(); } g.restore(); };
    win(x + w * 0.2, y2 + h2 * 0.25, w * 0.6, h2 * 0.42);
    if (i % 2) { win(x + w * 0.12, y1 + h1 * 0.2, w * 0.3, h1 * 0.35); g.beginPath(); g.roundRect(x + w * 0.55, y1 + h1 * 0.25, w * 0.3, h1 * 0.75, [40, 40, 0, 0]); g.fillStyle = "#5a3424"; g.fill(); ink(g, 4); }
    else { g.beginPath(); g.rect(x + w * 0.1, y1 + h1 * 0.3, w * 0.8, h1 * 0.45); g.fillStyle = "#4a2e22"; g.fill(); ink(g, 4); g.beginPath(); g.rect(x + w * 0.05, y1 + h1 * 0.72, w * 0.9, 18); g.fillStyle = "#8a5a34"; g.fill(); ink(g, 3); }
    if (o.signs !== false && i % 3 === 1) { const sx = x + w + jet, sy = y1 - 30; g.beginPath(); g.moveTo(sx - 10, sy); g.lineTo(sx + 70, sy); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      g.save(); g.translate(sx + 50, sy + 10); g.rotate(0.08 * Math.sin(T * 2 + i)); g.beginPath(); g.roundRect(-36, 0, 72, 60, 8); g.fillStyle = "#c89a3a"; g.fill(); ink(g, 4); bun(g, 0, 32, 18, T); g.restore(); }
    x += w + 2 * jet + 6; i++; }
  g.fillStyle = "#8a7e72"; g.fillRect(x0 - 200, y, x1 - x0 + 400, 2000);
  g.fillStyle = "rgba(60,50,45,0.35)"; for (let k = 0; k < 140; k++) { const cx = x0 + rnd(k, 31) * (x1 - x0), cy = y + 20 + rnd(k, 32) * 520; g.beginPath(); g.ellipse(cx, cy, 26 + 10 * rnd(k, 33), 12, 0, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.moveTo(x0 - 200, y); g.lineTo(x1 + 200, y); ink(g, 6);
}
/** wooden market stall with a striped awning and a table of buns/loaves; feet at (x, y) */
export function marketStall(g, x, y, s, T = 0, o = {}) {
  const c1 = o.c1 ?? "#2f6a4a", c2 = o.c2 ?? "#f2e6c8", buns = o.buns ?? 6;
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const px of [-260, 260]) { g.beginPath(); g.rect(px - 10, -420, 20, 420); g.fillStyle = "#6a4426"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-300, -200, 600, 40); g.fillStyle = "#8a5a34"; g.fill(); ink(g, 5); g.beginPath(); g.rect(-290, -160, 580, 160); g.fillStyle = "#6a4426"; g.fill(); ink(g, 5);
  for (let i = 0; i < 8; i++) { const ax = -320 + i * 80; g.beginPath(); g.moveTo(ax, -470); g.lineTo(ax + 80, -470); g.lineTo(ax + 80, -400 + 6 * Math.sin(T * 3 + i)); g.quadraticCurveTo(ax + 40, -370, ax, -400 + 6 * Math.sin(T * 3 + i - 1)); g.closePath(); g.fillStyle = i % 2 ? c1 : c2; g.fill(); ink(g, 4); }
  for (let i = 0; i < buns; i++) bun(g, -220 + (i % 5) * 110 + (i > 4 ? 55 : 0), -225 - (i > 4 ? 50 : 0), 46, T);
  g.restore();
}
/** domed brick bread oven with a glowing arched mouth; base at (x, y). fire 0..1 */
export function bakeOven(g, x, y, s, T = 0, fire = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const glow = g.createRadialGradient(0, -150, 30, 0, -150, 600); glow.addColorStop(0, `rgba(255,150,60,${0.5 * fire})`); glow.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = glow; g.fillRect(-800, -800, 1600, 1200);
  g.beginPath(); g.rect(-320, -120, 640, 120); g.fillStyle = "#9a5a3a"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-300, -120); g.bezierCurveTo(-300, -520, 300, -520, 300, -120); g.closePath(); g.fillStyle = "#b86a44"; g.fill(); ink(g, 7);
  g.save(); g.clip(); g.strokeStyle = "rgba(90,40,30,0.55)"; g.lineWidth = 3; for (let r = 0; r < 8; r++) { const yy = -140 - r * 48; g.beginPath(); g.moveTo(-320, yy); g.lineTo(320, yy); g.stroke(); for (let c = -6; c < 7; c++) { const bx = c * 56 + (r % 2) * 28; g.beginPath(); g.moveTo(bx, yy); g.lineTo(bx, yy + 48); g.stroke(); } } g.restore();
  g.beginPath(); g.moveTo(-130, -120); g.lineTo(-130, -240); g.quadraticCurveTo(0, -330, 130, -240); g.lineTo(130, -120); g.closePath(); g.fillStyle = "#1e1214"; g.fill(); ink(g, 6);
  if (fire > 0) { g.save(); g.clip(); const ig = g.createRadialGradient(0, -150, 10, 0, -170, 160); ig.addColorStop(0, `rgba(255,220,120,${fire})`); ig.addColorStop(1, `rgba(220,80,30,${0.6 * fire})`); g.fillStyle = ig; g.fillRect(-140, -340, 280, 230);
    flame(g, -40, -125, 90 * fire, T); flame(g, 35, -125, 120 * fire, T + 1.1); g.restore(); }
  g.beginPath(); g.rect(-90, -560, 70, 120); g.fillStyle = "#9a5a3a"; g.fill(); ink(g, 5);
  for (let i = 0; i < 3; i++) { const k = (T * 0.4 + i / 3) % 1; g.beginPath(); g.arc(-55 + 20 * k, -580 - k * 220, 22 + 30 * k, 0, Math.PI * 2); g.fillStyle = `rgba(200,195,190,${0.6 * (1 - k)})`; g.fill(); }
  g.restore();
}
/** coffin in side view on bearers' level, centred at (x, y); o: pall colour, trim, bun (draw a bun on the lid) */
export function coffin(g, x, y, s, T = 0, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rot ?? 0);
  g.beginPath(); g.moveTo(-300, -40); g.lineTo(-240, -95); g.lineTo(300, -80); g.lineTo(300, 30); g.lineTo(-240, 45); g.lineTo(-300, 10); g.closePath(); g.fillStyle = o.wood ?? "#5a3424"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-310, -50); g.lineTo(-245, -110); g.lineTo(310, -95); g.lineTo(312, -30); g.quadraticCurveTo(0, 20, -312, -5); g.closePath(); g.fillStyle = o.pall ?? "#1c1a22"; g.fill(); ink(g, 5);
  g.strokeStyle = o.trim ?? "#d8b04a"; g.lineWidth = 7; g.beginPath(); g.moveTo(-305, -10); g.quadraticCurveTo(0, 12, 308, -36); g.stroke();
  for (const hx of [-150, 0, 150]) { g.beginPath(); g.ellipse(hx, 20, 16, 9, 0, 0, Math.PI * 2); g.fillStyle = "#b8a070"; g.fill(); ink(g, 3); }
  if (o.bun) bun(g, 40, -140, 46, T, { expr: o.bun === true ? "happy" : o.bun });
  g.restore();
}
/** churchyard: stone church with a bell tower (bell swings with ring), wall, tombstones, yew; ground at y */
export function churchyard(g, y, T = 0, o = {}) {
  const ring = o.ring ?? 0, tx = o.x ?? 760;
  g.save();
  g.beginPath(); g.rect(tx - 150, y - 900, 200, 900); g.fillStyle = "#a8a4a0"; g.fill(); ink(g, 6);
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(tx - 150 + k * 40, y - 900); g.lineTo(tx - 150 + k * 40, y - 940); g.lineTo(tx - 150 + k * 40 + 30, y - 940); g.lineTo(tx - 150 + k * 40 + 30, y - 900); g.fillStyle = "#a8a4a0"; g.fill(); ink(g, 4); }
  g.beginPath(); g.moveTo(tx - 95, y - 640); g.lineTo(tx - 95, y - 740); g.quadraticCurveTo(tx - 50, y - 800, tx - 5, y - 740); g.lineTo(tx - 5, y - 640); g.closePath(); g.fillStyle = "#2a2430"; g.fill(); ink(g, 4);
  g.save(); g.translate(tx - 50, y - 760); g.rotate(0.5 * ring * Math.sin(T * 6)); g.beginPath(); g.moveTo(-30, 70); g.quadraticCurveTo(-28, 10, 0, 5); g.quadraticCurveTo(28, 10, 30, 70); g.closePath(); g.fillStyle = "#d8a840"; g.fill(); ink(g, 4); g.restore();
  g.beginPath(); g.rect(tx + 50, y - 520, 420, 520); g.fillStyle = "#b4b0aa"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(tx + 30, y - 510); g.lineTo(tx + 260, y - 700); g.lineTo(tx + 490, y - 510); g.closePath(); g.fillStyle = "#6a6470"; g.fill(); ink(g, 6);
  for (const wx of [tx + 130, tx + 300]) { g.beginPath(); g.moveTo(wx, y - 220); g.lineTo(wx, y - 380); g.quadraticCurveTo(wx + 45, y - 440, wx + 90, y - 380); g.lineTo(wx + 90, y - 220); g.closePath(); g.fillStyle = o.lit ? "#ffd88a" : "#5a6a8a"; g.fill(); ink(g, 4); }
  g.save(); g.translate(150, y); g.beginPath(); g.moveTo(-40, 0); g.lineTo(-30, -160); g.lineTo(30, -160); g.lineTo(40, 0); g.fillStyle = "#4a3022"; g.fill(); ink(g, 4);
  for (const [cx, cy, r] of [[0, -330, 170], [-110, -230, 120], [110, -230, 120], [0, -470, 110]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = "#1f3a2e"; g.fill(); ink(g, 5); } g.restore();
  g.fillStyle = o.grass ?? "#5a7a4a"; g.fillRect(-400, y, 2000, 2000); g.beginPath(); g.moveTo(-400, y); g.lineTo(1600, y); ink(g, 6);
  for (const [sx, sy, sc, ro] of [[330, y + 60, 0.9, -0.08], [520, y + 120, 1.1, 0.05], [90, y + 150, 1.2, 0.1], [940, y + 90, 1.0, -0.04]]) tombstone(g, sx, sy, sc, ro, "");
  g.restore();
}
/** sprig of holly (3 leaves + berries) */
export function holly(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const a of [-0.9, 0.2, 1.3]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); for (let i = 1; i <= 5; i++) { g.lineTo(i * 18, -14 + (i % 2) * -8); } g.lineTo(100, 0); for (let i = 5; i >= 1; i--) g.lineTo(i * 18, 14 + (i % 2) * 8); g.closePath(); g.fillStyle = "#2f6a3a"; g.fill(); ink(g, 4);
    g.beginPath(); g.moveTo(4, 0); g.lineTo(90, 0); g.lineWidth = 2; g.strokeStyle = "#8ac07a"; g.stroke(); g.restore(); }
  for (const [bx, by] of [[0, -6], [14, 8], [-12, 10]]) { g.beginPath(); g.arc(bx, by, 13, 0, Math.PI * 2); g.fillStyle = "#d8202a"; g.fill(); ink(g, 3); g.beginPath(); g.arc(bx - 4, by - 4, 3.5, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); }
  g.restore();
}
/** tallow candle with a flickering flame, base at (x, y), height h */
export function candle(g, x, y, h, T = 0) {
  const gr = g.createRadialGradient(x, y - h - 30, 4, x, y - h - 30, 150); gr.addColorStop(0, "rgba(255,220,140,0.55)"); gr.addColorStop(1, "rgba(255,220,140,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y - h - 30, 150, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.rect(x - 18, y - h, 36, h); g.fillStyle = "#f4ead0"; g.fill(); ink(g, 4);
  flame(g, x, y - h - 2, 60, T);
}
/** dark old pub interior: panelled walls, a ceiling beam (hook at ceilY) and a bar counter at barY */
export function pubInterior(g, W, H, T = 0, o = {}) {
  const ceilY = o.ceilY ?? 330, barY = o.barY ?? 1350;
  g.fillStyle = "#3a2418"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.rect(i * 190 - 20, ceilY + 80, 170, 560); g.fillStyle = "#4e3020"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#24140e"; g.stroke(); }
  const lg = g.createRadialGradient(W * 0.3, ceilY + 300, 40, W * 0.3, ceilY + 300, 900); lg.addColorStop(0, "rgba(255,200,120,0.4)"); lg.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.beginPath(); g.rect(-40, ceilY - 70, W + 80, 90); g.fillStyle = "#2a1810"; g.fill(); ink(g, 6);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(120 + i * 220, ceilY + 60 + 8 * Math.sin(T * 2 + i), 26, 34, 0, 0, Math.PI * 2); g.fillStyle = i % 2 ? "#e8c050" : "#c89a3a"; g.fill(); ink(g, 3); }
  g.beginPath(); g.rect(-40, barY, W + 80, 60); g.fillStyle = "#7a4a2a"; g.fill(); ink(g, 6); g.beginPath(); g.rect(-40, barY + 60, W + 80, H); g.fillStyle = "#5a3420"; g.fill(); ink(g, 6);
  for (let i = 0; i < 7; i++) { g.beginPath(); g.rect(i * 170 + 10, barY + 100, 140, 300); g.lineWidth = 5; g.strokeStyle = "#3a2214"; g.stroke(); }
}

// ---------------- (2026-12-06) yoyo-rain set: 1930s Syria in drought, yo-yos, Damascus, rain ----------------
/** wooden yo-yo seen from the front at (x, y), radius r. o.spin (radians), o.col, o.rim, o.str [x0,y0] = string top (hand),
 *  o.expr null|"happy"|"wink"|"shock"|"scared" cartoon face, o.blur 0..1 motion streaks, o.side true = edge-on view (two discs) */
export const yoyo = (g, x, y, r, o = {}) => {
  const col = o.col ?? "#d8243a", rim = o.rim ?? "#f2c230", spin = o.spin ?? 0;
  if (o.str) { g.beginPath(); g.moveTo(o.str[0], o.str[1]); g.lineTo(x, y); g.lineWidth = Math.max(3, r * 0.07); g.strokeStyle = INK; g.stroke(); g.lineWidth = Math.max(1.5, r * 0.035); g.strokeStyle = "#f6f0e0"; g.stroke(); }
  if (o.blur) { for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, y - i * r * 0.35 * o.blur * (o.dir ?? 1), r, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.12 * o.blur})`; g.fill(); } }
  g.save(); g.translate(x, y);
  if (o.side) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.28, 0, r * 0.22, r, 0, 0, Math.PI * 2); g.fillStyle = s < 0 ? shadeHex(col, 0.8) : col; g.fill(); ink(g, Math.max(3, r * 0.08)); } g.restore(); return; }
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, Math.max(3, r * 0.08));
  g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.lineWidth = r * 0.1; g.strokeStyle = rim; g.stroke();
  g.rotate(spin); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(r * 0.3, 0); g.lineTo(r * 0.72, 0); g.lineWidth = r * 0.07; g.strokeStyle = i % 2 ? "rgba(255,255,255,0.55)" : shadeHex(col, 0.7); g.stroke(); }
  g.rotate(-spin - Math.PI * 2);
  g.beginPath(); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fillStyle = shadeHex(col, 0.75); g.fill(); ink(g, Math.max(2, r * 0.05));
  g.beginPath(); g.ellipse(-r * 0.4, -r * 0.45, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.45)"; g.fill();
  if (o.expr) { const e = o.expr, ey = -r * 0.1, ex = r * 0.38, er = r * 0.15;
    for (const s of [-1, 1]) { if (e === "wink" && s > 0) { g.beginPath(); g.arc(s * ex, ey + er * 0.3, er, Math.PI * 1.15, Math.PI * 1.85); ink(g, r * 0.06); continue; }
      g.beginPath(); g.ellipse(s * ex, ey, er, er * (e === "shock" || e === "scared" ? 1.35 : 1.1), 0, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, r * 0.04);
      g.beginPath(); g.arc(s * ex + (o.look ?? 0) * er * 0.4, ey + er * 0.15, er * 0.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
    g.beginPath(); if (e === "shock" || e === "scared") g.ellipse(0, r * 0.42, r * 0.13, r * 0.17, 0, 0, Math.PI * 2); else g.arc(0, r * 0.3, r * 0.25, 0.15 * Math.PI, 0.85 * Math.PI);
    if (e === "shock" || e === "scared") { g.fillStyle = "#5a1a20"; g.fill(); } ink(g, r * 0.06); }
  g.restore();
};
/** cracked drought earth from y down; dry 0..1 widens + multiplies the cracks; col ochre */
export const crackedEarth = (g, y, T = 0, o = {}) => {
  const dry = o.dry ?? 1, col = o.col ?? "#d8a45a", W = o.W ?? 1080;
  g.fillStyle = col; g.fillRect(-300, y, W + 600, 3000);
  const gr = g.createLinearGradient(0, y, 0, y + 900); gr.addColorStop(0, "rgba(255,230,180,0.35)"); gr.addColorStop(1, "rgba(120,60,20,0.25)"); g.fillStyle = gr; g.fillRect(-300, y, W + 600, 3000);
  g.lineJoin = "round"; g.lineCap = "round";
  const n = Math.round(6 + 16 * dry);
  for (let i = 0; i < n; i++) { const yy = y + 40 + (i / n) * 1100 * (0.3 + 0.7 * rnd(i, 9)), persp = 0.35 + (yy - y) / 1000;
    let x = -100 + rnd(i, 2) * 1300, py = yy; g.beginPath(); g.moveTo(x, py);
    for (let k = 0; k < 6; k++) { x += (60 + rnd(i * 7 + k, 3) * 120) * persp; py += (rnd(i * 5 + k, 4) - 0.5) * 50 * persp; g.lineTo(x, py); }
    g.lineWidth = (4 + 7 * dry) * persp; g.strokeStyle = shadeHex(col, 0.45); g.stroke(); }
  if (o.shimmer) { g.fillStyle = "rgba(255,240,200,0.18)"; for (let i = 0; i < 5; i++) { const yy = y - 20 + i * 14; g.fillRect(-100, yy + 4 * Math.sin(T * 6 + i), W + 200, 5); } }
};
/** Damascus skyline (1930s): ablaq-striped dome of a great mosque, minarets with balconies, flat-roofed houses; o.dusk 0..1, o.col stone */
export const damascus = (g, y, T = 0, o = {}) => {
  const stone = o.col ?? "#efe2c4", dusk = o.dusk ?? 0;
  const mina = (mx, h, s = 1) => { const w = 34 * s; g.beginPath(); g.rect(mx - w, y - h, w * 2, h); g.fillStyle = stone; g.fill(); ink(g, 5);
    for (let k = 1; k < 7; k++) { g.fillStyle = "rgba(160,110,60,0.35)"; g.fillRect(mx - w, y - h + k * h / 7, w * 2, 10 * s); }
    g.beginPath(); g.rect(mx - w - 14 * s, y - h - 16 * s, w * 2 + 28 * s, 18 * s); g.fillStyle = "#d8c8a4"; g.fill(); ink(g, 4);
    g.beginPath(); g.rect(mx - w * 0.75, y - h - 90 * s, w * 1.5, 74 * s); g.fillStyle = stone; g.fill(); ink(g, 4);
    g.beginPath(); g.moveTo(mx - w * 0.85, y - h - 90 * s); g.lineTo(mx, y - h - 170 * s); g.lineTo(mx + w * 0.85, y - h - 90 * s); g.closePath(); g.fillStyle = "#2f8a7a"; g.fill(); ink(g, 4);
    g.beginPath(); g.moveTo(mx, y - h - 170 * s); g.lineTo(mx, y - h - 205 * s); ink(g, 4); g.beginPath(); g.arc(mx, y - h - 210 * s, 9 * s, 0.4, Math.PI * 2 - 0.4); ink(g, 4); };
  mina(170, 560, 1); mina(930, 470, 0.9);
  const dx = 560, dy = y - 330; g.beginPath(); g.rect(dx - 230, dy, 460, 330); g.fillStyle = stone; g.fill(); ink(g, 6);
  for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? "rgba(60,50,40,0.55)" : "rgba(0,0,0,0)"; g.fillRect(dx - 230, dy + 30 + k * 40, 460, 20); }
  g.beginPath(); g.ellipse(dx, dy, 170, 190, 0, Math.PI, 0); g.fillStyle = "#3a9a8a"; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(dx - 50, dy - 110, 40, 60, -0.3, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.25)"; g.fill();
  g.beginPath(); g.moveTo(dx, dy - 190); g.lineTo(dx, dy - 250); ink(g, 5); g.beginPath(); g.arc(dx, dy - 258, 12, 0.4, Math.PI * 2 - 0.4); ink(g, 5);
  for (const ax of [-150, -50, 50, 150]) { g.beginPath(); g.moveTo(dx + ax - 32, dy + 330); g.lineTo(dx + ax - 32, dy + 200); g.arc(dx + ax, dy + 200, 32, Math.PI, 0); g.lineTo(dx + ax + 32, dy + 330); g.fillStyle = "#3a2a24"; g.fill(); ink(g, 4); }
  for (let i = 0; i < 10; i++) { const w = 120 + rnd(i, 5) * 70, h = 110 + rnd(i, 6) * 120, x = -80 + i * 125;
    if (x > 300 && x < 800) continue;
    g.beginPath(); g.rect(x, y - h, w, h); g.fillStyle = ["#f3e8d0", "#e6d4b0", "#ead9b8"][i % 3]; g.fill(); ink(g, 5);
    g.fillStyle = "rgba(120,80,40,0.35)"; g.fillRect(x, y - h, w, 12);
    for (let k = 0; k < 2; k++) { g.beginPath(); g.roundRect(x + 20 + k * (w - 70), y - h + 40, 30, 46, [15, 15, 0, 0]); g.fillStyle = dusk > 0.3 && rnd(i * 3 + k, 8) > 0.4 ? "#ffd27a" : "#2a5a7a"; g.fill(); ink(g, 3); } }
  if (dusk > 0) { g.fillStyle = `rgba(40,20,60,${0.35 * dusk})`; g.fillRect(-300, y - 900, 1700, 900); }
};
/** rain gauge: glass cylinder on a stake at (x, y bottom), height h, fill 0..1 water level, o.label */
export const rainGauge = (g, x, y, h, fill = 0, T = 0, o = {}) => {
  const w = h * 0.26;
  g.beginPath(); g.rect(x - w * 0.18, y, w * 0.36, h * 0.35); g.fillStyle = "#8a6a44"; g.fill(); ink(g, 6);
  if (fill > 0) { const wy = y - h * 0.92 * clamp(fill, 0, 1); g.beginPath(); g.rect(x - w / 2 + 6, wy, w - 12, y - wy - 4); g.fillStyle = "#4aa8e8"; g.fill();
    g.beginPath(); g.ellipse(x, wy, w / 2 - 6, 8 + 3 * Math.sin(T * 8), 0, 0, Math.PI * 2); g.fillStyle = "#9ad8ff"; g.fill(); }
  g.beginPath(); g.rect(x - w / 2, y - h, w, h); g.fillStyle = "rgba(220,240,255,0.25)"; g.fill(); ink(g, 7);
  g.beginPath(); g.ellipse(x, y - h, w / 2, 12, 0, 0, Math.PI * 2); g.fillStyle = "rgba(220,240,255,0.5)"; g.fill(); ink(g, 5);
  for (let k = 1; k < 5; k++) { const ty = y - k * h * 0.2; g.beginPath(); g.moveTo(x - w / 2, ty); g.lineTo(x - w / 2 + w * 0.35, ty); ink(g, 4); }
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + w * 0.22, y - h + 20, 10, h - 40);
};
/** spinning cartoon globe at (x, y) radius r; continents drift with rot */
export const globe = (g, x, y, r, rot = 0) => {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = "#3a8ad8"; g.fill(); g.clip();
  g.fillStyle = "#6ac06a";
  for (let i = 0; i < 7; i++) { const ax = ((rnd(i, 1) * 2 * Math.PI + rot) % (2 * Math.PI)) - Math.PI; if (Math.abs(ax) > Math.PI / 2) continue;
    const cx = x + Math.sin(ax) * r * 0.9, cy = y + (rnd(i, 2) - 0.5) * r * 1.3, k = Math.cos(ax);
    g.beginPath(); g.ellipse(cx, cy, r * (0.15 + 0.15 * rnd(i, 3)) * k, r * (0.2 + 0.2 * rnd(i, 4)), rnd(i, 5), 0, Math.PI * 2); g.fill(); ink(g, 4); }
  const gr = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.1); gr.addColorStop(0, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(0,0,30,0.35)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); ink(g, 8);
};
/** woven wicker basket (confiscated goods) at (x, y bottom), width w; o.fill callback(gg, x, topY, w) draws contents before the front rim */
export const basket = (g, x, y, w, o = {}) => {
  const h = w * 0.55, top = y - h;
  if (o.fill) o.fill(g, x, top, w);
  g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x - w * 0.4, y); g.lineTo(x + w * 0.4, y); g.lineTo(x + w / 2, top); g.closePath(); g.fillStyle = o.col ?? "#c8944a"; g.fill(); ink(g, 6);
  g.save(); g.clip(); g.strokeStyle = "rgba(90,50,20,0.55)"; g.lineWidth = 5; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x - w / 2, top + k * h / 6); g.lineTo(x + w / 2, top + k * h / 6); g.stroke(); }
  for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(x + k * w / 12, top); g.lineTo(x + k * w / 15, y); g.stroke(); } g.restore();
  g.beginPath(); g.roundRect(x - w / 2 - 10, top - 14, w + 20, 28, 14); g.fillStyle = shadeHex(o.col ?? "#c8944a", 0.8); g.fill(); ink(g, 5);
  if (o.label) { g.font = `900 ${Math.round(w * 0.14)}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.lineWidth = w * 0.035; g.strokeStyle = INK; g.strokeText(o.label, x, top + h * 0.5); g.fillText(o.label, x, top + h * 0.5); }
};
/** big rolling die (x, y) size s, value face 1..6, rot */
export const die = (g, x, y, s, face = 6, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * 0.18); g.fillStyle = "#fbf8f0"; g.fill(); ink(g, s * 0.05);
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[face];
  for (const [a, b] of P) { g.beginPath(); g.arc(a * s * 0.27, b * s * 0.27, s * 0.09, 0, Math.PI * 2); g.fillStyle = face === 1 ? "#d8243a" : INK; g.fill(); }
  g.restore();
};
/** dark storm cloud bank across the top: k 0..1 rolls it in from the sides */
export const stormClouds = (g, T, k = 1, y = 250, col = "#4a5470") => {
  for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, x0 = 540 + side * (700 + 200 * rnd(i, 1)), x1 = -60 + i * 150; const x = lerp(x0, x1, ss(k)) + 15 * Math.sin(T * 0.8 + i);
    cloud(g, x - 80, y + 60 * rnd(i, 2) - 30, 1.5 + 0.6 * rnd(i, 3), i % 3 ? col : shadeHex(col, 0.8)); }
};

// ---------------- (2026-12-07) teddy-panic set: 1907 teddy bears, dolls, Michigan church, White House ----------------
/** 1900s jointed teddy bear sitting; (x, y) = bottom centre, ~330·s px tall. o: col (fur), expr happy/shock/scared/wink/smug/sad/angry,
 *  arms "down"|"up"|"hug"|"wave", bow (ribbon colour), tag (paper tag text on the ear), rip 0..1 (seam bursts, stuffing), look, bounce, dir, blush */
export const teddy = (g, x, y, s = 1, o = {}) => {
  const col = o.col ?? "#c8894a", dk = shadeHex(col, 0.72), lt = o.muzzle ?? "#f0d0a0", T = o.T ?? 0, e = o.expr ?? "happy";
  g.save(); g.translate(x, y - (o.bounce ?? 0) * 30 * s); g.scale(s * (o.dir ?? 1), s);
  const fur = (lw = 7) => { g.fillStyle = col; g.fill(); ink(g, lw); };
  // legs (sitting, pads facing viewer)
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 62, -40, 50, 42, sd * 0.2, 0, Math.PI * 2); fur(); g.beginPath(); g.ellipse(sd * 70, -34, 28, 24, sd * 0.2, 0, Math.PI * 2); g.fillStyle = lt; g.fill(); ink(g, 4); }
  // body (humped, pear)
  g.beginPath(); g.moveTo(0, -205); g.bezierCurveTo(85, -205, 100, -90, 80, -40); g.bezierCurveTo(60, -5, -60, -5, -80, -40); g.bezierCurveTo(-100, -90, -85, -205, 0, -205); fur();
  g.beginPath(); g.ellipse(0, -90, 42, 52, 0, 0, Math.PI * 2); g.fillStyle = shadeHex(col, 1.12); g.fill();
  if (o.rip > 0) { const k = clamp(o.rip, 0, 1); g.beginPath(); g.moveTo(-30, -120); for (let i = 0; i < 6; i++) g.lineTo(-30 + i * 12, -120 + (i % 2 ? 10 : -10)); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45, d = 30 + 70 * k * (0.6 + 0.4 * rnd(i, 7)); g.beginPath(); g.arc(Math.cos(a) * d, -120 + Math.sin(a) * d * 0.8, 16 + 8 * k, 0, Math.PI * 2); g.fillStyle = "#fbf6e8"; g.fill(); ink(g, 3); } }
  // arms
  const arm = (sd) => { const mode = o.arms ?? "down"; let ang;
    if (mode === "up") ang = 2.5 + 0.12 * Math.sin(T * 8 + sd); else if (mode === "hug") ang = -0.75; else if (mode === "wave" && sd > 0) ang = 2.3 + 0.35 * Math.sin(T * 9); else ang = 0.35;
    g.save(); g.translate(sd * 70, -165); g.rotate(-sd * ang);
    g.beginPath(); g.ellipse(0, 55, 30, 62, 0, 0, Math.PI * 2); fur(); g.beginPath(); g.ellipse(0, 95, 18, 16, 0, 0, Math.PI * 2); g.fillStyle = lt; g.fill(); ink(g, 3.5); g.restore(); };
  arm(-1); arm(1);
  if (o.bow) { g.save(); g.translate(0, -200); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sd * 46, -22); g.lineTo(sd * 46, 22); g.closePath(); g.fillStyle = o.bow; g.fill(); ink(g, 4); }
    g.beginPath(); g.moveTo(-6, 6); g.lineTo(-22, 50); g.lineTo(-8, 44); g.moveTo(6, 6); g.lineTo(22, 50); g.lineTo(10, 44); g.lineWidth = 9; g.strokeStyle = o.bow; g.stroke(); g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fillStyle = shadeHex(o.bow, 0.8); g.fill(); ink(g, 4); g.restore(); }
  // head
  g.save(); g.translate(0, -275); g.rotate(0.06 * Math.sin(T * 1.7 + (o.seed ?? 0)));
  for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 70, -62, 34, 0, Math.PI * 2); fur(); g.beginPath(); g.arc(sd * 70, -60, 18, 0, Math.PI * 2); g.fillStyle = dk; g.fill(); }
  g.beginPath(); g.ellipse(0, 0, 95, 86, 0, 0, Math.PI * 2); fur();
  g.beginPath(); g.ellipse(0, 34, 46, 36, 0, 0, Math.PI * 2); g.fillStyle = lt; g.fill(); ink(g, 4.5);
  // nose (stitched) + mouth
  g.beginPath(); g.moveTo(-18, 18); g.lineTo(18, 18); g.lineTo(0, 36); g.closePath(); g.fillStyle = "#3a2216"; g.fill(); ink(g, 3);
  g.beginPath(); g.moveTo(0, 36); g.lineTo(0, 46); g.lineWidth = 4; g.strokeStyle = "#3a2216"; g.stroke();
  g.beginPath(); if (e === "shock" || e === "scared") { g.ellipse(0, 56, 11, 13, 0, 0, Math.PI * 2); g.fillStyle = "#5a1a20"; g.fill(); }
  else if (e === "sad" || e === "angry") g.arc(0, 66, 14, 1.15 * Math.PI, 1.85 * Math.PI); else { g.moveTo(-20, 44); g.quadraticCurveTo(-10, 56, 0, 46); g.quadraticCurveTo(10, 56, 20, 44); }
  g.lineWidth = 4; g.strokeStyle = "#3a2216"; g.stroke();
  // eyes
  const lk = (o.look ?? 0) * 4;
  for (const sd of [-1, 1]) { const ex = sd * 36, ey = -16;
    if ((e === "wink" && sd > 0) || e === "sleep") { g.beginPath(); g.arc(ex, ey + 4, 11, 1.1 * Math.PI, 1.9 * Math.PI); ink(g, 5); continue; }
    if (e === "shock" || e === "scared") { g.beginPath(); g.arc(ex, ey, 17, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); ink(g, 4); g.beginPath(); g.arc(ex + lk, ey + 2, 7, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
    else { g.beginPath(); g.arc(ex + lk, ey, 11, 0, Math.PI * 2); g.fillStyle = "#14100e"; g.fill(); g.beginPath(); g.arc(ex + lk - 4, ey - 4, 3.5, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); }
    if (e === "smug") { g.fillStyle = col; g.fillRect(ex - 16, ey - 18, 32, 14); g.beginPath(); g.moveTo(ex - 15, ey - 4); g.lineTo(ex + 15, ey - 4); ink(g, 4); }
    if (e === "angry") { g.beginPath(); g.moveTo(ex - sd * 18, ey - 26); g.lineTo(ex + sd * 14, ey - 14); ink(g, 6); }
    if (e === "scared" || e === "sad") { g.beginPath(); g.moveTo(ex - sd * 16, ey - 20); g.lineTo(ex + sd * 14, ey - 28); ink(g, 5); } }
  if (o.blush !== false) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 60, 26, 14, 8, 0, 0, Math.PI * 2); g.fillStyle = "rgba(240,110,110,0.35)"; g.fill(); }
  if (o.tag) { g.save(); g.translate(78, -40); g.rotate(0.25 + 0.08 * Math.sin(T * 3)); g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 40); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.translate(30, 40); g.font = "900 30px Montserrat"; const tw = g.measureText(o.tag).width + 36; g.beginPath(); g.rect(0, 0, tw, 64); g.fillStyle = "#fbf3d8"; g.fill(); ink(g, 4);
    g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; if ((o.dir ?? 1) < 0) g.scale(-1, 1); g.fillText(o.tag, (o.dir ?? 1) < 0 ? -tw / 2 : tw / 2, 33); g.restore(); }
  g.restore(); g.restore();
};
/** Edwardian porcelain doll standing; (x, y) = feet, ~300·s tall. o: col (dress), hair, bonnet, expr "smile"|"shock", T */
export const doll = (g, x, y, s = 1, o = {}) => {
  const col = o.col ?? "#8fd3e8", hair = o.hair ?? "#e8b860", T = o.T ?? 0;
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(0.04 * Math.sin(T * 2 + (o.seed ?? 0)));
  for (const sd of [-1, 1]) { g.beginPath(); g.roundRect(sd * 22 - 9, -50, 18, 46, 6); g.fillStyle = "#fbf3ea"; g.fill(); ink(g, 4); g.beginPath(); g.ellipse(sd * 22, -4, 16, 9, 0, 0, Math.PI * 2); g.fillStyle = "#2a1a1a"; g.fill(); ink(g, 3); }
  g.beginPath(); g.moveTo(-34, -170); g.lineTo(34, -170); g.lineTo(78, -46); g.quadraticCurveTo(0, -30, -78, -46); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 6);
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-66 + i * 22, -46, 12, 0, Math.PI); g.fillStyle = "#fffaf2"; g.fill(); ink(g, 3); }
  g.beginPath(); g.moveTo(-30, -168); g.lineTo(30, -168); g.lineTo(0, -140); g.closePath(); g.fillStyle = "#fffaf2"; g.fill(); ink(g, 3);
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 46, -130, 14, 40, sd * -0.3, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 4); g.beginPath(); g.arc(sd * 56, -94, 11, 0, Math.PI * 2); g.fillStyle = "#fbf3ea"; g.fill(); ink(g, 3); }
  // head with ringlets + bonnet
  for (let i = 0; i < 6; i++) { const sd = i < 3 ? -1 : 1, k = i % 3; g.beginPath(); g.ellipse(sd * (44 + k * 4), -205 + k * 24, 12, 16, 0, 0, Math.PI * 2); g.fillStyle = hair; g.fill(); ink(g, 3); }
  g.beginPath(); g.arc(0, -225, 46, 0, Math.PI * 2); g.fillStyle = "#fbefe4"; g.fill(); ink(g, 5);
  g.beginPath(); g.arc(0, -238, 48, Math.PI * 1.05, Math.PI * 1.95); g.fillStyle = hair; g.fill(); ink(g, 4);
  if (o.bonnet !== false) { g.beginPath(); g.arc(0, -232, 62, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(52, -238); g.quadraticCurveTo(0, -262, -52, -238); g.closePath(); g.fillStyle = o.bonnet ?? "#fffaf2"; g.fill(); ink(g, 4); }
  const sh = o.expr === "shock";
  for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 17, -222, sh ? 9 : 7, 0, Math.PI * 2); g.fillStyle = "#3a5aa8"; g.fill(); ink(g, 2.5); g.beginPath(); g.arc(sd * 17 - 2, -224, 2.5, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
    g.beginPath(); g.ellipse(sd * 28, -206, 9, 5, 0, 0, Math.PI * 2); g.fillStyle = "rgba(240,110,120,0.5)"; g.fill(); }
  g.beginPath(); if (sh) g.ellipse(0, -198, 6, 8, 0, 0, Math.PI * 2); else g.arc(0, -204, 8, 0.2 * Math.PI, 0.8 * Math.PI); g.fillStyle = "#c8323a"; sh ? g.fill() : 0; ink(g, 3);
  g.restore();
};
/** wooden rocking cradle; (x, y) = floor centre. o: rock (angle), baby (true = baby bundle), cobweb, T */
export const cradle = (g, x, y, s = 1, o = {}) => {
  const T = o.T ?? 0; g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rock ?? 0.06 * Math.sin(T * 2.4));
  g.beginPath(); g.arc(0, -400, 420, 0.38 * Math.PI, 0.62 * Math.PI); g.lineWidth = 22; g.strokeStyle = "#7a4a2a"; g.stroke(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(-170, -150); g.lineTo(170, -150); g.lineTo(150, -20); g.lineTo(-150, -20); g.closePath(); g.fillStyle = "#b8784a"; g.fill(); ink(g, 7);
  for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-120 + i * 40, -140); g.lineTo(-114 + i * 38, -30); g.lineWidth = 4; g.strokeStyle = "rgba(60,30,10,0.45)"; g.stroke(); }
  g.beginPath(); g.moveTo(-170, -150); g.lineTo(-180, -250); g.quadraticCurveTo(-150, -290, -110, -250); g.lineTo(-110, -150); g.closePath(); g.fillStyle = "#a86a3e"; g.fill(); ink(g, 6);
  if (o.baby) babyBundle(g, 10, -170, 1.1, T, "#f6eee0");
  if (o.cobweb) { g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(110, -150); g.lineTo(110 + Math.cos(i * 0.4 + 3.1) * 120, -150 + Math.sin(i * 0.4 + 3.1) * 120); g.stroke(); }
    for (let r = 40; r <= 120; r += 40) { g.beginPath(); g.arc(110, -150, r, 3.1, 4.8); g.stroke(); } }
  g.restore();
};
/** white clapboard small-town church with steeple + swinging bell; (cx, gy) = door bottom centre. o: ring (bell swing), sign text */
export const woodChurch = (g, cx, gy, s = 1, T = 0, o = {}) => {
  g.save(); g.translate(cx, gy); g.scale(s, s);
  g.beginPath(); g.rect(-260, -420, 520, 420); g.fillStyle = "#f6f4ec"; g.fill(); ink(g, 7);
  g.strokeStyle = "rgba(80,90,110,0.25)"; g.lineWidth = 3; for (let y = -400; y < 0; y += 28) { g.beginPath(); g.moveTo(-258, y); g.lineTo(258, y); g.stroke(); }
  g.beginPath(); g.moveTo(-300, -410); g.lineTo(0, -620); g.lineTo(300, -410); g.closePath(); g.fillStyle = "#5a6a8a"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-80, -800, 160, 260); g.fillStyle = "#f6f4ec"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-95, -800); g.lineTo(0, -1060); g.lineTo(95, -800); g.closePath(); g.fillStyle = "#5a6a8a"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(0, -1060); g.lineTo(0, -1140); g.moveTo(-26, -1110); g.lineTo(26, -1110); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.roundRect(-50, -770, 100, 120, [50, 50, 0, 0]); g.fillStyle = "#2a2a3a"; g.fill(); ink(g, 5);
  g.save(); g.translate(0, -755); g.rotate((o.ring ?? 0) * 0.5 * Math.sin(T * 6)); g.beginPath(); g.moveTo(-26, 70); g.quadraticCurveTo(-26, 10, 0, 8); g.quadraticCurveTo(26, 10, 26, 70); g.closePath(); g.fillStyle = "#d8a838"; g.fill(); ink(g, 4); g.restore();
  for (const sx of [-170, 170]) { g.beginPath(); g.roundRect(sx - 45, -330, 90, 170, [45, 45, 0, 0]); g.fillStyle = "#8fc8e8"; g.fill(); ink(g, 5); g.beginPath(); g.moveTo(sx, -330); g.lineTo(sx, -160); g.moveTo(sx - 45, -240); g.lineTo(sx + 45, -240); g.lineWidth = 4; g.stroke(); }
  g.beginPath(); g.roundRect(-70, -230, 140, 230, [70, 70, 0, 0]); g.fillStyle = "#8a3a2a"; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(0, -230); g.lineTo(0, 0); g.lineWidth = 4; g.stroke();
  g.beginPath(); g.rect(-110, -6, 220, 26); g.fillStyle = "#c8c0b0"; g.fill(); ink(g, 4);
  if (o.sign) { g.beginPath(); g.rect(-200, -470, 400, 60); g.fillStyle = "#fffaf0"; g.fill(); ink(g, 4); g.fillStyle = INK; g.font = "900 34px 'Noto Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign, 0, -438); }
  g.restore();
};
/** church interior backdrop: pale plaster walls, tall arched windows with light shafts, pew backs rows from py down */
export const churchInside = (g, W, H, T = 0, o = {}) => {
  g.fillStyle = o.wall ?? "#efe8da"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#d8cdb8"; g.fillRect(0, 0, W, 90);
  for (const wx of [150, 540, 930]) { g.beginPath(); g.roundRect(wx - 90, 170, 180, 520, [90, 90, 0, 0]); g.fillStyle = "#a8d8f0"; g.fill(); ink(g, 7);
    g.beginPath(); g.moveTo(wx, 170); g.lineTo(wx, 690); g.moveTo(wx - 90, 420); g.lineTo(wx + 90, 420); g.lineWidth = 5; g.stroke();
    g.save(); g.globalAlpha = 0.16 + 0.04 * Math.sin(T * 1.3 + wx); g.beginPath(); g.moveTo(wx - 90, 690); g.lineTo(wx + 90, 690); g.lineTo(wx + 260, H); g.lineTo(wx - 40, H); g.closePath(); g.fillStyle = "#fff6d0"; g.fill(); g.restore(); }
  g.fillStyle = "#a87a52"; g.fillRect(0, o.floor ?? 1250, W, H);
  const py = o.py ?? 1300; for (let r = 0; r < (o.rows ?? 4); r++) { const y = py + r * 170; g.beginPath(); g.roundRect(-40, y, W + 80, 60, 10); g.fillStyle = r % 2 ? "#6a3e22" : "#734426"; g.fill(); ink(g, 6); g.fillStyle = "#5a321c"; g.fillRect(-40, y + 60, W + 80, 26); }
};
/** wooden pulpit front (draw AFTER the preacher so he rises from behind it); (x, y) = top centre of the rail */
export const pulpit = (g, x, y, s = 1, o = {}) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.lineTo(170, 420); g.lineTo(-170, 420); g.closePath(); g.fillStyle = "#7a4a2a"; g.fill(); ink(g, 8);
  g.beginPath(); g.roundRect(-230, -30, 460, 44, 10); g.fillStyle = "#5a321c"; g.fill(); ink(g, 7);
  g.beginPath(); g.roundRect(-110, 70, 220, 250, 14); g.fillStyle = "#8a5634"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(0, 110); g.lineTo(0, 280); g.moveTo(-50, 160); g.lineTo(50, 160); g.lineWidth = 14; g.strokeStyle = o.cross ?? "#e8c050"; g.stroke();
  if (o.cloth) { g.beginPath(); g.moveTo(-60, 14); g.lineTo(60, 14); g.lineTo(50, 130); g.lineTo(0, 150); g.lineTo(-50, 130); g.closePath(); g.fillStyle = o.cloth; g.fill(); ink(g, 4); }
  g.restore();
};
/** stylised 1900s White House (north portico); (cx, gy) = ground centre; o.flag waves */
export const whiteHouse = (g, cx, gy, s = 1, T = 0, o = {}) => {
  g.save(); g.translate(cx, gy); g.scale(s, s);
  g.beginPath(); g.rect(-480, -360, 960, 360); g.fillStyle = "#f8f6f0"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-500, -390, 1000, 34); g.fillStyle = "#e8e4da"; g.fill(); ink(g, 5);
  for (let i = 0; i < 20; i++) { g.beginPath(); g.rect(-490 + i * 50, -418, 26, 28); g.fillStyle = "#f2efe6"; g.fill(); ink(g, 3); }
  for (const r of [0, 1]) for (let i = 0; i < 8; i++) { const wx = -440 + i * 120; if (Math.abs(wx) < 170) continue; g.beginPath(); g.rect(wx, -320 + r * 160, 56, 100); g.fillStyle = o.lit ? "#ffe08a" : "#9ab8d0"; g.fill(); ink(g, 4); g.beginPath(); g.moveTo(wx - 8, -324 + r * 160); g.lineTo(wx + 28, -350 + r * 160); g.lineTo(wx + 64, -324 + r * 160); ink(g, 4); }
  g.beginPath(); g.moveTo(-200, -440); g.lineTo(0, -560); g.lineTo(200, -440); g.closePath(); g.fillStyle = "#f8f6f0"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-210, -444, 420, 30); g.fillStyle = "#e8e4da"; g.fill(); ink(g, 5);
  for (let i = 0; i < 4; i++) { const px = -165 + i * 110; g.beginPath(); g.rect(px - 16, -414, 32, 414); g.fillStyle = "#ffffff"; g.fill(); ink(g, 4); g.beginPath(); g.moveTo(px - 8, -400); g.lineTo(px - 8, -10); g.moveTo(px + 6, -400); g.lineTo(px + 6, -10); g.lineWidth = 2; g.strokeStyle = "rgba(90,100,120,0.35)"; g.stroke(); }
  g.beginPath(); g.roundRect(-45, -190, 90, 190, [45, 45, 0, 0]); g.fillStyle = "#3a4a5a"; g.fill(); ink(g, 5);
  g.beginPath(); g.moveTo(0, -560); g.lineTo(0, -760); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(0, -756); for (let i = 0; i < 7; i++) { g.beginPath(); for (let x = 0; x <= 180; x += 10) g.lineTo(x, i * 16 + 6 * Math.sin(T * 4 - x * 0.04)); for (let x = 180; x >= 0; x -= 10) g.lineTo(x, i * 16 + 16 + 6 * Math.sin(T * 4 - x * 0.04)); g.fillStyle = i % 2 ? "#fff" : "#c8323a"; g.fill(); }
  g.beginPath(); g.rect(0, -4, 80, 62); g.fillStyle = "#2a3a7a"; g.fill(); g.restore();
  g.restore();
};
/** mugshot height-chart backdrop with inch/feet lines in (x, y, w, h) */
export const heightChart = (g, x, y, w, h, o = {}) => {
  g.fillStyle = o.col ?? "#e8ecef"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(40,40,60,0.55)"; g.fillStyle = "rgba(40,40,60,0.7)"; g.font = "900 44px Montserrat"; g.textAlign = "left"; g.textBaseline = "middle";
  let n = o.top ?? 7; for (let yy = y + 60; yy < y + h; yy += 40) { const big = Math.round((yy - y - 60) / 40) % 4 === 0; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (big ? w : 90), yy); g.stroke(); if (big) { g.fillText(`${n}'`, x + 20, yy - 26); n--; } }
};
/** SNES-style generic gamepad; (x, y) centre */
export const gamepad = (g, x, y, s = 1, T = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(0.05 * Math.sin(T * 3));
  g.beginPath(); g.roundRect(-200, -80, 400, 160, 80); g.fillStyle = "#c8c8d0"; g.fill(); ink(g, 7);
  g.fillStyle = "#2a2a32"; g.fillRect(-150, -16, 92, 32); g.fillRect(-120, -46, 32, 92);
  [["#d8323a", 120, -30], ["#3a8ad8", 160, 6], ["#3fae5a", 80, 6], ["#f2c230", 120, 40]].forEach(([c, bx, by], i) => { g.beginPath(); g.arc(bx, by, 20 - (Math.floor(T * 4) % 4 === i ? 4 : 0), 0, Math.PI * 2); g.fillStyle = c; g.fill(); ink(g, 4); });
  g.restore();
};
/** generic 1950s comic book (no real title); (x, y) centre */
export const comicBook = (g, x, y, s = 1, T = 0, title = "WHAM!") => {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.08 + 0.04 * Math.sin(T * 2));
  g.beginPath(); g.rect(-150, -210, 300, 420); g.fillStyle = "#f2c230"; g.fill(); ink(g, 7);
  g.beginPath(); g.rect(-130, -130, 260, 310); g.fillStyle = "#5ab8f0"; g.fill(); ink(g, 5);
  g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 50 : 110; g.lineTo(Math.cos(a) * r, 30 + Math.sin(a) * r); } g.closePath(); g.fillStyle = "#d8323a"; g.fill(); ink(g, 5);
  g.fillStyle = "#fff"; g.font = "900 46px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POW", 0, 32);
  g.fillStyle = "#d8323a"; g.font = "900 58px Montserrat"; g.fillText(title, 0, -168); g.restore();
};
/** small-town 1900s toy shop front: striped awning, big window (fill callback gets clip box), TOYS sign */
export const toyShop = (g, cx, gy, T = 0, o = {}) => {
  g.save(); g.translate(cx, gy);
  g.beginPath(); g.rect(-520, -1100, 1040, 1100); g.fillStyle = o.wall ?? "#3a7a6a"; g.fill(); ink(g, 8);
  g.beginPath(); g.rect(-440, -1060, 880, 150); g.fillStyle = "#1e2a3a"; g.fill(); ink(g, 6);
  g.fillStyle = "#f2c230"; g.font = "900 110px 'Noto Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign ?? "TOYS", 0, -982);
  for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(-500 + i * 92, -880); g.lineTo(-500 + (i + 1) * 92, -880); g.lineTo(-500 + (i + 1) * 92, -800 + 6 * Math.sin(T * 3 + i)); g.lineTo(-500 + i * 92, -800 + 6 * Math.sin(T * 3 + i)); g.closePath(); g.fillStyle = i % 2 ? "#fff6ea" : "#d8433a"; g.fill(); ink(g, 4); }
  g.beginPath(); g.rect(-440, -760, 880, 620); g.fillStyle = "#cfe8f0"; g.fill(); ink(g, 8);
  if (o.fill) { g.save(); g.beginPath(); g.rect(-440, -760, 880, 620); g.clip(); o.fill(g, -440, -760, 880, 620); g.restore(); g.beginPath(); g.rect(-440, -760, 880, 620); ink(g, 8); }
  g.save(); g.globalAlpha = 0.25; g.beginPath(); g.moveTo(-300, -760); g.lineTo(-200, -760); g.lineTo(-420, -140); g.lineTo(-440, -200); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.restore();
  g.beginPath(); g.rect(-480, -140, 960, 60); g.fillStyle = "#2a4a40"; g.fill(); ink(g, 6);
  g.restore();
};

// ---------------- added 2026-12-08 (holy-smoke): baroque Seville / Rome, snuff & tobacco props ----------------
/** gothic cathedral interior (Seville): stone piers, pointed arches, rose window, gold altarpiece with candles; o.dim 0..1, o.floor */
export const cathedral = (g, W, H, T = 0, o = {}) => {
  const fl = o.floor ?? 1350;
  const gr = g.createLinearGradient(0, 0, 0, fl); gr.addColorStop(0, "#2a2238"); gr.addColorStop(1, "#5a4a52"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // rose window
  g.save(); g.translate(W / 2, 330); const rr = 150; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.fillStyle = "#3a6ab8"; g.fill(); ink(g, 8);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + T * 0.05; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, rr, a, a + Math.PI / 12); g.closePath(); g.fillStyle = ["#d8323a", "#f2c230", "#3fa8d8", "#7a3ab8"][i % 4]; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fillStyle = "#f2c230"; g.fill(); ink(g, 5); g.restore();
  // gold altarpiece (retablo)
  g.save(); g.translate(W / 2, fl); const aw = 520, ah = 720;
  const glow = g.createRadialGradient(0, -ah * 0.45, 40, 0, -ah * 0.45, 620); glow.addColorStop(0, `rgba(255,214,120,${0.45 + 0.05 * Math.sin(T * 3)})`); glow.addColorStop(1, "rgba(255,214,120,0)"); g.fillStyle = glow; g.fillRect(-700, -ah - 300, 1400, ah + 300);
  g.beginPath(); g.moveTo(-aw / 2, 0); g.lineTo(-aw / 2, -ah * 0.75); g.lineTo(0, -ah); g.lineTo(aw / 2, -ah * 0.75); g.lineTo(aw / 2, 0); g.closePath(); g.fillStyle = "#d8a42a"; g.fill(); ink(g, 8);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = -aw / 2 + 40 + c * ((aw - 80) / 3), y = -ah * 0.72 + r * 160; g.beginPath(); g.roundRect(x + 8, y, (aw - 80) / 3 - 16, 130, [60, 60, 4, 4]); g.fillStyle = ["#8a2a2a", "#2a4a7a", "#3a2a5a"][(r + c) % 3]; g.fill(); g.lineWidth = 5; g.strokeStyle = "#7a5410"; g.stroke(); }
  g.beginPath(); g.rect(-aw / 2 - 30, -60, aw + 60, 60); g.fillStyle = "#f4ead0"; g.fill(); ink(g, 6);
  for (const cx of [-200, -100, 100, 200]) { g.fillStyle = "#fbf3dc"; g.fillRect(cx - 9, -130, 18, 70); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(cx - 9, -130, 18, 70); const f = 1 + 0.12 * Math.sin(T * 9 + cx); g.beginPath(); g.ellipse(cx, -146, 8 * f, 16 * f, 0, 0, Math.PI * 2); g.fillStyle = "#ffcf4a"; g.fill(); }
  g.restore();
  // stone piers + pointed arches (foreground frame)
  for (const sd of [-1, 1]) { const x = W / 2 + sd * 430; g.beginPath(); g.rect(x - 70, 120, 140, fl - 120); g.fillStyle = "#8a7a74"; g.fill(); ink(g, 7); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 70 + 35 * (k + 0.5), 140); g.lineTo(x - 70 + 35 * (k + 0.5), fl); g.lineWidth = 3; g.strokeStyle = "rgba(36,23,38,0.35)"; g.stroke(); } }
  g.beginPath(); g.moveTo(W / 2 - 360, 140); g.quadraticCurveTo(W / 2 - 340, -120, W / 2, -180); g.quadraticCurveTo(W / 2 + 340, -120, W / 2 + 360, 140); g.lineWidth = 26; g.strokeStyle = "#8a7a74"; g.stroke(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.fillStyle = o.floorCol ?? "#6a5a50"; g.fillRect(0, fl, W, H - fl); for (let i = -4; i < 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 140 - 700, H); g.lineTo(W / 2 + (i - 5) * 30, fl); g.lineWidth = 3; g.strokeStyle = "rgba(36,23,38,0.3)"; g.stroke(); }
  if (o.dim) { g.fillStyle = `rgba(16,10,24,${o.dim})`; g.fillRect(0, 0, W, H); }
};
/** wooden pew row seen from behind/side: (y) top of the back rest */
export const pew = (g, x0, x1, y, col = "#5a321c") => { g.beginPath(); g.roundRect(x0, y, x1 - x0, 54, 10); g.fillStyle = col; g.fill(); ink(g, 6); g.fillStyle = shadeHex(col, 0.8); g.fillRect(x0, y + 54, x1 - x0, 24); };
/** the Giralda: Seville's bell tower (brick shaft with sebka lattice, belfry arches, lantern + weathervane); (x, gy) ground centre */
export const giralda = (g, x, gy, s = 1, T = 0, o = {}) => {
  g.save(); g.translate(x, gy); g.scale(s, s); const w = 220, h = 900;
  g.beginPath(); g.rect(-w / 2, -h, w, h); g.fillStyle = "#e0a070"; g.fill(); ink(g, 8);
  for (let r = 0; r < 4; r++) for (const sx of [-1, 1]) { const yy = -h + 120 + r * 190; g.beginPath(); g.moveTo(sx * 60 - 30, yy + 120); g.lineTo(sx * 60 - 30, yy + 30); g.quadraticCurveTo(sx * 60, yy, sx * 60 + 30, yy + 30); g.lineTo(sx * 60 + 30, yy + 120); g.lineWidth = 5; g.strokeStyle = "#a8603a"; g.stroke();
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(sx * 60 - 30 + k * 30, yy + 50); g.lineTo(sx * 60 - 15 + k * 30, yy + 90); g.lineTo(sx * 60 + k * 30, yy + 50); g.lineWidth = 3; g.stroke(); } }
  // belfry
  g.beginPath(); g.rect(-w / 2 + 14, -h - 200, w - 28, 200); g.fillStyle = "#f2e6c8"; g.fill(); ink(g, 7);
  for (const bx of [-50, 0, 50]) { g.beginPath(); g.roundRect(bx - 18, -h - 170, 36, 130, [18, 18, 0, 0]); g.fillStyle = "#3a2a2a"; g.fill(); ink(g, 4); const sw = o.ring ? 0.4 * Math.sin(T * 7 + bx) : 0; g.save(); g.translate(bx, -h - 150); g.rotate(sw); g.beginPath(); g.moveTo(-14, 40); g.quadraticCurveTo(-12, 0, 0, 0); g.quadraticCurveTo(12, 0, 14, 40); g.closePath(); g.fillStyle = "#d8a42a"; g.fill(); ink(g, 3); g.restore(); }
  g.beginPath(); g.rect(-w / 2 + 30, -h - 320, w - 60, 120); g.fillStyle = "#f2e6c8"; g.fill(); ink(g, 6);
  g.beginPath(); g.ellipse(0, -h - 330, 60, 50, 0, Math.PI, 0); g.fillStyle = "#e8c050"; g.fill(); ink(g, 6);
  g.save(); g.translate(0, -h - 390); g.rotate(0.15 * Math.sin(T * 1.5)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -60); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(0, -78, 16, 0, Math.PI * 2); g.fillStyle = "#e8c050"; g.fill(); ink(g, 4); g.beginPath(); g.moveTo(10, -70); g.lineTo(46, -96); g.lineTo(40, -60); g.closePath(); g.fill(); ink(g, 4); g.restore();
  g.restore();
};
/** snuff box (oval, gilt or silver): o.open 0..1 lid angle, o.col, o.powder shows brown snuff inside */
export const snuffBox = (g, x, y, s = 1, o = {}) => {
  g.save(); g.translate(x, y); g.scale(s, s); const col = o.col ?? "#e8b830", dk = shadeHex(col, 0.7);
  g.beginPath(); g.ellipse(0, 30, 120, 44, 0, 0, Math.PI); g.lineTo(-120, 0); g.ellipse(0, 0, 120, 44, 0, Math.PI, 0, true); g.closePath(); g.fillStyle = dk; g.fill(); ink(g, 6);
  g.fillRect(-120, 0, 240, 30); g.beginPath(); g.moveTo(-120, 0); g.lineTo(-120, 30); g.moveTo(120, 0); g.lineTo(120, 30); ink(g, 6);
  g.beginPath(); g.ellipse(0, 0, 120, 44, 0, 0, Math.PI * 2); g.fillStyle = "#5a3418"; g.fill(); ink(g, 6);
  for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(rnd(i, 1) * 200 - 100, rnd(i, 2) * 50 - 25, 4 + rnd(i, 3) * 5, 0, Math.PI * 2); g.fillStyle = i % 2 ? "#7a4a22" : "#4a2a12"; g.fill(); }
  const op = o.open ?? 0; g.save(); g.translate(0, -36); g.scale(1, Math.cos(op * 1.9)); g.translate(0, op > 0.5 ? -50 * Math.sin(op * 1.9) : 0);
  g.beginPath(); g.ellipse(0, 36 - 44 * (op > 0 ? 1 : 0) * 0, 124, 46, 0, 0, Math.PI * 2); g.restore();
  if (op < 0.98) { g.save(); g.translate(0, 0); g.transform(1, 0, 0, Math.max(0.05, 1 - op), 0, -op * 90); g.beginPath(); g.ellipse(0, 0, 124, 46, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g, 6 / Math.max(0.3, 1 - op));
    g.beginPath(); g.ellipse(0, 0, 80, 28, 0, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = dk; g.stroke(); g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); g.restore(); }
  g.restore();
};
/** brown snuff powder puff: k 0..1 expansion */
export const snuffCloud = (g, x, y, s = 1, T = 0, k = 1, col = "#8a5a2a") => {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s, s);
  for (let i = 0; i < 22; i++) { const a = rnd(i, 4) * Math.PI * 2, d = (40 + rnd(i, 5) * 160) * k, r = (14 + rnd(i, 6) * 30) * (0.5 + 0.5 * k);
    g.beginPath(); g.arc(Math.cos(a) * d + 6 * Math.sin(T * 3 + i), Math.sin(a) * d * 0.7 - 20 * k, r, 0, Math.PI * 2); g.globalAlpha = clamp(1.3 - k * 0.6, 0, 1) * 0.85; g.fillStyle = i % 3 ? col : shadeHex(col, 0.75); g.fill(); }
  g.restore();
};
/** sneeze burst from a nose (x, y) toward dir: spray lines + droplets + optional "ACHOO!" */
export const sneeze = (g, x, y, s = 1, k = 1, dir = 1, txt = "ACHOO!") => {
  if (k <= 0) return; g.save(); g.translate(x, y); g.scale(s * dir, s); g.lineCap = "round";
  for (let i = 0; i < 9; i++) { const a = -0.6 + i * 0.15, l0 = 30 + 40 * k, l1 = 90 + 260 * k; g.beginPath(); g.moveTo(Math.cos(a) * l0, Math.sin(a) * l0); g.lineTo(Math.cos(a) * l1, Math.sin(a) * l1); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = -0.7 + rnd(i, 7) * 1.4, d = (80 + rnd(i, 8) * 260) * k; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 6 + rnd(i, 9) * 8, 0, Math.PI * 2); g.fillStyle = "#bfe6ff"; g.fill(); ink(g, 3); }
  if (txt) { g.scale(dir, 1); g.translate(dir * (180 + 120 * k), -170); g.rotate(-0.12 * dir); const z = 0.6 + 0.4 * clamp(k * 2, 0, 1); g.scale(z, z); g.font = "900 120px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.fillStyle = "#ffe14a"; g.fillText(txt, 0, 0); }
  g.restore();
};
/** dried tobacco leaf */
export const tobaccoLeaf = (g, x, y, s = 1, rot = 0, col = "#b8823a") => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, -150); g.bezierCurveTo(90, -110, 80, 60, 0, 150); g.bezierCurveTo(-80, 60, -90, -110, 0, -150); g.fillStyle = col; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(0, -140); g.lineTo(0, 170); g.lineWidth = 5; g.strokeStyle = shadeHex(col, 0.7); g.stroke(); for (let i = 0; i < 5; i++) { const yy = -100 + i * 50; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, yy); g.quadraticCurveTo(sd * 30, yy - 10, sd * 55, yy - 40); g.lineWidth = 3; g.stroke(); } }
  g.restore();
};
/** crossed papal keys (gold + silver) emblem */
export const papalKeys = (g, x, y, s = 1) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [rot, col] of [[0.7, "#dcdcea"], [-0.7, "#e8b830"]]) { g.save(); g.rotate(rot); g.beginPath(); g.rect(-9, -110, 18, 200); g.fillStyle = col; g.fill(); ink(g, 5);
    g.beginPath(); g.arc(0, 112, 30, 0, Math.PI * 2); g.fill(); ink(g, 5); g.beginPath(); g.arc(0, 112, 12, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    g.beginPath(); g.rect(-9, -110, 44, 18); g.rect(-9, -80, 34, 16); g.fillStyle = col; g.fill(); ink(g, 4); g.restore(); }
  g.restore();
};
/** St Peter's basilica facade + dome; (cx, gy) ground centre */
export const stPeters = (g, cx, gy, s = 1, T = 0) => {
  g.save(); g.translate(cx, gy); g.scale(s, s);
  g.beginPath(); g.rect(-40, -930, 80, 70); g.fillStyle = "#e8e0d0"; g.fill(); ink(g, 5);
  g.beginPath(); g.ellipse(0, -620, 270, 300, 0, Math.PI, 0); g.fillStyle = "#9ab8c8"; g.fill(); ink(g, 8); for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 70, -620); g.quadraticCurveTo(i * 40, -860, 0, -915); g.lineWidth = 4; g.stroke(); }
  g.beginPath(); g.rect(-290, -640, 580, 90); g.fillStyle = "#e8dcc4"; g.fill(); ink(g, 6); for (let i = -4; i <= 4; i++) { g.beginPath(); g.roundRect(i * 60 - 14, -628, 28, 60, [14, 14, 0, 0]); g.fillStyle = "#4a4050"; g.fill(); }
  g.beginPath(); g.moveTo(0, -960); g.lineTo(0, -1010); g.moveTo(-18, -990); g.lineTo(18, -990); g.lineWidth = 8; g.strokeStyle = "#e8b830"; g.stroke();
  g.beginPath(); g.rect(-480, -520, 960, 520); g.fillStyle = "#efe6d0"; g.fill(); ink(g, 8);
  g.beginPath(); g.moveTo(-200, -520); g.lineTo(0, -640); g.lineTo(200, -520); g.closePath(); g.fillStyle = "#e8dcc4"; g.fill(); ink(g, 6);
  for (let i = 0; i < 8; i++) { const x = -420 + i * 120; g.beginPath(); g.rect(x - 18, -470, 36, 470); g.fillStyle = "#fbf3e0"; g.fill(); ink(g, 4); }
  for (let i = 0; i < 5; i++) { const x = -240 + i * 120; g.beginPath(); g.roundRect(x - 34, -170, 68, 170, [34, 34, 0, 0]); g.fillStyle = "#3a3040"; g.fill(); ink(g, 4); }
  for (let i = 0; i < 13; i++) { g.beginPath(); g.arc(-450 + i * 75, -535, 10, 0, Math.PI * 2); g.fillStyle = "#d8d0c0"; g.fill(); ink(g, 3); }
  g.restore();
};
/** 18th-c. papal tobacco factory: ochre Roman building, arched windows, chimney smoke, sign, papal keys */
export const papalFactory = (g, cx, gy, s = 1, T = 0, o = {}) => {
  g.save(); g.translate(cx, gy); g.scale(s, s);
  g.beginPath(); g.rect(260, -820, 90, 400); g.fillStyle = "#a8603a"; g.fill(); ink(g, 6);
  for (let i = 0; i < 6; i++) { const f = (T * 0.35 + i / 6) % 1; g.beginPath(); g.arc(305 + 60 * f + 20 * Math.sin(T * 2 + i), -840 - f * 420, 30 + 50 * f, 0, Math.PI * 2); g.fillStyle = `rgba(200,190,180,${0.8 * (1 - f)})`; g.fill(); }
  g.beginPath(); g.rect(-440, -560, 880, 560); g.fillStyle = "#e8b468"; g.fill(); ink(g, 8);
  g.beginPath(); g.rect(-470, -600, 940, 46); g.fillStyle = "#f4dca8"; g.fill(); ink(g, 6);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { if (r === 1 && (i === 2 || i === 3)) continue; const x = -360 + i * 144, y = -500 + r * 250; g.beginPath(); g.roundRect(x - 40, y, 80, 150, [40, 40, 0, 0]); g.fillStyle = o.lit ? "#ffd880" : "#4a3a44"; g.fill(); ink(g, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 150); g.moveTo(x - 40, y + 70); g.lineTo(x + 40, y + 70); g.lineWidth = 3; g.stroke(); }
  g.beginPath(); g.roundRect(-110, -230, 220, 230, [110, 110, 0, 0]); g.fillStyle = "#6a3e22"; g.fill(); ink(g, 6);
  papalKeys(g, 0, -660, 0.45);
  g.beginPath(); g.roundRect(-300, -300, 600, 70, 8); g.fillStyle = "#fbf3dc"; g.fill(); ink(g, 5); g.fillStyle = INK; g.font = "900 48px 'Noto Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.sign ?? "PAPAL TOBACCO", 0, -263);
  g.restore();
};
/** generic cigarette pack (no brand): o.open shows cigarettes, o.label */
export const cigPack = (g, x, y, s = 1, o = {}) => {
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(s, s);
  if (o.open) for (let i = 0; i < 4; i++) { g.beginPath(); g.rect(-75 + i * 40, -170 - (i % 2) * 20, 30, 80); g.fillStyle = "#fbf6ea"; g.fill(); ink(g, 4); g.fillStyle = "#d89a4a"; g.fillRect(-75 + i * 40, -170 - (i % 2) * 20, 30, 22); }
  g.beginPath(); g.roundRect(-100, -120, 200, 260, 10); g.fillStyle = "#fbf6ea"; g.fill(); ink(g, 6);
  g.beginPath(); g.rect(-100, -120, 200, 70); g.fillStyle = o.col ?? "#c8202e"; g.fill(); ink(g, 5);
  g.fillStyle = INK; g.font = "900 30px Montserrat"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.label ?? "CIGARETTES", 0, 40);
  g.restore();
};
/** huge church doors closing: k 0 = open (off-screen) .. 1 = shut, with iron studs + ring handles */
export const churchDoors = (g, W, H, k) => {
  if (k <= 0) return; const kk = clamp(k, 0, 1);
  for (const sd of [-1, 1]) { const w = (W / 2) * kk, x = sd < 0 ? 0 : W - w; g.fillStyle = "#5a321c"; g.fillRect(x, 0, w, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#6a3e22" : "#5a321c"; g.fillRect(x + (w / 6) * i, 0, w / 6, H); }
    for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(x + w * (0.2 + c * 0.3), 120 + r * 210, 12, 0, Math.PI * 2); g.fillStyle = "#2a2a30"; g.fill(); }
    g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(x, -10, w, H + 20);
    const hx = sd < 0 ? x + w - 90 : x + 90; g.beginPath(); g.arc(hx, H / 2, 50, 0, Math.PI * 2); g.lineWidth = 16; g.strokeStyle = "#2a2a30"; g.stroke(); }
};
