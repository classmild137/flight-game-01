// Skyward Rings — Dawn Patrol v2: deterministic dawn-valley world.
// Coordinates: x east, y up (metres), z south. Heading 0 = north (-z).
// A lake and a coastal sea to the east, a river through the valley floor,
// snow peaks ringing the horizon, a village by the strip, and eight rings
// sweeping a circuit that ends back at the coastal runway.
export const WATER_Y = 6;
export const RUNWAY = { x: 1500, z: 900, len: 900, wid: 60, hdg: 0, y: 14 };
export const RINGS = [
  { x: 1500, y: 300, z: -200 }, { x: 900, y: 380, z: -1100 },
  { x: -100, y: 460, z: -1500 }, { x: -1100, y: 420, z: -900 },
  { x: -1500, y: 340, z: 100 }, { x: -900, y: 300, z: 1000 },
  { x: 100, y: 320, z: 1400 }, { x: 1000, y: 280, z: 1500 },
];
export const RING_R = 62;
const PEAKS = [
  [-2100, -1900, 680, 1500], [-600, -2400, 600, 1300], [1100, -2500, 520, 1250],
  [-2600, -300, 620, 1400], [-2400, 1300, 540, 1300], [300, 2700, 470, 1500],
  [-1500, 2500, 560, 1400], [-2900, 2600, 480, 1300], [1900, -2900, 430, 1150],
];
// Two wooded islands in the lake, one rocky islet off the coast.
const ISLANDS = [
  [1050, -820, 95, 300], [1520, -520, 70, 230], [2650, -350, 120, 380],
];
function smooth(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
export function terrainH(x, z) {
  let h = 26 + 34 * Math.sin(x * 0.00055 + 1.7) * Math.cos(z * 0.00048 - 0.6)
    + 16 * Math.sin(x * 0.0016 - z * 0.0011) + 7 * Math.sin(x * 0.004 + z * 0.003)
    + 3.5 * Math.sin(x * 0.011 + z * 0.007) * Math.cos(z * 0.009 - x * 0.005);
  for (const [px, pz, ph, pr] of PEAKS) {
    const d2 = ((x - px) ** 2 + (z - pz) ** 2) / (pr * pr);
    if (d2 < 4) h += ph * Math.exp(-d2 * 1.6);
  }
  // Lake basin north-east of the strip.
  const lake = Math.exp(-(((x - 1250) / 780) ** 2 + ((z + 750) / 620) ** 2));
  h = h * (1 - lake * 0.92) - lake * 26;
  // Coastal sea to the east: the land shelves down through a sandy shore.
  const sea = smooth(2350, 3250, x + 260 * Math.sin(z * 0.0007 + 1.2));
  h = h * (1 - sea) - 24 * sea;
  for (const [ix, iz, ih, ir] of ISLANDS) {
    const d2 = ((x - ix) ** 2 + (z - iz) ** 2) / (ir * ir);
    if (d2 < 3) h += ih * Math.exp(-d2 * 1.9);
  }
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
  const cx = -350 + 420 * Math.sin(z * 0.0009 + 0.8) + 140 * Math.sin(z * 0.0026);
  return Math.abs(x - cx);
}
export function hash2(a, b) {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
// Trees on a jittered lattice: pines on the slopes, round canopies in the
// valley, kept off water, peaks, fields' centres and the strip.
export function treesNear(cx, cz, radius) {
  const out = [], step = 72;
  const x0 = Math.floor((cx - radius) / step), x1 = Math.ceil((cx + radius) / step);
  const z0 = Math.floor((cz - radius) / step), z1 = Math.ceil((cz + radius) / step);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const r = hash2(i, j);
    if (r > 0.42) continue;
    const x = i * step + (hash2(i + 99, j) - 0.5) * 52;
    const z = j * step + (hash2(i, j + 57) - 0.5) * 52;
    const h = terrainH(x, z);
    if (h < WATER_Y + 3.5 || h > 330) continue;
    if (Math.abs(x - RUNWAY.x) < 185 && z > 220 && z < 2700) continue;
    if (riverDist(x, z) < 30) continue;
    // Valley floor is farmland: trees hug field edges there.
    if (h < 70 && hash2(Math.floor(x / 340), Math.floor(z / 340)) > 0.45 && r > 0.13) continue;
    out.push({
      x, z, h, s: 0.8 + r * 1.05, tone: hash2(i + 7, j + 3),
      round: h < 130 && hash2(i + 31, j + 17) > 0.55,
    });
  }
  return out;
}
export const CLOUDS = Array.from({ length: 64 }, (_, i) => ({
  x: (hash2(i, 11) - 0.5) * 11000, z: (hash2(i, 23) - 0.5) * 11000,
  y: 600 + hash2(i, 37) * 520, s: 300 + hash2(i, 41) * 640, tone: hash2(i, 53),
}));
// Village houses with lit windows, clustered west of the strip and along
// the lake's south shore; a lighthouse on the coastal point.
export const HOUSES = (() => {
  const out = [];
  for (let i = 0; i < 34; i++) {
    const shore = i >= 22;
    const x = shore ? 700 + hash2(i, 71) * 950 : 1010 + hash2(i, 71) * 300;
    const z = shore ? -60 + hash2(i, 83) * 190 : 480 + hash2(i, 83) * 820;
    const h = terrainH(x, z);
    if (h < WATER_Y + 3) continue;
    out.push({ x, z, h, w: 15 + hash2(i, 91) * 13, d: 13 + hash2(i, 97) * 10,
      ht: 8 + hash2(i, 103) * 6, tone: hash2(i, 109), rot: hash2(i, 113) * 0.9 - 0.45 });
  }
  return out;
})();
export const LIGHTHOUSE = { x: 2280, z: -1180 };
LIGHTHOUSE.h = terrainH(LIGHTHOUSE.x, LIGHTHOUSE.z);
// Hot-air balloons drifting over the valley, sailboats on the water.
export const BALLOONS = [
  { x: 350, y: 560, z: -1750, s: 1.15, hue: 0 },
  { x: -1750, y: 500, z: -250, s: 0.95, hue: 1 },
  { x: 2050, y: 640, z: 650, s: 0.8, hue: 2 },
];
export const BOATS = [
  { x: 1330, z: -880, rot: 0.7 }, { x: 980, z: -560, rot: -0.4 },
  { x: 2520, z: 250, rot: 1.9 },
];
export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.wid / 2 + 8
    && Math.abs(z - RUNWAY.z) <= RUNWAY.len / 2;
}
export function ringPassed(px, py, pz, ring) {
  const dx = px - ring.x, dy = py - ring.y, dz = pz - ring.z;
  return dx * dx + dy * dy + dz * dz < RING_R * RING_R;
}
export function landingGrade(vsFpm, speedKt, centreOff) {
  if (vsFpm < -650 || speedKt > 105) return null;
  const score = 100 - Math.abs(vsFpm + 180) / 9 - Math.max(0, speedKt - 72)
    - Math.abs(centreOff) * 0.9;
  if (score >= 88) return 'GREASED IT';
  if (score >= 72) return 'SMOOTH';
  if (score >= 52) return 'FIRM';
  return 'ARRIVED';
}
