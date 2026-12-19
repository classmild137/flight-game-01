// HUD + cockpit v2: compass, tapes, horizon, minimap with terrain,
// lit gauge cluster with no overlaps, glareshield, throttle quadrant.
import { RINGS, RUNWAY } from './world.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const D2R = Math.PI / 180;
export function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function panel(ctx, x, y, w, h, r = 12) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(26,32,58,0.66)');
  g.addColorStop(1, 'rgba(12,16,34,0.62)');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255,209,102,0.42)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,214,0.14)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, r - 2); ctx.stroke();
}
export function drawHUD(ctx, w, h, s) {
  const hdgDeg = ((s.hdg / D2R) % 360 + 360) % 360;
  const altFt = Math.round(s.y * 3.281);
  ctx.textBaseline = 'middle';
  // Compass strip
  const cw = 430, cx = w / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 46);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx + 4, 16, cw - 8, 42, 9); ctx.clip();
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round((hdgDeg + d) / 5) * 5) % 360 + 360) % 360;
    const x = w / 2 + (deg - hdgDeg > 180 ? deg - hdgDeg - 360
      : deg - hdgDeg < -180 ? deg - hdgDeg + 360 : deg - hdgDeg) * 3.1;
    if (names[deg]) {
      ctx.fillStyle = deg === 0 ? '#ff8a7a' : '#ffe9c4';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText(names[deg], x, 32);
    } else if (deg % 30 === 0) {
      ctx.fillStyle = 'rgba(255,233,196,0.85)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(String(deg / 10), x, 32);
    }
    ctx.fillStyle = 'rgba(255,233,196,0.6)';
    ctx.fillRect(x - 1, 46, 2, deg % 30 === 0 ? 9 : 5);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, 62); ctx.lineTo(w / 2 + 8, 62); ctx.lineTo(w / 2, 72);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.shadowColor = 'rgba(20,16,40,0.8)'; ctx.shadowBlur = 5;
  ctx.fillText(`HDG ${String(Math.round(hdgDeg)).padStart(3, '0')}°`, w / 2, 84);
  ctx.shadowBlur = 0;
  // Objective banner + direction arrow
  panel(ctx, w / 2 - 215, 98, 430, 38, 10);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  const obj = s.nextRing < RINGS.length
    ? `◎ RING ${s.nextRing + 1} OF 8   ·   ${Math.round(s.targetDist)} m`
    : `✈ LAND ON THE STRIP   ·   ${Math.round(s.targetDist)} m`;
  ctx.fillText(obj, w / 2, 118);
  const rel = Math.atan2(s.targetDx, -s.targetDz) - s.hdg;
  ctx.save();
  ctx.translate(w / 2, 154); ctx.rotate(rel);
  ctx.shadowColor = 'rgba(255,196,80,0.9)'; ctx.shadowBlur = 9;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(9, 9); ctx.lineTo(0, 2); ctx.lineTo(-9, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Tapes
  tape(ctx, 26, h / 2 - 150, 86, 300, s.speedKt, 20, 'KT', '#8fe3ff',
    [[0, 52, 'rgba(255,80,70,0.55)'], [52, 68, 'rgba(255,190,80,0.5)'], [68, 165, 'rgba(110,230,150,0.4)'], [165, 220, 'rgba(255,80,70,0.55)']]);
  tape(ctx, w - 112, h / 2 - 150, 86, 300, altFt, 200, 'FT', '#ffd166', null);
  if (!s.cockpit) {
    horizon(ctx, 92, h - 108, 62, s.pitch, s.roll);
    panel(ctx, 168, h - 168, 44, 122, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(182, h - 156, 16, 96);
    const th = ctx.createLinearGradient(0, h - 60, 0, h - 156);
    th.addColorStop(0, '#ff9a6a'); th.addColorStop(1, '#ffd166');
    ctx.fillStyle = th;
    ctx.fillRect(182, h - 60 - 96 * s.throttle, 16, 96 * s.throttle);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(178, h - 63 - 96 * s.throttle, 24, 5);
    ctx.fillStyle = '#ffe9c4'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('THR', 190, h - 34);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`${Math.round(s.throttle * 100)}%`, 190, h - 178);
    panel(ctx, 222, h - 168, 96, 60, 9);
    ctx.fillStyle = 'rgba(255,233,196,0.75)'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('VERT SPEED', 270, h - 152);
    ctx.fillStyle = s.vsFpm < -700 ? '#ff8a7a' : '#aef0c0';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${s.vsFpm >= 0 ? '+' : ''}${Math.round(s.vsFpm)}`, 270, h - 128);
    ctx.fillStyle = 'rgba(255,233,196,0.6)'; ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('FT/MIN', 270, h - 112);
  }
  // Score / timer / ring pips
  panel(ctx, 22, 16, 196, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,233,196,0.75)'; ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('SCORE', 38, 34); ctx.fillText('TIME', 128, 34);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(String(s.score), 38, 62);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(fmtTime(s.elapsed), 128, 62);
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.arc(42 + i * 22, 108, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < s.nextRing ? '#ffd166' : i === s.nextRing ? 'rgba(255,209,102,0.5)' : 'rgba(255,255,255,0.16)';
    if (i === s.nextRing) { ctx.shadowColor = 'rgba(255,209,102,0.95)'; ctx.shadowBlur = 10; }
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  minimap(ctx, w - 196, 16, 174, s);
  if (s.stall && Math.floor(s.t * 3) % 2 === 0) warn(ctx, w, '⚠ STALL — NOSE DOWN, ADD POWER');
  else if (s.overspeed) warn(ctx, w, '⚠ OVERSPEED — EASE THE THROTTLE');
  else if (s.lowAlt && s.nextRing >= 8) warn(ctx, w, 'GEAR DOWN · FLARE AT THE NUMBERS');
  // Reticle
  ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(20,16,40,0.7)'; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 30, h / 2); ctx.lineTo(w / 2 - 19, h / 2);
  ctx.moveTo(w / 2 + 19, h / 2); ctx.lineTo(w / 2 + 30, h / 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
}
function warn(ctx, w, text) {
  ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(120,18,12,0.82)';
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2, 178, tw, 40, 10); ctx.fill();
  ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffe2d6';
  ctx.fillText(text, w / 2, 199);
}
function tape(ctx, x, y, w, h, value, step, unit, accent, bands) {
  panel(ctx, x, y, w, h, 11);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 9); ctx.clip();
  if (bands) for (const [lo, hi, col] of bands) {
    const y1 = y + h / 2 - (hi - value) * (h / (step * 9));
    const y2 = y + h / 2 - (lo - value) * (h / (step * 9));
    ctx.fillStyle = col; ctx.fillRect(x + w - 13, y1, 8, y2 - y1);
  }
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'right';
  const pxPer = h / (step * 9);
  const base = Math.round(value / step) * step;
  for (let v = base - step * 5; v <= base + step * 5; v += step) {
    if (v < 0) continue;
    const yy = y + h / 2 - (v - value) * pxPer;
    ctx.fillStyle = 'rgba(255,240,214,0.92)';
    ctx.fillText(String(v), x + w - 22, yy);
    ctx.fillRect(x + w - 18, yy - 1, 7, 2);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(10,14,30,0.94)';
  ctx.strokeStyle = accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 21, w - 12, 42, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent; ctx.textAlign = 'center';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(String(Math.round(value)), x + w / 2, y + h / 2 - 4);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,214,0.8)';
  ctx.fillText(unit, x + w / 2, y + h / 2 + 14);
}
function horizon(ctx, cx, cy, r, pitch, roll) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-roll);
  const off = clamp(pitch / D2R, -40, 40) * 1.7;
  const sky = ctx.createLinearGradient(0, -r - 60 + off, 0, off);
  sky.addColorStop(0, '#6fa8d8'); sky.addColorStop(1, '#a8cdea');
  ctx.fillStyle = sky; ctx.fillRect(-r - 30, -r - 60 + off, (r + 30) * 2, r + 60);
  const gnd = ctx.createLinearGradient(0, off, 0, r + 30);
  gnd.addColorStop(0, '#a8703e'); gnd.addColorStop(1, '#6e4426');
  ctx.fillStyle = gnd; ctx.fillRect(-r - 30, off, (r + 30) * 2, r + 60);
  ctx.fillStyle = '#ffe9c4'; ctx.fillRect(-r - 30, off - 1.5, (r + 30) * 2, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
  for (const d of [-20, -10, 10, 20]) {
    const yy = off - d * 1.7, ww = d % 20 === 0 ? 34 : 22;
    ctx.beginPath(); ctx.moveTo(-ww / 2, yy); ctx.lineTo(ww / 2, yy); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,214,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx - 10, cy + 8);
  ctx.moveTo(cx + 34, cy); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 10, cy + 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fill();
}
function minimap(ctx, x, y, size, s) {
  panel(ctx, x, y, size, size + 24);
  ctx.fillStyle = 'rgba(255,233,196,0.85)';
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DAWN VALLEY', x + 12, y + 15);
  ctx.fillStyle = '#ff8a7a'; ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + size - 12, y + 15);
  const mx = x + 10, my = y + 26, ms = size - 20, scale = ms / 6400;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, ms, ms - 8, 8); ctx.clip();
  const grd = ctx.createLinearGradient(0, my, 0, my + ms);
  grd.addColorStop(0, '#3d6b52'); grd.addColorStop(1, '#63905a');
  ctx.fillStyle = grd; ctx.fillRect(mx, my, ms, ms);
  const P = (wx, wz) => [mx + ms / 2 + wx * scale, my + (ms - 8) / 2 + wz * scale];
  // High ground shading blobs
  ctx.fillStyle = 'rgba(150,128,100,0.55)';
  for (const [hx, hz, hr] of [[-2100, -1900, 900], [-2600, -300, 850], [-600, -2400, 800], [-2400, 1300, 800], [-1500, 2500, 850]]) {
    const [px, py] = P(hx, hz);
    ctx.beginPath(); ctx.arc(px, py, hr * scale, 0, Math.PI * 2); ctx.fill();
  }
  // Sea east + lake
  ctx.fillStyle = '#4d8ab5';
  const [sx] = P(2650, 0);
  ctx.fillRect(sx, my, mx + ms - sx, ms);
  const [lx, ly] = P(1250, -750);
  ctx.beginPath(); ctx.ellipse(lx, ly, 780 * scale, 620 * scale, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d8a58';
  for (const [ix, iz, ir] of [[1050, -820, 230], [1520, -520, 170]]) {
    const [px, py] = P(ix, iz);
    ctx.beginPath(); ctx.arc(px, py, ir * scale, 0, Math.PI * 2); ctx.fill();
  }
  // River
  ctx.strokeStyle = 'rgba(110,180,220,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let z = -2600; z <= 2800; z += 200) {
    const cxr = -350 + 420 * Math.sin(z * 0.0009 + 0.8) + 140 * Math.sin(z * 0.0026);
    const [px, py] = P(cxr, z);
    z === -2600 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Route
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  RINGS.forEach((r, i) => { const [px, py] = P(r.x, r.z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  const [rx, ry] = P(RUNWAY.x, RUNWAY.z);
  ctx.lineTo(rx, ry); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(rx - 2.5, ry - 450 * scale, 5, 900 * scale);
  RINGS.forEach((r, i) => {
    const [px, py] = P(r.x, r.z);
    ctx.beginPath(); ctx.arc(px, py, i === s.nextRing ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i < s.nextRing ? 'rgba(255,209,102,0.4)' : i === s.nextRing ? '#ffd166' : '#8fe3ff';
    if (i === s.nextRing) { ctx.shadowColor = 'rgba(255,209,102,0.95)'; ctx.shadowBlur = 8; }
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(16,20,38,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  });
  const [px, py] = P(s.x, s.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(s.hdg);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#c73e2f'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
// Cockpit: slim pillars, windshield glint, cowling, lit gauge cluster.
export function drawCockpit(ctx, w, h, s, t) {
  // Cowling nose (smaller than v1, vents + cheatline)
  const nose = ctx.createLinearGradient(w / 2 - 130, 0, w / 2 + 130, 0);
  nose.addColorStop(0, '#7e241c'); nose.addColorStop(0.42, '#c24334');
  nose.addColorStop(0.58, '#d85540'); nose.addColorStop(1, '#8c2b22');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 104, h * 0.735);
  ctx.quadraticCurveTo(w / 2, h * 0.625, w / 2 + 104, h * 0.735);
  ctx.lineTo(w / 2 + 138, h); ctx.lineTo(w / 2 - 138, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(246,227,189,0.92)';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 27, h * 0.675);
  ctx.quadraticCurveTo(w / 2, h * 0.64, w / 2 + 27, h * 0.675);
  ctx.lineTo(w / 2 + 36, h); ctx.lineTo(w / 2 - 36, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,12,10,0.55)'; ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + side * (52 + i * 17), h * 0.705 + i * 4);
      ctx.lineTo(w / 2 + side * (58 + i * 17), h * 0.755 + i * 4);
      ctx.stroke();
    }
  }
  // Prop blur disc + blade ghost
  ctx.fillStyle = `rgba(240,230,215,${0.10 + s.throttle * 0.13})`;
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.645, 196, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,240,214,${0.28 + s.throttle * 0.25})`; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.645, 195, 26.5, 0, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
  ctx.strokeStyle = 'rgba(50,36,30,0.32)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const a = t * (24 + s.throttle * 42);
  ctx.beginPath();
  ctx.moveTo(w / 2 - Math.cos(a) * 168, h * 0.645 - Math.sin(a) * 22);
  ctx.lineTo(w / 2 + Math.cos(a) * 168, h * 0.645 + Math.sin(a) * 22);
  ctx.stroke();
  // Panel with leather glareshield roll
  const py = h * 0.755;
  const pg = ctx.createLinearGradient(0, py, 0, h);
  pg.addColorStop(0, '#343a4e'); pg.addColorStop(0.14, '#20242f'); pg.addColorStop(1, '#12141f');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, py + 40);
  ctx.quadraticCurveTo(w * 0.22, py - 8, w / 2, py + 6);
  ctx.quadraticCurveTo(w * 0.78, py - 8, w, py + 40);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, py + 40);
  ctx.quadraticCurveTo(w * 0.22, py - 8, w / 2, py + 6);
  ctx.quadraticCurveTo(w * 0.78, py - 8, w, py + 40);
  ctx.stroke();
  // Panel screws
  ctx.fillStyle = 'rgba(220,200,170,0.5)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(w * 0.08 + i * w * 0.105, py + 30 - Math.sin(i / 8 * Math.PI) * 16, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  // Slim frame pillars + top rail + windshield glints
  ctx.fillStyle = '#1c1f2c';
  for (const side of [-1, 1]) {
    const bx = side < 0 ? 0 : w;
    ctx.beginPath();
    ctx.moveTo(bx, 0); ctx.lineTo(bx - side * 40, 0);
    ctx.lineTo(bx - side * 128, py + 52); ctx.lineTo(bx, py + 78);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - side * 40, 0); ctx.lineTo(bx - side * 128, py + 52);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c1f2c';
  ctx.fillRect(0, 0, w, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, 20); ctx.lineTo(w * 0.74, 20);
  ctx.lineTo(w * 0.58, py); ctx.lineTo(w * 0.50, py);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,180,0.05)';
  ctx.beginPath();
  ctx.moveTo(w * 0.80, 20); ctx.lineTo(w * 0.86, 20);
  ctx.lineTo(w * 0.72, py); ctx.lineTo(w * 0.68, py);
  ctx.closePath(); ctx.fill();
  // Stick with grip
  ctx.strokeStyle = '#0e1018'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w / 2 + s.roll * 56, h + 6);
  ctx.lineTo(w / 2 + s.roll * 88, h - 22 + s.pitch * 40);
  ctx.stroke();
  // Gauges: five main dials, spaced so nothing overlaps
  const gy = py + (h - py) * 0.60, gr = Math.min(54, h * 0.078);
  const gx = (k) => w / 2 + k * gr * 2.28;
  gauge(ctx, gx(-2), gy, gr, 'AIRSPEED', `${Math.round(s.speedKt)}`, 'KT',
    clamp(s.speedKt / 200, 0, 1), '#8fe3ff');
  horizon(ctx, gx(-1), gy, gr, s.pitch, s.roll);
  gauge(ctx, gx(0), gy, gr, 'ALT', `${Math.round(s.y * 3.281)}`, 'FT',
    clamp((s.y * 3.281 % 1000) / 1000, 0, 1), '#ffd166');
  gauge(ctx, gx(1), gy, gr, 'HEADING',
    `${String(Math.round(((s.hdg / D2R) % 360 + 360) % 360)).padStart(3, '0')}°`, '',
    (((s.hdg / D2R) % 360) + 360) % 360 / 360, '#aef0c0');
  gauge(ctx, gx(2), gy, gr, 'RPM', `${Math.round(600 + s.throttle * 1700)}`, '',
    s.throttle, '#ffb37a');
  // Small auxiliary dials flanking the cluster
  const sr = gr * 0.52;
  gauge(ctx, gx(-2) - gr * 1.85, gy + 4, sr, 'FUEL', '3/4', '', 0.72, '#ffd166');
  gauge(ctx, gx(2) + gr * 1.85, gy + 4, sr, 'OIL', 'OK', '', 0.62, '#aef0c0');
  gauge(ctx, gx(-2) - gr * 1.85, gy - sr * 2.35, sr * 0.86, 'V/S',
    `${s.vsFpm >= 0 ? '+' : ''}${Math.round(s.vsFpm / 100)}`, '00', clamp(0.5 + s.vsFpm / 2400, 0, 1), '#8fe3ff');
  gauge(ctx, gx(2) + gr * 1.85, gy - sr * 2.35, sr * 0.86, 'OAT', '9°', 'C', 0.45, '#ffb37a');
  // Warning lamps
  const lamp = (x, label, on, col) => {
    ctx.fillStyle = on ? col : 'rgba(255,255,255,0.10)';
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 12; }
    ctx.beginPath(); ctx.roundRect(x - 42, py + 14, 84, 22, 6); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#1c1206' : 'rgba(255,240,214,0.45)';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, py + 26);
  };
  lamp(w / 2 - 150, 'STALL', s.stall, '#ff6a5a');
  lamp(w / 2 - 50, 'RING ' + Math.min(8, s.nextRing + 1), s.nextRing < 8, '#ffd166');
  lamp(w / 2 + 50, 'GEAR ▼', s.nextRing >= 8, '#7ee8a2');
  lamp(w / 2 + 150, 'MUTE', s.muted, '#8fe3ff');
  // Throttle quadrant (left) + trim wheel (right)
  const qx = w * 0.085, qy = h - 44;
  ctx.fillStyle = '#141826';
  ctx.beginPath(); ctx.roundRect(qx - 30, qy - 96, 60, 104, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,214,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(qx, qy - 84); ctx.lineTo(qx, qy - 12); ctx.stroke();
  const leverY = qy - 12 - s.throttle * 68;
  ctx.strokeStyle = '#0e1018'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(qx, qy - 8); ctx.lineTo(qx, leverY); ctx.stroke();
  ctx.fillStyle = '#c73e2f';
  ctx.beginPath(); ctx.arc(qx, leverY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,214,0.75)';
  ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', qx, qy + 2 - 104 + 104);
  const tx = w * 0.915;
  ctx.fillStyle = '#141826';
  ctx.beginPath(); ctx.arc(tx, qy - 48, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,214,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a2 = i / 8 * Math.PI * 2 + s.pitch * 2;
    ctx.beginPath();
    ctx.moveTo(tx + Math.cos(a2) * 24, qy - 48 + Math.sin(a2) * 24);
    ctx.lineTo(tx + Math.cos(a2) * 31, qy - 48 + Math.sin(a2) * 31);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,240,214,0.75)';
  ctx.fillText('TRIM', tx, qy + 2);
  // Stick grip on top
  ctx.fillStyle = '#2c3040';
  ctx.beginPath();
  ctx.ellipse(w / 2 + s.roll * 88, h - 15 + s.pitch * 40, 15, 16, s.roll * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c73e2f';
  ctx.beginPath(); ctx.arc(w / 2 + s.roll * 88, h - 27 + s.pitch * 40, 4.5, 0, Math.PI * 2); ctx.fill();
}
function gauge(ctx, cx, cy, r, label, value, unit, frac, accent) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
  g.addColorStop(0, '#39415e'); g.addColorStop(1, '#12162a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,214,0.22)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2); ctx.stroke();
  // Warm backlight glow
  const bl = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  bl.addColorStop(0, 'rgba(255,190,110,0.13)'); bl.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = bl;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(255,240,214,0.85)'; ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.79, cy + Math.sin(a) * r * 0.79);
    ctx.lineTo(cx + Math.cos(a) * r * 0.91, cy + Math.sin(a) * r * 0.91);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = accent; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.shadowColor = accent; ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.16, cy - Math.sin(na) * r * 0.16);
  ctx.lineTo(cx + Math.cos(na) * r * 0.77, cy + Math.sin(na) * r * 0.77);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, r * 0.09), 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,240,214,0.8)';
  ctx.font = `bold ${Math.max(8, r * 0.175)}px system-ui, sans-serif`;
  ctx.fillText(label, cx, cy - r * 0.40);
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold ${r * 0.33}px system-ui, sans-serif`;
  ctx.fillText(value, cx, cy + r * 0.47);
  if (unit) {
    ctx.fillStyle = 'rgba(255,240,214,0.65)';
    ctx.font = `bold ${Math.max(7, r * 0.16)}px system-ui, sans-serif`;
    ctx.fillText(unit, cx, cy + r * 0.69);
  }
  // Glass reflection
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.34, cy - r * 0.42, r * 0.34, r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
}
