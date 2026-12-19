// Pseudo-3D renderer v2: directionally-lit heightfield with farmland
// patchwork, glittering water, layered dawn sky with god rays, puffy
// clouds, birds, village, lighthouse, balloons and glowing rings.
import {
  terrainH, riverDist, treesNear, hash2, CLOUDS, RUNWAY, RINGS, RING_R,
  WATER_Y, HOUSES, LIGHTHOUSE, BALLOONS, BOATS,
} from './world.js';

export class Camera {
  constructor(w, h) { this.w = w; this.h = h; this.f = h * 1.05; }
  set(px, py, pz, hdg, pitch, roll) {
    this.p = [px, py, pz];
    const ch = Math.cos(hdg), sh = Math.sin(hdg);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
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
const mix = (c1, c2, t) => [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const HAZE = [248, 186, 142];
// Sun sits east-north-east, low: direction the light comes FROM.
export const SUN_DIR = [0.62, 0.30, -0.72];

export function sunScreen(ctx, w, h, cam) {
  return cam.project(cam.p[0] + SUN_DIR[0] * 9000, cam.p[1] + SUN_DIR[1] * 9000, cam.p[2] + SUN_DIR[2] * 9000);
}

export function drawSky(ctx, w, h, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1d2a5e'); g.addColorStop(0.26, '#47457f');
  g.addColorStop(0.44, '#9a5a8e'); g.addColorStop(0.58, '#e07a7e');
  g.addColorStop(0.70, '#ffb37a'); g.addColorStop(0.82, '#ffd9a0');
  g.addColorStop(1, '#f7c489');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Stars fading in the upper sky
  for (let i = 0; i < 110; i++) {
    const sx = ((i * 137.5 - cam.hdg * 300) % (w + 40) + w + 40) % (w + 40) - 20;
    const sy = (i * 53.7) % (h * 0.34);
    ctx.globalAlpha = 0.65 * (1 - sy / (h * 0.34)) * (0.6 + 0.4 * Math.sin(t * 2 + i));
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;
  const sun = sunScreen(ctx, w, h, cam);
  if (sun) {
    // God rays fanning from the sun
    ctx.save();
    ctx.translate(sun.x, sun.y);
    ctx.rotate(t * 0.008);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = Math.max(w, h) * (0.55 + (i % 3) * 0.16);
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grad.addColorStop(0, 'rgba(255,214,150,0.10)');
      grad.addColorStop(1, 'rgba(255,190,130,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.045) * len, Math.sin(a - 0.045) * len);
      ctx.lineTo(Math.cos(a + 0.045) * len, Math.sin(a + 0.045) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    const R = Math.min(w, h) * 0.52;
    const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, R);
    halo.addColorStop(0, 'rgba(255,240,200,0.98)');
    halo.addColorStop(0.14, 'rgba(255,205,140,0.62)');
    halo.addColorStop(0.42, 'rgba(255,155,110,0.20)');
    halo.addColorStop(1, 'rgba(255,140,110,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e2';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,233,184,0.55)';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 56, 0, Math.PI * 2); ctx.fill();
    // Lens flare ghosts along the sun-centre axis
    for (const [k, r, a] of [[0.35, 16, 0.10], [0.62, 30, 0.07], [0.95, 12, 0.12], [1.3, 44, 0.05]]) {
      const fx = sun.x + (w / 2 - sun.x) * k, fy = sun.y + (h / 2 - sun.y) * k;
      ctx.strokeStyle = `rgba(255,220,170,${a + 0.05})`; ctx.lineWidth = 2;
      ctx.fillStyle = `rgba(255,210,160,${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  // Layered puffy clouds: shadowed bellies, pink-lit tops.
  const clouds = CLOUDS.map((c) => ({ c, p: cam.project(c.x, c.y, c.z) }))
    .filter(({ p }) => p && p.z < 11000 && p.x > -500 && p.x < w + 500)
    .sort((a, b) => b.p.z - a.p.z);
  for (const { c, p } of clouds) {
    const cw = c.s * p.s * 0.62, chh = cw * 0.20;
    if (cw < 14) continue;
    const fog = clamp(p.z / 9500, 0, 0.8);
    const belly = mix([214, 150, 158], HAZE, fog);
    const mid = mix([250, 196, 178], HAZE, fog);
    const top = mix([255, 238, 220], HAZE, fog);
    const puffs = 7;
    for (let k = 0; k < puffs; k++) {
      const f = k / (puffs - 1) - 0.5;
      const px = p.x + f * cw * 1.25;
      const pr = cw * (0.30 - Math.abs(f) * 0.30) * (0.8 + hash2(k, c.tone * 99 | 0) * 0.45);
      const py = p.y + Math.abs(f) * chh * 0.9 - pr * 0.25;
      ctx.fillStyle = css(belly, 0.55);
      ctx.beginPath(); ctx.ellipse(px, py + pr * 0.34, pr, pr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = css(mid, 0.62);
      ctx.beginPath(); ctx.ellipse(px, py + pr * 0.1, pr * 0.96, pr * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = css(top, 0.66);
      ctx.beginPath(); ctx.ellipse(px - pr * 0.12, py - pr * 0.22, pr * 0.72, pr * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Dawn birds: two loose skeins, wings flapping.
  ctx.strokeStyle = 'rgba(40,34,58,0.55)'; ctx.lineCap = 'round';
  for (let flock = 0; flock < 2; flock++) {
    const bx = ((t * (14 + flock * 5) + flock * 760 + 340 - cam.hdg * 180) % (w + 500) + w + 500) % (w + 500) - 250;
    const by = h * (0.15 + flock * 0.11) + Math.sin(t * 0.7 + flock * 3) * 12;
    for (let i = 0; i < 9; i++) {
      const ox = (i % 5) * 26 - Math.floor(i / 5) * 14, oy = Math.abs(i % 5 - 2) * 9 + Math.floor(i / 5) * 16;
      const flap = Math.sin(t * 9 + i * 1.3) * 4.5;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(bx + ox - 8, by + oy - flap);
      ctx.quadraticCurveTo(bx + ox - 3, by + oy + 2.5, bx + ox, by + oy);
      ctx.quadraticCurveTo(bx + ox + 3, by + oy + 2.5, bx + ox + 8, by + oy - flap);
      ctx.stroke();
    }
  }
}

// Continuous height ramp — no banding steps.
const RAMP = [
  [8, [196, 178, 128]], [20, [126, 168, 92]], [60, [96, 152, 84]],
  [120, [70, 130, 74]], [210, [52, 108, 66]], [300, [66, 100, 68]],
  [400, [98, 102, 78]], [500, [140, 124, 104]], [590, [214, 202, 206]],
  [700, [246, 240, 246]],
];
function rampColor(h) {
  if (h <= RAMP[0][0]) return RAMP[0][1];
  for (let i = 1; i < RAMP.length; i++) {
    if (h <= RAMP[i][0]) {
      const [h0, c0] = RAMP[i - 1], [h1, c1] = RAMP[i];
      return mix(c0, c1, (h - h0) / (h1 - h0));
    }
  }
  return RAMP[RAMP.length - 1][1];
}
const FIELDS = [
  [150, 176, 92], [196, 172, 96], [116, 158, 82], [172, 138, 86],
  [92, 142, 78], [210, 186, 110], [134, 164, 88],
];
function groundColor(x, z, h, slopeX, slopeZ, t) {
  if (h < WATER_Y) {
    // Water: deep teal shifting with a slow swell pattern.
    const swell = 0.5 + 0.5 * Math.sin(x * 0.02 + z * 0.013 + t * 0.7);
    return mix([38, 102, 138], [64, 138, 168], swell * 0.55);
  }
  if (riverDist(x, z) < 30 && h < 95) return [70, 138, 172];
  let c;
  if (h < 74) {
    // Farmland patchwork on the valley floor.
    const fi = Math.floor(x / 340), fj = Math.floor(z / 340);
    const fh = hash2(fi, fj);
    c = fh > 0.42 ? FIELDS[(fh * 97 | 0) % FIELDS.length] : rampColor(h);
    // Plough stripes inside the field.
    const stripe = 0.94 + 0.10 * (0.5 + 0.5 * Math.sin((fh > 0.7 ? x : z) * 0.55));
    c = [c[0] * stripe, c[1] * stripe, c[2] * stripe];
  } else {
    c = rampColor(h);
    // Forest speckle darkening on the wooded slopes.
    if (h > 66 && h < 360) {
      const sp = hash2(Math.floor(x / 46), Math.floor(z / 46));
      if (sp > 0.48) c = mix(c, [34, 80, 50], (sp - 0.48) * 1.05);
    }
    // Rock striations high up.
    if (h > 330) {
      const st = 0.92 + 0.14 * (0.5 + 0.5 * Math.sin(h * 0.14 + x * 0.004));
      c = [c[0] * st, c[1] * st, c[2] * st];
    }
  }
  // Sandy shore just above the waterline.
  if (h < WATER_Y + 5) c = mix([222, 196, 150], c, clamp((h - WATER_Y) / 5, 0, 1));
  // Directional dawn light: east/north-east faces glow, west faces cool.
  const lit = clamp(0.84 + slopeX * 1.05 - slopeZ * 0.5, 0.50, 1.22);
  c = [c[0] * lit, c[1] * lit, c[2] * (0.94 + (lit - 0.82) * 0.5)];
  if (slopeX > 0.10) c = mix(c, [255, 186, 126], Math.min(0.16, (slopeX - 0.10) * 0.34));
  if (slopeX < -0.12) c = mix(c, [86, 92, 140], Math.min(0.26, (-slopeX - 0.12) * 0.5));
  return c;
}

export function drawTerrain(ctx, cam, t) {
  const horizonY = cam.h / 2 + Math.tan(cam.pitch) * cam.f;
  const gg = ctx.createLinearGradient(0, Math.max(0, horizonY), 0, cam.h);
  gg.addColorStop(0, '#93a078'); gg.addColorStop(0.4, '#5d7f56'); gg.addColorStop(1, '#38543c');
  ctx.fillStyle = gg;
  ctx.fillRect(0, Math.max(0, horizonY), cam.w, cam.h);
  const step = 92, range = 4300;
  const cx = Math.round(cam.p[0] / step) * step;
  const cz = Math.round(cam.p[2] / step) * step;
  const quads = [];
  for (let gx = cx - range; gx < cx + range; gx += step) {
    for (let gz = cz - range; gz < cz + range; gz += step) {
      const mx = gx + step / 2, mz = gz + step / 2;
      const ddx = mx - cam.p[0], ddz = mz - cam.p[2];
      const dist = Math.hypot(ddx, ddz);
      if (dist > range) continue;
      if (ddx * cam.fwd[0] + ddz * cam.fwd[2] < step * 0.7) continue;
      quads.push({ gx, gz, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  const sun = sunScreen(ctx, cam.w, cam.h, cam);
  for (const q of quads) {
    const { gx, gz } = q;
    const pts = [];
    let ok = true, hSum = 0, hMin = 1e9;
    for (const [ox, oz] of [[0, 0], [step, 0], [step, step], [0, step]]) {
      const x = gx + ox, z = gz + oz;
      const raw = terrainH(x, z);
      hMin = Math.min(hMin, raw);
      const hh = Math.max(raw, WATER_Y - 0.6);
      hSum += hh;
      const p = cam.project(x, hh, z);
      if (!p) { ok = false; break; }
      pts.push(p);
    }
    if (!ok) continue;
    const mx = gx + step / 2, mz = gz + step / 2, mh = hSum / 4;
    const slopeX = (terrainH(mx + step / 2, mz) - terrainH(mx - step / 2, mz)) / step;
    const slopeZ = (terrainH(mx, mz + step / 2) - terrainH(mx, mz - step / 2)) / step;
    let col = groundColor(mx, mz, mh, slopeX, slopeZ, t);
    const tint = 0.965 + hash2(gx / step, gz / step) * 0.07;
    col = [col[0] * tint, col[1] * tint, col[2] * tint];
    const fog = clamp((q.dist - 900) / 3800, 0, 0.86);
    col = mix(col, HAZE, fog);
    ctx.fillStyle = css(col);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    // Sun glitter path on water: sparkles strengthen toward the sun azimuth.
    if (hMin < WATER_Y && q.dist < 3400) {
      const qx = (pts[0].x + pts[2].x) / 2, qy = (pts[0].y + pts[2].y) / 2;
      let glit = 0.10;
      if (sun) glit += 0.30 * Math.exp(-((qx - sun.x) ** 2) / (2 * 190 ** 2));
      const sparkle = hash2(gx / step * 3 + Math.floor(t * 2), gz / step * 3);
      ctx.fillStyle = `rgba(255,216,156,${glit * (0.5 + sparkle)})`;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath(); ctx.fill();
      if (sparkle > 0.72 && q.dist < 2200) {
        ctx.fillStyle = `rgba(255,244,214,${0.35 + glit})`;
        ctx.fillRect(qx - 3, qy - 1, 7, 2);
      }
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
  poly([[x - wid / 2 - 30, z - len / 2 - 34], [x + wid / 2 + 30, z - len / 2 - 34],
        [x + wid / 2 + 30, z + len / 2 + 34], [x - wid / 2 - 30, z + len / 2 + 34]], '#7d8a68');
  poly([[x - wid / 2, z - len / 2], [x + wid / 2, z - len / 2],
        [x + wid / 2, z + len / 2], [x - wid / 2, z + len / 2]], '#343943');
  // Asphalt wear bands
  for (let dz = -len / 2 + 60; dz < len / 2 - 40; dz += 120) {
    poly([[x - wid / 2 + 4, z + dz], [x + wid / 2 - 4, z + dz],
          [x + wid / 2 - 4, z + dz + 46], [x - wid / 2 + 4, z + dz + 46]], 'rgba(255,255,255,0.045)');
  }
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    poly([[x + i * 7 - 2, z - len / 2 + 14], [x + i * 7 + 2, z - len / 2 + 14],
          [x + i * 7 + 2, z - len / 2 + 52], [x + i * 7 - 2, z - len / 2 + 52]], '#f2ead8');
    poly([[x + i * 7 - 2, z + len / 2 - 52], [x + i * 7 + 2, z + len / 2 - 52],
          [x + i * 7 + 2, z + len / 2 - 14], [x + i * 7 - 2, z + len / 2 - 14]], '#f2ead8');
  }
  // Touchdown zone marks + aiming point
  for (const dz of [-len / 2 + 130, -len / 2 + 210, len / 2 - 210, len / 2 - 130]) {
    for (const side of [-1, 1]) {
      poly([[x + side * 13 - 3, z + dz], [x + side * 13 + 3, z + dz],
            [x + side * 13 + 3, z + dz + 42], [x + side * 13 - 3, z + dz + 42]], '#f7f0dc');
    }
  }
  for (let dz = -len / 2 + 80; dz < len / 2 - 60; dz += 76) {
    poly([[x - 1.6, z + dz], [x + 1.6, z + dz], [x + 1.6, z + dz + 38], [x - 1.6, z + dz + 38]], '#f7f0dc');
  }
  for (const side of [-1, 1]) {
    poly([[x + side * (wid / 2 - 2), z - len / 2], [x + side * wid / 2, z - len / 2],
          [x + side * wid / 2, z + len / 2], [x + side * (wid / 2 - 2), z + len / 2]], '#e8dfc8');
  }
  const lamp = (px, py, pz, rMax, col = '255,226,160') => {
    const p = cam.project(px, py, pz);
    if (!p) return;
    const r = clamp(95 * p.s, 1.3, rMax);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.4);
    g.addColorStop(0, `rgba(${col},0.98)`); g.addColorStop(0.35, `rgba(${col},0.45)`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.1, r * 0.42), 0, Math.PI * 2); ctx.fill();
  };
  for (let dz = -len / 2; dz <= len / 2; dz += 75) {
    for (const side of [-1, 1]) lamp(x + side * (wid / 2 + 5), y + 2, z + dz, 6.5);
  }
  // Green threshold / red far-end bars
  for (let i = -4; i <= 4; i++) {
    lamp(x + i * 7, y + 1.5, z + len / 2 + 4, 5, '110,255,170');
    lamp(x + i * 7, y + 1.5, z - len / 2 - 4, 5, '255,110,100');
  }
  if (guidance) {
    for (let i = 1; i <= 7; i++) {
      const on = (Math.floor(t * 2.4) + i) % 7 === 0;
      lamp(x, y + 2, z + len / 2 + i * 52, on ? 8 : 4.5, on ? '255,255,240' : '255,230,180');
    }
    // PAPI lights beside the touchdown zone
    for (let i = 0; i < 4; i++) lamp(x - wid / 2 - 16, y + 2, z + len / 2 - 190 + i * 9, 4.5, i < 2 ? '255,255,240' : '255,90,80');
  }
  // Hangar with lit doorway + windsock
  const hp = cam.project(x + 112, y, z + 120);
  if (hp && hp.z < 3400) {
    const s = hp.s;
    ctx.fillStyle = 'rgba(30,40,30,0.35)';
    ctx.beginPath(); ctx.ellipse(hp.x + 30 * s, hp.y + 3 * s, 58 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    const hg = ctx.createLinearGradient(hp.x - 46 * s, 0, hp.x + 46 * s, 0);
    hg.addColorStop(0, '#7c4034'); hg.addColorStop(0.6, '#a85a44'); hg.addColorStop(1, '#8a4a3a');
    ctx.fillStyle = hg;
    ctx.fillRect(hp.x - 46 * s, hp.y - 32 * s, 92 * s, 32 * s);
    ctx.fillStyle = '#5d3226';
    ctx.beginPath();
    ctx.moveTo(hp.x - 53 * s, hp.y - 32 * s);
    ctx.quadraticCurveTo(hp.x, hp.y - 62 * s, hp.x + 53 * s, hp.y - 32 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98f';
    ctx.fillRect(hp.x - 27 * s, hp.y - 27 * s, 54 * s, 27 * s);
    ctx.fillStyle = 'rgba(60,36,24,0.85)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(hp.x + i * 11 * s - 1.5 * s, hp.y - 27 * s, 3 * s, 27 * s);
  }
  const wp = cam.project(x - 78, y, z + 300);
  if (wp && wp.z < 2600) {
    const s = wp.s, sway = Math.sin(t * 1.8) * 4 * s;
    ctx.strokeStyle = '#e8dfc8'; ctx.lineWidth = Math.max(1, 2.4 * s);
    ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x, wp.y - 34 * s); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f6e3bd' : '#e0523d';
      const x0 = wp.x + i * 9 * s, y0 = wp.y - 34 * s + i * 1.6 * s + sway * (i / 4);
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + 9 * s, y0 + 1.6 * s + sway * 0.2);
      ctx.lineTo(x0 + 9 * s, y0 + (8 - i * 1.4) * s); ctx.lineTo(x0, y0 + (9 - i * 1.4) * s);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawTrees(ctx, cam) {
  const trees = treesNear(cam.p[0], cam.p[2], 2300);
  const drawn = [];
  for (const tr of trees) {
    const p = cam.project(tr.x, tr.h, tr.z);
    if (!p || p.z > 2300 || p.z < 100) continue;
    drawn.push({ p, tr });
  }
  drawn.sort((a, b) => b.p.z - a.p.z);
  for (const { p, tr } of drawn) {
    const hgt = 24 * tr.s * p.s;
    if (hgt < 3) continue;
    const fog = clamp((p.z - 650) / 1900, 0, 0.82);
    // Long dawn shadow stretching west
    ctx.fillStyle = `rgba(28,44,34,${0.17 * (1 - fog)})`;
    ctx.beginPath();
    ctx.ellipse(p.x - hgt * 0.42, p.y + hgt * 0.03, hgt * 0.46, hgt * 0.08, 0.12, 0, Math.PI * 2);
    ctx.fill();
    const trunk = css(mix([74, 50, 36], HAZE, fog));
    ctx.fillStyle = trunk;
    ctx.fillRect(p.x - hgt * 0.028, p.y - hgt * 0.24, hgt * 0.056, hgt * 0.24);
    if (tr.round) {
      const base = [52 + tr.tone * 34, 118 + tr.tone * 40, 58];
      const litC = [104 + tr.tone * 36, 164 + tr.tone * 34, 76];
      ctx.fillStyle = css(mix(base, HAZE, fog));
      for (const [ox, oy, rr] of [[-0.20, -0.52, 0.30], [0.20, -0.55, 0.32], [0, -0.78, 0.36], [0, -0.42, 0.34]]) {
        ctx.beginPath(); ctx.arc(p.x + ox * hgt, p.y + oy * hgt, rr * hgt, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = css(mix(litC, HAZE, fog), 0.9);
      ctx.beginPath(); ctx.arc(p.x + hgt * 0.13, p.y - hgt * 0.82, hgt * 0.20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + hgt * 0.24, p.y - hgt * 0.58, hgt * 0.15, 0, Math.PI * 2); ctx.fill();
    } else {
      const leaf = css(mix([30 + tr.tone * 24, 88 + tr.tone * 32, 50], HAZE, fog));
      const leafLit = css(mix([74 + tr.tone * 32, 142 + tr.tone * 32, 72], HAZE, fog));
      for (let tier = 0; tier < 4; tier++) {
        const tw = hgt * (0.56 - tier * 0.125), ty = p.y - hgt * (0.14 + tier * 0.215);
        ctx.fillStyle = leaf;
        ctx.beginPath();
        ctx.moveTo(p.x - tw / 2, ty);
        ctx.quadraticCurveTo(p.x - tw * 0.18, ty - hgt * 0.20, p.x, ty - hgt * 0.40);
        ctx.quadraticCurveTo(p.x + tw * 0.18, ty - hgt * 0.20, p.x + tw / 2, ty);
        ctx.quadraticCurveTo(p.x, ty + hgt * 0.055, p.x - tw / 2, ty);
        ctx.fill();
        // Sunlit eastern edge of each tier
        ctx.fillStyle = leafLit;
        ctx.beginPath();
        ctx.moveTo(p.x + tw * 0.06, ty - hgt * 0.30);
        ctx.quadraticCurveTo(p.x + tw * 0.20, ty - hgt * 0.16, p.x + tw / 2, ty);
        ctx.quadraticCurveTo(p.x + tw * 0.16, ty + hgt * 0.03, p.x + tw * 0.02, ty - hgt * 0.05);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

export function drawVillage(ctx, cam, t) {
  const items = [];
  for (const hs of HOUSES) {
    const p = cam.project(hs.x, hs.h, hs.z);
    if (p && p.z < 3200 && p.z > 90) items.push({ p, hs });
  }
  items.sort((a, b) => b.p.z - a.p.z);
  const walls = ['#e8dcc4', '#dfc9a8', '#e4cdb8', '#d8cdb4'];
  const roofs = ['#9c4636', '#7c4a3a', '#a85a44', '#6e4438'];
  for (const { p, hs } of items) {
    const s = p.s, wpx = hs.w * s, hpx = hs.ht * s;
    if (wpx < 3) continue;
    const fog = clamp((p.z - 900) / 2600, 0, 0.8);
    ctx.fillStyle = `rgba(28,44,34,${0.28 * (1 - fog)})`;
    ctx.beginPath(); ctx.ellipse(p.x - wpx * 0.5, p.y + 2, wpx * 0.85, hpx * 0.16, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = css(mix([232, 220, 196], HAZE, fog));
    ctx.fillStyle = walls[(hs.tone * 4) | 0];
    ctx.globalAlpha = 1 - fog * 0.55;
    ctx.fillRect(p.x - wpx / 2, p.y - hpx, wpx, hpx);
    ctx.fillStyle = roofs[(hs.tone * 7 | 0) % 4];
    ctx.beginPath();
    ctx.moveTo(p.x - wpx * 0.62, p.y - hpx);
    ctx.lineTo(p.x, p.y - hpx - wpx * 0.34);
    ctx.lineTo(p.x + wpx * 0.62, p.y - hpx);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.95)';
    const win = Math.max(1.2, wpx * 0.13);
    ctx.fillRect(p.x - wpx * 0.30, p.y - hpx * 0.68, win, win * 1.25);
    ctx.fillRect(p.x + wpx * 0.14, p.y - hpx * 0.68, win, win * 1.25);
    ctx.globalAlpha = 1;
  }
  // Lighthouse on the point, beam sweeping
  const lp = cam.project(LIGHTHOUSE.x, LIGHTHOUSE.h, LIGHTHOUSE.z);
  if (lp && lp.z < 5200) {
    const s = lp.s, H = 64 * s, Wd = 15 * s;
    if (H > 6) {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e0523d' : '#f6eede';
        const y0 = lp.y - H * (i / 5), y1 = lp.y - H * ((i + 1) / 5);
        const w0 = Wd * (1 - i * 0.07), w1 = Wd * (1 - (i + 1) * 0.07);
        ctx.beginPath();
        ctx.moveTo(lp.x - w0 / 2, y0); ctx.lineTo(lp.x + w0 / 2, y0);
        ctx.lineTo(lp.x + w1 / 2, y1); ctx.lineTo(lp.x - w1 / 2, y1);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#2c3040';
      ctx.fillRect(lp.x - Wd * 0.42, lp.y - H - 9 * s, Wd * 0.84, 9 * s);
      ctx.beginPath();
      ctx.moveTo(lp.x - Wd * 0.55, lp.y - H - 9 * s);
      ctx.lineTo(lp.x, lp.y - H - 20 * s);
      ctx.lineTo(lp.x + Wd * 0.55, lp.y - H - 9 * s);
      ctx.closePath(); ctx.fill();
      const beamA = t * 0.55;
      const bx = lp.x + Math.cos(beamA) * 340 * s * 8, by = lp.y - H - 4 * s + Math.sin(beamA) * 26 * s;
      const bg = ctx.createLinearGradient(lp.x, lp.y - H, bx, by);
      bg.addColorStop(0, 'rgba(255,240,190,0.34)'); bg.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - H - 8 * s); ctx.lineTo(bx, by - 14 * s);
      ctx.lineTo(bx, by + 14 * s); ctx.lineTo(lp.x, lp.y - H);
      ctx.closePath(); ctx.fill();
      const lg = ctx.createRadialGradient(lp.x, lp.y - H - 4 * s, 0, lp.x, lp.y - H - 4 * s, 26 * s);
      lg.addColorStop(0, 'rgba(255,244,200,0.95)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lp.x, lp.y - H - 4 * s, 26 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sailboats with wakes
  for (const b of BOATS) {
    const p = cam.project(b.x, WATER_Y, b.z);
    if (!p || p.z > 3600 || p.z < 120) continue;
    const s = p.s;
    ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath();
    ctx.moveTo(p.x - Math.sin(b.rot) * 60 * s, p.y + Math.cos(b.rot) * 14 * s);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = '#f6eede';
    ctx.beginPath();
    ctx.moveTo(p.x - 16 * s, p.y); ctx.lineTo(p.x + 18 * s, p.y);
    ctx.lineTo(p.x + 11 * s, p.y + 6 * s); ctx.lineTo(p.x - 10 * s, p.y + 6 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 2 * s); ctx.lineTo(p.x, p.y - 34 * s); ctx.lineTo(p.x + 17 * s, p.y - 2 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.moveTo(p.x - 2 * s, p.y - 2 * s); ctx.lineTo(p.x - 2 * s, p.y - 28 * s); ctx.lineTo(p.x - 13 * s, p.y - 2 * s);
    ctx.closePath(); ctx.fill();
  }
}

export function drawBalloons(ctx, cam, t) {
  const palettes = [
    ['#e0523d', '#f6e3bd', '#2c6e8a'], ['#7a4a9e', '#ffd166', '#e07a7e'],
    ['#2c8a6e', '#f6e3bd', '#e0523d'],
  ];
  for (const b of BALLOONS) {
    const bobY = b.y + Math.sin(t * 0.24 + b.x) * 9;
    const p = cam.project(b.x, bobY, b.z);
    if (!p || p.z > 6000 || p.z < 200) continue;
    const R = 46 * b.s * p.s;
    if (R < 5) continue;
    const cols = palettes[b.hue];
    ctx.save();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, R * 0.86, R, 0, 0, Math.PI * 2); ctx.clip();
    for (let i = -4; i < 5; i++) {
      ctx.fillStyle = cols[((i % 3) + 3) % 3];
      const x0 = p.x + i * R * 0.24;
      ctx.fillRect(x0, p.y - R, R * 0.24, R * 2);
    }
    const shade = ctx.createLinearGradient(p.x - R, 0, p.x + R, 0);
    shade.addColorStop(0, 'rgba(30,20,60,0.42)');
    shade.addColorStop(0.55, 'rgba(255,220,180,0.05)');
    shade.addColorStop(1, 'rgba(255,196,140,0.34)');
    ctx.fillStyle = shade;
    ctx.fillRect(p.x - R, p.y - R, R * 2, R * 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(40,32,44,0.7)'; ctx.lineWidth = Math.max(1, R * 0.03);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + side * R * 0.42, p.y + R * 0.82);
      ctx.lineTo(p.x + side * R * 0.20, p.y + R * 1.42);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5c38';
    ctx.fillRect(p.x - R * 0.24, p.y + R * 1.42, R * 0.48, R * 0.34);
    ctx.fillStyle = 'rgba(255,170,90,0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y + R * 1.30, R * 0.10, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawRings(ctx, cam, nextIdx, t, beacon = true) {
  const order = RINGS.map((r, i) => ({ r, i, d: Math.hypot(r.x - cam.p[0], r.z - cam.p[2]) }))
    .sort((a, b) => b.d - a.d);
  for (const { r, i } of order) {
    if (i < nextIdx) continue;
    const c = cam.project(r.x, r.y, r.z);
    if (!c) continue;
    const isNext = i === nextIdx;
    const pulse = isNext ? 1 + Math.sin(t * 3.2) * 0.04 : 1;
    const rad = RING_R * c.s * pulse;
    if (rad < 2) continue;
    if (isNext && beacon) {
      const top = cam.project(r.x, r.y + 950, r.z);
      const bot = cam.project(r.x, Math.max(terrainH(r.x, r.z), WATER_Y), r.z);
      if (top && bot) {
        const g = ctx.createLinearGradient(0, top.y, 0, bot.y);
        g.addColorStop(0, 'rgba(255,210,110,0)');
        g.addColorStop(0.55, 'rgba(255,205,100,0.26)');
        g.addColorStop(1, 'rgba(255,180,90,0.05)');
        ctx.fillStyle = g;
        const bw = Math.max(4, rad * 0.30);
        ctx.fillRect(c.x - bw / 2, top.y, bw, bot.y - top.y);
        // Ground glow pool under the ring
        const gg = ctx.createRadialGradient(bot.x, bot.y, 0, bot.x, bot.y, rad * 1.5);
        gg.addColorStop(0, 'rgba(255,206,110,0.34)'); gg.addColorStop(1, 'rgba(255,206,110,0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.ellipse(bot.x, bot.y, rad * 1.5, rad * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Translucent energy disc inside the next ring
    if (isNext && rad > 10) {
      const dg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
      dg.addColorStop(0, 'rgba(255,226,160,0.05)');
      dg.addColorStop(0.78, 'rgba(255,210,120,0.10)');
      dg.addColorStop(1, 'rgba(255,200,100,0.20)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(c.x, c.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = isNext ? 'rgba(255,196,80,0.95)' : 'rgba(120,220,255,0.7)';
    ctx.shadowBlur = isNext ? 38 : 15;
    ctx.strokeStyle = isNext ? '#ffd166' : 'rgba(140,225,255,0.78)';
    ctx.lineWidth = clamp(rad * 0.14, 2, 28);
    ctx.beginPath(); ctx.arc(c.x, c.y, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // Inner bright rim + rotating chevron ticks
    ctx.strokeStyle = isNext ? '#fff6da' : 'rgba(220,245,255,0.85)';
    ctx.lineWidth = clamp(rad * 0.045, 1, 8);
    ctx.beginPath(); ctx.arc(c.x, c.y, rad * 0.92, 0, Math.PI * 2); ctx.stroke();
    if (rad > 16) {
      ctx.fillStyle = isNext ? '#ffe9b0' : 'rgba(190,235,255,0.9)';
      const n = 12, rot = t * (isNext ? 0.55 : 0.22);
      for (let k = 0; k < n; k++) {
        const a = rot + (k / n) * Math.PI * 2;
        const sx = c.x + Math.cos(a) * rad * 1.10, sy = c.y + Math.sin(a) * rad * 1.10;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(a + Math.PI / 2);
        const cs = clamp(rad * 0.075, 2, 11);
        ctx.beginPath();
        ctx.moveTo(-cs, cs * 0.6); ctx.lineTo(0, -cs * 0.7); ctx.lineTo(cs, cs * 0.6);
        ctx.lineTo(0, cs * 0.05); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (isNext && rad > 14) {
      for (let k = 0; k < 14; k++) {
        const a = t * 1.9 + (k / 14) * Math.PI * 2;
        const rr = rad * (1 + Math.sin(t * 3 + k) * 0.05);
        ctx.fillStyle = '#fff7dd';
        ctx.beginPath();
        ctx.arc(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, clamp(rad * 0.034, 1.4, 5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(30,26,40,0.62)';
      ctx.beginPath(); ctx.arc(c.x, c.y - rad - 24, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), c.x, c.y - rad - 23);
    }
  }
}

// Plane ground shadow: a soft dark silhouette on the terrain below.
export function drawPlaneShadow(ctx, cam, x, y, z, roll) {
  const gy = Math.max(terrainH(x, z), WATER_Y);
  const alt = y - gy;
  if (alt > 620) return;
  const p = cam.project(x - alt * 0.55, gy + 1.2, z + alt * 0.30);
  if (!p) return;
  const s = clamp(26 * p.s * (1 + alt / 900), 4, 90);
  ctx.fillStyle = `rgba(24,36,30,${clamp(0.42 - alt / 1600, 0.08, 0.42)})`;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-roll * 0.5);
  ctx.beginPath(); ctx.ellipse(0, 0, s * 1.9, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.34, s * 0.95, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Warm grade + vignette over the whole frame.
export function drawGrade(ctx, w, h) {
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, 'rgba(40,20,40,0)');
  vg.addColorStop(1, 'rgba(34,18,44,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  const warm = ctx.createLinearGradient(0, 0, w, h);
  warm.addColorStop(0, 'rgba(255,170,110,0.05)');
  warm.addColorStop(0.6, 'rgba(255,150,110,0)');
  warm.addColorStop(1, 'rgba(70,60,140,0.06)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, w, h);
}
