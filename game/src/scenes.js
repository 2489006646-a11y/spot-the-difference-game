// scenes.js — (classic script: loads before game.js, works from file:// too)
// three original hand-drawn canvas scenes and their hidden differences.
// Every scene is drawn twice: variant 0 (left picture) and variant 1 (right picture).
// A difference is one small, deliberate change between the two variants; `diffs`
// records where it sits so the game can test clicks and draw the found markers.

const W = 600;
const H = 450;

// ---- tiny drawing helpers -------------------------------------------------
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x0, y0, x1, y1, color, width = 3) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}
function cloud(ctx, x, y, s, fill) {
  ellipse(ctx, x, y, 42 * s, 17 * s, fill);
  ellipse(ctx, x - 30 * s, y + 5 * s, 28 * s, 13 * s, fill);
  ellipse(ctx, x + 32 * s, y + 5 * s, 30 * s, 14 * s, fill);
  ellipse(ctx, x + 2 * s, y - 12 * s, 26 * s, 15 * s, fill);
}
function bird(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  ctx.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  ctx.strokeStyle = color; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round'; ctx.stroke();
}
function star(ctx, x, y, r, fill, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function lantern(ctx, x, y, s, body, glow) {
  if (glow) { const g = ctx.createRadialGradient(x, y, 2, x, y, 34 * s);
    g.addColorStop(0, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 36 * s, y - 36 * s, 72 * s, 72 * s); }
  line(ctx, x, y - 26 * s, x, y - 13 * s, '#5b3a29', 2);
  ellipse(ctx, x, y, 15 * s, 17 * s, body);
  ctx.strokeStyle = 'rgba(90,40,20,0.45)'; ctx.lineWidth = 1.4;
  for (const dx of [-9, -4.5, 0, 4.5, 9]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(2, (15 - Math.abs(dx)) * s), 17 * s, 0, 0, Math.PI * 2); ctx.stroke();
  }
  rr(ctx, x - 7 * s, y - 19 * s, 14 * s, 5 * s, 2, '#8a5a2b');
  rr(ctx, x - 7 * s, y + 14 * s, 14 * s, 5 * s, 2, '#8a5a2b');
  line(ctx, x, y + 19 * s, x, y + 30 * s, '#c0392b', 2.4);
  circle(ctx, x, y + 32 * s, 3 * s, '#e8b13c');
}
function flower(ctx, x, y, petal, s = 1) {
  line(ctx, x, y, x, y - 16 * s, '#3e7d44', 2.4);
  ellipse(ctx, x - 6 * s, y - 7 * s, 6 * s, 3 * s, '#4c9953', -0.6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circle(ctx, x + Math.cos(a) * 6 * s, y - 20 * s + Math.sin(a) * 6 * s, 5 * s, petal);
  }
  circle(ctx, x, y - 20 * s, 4 * s, '#ffd94d');
}
function grassTuft(ctx, x, y, color = '#4c9953') {
  for (const dx of [-6, -2, 2, 6]) line(ctx, x + dx, y, x + dx * 1.7, y - 13 - Math.abs(dx), color, 2.2);
}
function cat(ctx, x, y, s, fur, sleeping) {
  ellipse(ctx, x, y, 26 * s, 15 * s, fur);                       // body
  circle(ctx, x + 24 * s, y - 10 * s, 13 * s, fur);              // head
  poly(ctx, [[x + 15 * s, y - 19 * s], [x + 18 * s, y - 31 * s], [x + 24 * s, y - 21 * s]], fur);
  poly(ctx, [[x + 27 * s, y - 21 * s], [x + 34 * s, y - 30 * s], [x + 36 * s, y - 18 * s]], fur);
  ctx.beginPath(); ctx.arc(x - 24 * s, y - 4 * s, 14 * s, Math.PI * 0.9, Math.PI * 1.9);
  ctx.strokeStyle = fur; ctx.lineWidth = 6 * s; ctx.lineCap = 'round'; ctx.stroke(); // tail
  if (sleeping) {
    line(ctx, x + 18 * s, y - 11 * s, x + 24 * s, y - 11 * s, '#5b3a29', 2);
    line(ctx, x + 28 * s, y - 11 * s, x + 34 * s, y - 11 * s, '#5b3a29', 2);
    ctx.fillStyle = '#7a6a9a'; ctx.font = `bold ${15 * s}px Georgia, serif`;
    ctx.fillText('z', x + 40 * s, y - 26 * s); ctx.fillText('Z', x + 50 * s, y - 40 * s);
  } else {
    circle(ctx, x + 20 * s, y - 12 * s, 2.2 * s, '#33302e');
    circle(ctx, x + 30 * s, y - 12 * s, 2.2 * s, '#33302e');
    poly(ctx, [[x + 23 * s, y - 6 * s], [x + 27 * s, y - 6 * s], [x + 25 * s, y - 3 * s]], '#e88ca0');
  }
  for (const dx of [-12, 2]) line(ctx, x + dx * s, y - 12 * s, x + dx * s, y + 8 * s, 'rgba(120,70,30,0.5)', 4 * s);
}

