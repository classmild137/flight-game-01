// HUD + cockpit: compass, tapes, horizon, minimap, lit gauges.
import { RINGS, RUNWAY } from './world.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const D2R = Math.PI / 180;
export function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(16,20,38,0.58)';
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
export function drawHUD(ctx, w, h, s) {
  const hdgDeg = ((s.hdg / D2R) % 360 + 360) % 360;
  const altFt = Math.round(s.y * 3.281);
  ctx.textBaseline = 'middle';
  // --- Compass strip (top centre) ---
  const cw = 430, cx = w / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 46);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx + 4, 16, cw - 8, 42, 9); ctx.clip();
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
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
  ctx.fillText(`HDG ${String(Math.round(hdgDeg)).padStart(3, '0')}°`, w / 2, 84);
  // --- Objective banner ---
  panel(ctx, w / 2 - 215, 98, 430, 38, 10);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  const obj = s.nextRing < RINGS.length
    ? `◎ RING ${s.nextRing + 1} OF 8   ·   ${Math.round(s.targetDist)} m`
    : `✈ LAND ON THE STRIP   ·   ${Math.round(s.targetDist)} m`;
  ctx.fillText(obj, w / 2, 118);
  // Direction arrow to target relative to nose
  const rel = Math.atan2(s.targetDx, -s.targetDz) - s.hdg;
  ctx.save();
  ctx.translate(w / 2, 152); ctx.rotate(rel);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(8, 8); ctx.lineTo(0, 2); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // --- Speed tape (left) ---
  tape(ctx, 26, h / 2 - 150, 86, 300, s.speedKt, 20, 'KT', '#8fe3ff',
    [[0, 52, 'rgba(255,80,70,0.5)'], [52, 68, 'rgba(255,190,80,0.45)'], [68, 165, 'rgba(110,230,150,0.35)'], [165, 220, 'rgba(255,80,70,0.5)']]);
  // --- Altitude tape (right) ---
  tape(ctx, w - 112, h / 2 - 150, 86, 300, altFt, 200, 'FT', '#ffd166', null);
  // --- Artificial horizon + throttle (bottom-left cluster) ---
  if (!s.cockpit) {
  horizon(ctx, 92, h - 108, 62, s.pitch, s.roll);
  panel(ctx, 168, h - 168, 44, 122, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(182, h - 156, 16, 96);
  const th = ctx.createLinearGradient(0, h - 60, 0, h - 156);
  th.addColorStop(0, '#ffb37a'); th.addColorStop(1, '#ffd166');
  ctx.fillStyle = th;
  ctx.fillRect(182, h - 60 - 96 * s.throttle, 16, 96 * s.throttle);
  ctx.fillStyle = '#ffe9c4'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THR', 190, h - 34);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${Math.round(s.throttle * 100)}%`, 190, h - 178);
  // Vertical speed
  panel(ctx, 222, h - 168, 96, 60, 9);
  ctx.fillStyle = 'rgba(255,233,196,0.75)'; ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('VERT SPEED', 270, h - 152);
  ctx.fillStyle = s.vsFpm < -700 ? '#ff8a7a' : '#aef0c0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${s.vsFpm >= 0 ? '+' : ''}${Math.round(s.vsFpm)}`, 270, h - 128);
  ctx.fillStyle = 'rgba(255,233,196,0.6)'; ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('FT/MIN', 270, h - 112);
  }
  // --- Score / timer (top-left) ---
  panel(ctx, 22, 16, 196, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,233,196,0.75)'; ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('SCORE', 38, 34); ctx.fillText('TIME', 128, 34);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(String(s.score), 38, 62);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(fmtTime(s.elapsed), 128, 62);
  // Ring pips
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.arc(42 + i * 22, 108, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < s.nextRing ? '#ffd166' : i === s.nextRing ? 'rgba(255,209,102,0.45)' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // --- Minimap (top-right) ---
  minimap(ctx, w - 196, 16, 174, s);
  // --- Warnings ---
  if (s.stall && Math.floor(s.t * 3) % 2 === 0) warn(ctx, w, '⚠ STALL — NOSE DOWN, ADD POWER');
  else if (s.overspeed) warn(ctx, w, '⚠ OVERSPEED — EASE THE THROTTLE');
  else if (s.lowAlt && s.nextRing >= 8) warn(ctx, w, 'GEAR DOWN · FLARE AT THE NUMBERS');
  // Centre reticle
  ctx.strokeStyle = 'rgba(255,243,214,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 30, h / 2); ctx.lineTo(w / 2 - 19, h / 2);
  ctx.moveTo(w / 2 + 19, h / 2); ctx.lineTo(w / 2 + 30, h / 2);
  ctx.stroke();
}
function warn(ctx, w, text) {
  ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(120,18,12,0.78)';
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2, 176, tw, 40, 10); ctx.fill();
  ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffe2d6';
  ctx.fillText(text, w / 2, 197);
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
    ctx.fillStyle = 'rgba(255,240,214,0.9)';
    ctx.fillText(String(v), x + w - 22, yy);
    ctx.fillRect(x + w - 18, yy - 1, 7, 2);
  }
  ctx.restore();
  // Current value box
  ctx.fillStyle = 'rgba(10,14,30,0.92)';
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
  ctx.fillStyle = '#4a7fb8'; ctx.fillRect(-r - 30, -r - 60 + off, (r + 30) * 2, r + 60);
  ctx.fillStyle = '#8a5c38'; ctx.fillRect(-r - 30, off, (r + 30) * 2, r + 60);
  ctx.fillStyle = '#ffe9c4'; ctx.fillRect(-r - 30, off - 1.5, (r + 30) * 2, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
  for (const d of [-20, -10, 10, 20]) {
    const yy = off - d * 1.7, ww = d % 20 === 0 ? 34 : 22;
    ctx.beginPath(); ctx.moveTo(-ww / 2, yy); ctx.lineTo(ww / 2, yy); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // Fixed aircraft symbol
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
  ctx.fillStyle = 'rgba(255,233,196,0.8)';
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DAWN VALLEY', x + 12, y + 15);
  ctx.fillStyle = '#ff8a7a'; ctx.textAlign = 'right';
  ctx.fillText('N ↑', x + size - 12, y + 15);
  const mx = x + 10, my = y + 26, ms = size - 20, scale = ms / 6400;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, ms, ms - 8, 8); ctx.clip();
  const grd = ctx.createLinearGradient(0, my, 0, my + ms);
  grd.addColorStop(0, '#3d6b52'); grd.addColorStop(1, '#5d8a58');
  ctx.fillStyle = grd; ctx.fillRect(mx, my, ms, ms);
  const P = (wx, wz) => [mx + ms / 2 + wx * scale, my + (ms - 8) / 2 + wz * scale];
  // Lake
  ctx.fillStyle = '#5d9ec4';
  const [lx, ly] = P(1250, -750);
  ctx.beginPath(); ctx.ellipse(lx, ly, 780 * scale, 620 * scale, 0.3, 0, Math.PI * 2); ctx.fill();
  // Route line
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  RINGS.forEach((r, i) => { const [px, py] = P(r.x, r.z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  const [rx, ry] = P(RUNWAY.x, RUNWAY.z);
  ctx.lineTo(rx, ry); ctx.stroke(); ctx.setLineDash([]);
  // Runway
  ctx.fillStyle = '#e8dfc8';
  ctx.fillRect(rx - 2.5, ry - 450 * scale, 5, 900 * scale);
  // Rings
  RINGS.forEach((r, i) => {
    const [px, py] = P(r.x, r.z);
    ctx.beginPath(); ctx.arc(px, py, i === s.nextRing ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i < s.nextRing ? 'rgba(255,209,102,0.35)' : i === s.nextRing ? '#ffd166' : '#8fe3ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,20,38,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  });
  // Plane arrow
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
// Cockpit overlay: glareshield, lit gauges, frame pillars, nose + prop.
export function drawCockpit(ctx, w, h, s, t) {
  // Nose + prop arc
  ctx.fillStyle = '#93302a';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 120, h * 0.72);
  ctx.quadraticCurveTo(w / 2, h * 0.6, w / 2 + 120, h * 0.72);
  ctx.lineTo(w / 2 + 150, h); ctx.lineTo(w / 2 - 150, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(246,227,189,0.9)';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 34, h * 0.665);
  ctx.quadraticCurveTo(w / 2, h * 0.625, w / 2 + 34, h * 0.665);
  ctx.lineTo(w / 2 + 44, h); ctx.lineTo(w / 2 - 44, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(240,230,215,${0.13 + s.throttle * 0.14})`;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.635, 215, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(50,36,30,0.5)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const a = t * (24 + s.throttle * 42);
  ctx.beginPath();
  ctx.moveTo(w / 2 - Math.cos(a) * 150, h * 0.635 - Math.sin(a) * 20);
  ctx.lineTo(w / 2 + Math.cos(a) * 150, h * 0.635 + Math.sin(a) * 20);
  ctx.stroke();
  // Panel
  const py = h * 0.76;
  const pg = ctx.createLinearGradient(0, py, 0, h);
  pg.addColorStop(0, '#2c3040'); pg.addColorStop(0.12, '#1c1f2c'); pg.addColorStop(1, '#12141f');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, py + 46);
  ctx.quadraticCurveTo(w * 0.22, py - 6, w / 2, py + 8);
  ctx.quadraticCurveTo(w * 0.78, py - 6, w, py + 46);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, py + 46);
  ctx.quadraticCurveTo(w * 0.22, py - 6, w / 2, py + 8);
  ctx.quadraticCurveTo(w * 0.78, py - 6, w, py + 46);
  ctx.stroke();
  // Frame pillars
  ctx.fillStyle = '#1c1f2c';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    const bx = side < 0 ? 0 : w;
    ctx.moveTo(bx, 0); ctx.lineTo(bx + side * -64, 0);
    ctx.lineTo(bx + side * -196, py + 60); ctx.lineTo(bx, py + 90);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + side * -64, 0); ctx.lineTo(bx + side * -196, py + 60);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c1f2c';
  ctx.fillRect(0, 0, w, 26);
  // Stick
  ctx.strokeStyle = '#0e1018'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w / 2 + s.roll * 60, h + 6);
  ctx.lineTo(w / 2 + s.roll * 92, h - 74 + s.pitch * 60);
  ctx.stroke();
  // Gauges row
  const gy = py + (h - py) * 0.58, gr = Math.min(58, h * 0.085);
  gauge(ctx, w / 2 - gr * 4.4, gy, gr, 'AIRSPEED', `${Math.round(s.speedKt)}`, 'KT',
    clamp(s.speedKt / 200, 0, 1), '#8fe3ff');
  horizon(ctx, w / 2 - gr * 2.2, gy, gr, s.pitch, s.roll);
  gauge(ctx, w / 2, gy, gr, 'ALTITUDE', `${Math.round(s.y * 3.281)}`, 'FT',
    clamp((s.y * 3.281 % 1000) / 1000, 0, 1), '#ffd166');
  gauge(ctx, w / 2 + gr * 2.2, gy, gr, 'HEADING',
    `${String(Math.round(((s.hdg / D2R) % 360 + 360) % 360)).padStart(3, '0')}°`, '',
    (((s.hdg / D2R) % 360) + 360) % 360 / 360, '#aef0c0');
  gauge(ctx, w / 2 + gr * 4.4, gy, gr, 'RPM', `${Math.round(600 + s.throttle * 1700)}`, '',
    s.throttle, '#ffb37a');
  // Warning lamps
  const lamp = (x, label, on, col) => {
    ctx.fillStyle = on ? col : 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.roundRect(x - 42, py + 16, 84, 22, 6); ctx.fill();
    ctx.fillStyle = on ? '#1c1206' : 'rgba(255,240,214,0.45)';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, py + 28);
  };
  lamp(w / 2 - 150, 'STALL', s.stall, '#ff6a5a');
  lamp(w / 2 - 50, 'RING ' + Math.min(8, s.nextRing + 1), s.nextRing < 8, '#ffd166');
  lamp(w / 2 + 50, 'GEAR ▼', s.nextRing >= 8, '#7ee8a2');
  lamp(w / 2 + 150, 'MUTE', s.muted, '#8fe3ff');
  ctx.fillStyle = '#2c3040';
  ctx.beginPath();
  ctx.ellipse(w / 2 + s.roll * 92, h - 82 + s.pitch * 60, 17, 24, s.roll * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.4)'; ctx.lineWidth = 2; ctx.stroke();
}
function gauge(ctx, cx, cy, r, label, value, unit, frac, accent) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
  g.addColorStop(0, '#333a52'); g.addColorStop(1, '#141826');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Ticks + needle
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(255,240,214,0.8)'; ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = accent; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.16, cy - Math.sin(na) * r * 0.16);
  ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,240,214,0.75)';
  ctx.font = `bold ${Math.max(9, r * 0.19)}px system-ui, sans-serif`;
  ctx.fillText(label, cx, cy - r * 0.42);
  ctx.fillStyle = '#fff3d6';
  ctx.font = `bold ${r * 0.34}px system-ui, sans-serif`;
  ctx.fillText(value, cx, cy + r * 0.46);
  if (unit) {
    ctx.fillStyle = 'rgba(255,240,214,0.65)';
    ctx.font = `bold ${Math.max(8, r * 0.17)}px system-ui, sans-serif`;
    ctx.fillText(unit, cx, cy + r * 0.68);
  }
}
