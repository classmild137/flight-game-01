// Skyward Rings — Dawn Patrol: deterministic valley world.
// Coordinates: x east, y up (metres), z south. Heading 0 = north (-z).
export const WATER_Y = 6;
export const RUNWAY = { x: 1500, z: 900, len: 900, wid: 60, hdg: 0, y: 14 };
// Eight rings sweep a dawn circuit: north over the lake, west along the
// ridge, south down the valley, then east home toward the coastal strip.
export const RINGS = [
  { x: 1500, y: 300, z: -200 }, { x: 900, y: 380, z: -1100 },
  { x: -100, y: 460, z: -1500 }, { x: -1100, y: 420, z: -900 },
  { x: -1500, y: 340, z: 100 }, { x: -900, y: 300, z: 1000 },
  { x: 100, y: 320, z: 1400 }, { x: 1000, y: 280, z: 1500 },
];
export const RING_R = 62;
const PEAKS = [
  [-2100, -1900, 620, 1500], [-600, -2400, 540, 1300], [1300, -2300, 470, 1200],
  [-2600, -300, 560, 1400], [-2400, 1300, 480, 1300], [2600, -900, 380, 1300],
  [300, 2600, 420, 1500], [-1500, 2400, 500, 1400], [2800, 1600, 300, 1200],
];
function smooth(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
export function terrainH(x, z) {
  let h = 26 + 34 * Math.sin(x * 0.00055 + 1.7) * Math.cos(z * 0.00048 - 0.6)
    + 16 * Math.sin(x * 0.0016 - z * 0.0011) + 7 * Math.sin(x * 0.004 + z * 0.003);
  for (const [px, pz, ph, pr] of PEAKS) {
    const d2 = ((x - px) ** 2 + (z - pz) ** 2) / (pr * pr);
    if (d2 < 4) h += ph * Math.exp(-d2 * 1.6);
  }
  // Lake basin north-east of the strip.
  const lake = Math.exp(-(((x - 1250) / 780) ** 2 + ((z + 750) / 620) ** 2));
  h = h * (1 - lake * 0.92) - lake * 26;
  // Flatten a coastal shelf for the runway.
  const rd = Math.max(Math.abs(x - RUNWAY.x) - 190, Math.abs(z - RUNWAY.z) - 620, 0);
  const flat = 1 - smooth(0, 520, rd);
  h = h * (1 - flat) + RUNWAY.y * flat;
  // Gentle approach corridor south of the strip.
  const corr = (1 - smooth(170, 460, Math.abs(x - RUNWAY.x)))
    * smooth(300, 700, z) * (1 - smooth(2300, 2900, z));
  h = h * (1 - corr * 0.85) + 18 * corr * 0.85;
  return h;
}
export function riverDist(x, z) {
  // Winding river running south through the valley floor.
  const cx = -350 + 420 * Math.sin(z * 0.0009 + 0.8) + 140 * Math.sin(z * 0.0026);
  return Math.abs(x - cx);
}
export function hash2(a, b) {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
// Pine trees on a jittered lattice, kept off water, peaks and the strip.
export function treesNear(cx, cz, radius) {
  const out = [], step = 95;
  const x0 = Math.floor((cx - radius) / step), x1 = Math.ceil((cx + radius) / step);
  const z0 = Math.floor((cz - radius) / step), z1 = Math.ceil((cz + radius) / step);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const r = hash2(i, j);
    if (r > 0.30) continue;
    const x = i * step + (hash2(i + 99, j) - 0.5) * 60;
    const z = j * step + (hash2(i, j + 57) - 0.5) * 60;
    const h = terrainH(x, z);
    if (h < WATER_Y + 4 || h > 300) continue;
    if (Math.abs(x - RUNWAY.x) < 175 && z > 250 && z < 2650) continue;
    if (riverDist(x, z) < 26) continue;
    out.push({ x, z, h, s: 0.75 + r * 0.9, tone: hash2(i + 7, j + 3) });
  }
  return out;
}
export const CLOUDS = Array.from({ length: 46 }, (_, i) => ({
  x: (hash2(i, 11) - 0.5) * 9000, z: (hash2(i, 23) - 0.5) * 9000,
  y: 640 + hash2(i, 37) * 420, s: 260 + hash2(i, 41) * 520, tone: hash2(i, 53),
}));
export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.wid / 2 + 8
    && Math.abs(z - RUNWAY.z) <= RUNWAY.len / 2;
}
export function ringPassed(px, py, pz, ring) {
  const dx = px - ring.x, dy = py - ring.y, dz = pz - ring.z;
  return dx * dx + dy * dy + dz * dz < RING_R * RING_R;
}
export function landingGrade(vsFpm, speedKt, centreOff) {
  if (vsFpm < -650 || speedKt > 105) return null; // too hard / too fast: crash
  const score = 100 - Math.abs(vsFpm + 180) / 9 - Math.max(0, speedKt - 72)
    - Math.abs(centreOff) * 0.9;
  if (score >= 88) return 'GREASED IT';
  if (score >= 72) return 'SMOOTH';
  if (score >= 52) return 'FIRM';
  return 'ARRIVED';
}