// ---- Scene 1: The Tea Garden at Dawn --------------------------------------
function drawTeaGarden(ctx, v, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#8fd0e8'], [0.45, '#cdeeda'], [0.72, '#fdeec9'], [1, '#f7d9a8']]);
  ctx.fillRect(0, 0, W, H);
  // sun — DIFFERENCE: right picture's sun wears a golden ring and is smaller
  const sunR = v === 0 ? 34 : 24;
  const sg = ctx.createRadialGradient(505, 68, 4, 505, 68, 80);
  sg.addColorStop(0, 'rgba(255,214,110,0.85)'); sg.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = sg; ctx.fillRect(415, 0, 185, 160);
  circle(ctx, 505, 68, sunR, '#ffd94d');
  circle(ctx, 505, 68, sunR - 7, '#ffe98a');
  if (v === 1) { ctx.beginPath(); ctx.arc(505, 68, 38, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 5; ctx.stroke(); }
  cloud(ctx, 105, 58, 1, 'rgba(255,255,255,0.92)');
  cloud(ctx, 320, 42, 0.75, 'rgba(255,255,255,0.85)');
  cloud(ctx, 440, 118, 0.6, 'rgba(255,255,255,0.7)');
  // birds — DIFFERENCE: the middle bird is missing on the right
  bird(ctx, 168, 92, 1, '#4a6b7a'); bird(ctx, 262, 74, 0.8, '#4a6b7a');
  if (v === 0) bird(ctx, 214, 58, 1.15, '#39586a');
  // far mountains + bamboo hill
  poly(ctx, [[0, 235], [90, 150], [175, 235]], '#7fb08e');
  poly(ctx, [[110, 235], [215, 138], [320, 235]], '#679a7c');
  poly(ctx, [[400, 235], [505, 155], [600, 235]], '#7fb08e');
  poly(ctx, [[196, 160], [215, 138], [234, 160], [222, 152], [215, 162], [207, 152]], '#ffffff');
  ctx.fillStyle = grad(ctx, 0, 225, 0, H, [[0, '#8fce7e'], [1, '#57a35e']]);
  ctx.fillRect(0, 232, W, H - 232);
  // bamboo grove, far left
  for (let i = 0; i < 6; i++) {
    const x = 16 + i * 15, top = 118 + (i % 3) * 22;
    line(ctx, x, 330, x + 4, top, '#3e7d44', 6);
    for (let y = top + 26; y < 320; y += 34) line(ctx, x + 1, y, x + 5, y, '#2f6136', 3);
    for (let j = 0; j < 5; j++) ellipse(ctx, x + 12, top + 8 + j * 16, 15, 4.5, '#57a35e', 0.55);
  }
  // tea house
  rr(ctx, 150, 238, 235, 104, 6, '#fdf3dd');
  poly(ctx, [[128, 244], [267, 178], [408, 244], [384, 244], [267, 196], [152, 244]], '#b5542f');
  poly(ctx, [[128, 244], [267, 178], [408, 244], [396, 252], [267, 190], [140, 252]], '#9c4525');
  for (let i = 0; i < 9; i++) line(ctx, 168 + i * 25, 228 - Math.abs(i - 4) * -2, 178 + i * 25, 244, 'rgba(80,35,15,0.35)', 3);
  circle(ctx, 267, 180, 7, '#e8b13c');
  // window — DIFFERENCE: warm lit on the left, dark on the right
  rr(ctx, 178, 262, 62, 58, 5, v === 0 ? '#ffd94d' : '#4a5a6a');
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.strokeRect(178, 262, 62, 58);
  line(ctx, 209, 262, 209, 320, '#8a5a2b', 4); line(ctx, 178, 291, 240, 291, '#8a5a2b', 4);
  if (v === 0) { ellipse(ctx, 196, 300, 10, 13, '#b5542f'); circle(ctx, 196, 284, 6, '#f2c094'); }
  // door + sign — DIFFERENCE: the sign's character changes 茶 → 茗
  rr(ctx, 292, 268, 52, 74, 5, '#7a4a2b');
  circle(ctx, 334, 306, 4, '#e8b13c');
  rr(ctx, 352, 252, 30, 62, 4, '#5b3a29');
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 24px "Songti SC", "SimSun", serif';
  ctx.textAlign = 'center'; ctx.fillText(v === 0 ? '茶' : '茗', 367, 292);
  // lanterns under the eaves — DIFFERENCE: middle lantern red → teal
  lantern(ctx, 182, 262, 0.85, '#e4572e', true);
  lantern(ctx, 267, 252, 0.95, v === 0 ? '#e4572e' : '#1f9e9a', true);
  lantern(ctx, 352, 262, 0.85, '#e4572e', true);
  // cherry tree, right
  ctx.beginPath(); ctx.moveTo(478, 345); ctx.quadraticCurveTo(466, 285, 452, 240);
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.stroke();
  line(ctx, 460, 262, 512, 222, '#6b4630', 9); line(ctx, 466, 282, 424, 248, '#6b4630', 8);
  const blossom = [[452, 205, 46], [505, 190, 42], [548, 228, 36], [420, 238, 34], [488, 238, 40], [540, 182, 28]];
  for (const [x, y, r] of blossom) circle(ctx, x, y, r, '#f7b8c9');
  for (const [x, y, r] of blossom) circle(ctx, x - 8, y - 8, r * 0.62, '#fcd3df');
  // DIFFERENCE: one blossom cluster turns white on the right
  circle(ctx, 505, 190, 30, v === 0 ? '#f9c6d4' : '#ffffff');
  for (let i = 0; i < 14; i++) {
    const px = 420 + ((i * 53) % 150), py = 268 + ((i * 37 + Math.floor(t / 90)) % 70);
    ellipse(ctx, px, py, 5, 3, 'rgba(247,184,201,0.9)', i);
  }
  // stone path + pond with koi
  for (let i = 0; i < 4; i++) ellipse(ctx, 318 + i * 6, 356 + i * 22, 30 - i * 3, 10, '#cfc4ae');
  ellipse(ctx, 150, 398, 138, 44, '#5fb8c9');
  ellipse(ctx, 150, 392, 128, 38, '#7fd0dd');
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(80 + i * 46, 384 + (i % 2) * 22, 20 + Math.sin(t / 500 + i) * 3, 6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  }
  const koi = (x, y, c, flip) => { ellipse(ctx, x, y, 15, 6.5, c, flip ? 0.4 : -0.3);
    poly(ctx, [[x - 14, y], [x - 24, y - 7], [x - 24, y + 7]], c); circle(ctx, x + 9, y - 2, 2, '#333'); };
  koi(96, 402, '#f07f3c'); koi(196, 416, '#ffffff');
  // DIFFERENCE: the third (red) koi is missing on the right
  if (v === 0) koi(148, 388, '#d93b3b', true);
  ellipse(ctx, 238, 380, 17, 7, '#4c9953'); flower(ctx, 238, 386, '#f7b8c9', 0.8);
  // arched bridge over the pond's right end
  ctx.beginPath(); ctx.arc(292, 402, 44, Math.PI, 0);
  ctx.strokeStyle = '#b5542f'; ctx.lineWidth = 11; ctx.stroke();
  for (let i = 0; i <= 4; i++) { const a = Math.PI + (i / 4) * Math.PI;
    line(ctx, 292 + Math.cos(a) * 44, 402 + Math.sin(a) * 44, 292 + Math.cos(a) * 44, 402 + Math.sin(a) * 44 - 16, '#8a3d20', 4); }
  // tea table foreground right, with steam
  rr(ctx, 452, 382, 104, 12, 4, '#7a4a2b');
  line(ctx, 466, 394, 460, 428, '#5b3a29', 7); line(ctx, 542, 394, 548, 428, '#5b3a29', 7);
  ellipse(ctx, 492, 368, 24, 17, '#1f9e9a');                       // teapot
  circle(ctx, 492, 350, 6, '#177a77');
  poly(ctx, [[514, 362], [534, 352], [516, 374]], '#1f9e9a');
  ctx.beginPath(); ctx.arc(468, 366, 11, Math.PI * 0.6, Math.PI * 1.6);
  ctx.strokeStyle = '#177a77'; ctx.lineWidth = 5; ctx.stroke();
  rr(ctx, 524, 370, 20, 13, 3, '#fdf3dd'); ellipse(ctx, 534, 370, 10, 3.5, '#c97b3c');
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    const sx = 492 + i * 10 - 5, sway = Math.sin(t / 420 + i * 2) * 4;
    ctx.moveTo(sx, 344); ctx.quadraticCurveTo(sx + sway, 330, sx - sway, 316);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  }
  // cat on the porch — DIFFERENCE: awake on the left, fast asleep on the right
  ellipse(ctx, 408, 352, 44, 9, 'rgba(0,0,0,0.14)');
  cat(ctx, 404, 338, 1, '#f09a4c', v === 1);
  // fence + flowers + grass
  for (let x = 8; x < 140; x += 22) { rr(ctx, x, 322, 9, 34, 3, '#a97a4c'); poly(ctx, [[x, 322], [x + 4.5, 312], [x + 9, 322]], '#a97a4c'); }
  line(ctx, 4, 334, 146, 334, '#8a5f38', 5);
  flower(ctx, 52, 442, '#e4572e', 1.15); flower(ctx, 86, 446, '#f7b8c9'); flower(ctx, 356, 444, '#b388e8');
  flower(ctx, 392, 446, '#e4572e', 0.9); flower(ctx, 576, 442, '#ffd94d', 1.1); flower(ctx, 24, 420, '#ffffff', 0.9);
  grassTuft(ctx, 130, 448); grassTuft(ctx, 430, 448); grassTuft(ctx, 560, 420);
  // butterfly
  const bx = 118 + Math.sin(t / 700) * 16, by = 282 + Math.cos(t / 520) * 9;
  ellipse(ctx, bx - 7, by, 8, 5, '#b388e8', -0.6); ellipse(ctx, bx + 7, by, 8, 5, '#d3aef5', 0.6);
  line(ctx, bx, by - 5, bx, by + 6, '#5b3a7a', 3);
}

