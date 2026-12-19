// Pseudo-3D renderer: painter-sorted heightfield, dawn sky, fog, objects.
import { terrainH, riverDist, treesNear, CLOUDS, RUNWAY, RINGS, RING_R, WATER_Y } from './world.js';

export class Camera {
  constructor(w, h) { this.w = w; this.h = h; this.f = h * 1.05; }
  set(px, py, pz, hdg, pitch, roll) {
    this.p = [px, py, pz];
    const ch = Math.cos(hdg), sh = Math.sin(hdg);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Forward (heading 0 = north), right, up before roll.
    let f = [sh * cp, sp, -ch * cp];
    let r = [ch, 0, sh];
    let u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const cr = Math.cos(roll), sr = Math.sin(roll);
    this.fwd = f;
    this.right = [r[0] * cr + u[0] * sr, r[1] * cr + u[1] * sr, r[2] * cr + u[2] * sr];
    this.up = [u[0] * cr - r[0] * sr, u[1] * cr - r[1] * sr, u[2] * cr - r[2] * sr];
    this.hdg = hdg; this.pitch = pitch;
  }
  project(x, y, z) {
    const dx = x - this.p[0], dy = y - this.p[1], dz = z - this.p[2];
    const cz = dx * this.fwd[0] + dy * this.fwd[1] + dz * this.fwd[2];
    if (cz < 4) return null;
    const cx = dx * this.right[0] + dy * this.right[1] + dz * this.right[2];
    const cy = dx * this.up[0] + dy * this.up[1] + dz * this.up[2];
    return { x: this.w / 2 + (cx / cz) * this.f, y: this.h / 2 - (cy / cz) * this.f, z: cz, s: this.f / cz };
  }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mix(c1, c2, t) {
  return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
}
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const HAZE = [246, 183, 140];

export function drawSky(ctx, w, h, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2b3a6e'); g.addColorStop(0.34, '#6a5a9e');
  g.addColorStop(0.52, '#d9798f'); g.addColorStop(0.66, '#ffb37a');
  g.addColorStop(0.78, '#ffd9a0'); g.addColorStop(1, '#f7c489');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Stars fading in the upper sky
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 137.5 + cam.hdg * -260) % (w + 40) + w + 40) % (w + 40) - 20;
    const sy = (i * 53.7) % (h * 0.3);
    ctx.globalAlpha = 0.5 * (1 - sy / (h * 0.3));
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;
  // Sun low in the east-north-east, with halo and rays
  const sun = cam.project(cam.p[0] + 5200, 620, cam.p[2] - 6800);
  if (sun) {
    const R = Math.min(w, h) * 0.34;
    const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, R);
    halo.addColorStop(0, 'rgba(255,236,190,0.95)');
    halo.addColorStop(0.18, 'rgba(255,196,130,0.55)');
    halo.addColorStop(0.55, 'rgba(255,150,110,0.16)');
    halo.addColorStop(1, 'rgba(255,140,110,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 46, 0, Math.PI * 2);
    ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  }
  // Far cloud bands
  for (const c of CLOUDS) {
    const p = cam.project(c.x, c.y, c.z);
    if (!p || p.z > 9000) continue;
    const cw = c.s * p.s * 0.55, chh = cw * 0.16;
    if (cw < 8) continue;
    const fog = clamp(p.z / 8000, 0, 0.75);
    ctx.fillStyle = css(mix([255, 214, 196], HAZE, fog), 0.34);
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * cw * 0.3, oy = Math.sin(k * 2.1 + c.tone * 9) * chh * 0.4;
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, cw * (0.34 - Math.abs(k - 2) * 0.05), chh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = css(mix([255, 240, 224], HAZE, fog), 0.38);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - chh * 0.45, cw * 0.42, chh * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function groundColor(x, z, h, slope) {
  if (h < WATER_Y) return [62, 128, 168]; // lake / river water
  if (riverDist(x, z) < 30 && h < 90) return [74, 140, 176];
  let c;
  if (h < 34) c = [104, 158, 84];            // valley meadow
  else if (h < 120) c = [82, 140, 78];       // pasture
  else if (h < 240) c = [62, 116, 72];       // pine forest floor
  else if (h < 380) c = [96, 104, 84];       // scrub / rock grass
  else if (h < 560) c = [142, 124, 106];     // bare rock
  else c = [238, 232, 240];                  // snow
  const shade = clamp(1 - slope * 0.55, 0.55, 1.12);
  // Dawn warmth on east-facing facets is approximated by slope sign upstream.
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

export function drawTerrain(ctx, cam) {
  const horizonY = cam.h / 2 + Math.tan(cam.pitch) * cam.f;
  const gg = ctx.createLinearGradient(0, Math.max(0,horizonY), 0, cam.h);
  gg.addColorStop(0, '#8a9a72'); gg.addColorStop(0.4, '#5d7f56'); gg.addColorStop(1, '#3c5a3e');
  ctx.fillStyle = gg;
  ctx.fillRect(0, Math.max(0, horizonY), cam.w, cam.h);
  const step = 130, range = 3900;
  const cx = Math.round(cam.p[0] / step) * step;
  const cz = Math.round(cam.p[2] / step) * step;
  const quads = [];
  for (let gx = cx - range; gx < cx + range; gx += step) {
    for (let gz = cz - range; gz < cz + range; gz += step) {
      const mx = gx + step / 2, mz = gz + step / 2;
      const ddx = mx - cam.p[0], ddz = mz - cam.p[2];
      const dist = Math.hypot(ddx, ddz);
      if (dist > range) continue;
      // Skip behind-camera cells cheaply.
      const fwdDot = ddx * cam.fwd[0] + ddz * cam.fwd[2];
      if (fwdDot < step * 0.9) continue;
      quads.push({ gx, gz, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const { gx, gz } = q;
    const pts = [];
    let ok = true, hSum = 0;
    for (const [ox, oz] of [[0, 0], [step, 0], [step, step], [0, step]]) {
      const x = gx + ox, z = gz + oz;
      const hh = Math.max(terrainH(x, z), WATER_Y - 1);
      hSum += hh;
      const p = cam.project(x, hh, z);
      if (!p) { ok = false; break; }
      pts.push(p);
    }
    if (!ok) continue;
    const mx = gx + step / 2, mz = gz + step / 2, mh = hSum / 4;
    const slope = (terrainH(mx + step / 2, mz) - terrainH(mx - step / 2, mz)) / step;
    let col = groundColor(mx, mz, mh, Math.abs(slope) + Math.abs(
      (terrainH(mx, mz + step / 2) - terrainH(mx, mz - step / 2)) / step) * 0.7);
    if (slope > 0.04) col = mix(col, [255, 190, 130], Math.min(0.22, slope)); // dawn-lit face
    const tint = 0.93 + ((Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.14;
    col = [col[0] * tint, col[1] * tint, col[2] * tint];
    const fog = clamp((q.dist - 700) / 3400, 0, 0.88);
    col = mix(col, HAZE, fog);
    ctx.fillStyle = css(col);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    // Sun glitter on water
    if (mh <= WATER_Y + 0.5 && q.dist < 2600) {
      ctx.fillStyle = 'rgba(255,214,150,0.20)';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawRunway(ctx, cam, t, guidance) {
  const { x, z, len, wid, y } = RUNWAY;
  const poly = (pts, fill) => {
    const ps = pts.map(([px, pz]) => cam.project(px, y + 0.6, pz));
    if (ps.some((p) => !p)) return null;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.closePath(); ctx.fill();
    return ps;
  };
  // Apron + strip
  poly([[x - wid / 2 - 26, z - len / 2 - 30], [x + wid / 2 + 26, z - len / 2 - 30],
        [x + wid / 2 + 26, z + len / 2 + 30], [x - wid / 2 - 26, z + len / 2 + 30]], '#7d8a68');
  poly([[x - wid / 2, z - len / 2], [x + wid / 2, z - len / 2],
        [x + wid / 2, z + len / 2], [x - wid / 2, z + len / 2]], '#3c4149');
  // Threshold bars + centreline dashes + edge lines
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    poly([[x + i * 7 - 2, z - len / 2 + 14], [x + i * 7 + 2, z - len / 2 + 14],
          [x + i * 7 + 2, z - len / 2 + 52], [x + i * 7 - 2, z - len / 2 + 52]], '#f2ead8');
    poly([[x + i * 7 - 2, z + len / 2 - 52], [x + i * 7 + 2, z + len / 2 - 52],
          [x + i * 7 + 2, z + len / 2 - 14], [x + i * 7 - 2, z + len / 2 - 14]], '#f2ead8');
  }
  for (let dz = -len / 2 + 80; dz < len / 2 - 60; dz += 76) {
    poly([[x - 1.6, z + dz], [x + 1.6, z + dz], [x + 1.6, z + dz + 38], [x - 1.6, z + dz + 38]], '#f7f0dc');
  }
  for (const side of [-1, 1]) {
    poly([[x + side * (wid / 2 - 2), z - len / 2], [x + side * wid / 2, z - len / 2],
          [x + side * wid / 2, z + len / 2], [x + side * (wid / 2 - 2), z + len / 2]], '#e8dfc8');
  }
  // Edge + approach lights (pulsing sequenced flashers when guidance is on)
  for (let dz = -len / 2; dz <= len / 2; dz += 75) {
    for (const side of [-1, 1]) {
      const p = cam.project(x + side * (wid / 2 + 5), y + 2, z + dz);
      if (!p) continue;
      const r = clamp(90 * p.s, 1.2, 6);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
      g.addColorStop(0, 'rgba(255,226,160,0.95)'); g.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (guidance) {
    for (let i = 1; i <= 6; i++) {
      const p = cam.project(x, y + 2, z + len / 2 + i * 55);
      if (!p) continue;
      const on = (Math.floor(t * 2.2) + i) % 6 === 0;
      const r = clamp((on ? 170 : 80) * p.s, 1.5, on ? 7 : 4);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.6);
      g.addColorStop(0, on ? 'rgba(255,255,240,1)' : 'rgba(255,230,180,0.8)');
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Little hangar + windsock beside the strip
  const hp = cam.project(x + 105, y, z + 120);
  if (hp && hp.z < 3200) {
    const s = hp.s;
    ctx.fillStyle = '#8a4a3a';
    ctx.fillRect(hp.x - 42 * s, hp.y - 30 * s, 84 * s, 30 * s);
    ctx.fillStyle = '#5d3226';
    ctx.beginPath();
    ctx.moveTo(hp.x - 48 * s, hp.y - 30 * s);
    ctx.lineTo(hp.x, hp.y - 52 * s);
    ctx.lineTo(hp.x + 48 * s, hp.y - 30 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2f36';
    ctx.fillRect(hp.x - 26 * s, hp.y - 26 * s, 52 * s, 26 * s);
  }
}

export function drawTrees(ctx, cam) {
  const trees = treesNear(cam.p[0], cam.p[2], 2100);
  const drawn = [];
  for (const tr of trees) {
    const p = cam.project(tr.x, tr.h, tr.z);
    if (!p || p.z > 2100 || p.z < 110) continue;
    drawn.push({ p, tr });
  }
  drawn.sort((a, b) => b.p.z - a.p.z);
  for (const { p, tr } of drawn) {
    const hgt = 25 * tr.s * p.s;
    if (hgt < 3) continue;
    const fog = clamp((p.z - 600) / 1800, 0, 0.8);
    const trunk = css(mix([74, 50, 36], HAZE, fog));
    const leaf = css(mix([34 + tr.tone * 26, 92 + tr.tone * 34, 52], HAZE, fog));
    const leafLit = css(mix([70 + tr.tone * 30, 138 + tr.tone * 30, 70], HAZE, fog));
    ctx.fillStyle = trunk;
    ctx.fillRect(p.x - hgt * 0.03, p.y - hgt * 0.22, hgt * 0.06, hgt * 0.22);
    for (let tier = 0; tier < 3; tier++) {
      const tw = hgt * (0.52 - tier * 0.13), ty = p.y - hgt * (0.16 + tier * 0.27);
      ctx.fillStyle = tier === 2 ? leafLit : leaf;
      ctx.beginPath();
      ctx.moveTo(p.x - tw / 2, ty);
      ctx.lineTo(p.x, ty - hgt * 0.42);
      ctx.lineTo(p.x + tw / 2, ty);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawRings(ctx, cam, nextIdx, t) {
  // Draw far rings first.
  const order = RINGS.map((r, i) => ({ r, i, d: Math.hypot(r.x - cam.p[0], r.z - cam.p[2]) }))
    .sort((a, b) => b.d - a.d);
  for (const { r, i } of order) {
    if (i < nextIdx) continue;
    const c = cam.project(r.x, r.y, r.z);
    if (!c) continue;
    const isNext = i === nextIdx;
    const pulse = isNext ? 1 + Math.sin(t * 3.2) * 0.045 : 1;
    const rad = RING_R * c.s * pulse;
    if (rad < 2) continue;
    // Beacon pillar for the next ring
    if (isNext) {
      const top = cam.project(r.x, r.y + 900, r.z);
      const bot = cam.project(r.x, Math.max(terrainH(r.x, r.z), WATER_Y), r.z);
      if (top && bot) {
        const g = ctx.createLinearGradient(0, top.y, 0, bot.y);
        g.addColorStop(0, 'rgba(255,210,110,0)');
        g.addColorStop(0.55, 'rgba(255,205,100,0.30)');
        g.addColorStop(1, 'rgba(255,180,90,0.05)');
        ctx.fillStyle = g;
        const bw = Math.max(3, rad * 0.16);
        ctx.fillRect(c.x - bw / 2, top.y, bw, bot.y - top.y);
      }
    }
    // Glow halo, torus shading, inner sparkle ring
    ctx.save();
    ctx.shadowColor = isNext ? 'rgba(255,196,80,0.95)' : 'rgba(120,220,255,0.7)';
    ctx.shadowBlur = isNext ? 34 : 14;
    ctx.strokeStyle = isNext ? '#ffd166' : 'rgba(140,225,255,0.75)';
    ctx.lineWidth = clamp(rad * 0.13, 2, 26);
    ctx.beginPath(); ctx.arc(c.x, c.y, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = isNext ? '#fff3cf' : 'rgba(220,245,255,0.8)';
    ctx.lineWidth = clamp(rad * 0.045, 1, 8);
    ctx.beginPath(); ctx.arc(c.x, c.y, rad * 0.93, 0, Math.PI * 2); ctx.stroke();
    // Orbiting sparkles on the next ring
    if (isNext && rad > 14) {
      ctx.fillStyle = '#fff7dd';
      for (let k = 0; k < 10; k++) {
        const a = t * 1.7 + (k / 10) * Math.PI * 2;
        const sx = c.x + Math.cos(a) * rad, sy = c.y + Math.sin(a) * rad;
        ctx.beginPath(); ctx.arc(sx, sy, clamp(rad * 0.035, 1.4, 5), 0, Math.PI * 2); ctx.fill();
      }
      // Ring number
      ctx.fillStyle = 'rgba(30,26,40,0.55)';
      ctx.beginPath(); ctx.arc(c.x, c.y - rad - 20, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), c.x, c.y - rad - 19);
    }
  }
}