// ---- Scene 2: The Harbour at Dusk -----------------------------------------
function drawHarbour(ctx, v, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#2e2a5e'], [0.42, '#7a4a7e'], [0.68, '#e07a4c'], [0.8, '#f2a65a'], [1, '#f7c873']]);
  ctx.fillRect(0, 0, W, 318);
  for (let i = 0; i < 46; i++) {
    const x = (i * 137) % W, y = (i * 61) % 170;
    circle(ctx, x, y, 1.6, `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(t / 600 + i))})`);
  }
  // moon — DIFFERENCE: full moon on the left, crescent on the right
  const mg = ctx.createRadialGradient(84, 66, 4, 84, 66, 62);
  mg.addColorStop(0, 'rgba(255,240,200,0.7)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = mg; ctx.fillRect(14, 0, 140, 136);
  circle(ctx, 84, 66, 27, '#fdf0c0');
  if (v === 1) circle(ctx, 98, 58, 23, '#38336a');
  else { circle(ctx, 74, 58, 5, '#ecd9a0'); circle(ctx, 92, 76, 4, '#ecd9a0'); }
  cloud(ctx, 250, 64, 0.9, 'rgba(90,60,110,0.75)');
  cloud(ctx, 430, 96, 0.7, 'rgba(110,70,110,0.7)');
  // gulls — DIFFERENCE: one gull missing on the right
  bird(ctx, 176, 118, 1, '#2e2a4e'); bird(ctx, 318, 96, 0.85, '#2e2a4e');
  if (v === 0) bird(ctx, 244, 140, 1.1, '#241f42');
  // distant headland + harbour houses
  poly(ctx, [[0, 318], [0, 252], [120, 226], [235, 262], [300, 318]], '#4a3a63');
  const house = (x, y, w, h, wall, roof, litWindow) => {
    rr(ctx, x, y, w, h, 3, wall);
    poly(ctx, [[x - 5, y + 2], [x + w / 2, y - h * 0.42], [x + w + 5, y + 2]], roof);
    rr(ctx, x + w * 0.18, y + h * 0.3, w * 0.24, h * 0.3, 2, litWindow ? '#ffd94d' : '#3a3555');
    rr(ctx, x + w * 0.58, y + h * 0.3, w * 0.24, h * 0.3, 2, '#ffd94d');
  };
  house(26, 238, 56, 52, '#e8d8c8', '#8a4a5e', true);
  // DIFFERENCE: this cottage window is lit on the left, dark on the right
  house(96, 224, 62, 58, '#f2e3c9', '#6b4a7e', v === 0);
  house(170, 242, 50, 46, '#dcc8e0', '#8a4a5e', true);
  // sea
  ctx.fillStyle = grad(ctx, 0, 312, 0, H, [[0, '#e88a5a'], [0.25, '#7a5a8e'], [1, '#2e3a6e']]);
  ctx.fillRect(0, 312, W, H - 312);
  for (let i = 0; i < 26; i++) {
    const y = 326 + i * 5, x = ((i * 173 + Math.floor(t / 60) * (i % 3 + 1)) % 640) - 20;
    line(ctx, x, y, x + 22 + (i % 4) * 8, y, i % 3 === 0 ? 'rgba(255,205,140,0.8)' : 'rgba(200,205,255,0.4)', 2.6);
  }
  ellipse(ctx, 300, 322, 120, 7, 'rgba(255,190,110,0.5)');
  // lighthouse on the rocks — DIFFERENCE: beam on (left) / beam off (right)
  poly(ctx, [[452, 330], [500, 296], [556, 306], [584, 330]], '#3d3358');
  poly(ctx, [[492, 306], [502, 196], [532, 196], [542, 306]], '#fdf3dd');
  poly(ctx, [[497, 268], [500, 238], [534, 238], [537, 268]], '#d93b3b');
  poly(ctx, [[503, 214], [504, 196], [530, 196], [531, 214]], '#d93b3b');
  rr(ctx, 498, 178, 38, 20, 3, '#33302e');
  circle(ctx, 517, 188, 8, v === 0 ? '#ffe98a' : '#8a8fa8');
  poly(ctx, [[494, 178], [517, 158], [540, 178]], '#33302e');
  if (v === 0) {
    const beam = ctx.createLinearGradient(517, 188, 210, 150);
    beam.addColorStop(0, 'rgba(255,233,138,0.75)'); beam.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = beam;
    poly(ctx, [[512, 180], [205, 118], [215, 196], [512, 198]], beam);
  }
  rr(ctx, 508, 278, 17, 28, 7, '#5b3a29');
  // big sailboat — DIFFERENCE: sail stripe red (left) / teal (right)
  const bob = Math.sin(t / 650) * 3;
  line(ctx, 308, 348 + bob, 308, 208 + bob, '#5b3a29', 5);
  poly(ctx, [[314, 214 + bob], [314, 330 + bob], [376, 330 + bob]], '#fdf6e3');
  poly(ctx, [[314, 258 + bob], [314, 292 + bob], [352, 292 + bob]], v === 0 ? '#d93b3b' : '#1f9e9a');
  poly(ctx, [[302, 224 + bob], [302, 330 + bob], [252, 330 + bob]], '#f2d8a8');
  poly(ctx, [[308, 208 + bob], [336, 216 + bob], [308, 226 + bob]], '#e8b13c');
  poly(ctx, [[248, 338 + bob], [384, 338 + bob], [362, 366 + bob], [272, 366 + bob]], '#8a4a2b');
  rr(ctx, 248, 334 + bob, 136, 8, 3, '#6b3620');
  circle(ctx, 296, 352 + bob, 6, '#ffd94d'); circle(ctx, 324, 352 + bob, 6, '#ffd94d'); circle(ctx, 352, 352 + bob, 6, '#ffd94d');
  // small fishing boat — DIFFERENCE: its flag is missing on the right
  const bob2 = Math.cos(t / 700) * 2.6;
  line(ctx, 128, 344 + bob2, 128, 282 + bob2, '#5b3a29', 4);
  poly(ctx, [[133, 288 + bob2], [133, 336 + bob2], [168, 336 + bob2]], '#e8eef7');
  if (v === 0) poly(ctx, [[128, 282 + bob2], [152, 289 + bob2], [128, 297 + bob2]], '#e4572e');
  poly(ctx, [[76, 346 + bob2], [182, 346 + bob2], [166, 368 + bob2], [94, 368 + bob2]], '#1f7a8c');
  rr(ctx, 76, 342 + bob2, 106, 8, 3, '#155e6b');
  circle(ctx, 112, 332 + bob2, 8, '#f2c094'); rr(ctx, 103, 338 + bob2, 18, 12, 4, '#e8b13c');
  line(ctx, 120, 344 + bob2, 152, 330 + bob2, '#5b3a29', 3);
  // buoy — DIFFERENCE: red-and-white (left) / yellow-and-white (right)
  const by = 396 + Math.sin(t / 480) * 3;
  poly(ctx, [[424, by + 18], [438, by - 16], [452, by + 18]], v === 0 ? '#d93b3b' : '#f2c531');
  rr(ctx, 428, by + 2, 20, 8, 2, '#ffffff');
  circle(ctx, 438, by - 20, 5, '#ffe98a');
  ellipse(ctx, 438, by + 22, 26, 6, 'rgba(255,255,255,0.35)');
  // jumping fish — DIFFERENCE: only on the left
  if (v === 0) {
    const fy = 392 + Math.sin(t / 380) * 4;
    ellipse(ctx, 356, fy, 17, 8, '#9fd8e8', -0.5);
    poly(ctx, [[342, fy + 6], [330, fy - 2], [332, fy + 14]], '#6fb8cc');
    circle(ctx, 366, fy - 6, 2.4, '#223');
    for (const dx of [-12, 0, 12]) circle(ctx, 356 + dx, fy + 16, 3, 'rgba(255,255,255,0.8)');
  }
  // dock with crates and barrels — DIFFERENCE: a third barrel on the left
  rr(ctx, 0, 404, 240, 14, 3, '#6b4630');
  for (let x = 18; x < 235; x += 42) rr(ctx, x, 416, 11, 34, 3, '#54382a');
  for (let x = 0; x < 240; x += 30) line(ctx, x, 404, x, 418, 'rgba(0,0,0,0.3)', 3);
  const barrel = (x, y) => { rr(ctx, x, y, 30, 40, 9, '#a97a4c');
    line(ctx, x + 2, y + 11, x + 28, y + 11, '#6b4630', 4); line(ctx, x + 2, y + 29, x + 28, y + 29, '#6b4630', 4); };
  barrel(28, 364); barrel(62, 364);
  if (v === 0) barrel(96, 364);
  rr(ctx, 150, 368, 38, 38, 3, '#c49a63'); ctx.strokeStyle = '#8a5f38'; ctx.lineWidth = 4; ctx.strokeRect(150, 368, 38, 38);
  line(ctx, 150, 368, 188, 406, '#8a5f38', 4); line(ctx, 188, 368, 150, 406, '#8a5f38', 4);
  rr(ctx, 196, 380, 30, 26, 3, '#b3885a'); ctx.strokeRect(196, 380, 30, 26);
  lantern(ctx, 226, 366, 0.8, '#e4572e', true);
  line(ctx, 226, 404, 226, 340, '#54382a', 5);
}

// ---- Scene 3: The Snowy Bookshop Street -----------------------------------
function drawBookshopStreet(ctx, v, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#141c3e'], [0.55, '#26356b'], [0.8, '#3d4f8e'], [1, '#5a6fae']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const x = (i * 149) % W, y = (i * 53) % 190;
    circle(ctx, x, y, 1.7, `rgba(255,255,255,${0.4 + 0.45 * Math.abs(Math.sin(t / 700 + i * 1.7))})`);
  }
  circle(ctx, 536, 56, 24, '#fdf0c0'); circle(ctx, 528, 50, 5, '#ecd9a0'); circle(ctx, 544, 64, 4, '#ecd9a0');
  cloud(ctx, 120, 52, 0.85, 'rgba(40,52,96,0.85)');
  cloud(ctx, 360, 38, 0.65, 'rgba(40,52,96,0.8)');
  // rooftops behind
  poly(ctx, [[0, 210], [70, 150], [150, 210]], '#1d2850');
  poly(ctx, [[440, 205], [525, 138], [600, 205]], '#1d2850');
  // left building — DIFFERENCE: top window lit (left) / dark (right)
  rr(ctx, 28, 168, 128, 196, 5, '#6b4a63');
  poly(ctx, [[18, 172], [92, 118], [166, 172]], '#4a3350');
  poly(ctx, [[18, 172], [92, 118], [166, 172], [154, 172], [92, 130], [30, 172]], '#ffffff');
  rr(ctx, 48, 192, 34, 42, 4, v === 0 ? '#ffd94d' : '#232c52');
  ctx.strokeStyle = '#3d2a42'; ctx.lineWidth = 4; ctx.strokeRect(48, 192, 34, 42);
  line(ctx, 65, 192, 65, 234, '#3d2a42', 3);
  rr(ctx, 102, 192, 34, 42, 4, '#ffd94d'); ctx.strokeRect(102, 192, 34, 42);
  line(ctx, 119, 192, 119, 234, '#3d2a42', 3);
  rr(ctx, 48, 262, 88, 62, 4, '#ffe9b0'); ctx.strokeRect(48, 262, 88, 62);
  for (let i = 0; i < 5; i++) rr(ctx, 56 + i * 16, 282 - (i % 2) * 6, 11, 34, 2,
    ['#d93b3b', '#1f9e9a', '#e8b13c', '#7a5fc0', '#e4572e'][i]);
  rr(ctx, 70, 330, 44, 34, 4, '#4a3350');
  // centre bookshop
  rr(ctx, 176, 196, 248, 168, 5, '#8a4a3c');
  poly(ctx, [[164, 200], [300, 140], [436, 200]], '#5e3226');
  poly(ctx, [[164, 200], [300, 140], [436, 200], [420, 200], [300, 152], [180, 200]], '#ffffff');
  rr(ctx, 196, 158, 208, 40, 7, '#2e4a3e');
  ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 3; ctx.strokeRect(196, 158, 208, 40);
  // DIFFERENCE: the sign reads BOOKS on the left, BOOK on the right
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(v === 0 ? 'B O O K S' : 'B O O K', 300, 187);
  // shop windows with book rows
  for (const wx of [192, 322]) {
    rr(ctx, wx, 222, 86, 84, 5, '#ffe9b0');
    ctx.strokeStyle = '#5e3226'; ctx.lineWidth = 5; ctx.strokeRect(wx, 222, 86, 84);
    line(ctx, wx, 264, wx + 86, 264, '#5e3226', 4);
    const cols = ['#d93b3b', '#1f9e9a', '#e8b13c', '#7a5fc0', '#e4572e', '#4c9953'];
    for (let i = 0; i < 6; i++) {
      rr(ctx, wx + 7 + i * 13, 238 - (i % 3) * 4, 9, 24, 2, cols[(i + wx) % 6]);
      // DIFFERENCE: in the right window, the lower book row swaps its colours on the right picture
      const shift = wx === 322 && v === 1 ? 2 : 0;
      rr(ctx, wx + 7 + i * 13, 280 - ((i + 1) % 3) * 4, 9, 24, 2, cols[(i + 3 + shift) % 6]);
    }
  }
  // door with wreath — DIFFERENCE: the wreath's red bow is missing on the right
  rr(ctx, 282, 262, 40, 102, 6, '#2e4a3e');
  ctx.beginPath(); ctx.arc(302, 292, 15, 0, Math.PI * 2);
  ctx.strokeStyle = '#2f7d44'; ctx.lineWidth = 9; ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2;
    circle(ctx, 302 + Math.cos(a) * 15, 292 + Math.sin(a) * 15, 3.4, '#d93b3b'); }
  if (v === 0) {
    poly(ctx, [[302, 308], [286, 298], [288, 316]], '#d93b3b');
    poly(ctx, [[302, 308], [318, 298], [316, 316]], '#d93b3b');
    circle(ctx, 302, 308, 5, '#a82a2a');
  }
  circle(ctx, 314, 322, 3.6, '#e8b13c');
  // right building with clock — DIFFERENCE: the clock hands move
  rr(ctx, 442, 176, 132, 188, 5, '#4a5a7e');
  poly(ctx, [[432, 180], [508, 124], [584, 180]], '#33415e');
  poly(ctx, [[432, 180], [508, 124], [584, 180], [570, 180], [508, 136], [446, 180]], '#ffffff');
  circle(ctx, 508, 208, 24, '#fdf6e3');
  ctx.beginPath(); ctx.arc(508, 208, 24, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2;
    circle(ctx, 508 + Math.cos(a) * 19, 208 + Math.sin(a) * 19, 1.8, '#5b3a29'); }
  if (v === 0) { line(ctx, 508, 208, 508, 192, '#33302e', 4); line(ctx, 508, 208, 520, 214, '#33302e', 4); }
  else { line(ctx, 508, 208, 496, 196, '#33302e', 4); line(ctx, 508, 208, 508, 226, '#33302e', 4); }
  // window cat — DIFFERENCE: a cat sits in this window only on the left
  rr(ctx, 462, 252, 40, 48, 4, '#ffd94d');
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 4; ctx.strokeRect(462, 252, 40, 48);
  if (v === 0) {
    ellipse(ctx, 482, 288, 13, 10, '#33302e'); circle(ctx, 482, 272, 9, '#33302e');
    poly(ctx, [[475, 266], [476, 256], [482, 264]], '#33302e');
    poly(ctx, [[489, 266], [488, 256], [482, 264]], '#33302e');
    circle(ctx, 479, 272, 1.8, '#ffd94d'); circle(ctx, 486, 272, 1.8, '#ffd94d');
  }
  rr(ctx, 520, 252, 40, 48, 4, '#ffd94d'); ctx.strokeRect(520, 252, 40, 48);
  line(ctx, 540, 252, 540, 300, '#33415e', 3);
  rr(ctx, 490, 320, 38, 44, 5, '#33415e'); circle(ctx, 520, 344, 3.4, '#e8b13c');
  // string lights across the street
  for (const [x0, y0, x1, y1] of [[92, 150, 300, 132], [300, 132, 508, 146]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 34, x1, y1);
    ctx.strokeStyle = 'rgba(20,24,48,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
    const cols = ['#ffd94d', '#e4572e', '#1f9e9a', '#f7b8c9', '#b388e8'];
    for (let i = 1; i < 10; i++) {
      const p = i / 10, qx = (1 - p) * (1 - p) * x0 + 2 * (1 - p) * p * ((x0 + x1) / 2) + p * p * x1;
      const qy = (1 - p) * (1 - p) * y0 + 2 * (1 - p) * p * (Math.max(y0, y1) + 34) + p * p * y1;
      circle(ctx, qx, qy + 6, 4.6, cols[i % 5]);
      circle(ctx, qx, qy + 6, 9, 'rgba(255,220,140,0.18)');
    }
  }
  // snowy street
  ctx.fillStyle = grad(ctx, 0, 360, 0, H, [[0, '#eef3fb'], [1, '#c9d6ee']]);
  ctx.fillRect(0, 360, W, H - 360);
  ellipse(ctx, 90, 372, 110, 16, '#ffffff'); ellipse(ctx, 330, 368, 130, 15, '#ffffff');
  ellipse(ctx, 540, 374, 100, 16, '#ffffff');
  // footprints — DIFFERENCE: a trail of footprints crosses only the right picture
  if (v === 1) for (let i = 0; i < 6; i++)
    ellipse(ctx, 150 + i * 34, 414 + (i % 2) * 13, 8, 4.6, '#aebfe0', 0.35);
  // street lamp — DIFFERENCE: warm amber (left) / icy blue (right)
  line(ctx, 160, 420, 160, 292, '#232c52', 7);
  line(ctx, 160, 292, 186, 282, '#232c52', 6);
  const lampGlow = ctx.createRadialGradient(192, 292, 3, 192, 292, 52);
  lampGlow.addColorStop(0, v === 0 ? 'rgba(255,205,110,0.8)' : 'rgba(150,210,255,0.8)');
  lampGlow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(136, 236, 112, 112);
  poly(ctx, [[178, 284], [192, 268], [206, 284]], '#232c52');
  circle(ctx, 192, 294, 11, v === 0 ? '#ffd94d' : '#a8dcff');
  // pine tree with ornaments — DIFFERENCE: gold star (left) / red bauble top (right)
  const pine = (x, base, s) => {
    rr(ctx, x - 7 * s, base - 22 * s, 14 * s, 24 * s, 3, '#5b3a29');
    for (let i = 0; i < 3; i++) {
      const wdt = (64 - i * 15) * s, y = base - 18 * s - i * 38 * s;
      poly(ctx, [[x - wdt, y], [x, y - 58 * s], [x + wdt, y]], i % 2 ? '#2f7d44' : '#35914f');
      poly(ctx, [[x - wdt * 0.55, y - 26 * s], [x, y - 58 * s], [x + wdt * 0.55, y - 26 * s]], 'rgba(255,255,255,0.75)');
    }
  };
  pine(556, 432, 1.05);
  const baubles = [[532, 392, '#d93b3b'], [576, 386, '#e8b13c'], [548, 356, '#1f9e9a'],
    [568, 340, '#f7b8c9'], [540, 324, '#b388e8'], [560, 410, '#e4572e']];
  for (const [x, y, c] of baubles) circle(ctx, x, y, 6, c);
  if (v === 0) star(ctx, 556, 282, 15, '#ffd94d');
  else circle(ctx, 556, 284, 11, '#d93b3b');
  pine(38, 436, 0.8);
  circle(ctx, 26, 398, 5, '#e8b13c'); circle(ctx, 52, 388, 5, '#d93b3b'); circle(ctx, 40, 362, 5, '#1f9e9a');
  // snowman — DIFFERENCE: scarf red (left) / teal (right)
  ellipse(ctx, 438, 420, 34, 26, '#ffffff');
  circle(ctx, 438, 378, 24, '#ffffff');
  circle(ctx, 438, 344, 17, '#ffffff');
  circle(ctx, 432, 340, 2.6, '#33302e'); circle(ctx, 445, 340, 2.6, '#33302e');
  poly(ctx, [[438, 346], [460, 350], [438, 353]], '#f07f3c');
  for (let i = 0; i < 3; i++) circle(ctx, 438, 370 + i * 14, 3.2, '#33302e');
  rr(ctx, 418, 356, 40, 11, 5, v === 0 ? '#d93b3b' : '#1f9e9a');
  rr(ctx, 446, 364, 12, 30, 5, v === 0 ? '#d93b3b' : '#1f9e9a');
  line(ctx, 418, 386, 388, 362, '#6b4630', 5); line(ctx, 458, 386, 488, 366, '#6b4630', 5);
  // falling snow
  for (let i = 0; i < 70; i++) {
    const x = (i * 83 + Math.floor(t / 24) * (1 + (i % 3))) % (W + 20) - 10;
    const y = (i * 47 + Math.floor(t / 16)) % (H + 10);
    circle(ctx, x, y, 1.6 + (i % 3), 'rgba(255,255,255,0.85)');
  }
}

const SCENES = [
  {
    id: 'tea-garden', title: 'Level 1 · The Tea Garden at Dawn',
    subtitle: 'A quiet garden, a warm window, one sleepy cat.',
    time: 150, draw: drawTeaGarden,
    diffs: [
      { x: 505, y: 68, r: 44, label: 'the sun wears a golden ring' },
      { x: 214, y: 58, r: 34, label: 'a bird has flown away' },
      { x: 209, y: 291, r: 42, label: 'the window light went out' },
      { x: 267, y: 252, r: 34, label: 'the middle lantern changed colour' },
      { x: 367, y: 283, r: 36, label: 'the sign says a different word' },
      { x: 505, y: 190, r: 40, label: 'one blossom cluster turned white' },
      { x: 148, y: 388, r: 38, label: 'the red koi is missing' },
      { x: 404, y: 336, r: 46, label: 'the cat fell asleep' },
    ],
  },
  {
    id: 'harbour', title: 'Level 2 · The Harbour at Dusk',
    subtitle: 'Lighthouse, sails and the last light on the water.',
    time: 165, draw: drawHarbour,
    diffs: [
      { x: 84, y: 66, r: 40, label: 'the full moon became a crescent' },
      { x: 244, y: 140, r: 34, label: 'a gull is missing' },
      { x: 117, y: 244, r: 38, label: 'a cottage window went dark' },
      { x: 330, y: 160, r: 62, label: 'the lighthouse beam switched off' },
      { x: 332, y: 275, r: 42, label: 'the sail stripe changed colour' },
      { x: 140, y: 290, r: 36, label: 'the fishing boat lost its flag' },
      { x: 438, y: 396, r: 40, label: 'the buoy changed colour' },
      { x: 356, y: 392, r: 40, label: 'the jumping fish is gone' },
      { x: 111, y: 384, r: 38, label: 'a barrel vanished from the dock' },
    ],
  },
  {
    id: 'bookshop', title: 'Level 3 · The Snowy Bookshop Street',
    subtitle: 'String lights, fresh snow and ten things out of place.',
    time: 180, draw: drawBookshopStreet,
    diffs: [
      { x: 65, y: 213, r: 40, label: 'an upstairs window went dark' },
      { x: 300, y: 178, r: 52, label: 'the sign lost its last letter' },
      { x: 302, y: 300, r: 38, label: 'the wreath lost its bow' },
      { x: 508, y: 208, r: 36, label: 'the clock shows a different time' },
      { x: 482, y: 276, r: 38, label: 'the window cat wandered off' },
      { x: 192, y: 292, r: 38, label: 'the street lamp turned icy blue' },
      { x: 556, y: 283, r: 34, label: 'the tree-top star became a bauble' },
      { x: 438, y: 372, r: 48, label: "the snowman's scarf changed colour" },
      { x: 235, y: 420, r: 58, label: 'footprints appeared in the snow' },
      { x: 365, y: 292, r: 40, label: 'a row of books changed colour' },
    ],
  },
];

