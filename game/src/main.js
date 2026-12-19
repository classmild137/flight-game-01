// Skyward Rings — Dawn Patrol. Fly 8 rings over a dawn valley, then land.
import { terrainH, RINGS, RUNWAY, WATER_Y, onRunway, ringPassed, landingGrade } from './world.js';
import { Camera, drawSky, drawTerrain, drawRunway, drawTrees, drawRings } from './render.js';
import { drawPlane } from './plane.js';
import { drawHUD, drawCockpit, fmtTime } from './hud.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const D2R = Math.PI / 180;
const sound = new Sound();

let W = 1280, H = 720;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize); resize();

const S = {
  mode: 'title', // title | play | pause | win | crash
  x: 1500, y: 320, z: 1750, hdg: 0, pitch: 0.02, roll: 0,
  speedKt: 118, throttle: 0.72, vsFpm: 0, t: 0, elapsed: 0,
  nextRing: 0, score: 0, cockpit: false, muted: false,
  stall: false, overspeed: false, lowAlt: false,
  targetDist: 0, targetDx: 0, targetDz: -1,
  flash: 0, flashText: '', grade: '', crashReason: '', shake: 0,
  best: Number(localStorage.getItem('skyward-best') || 0),
};
function reset() {
  Object.assign(S, {
    mode: 'play', x: 1500, y: 320, z: 1750, hdg: 0, pitch: 0.02, roll: 0,
    speedKt: 118, throttle: 0.72, vsFpm: 0, elapsed: 0, nextRing: 0,
    score: 0, flash: 0, grade: '', crashReason: '', shake: 0,
  });
  announce('Dawn patrol started. Fly through ring 1.');
}
function announce(m) { statusEl.textContent = m; }

// ---- Staged screenshot states (real renders of the game's own code) ----
function stage(name) {
  S.t = 12.4;
  if (name === 'title') {
    S.mode = 'title';
    Object.assign(S, { x: 1080, y: 300, z: 420, hdg: 0.42, pitch: 0.04, roll: 0.26, speedKt: 122, throttle: 0.74, nextRing: 0, score: 0, elapsed: 0 });
  } else if (name === 'rings' || name === 'cover') {
    // Chase view closing on ring 3 over the ridge, two rings banked.
    const r = RINGS[1];
    S.mode = 'play';
    Object.assign(S, { x: r.x + 330, y: r.y - 72, z: r.z + 470, hdg: Math.atan2(r.x - (r.x + 330), -(r.z - (r.z + 470))) - 0.21, pitch: 0.07, roll: 0.34, speedKt: 126, throttle: 0.78, nextRing: 1, score: 1250, elapsed: 41 });
  } else if (name === 'cockpit') {
    const r = RINGS[0];
    S.mode = 'play'; S.cockpit = true;
    Object.assign(S, { x: r.x - 60, y: r.y + 18, z: r.z + 640, hdg: 0.06, pitch: 0.0, roll: -0.14, speedKt: 121, throttle: 0.76, nextRing: 0, score: 0, elapsed: 21 });
  } else if (name === 'landing') {
    S.mode = 'play';
    Object.assign(S, { x: RUNWAY.x - 270, y: 132, z: RUNWAY.z + 880, hdg: 0.16, pitch: -0.04, roll: 0.1, speedKt: 79, throttle: 0.34, nextRing: 8, score: 9600, elapsed: 246 });
  }
  updateTarget();
}
function updateTarget() {
  const tgt = S.nextRing < RINGS.length ? RINGS[S.nextRing] : RUNWAY;
  S.targetDx = tgt.x - S.x; S.targetDz = tgt.z - S.z;
  S.targetDist = Math.hypot(S.targetDx, S.targetDz, (tgt.y ?? 14) - S.y);
}

// ---- Input ----
const keys = new Set();
let mouseSteer = null;
window.addEventListener('keydown', (e) => {
  sound.start();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'c') S.cockpit = !S.cockpit;
  if (k === 'm') { S.muted = !S.muted; sound.muted = S.muted; }
  if (k === 'p' || k === 'escape') {
    if (S.mode === 'play') S.mode = 'pause';
    else if (S.mode === 'pause') S.mode = 'play';
  }
  if (k === 'enter' || k === ' ') {
    if (S.mode === 'title' || S.mode === 'win' || S.mode === 'crash') reset();
  }
  if (k === 'r' && (S.mode === 'crash' || S.mode === 'win')) reset();
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  sound.start();
  if (S.mode === 'title' || S.mode === 'win' || S.mode === 'crash') { reset(); return; }
  mouseSteer = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointermove', (e) => {
  if (mouseSteer) { mouseSteer.x = e.clientX; mouseSteer.y = e.clientY; }
});
window.addEventListener('pointerup', () => { mouseSteer = null; });

function step(dt) {
  S.t += dt;
  if (S.mode === 'title') {
    // Slow orbit for the briefing backdrop.
    const a = S.t * 0.07;
    S.x = 300 + Math.cos(a) * 1500; S.z = Math.sin(a) * 1500;
    S.y = 430 + Math.sin(S.t * 0.23) * 40;
    S.hdg = Math.atan2(-Math.sin(a), -Math.cos(a)) + Math.PI;
    S.roll = 0.24; S.pitch = 0.02; S.speedKt = 122;
    updateTarget();
    return;
  }
  if (S.mode !== 'play') return;
  S.elapsed += dt;
  // Controls
  let pitchIn = 0, rollIn = 0;
  if (keys.has('arrowup') || keys.has('w')) pitchIn -= 1;   // push: nose down
  if (keys.has('arrowdown') || keys.has('s')) pitchIn += 1; // pull: nose up
  if (keys.has('arrowleft') || keys.has('a')) rollIn -= 1;
  if (keys.has('arrowright') || keys.has('d')) rollIn += 1;
  if (mouseSteer) {
    rollIn += clamp((mouseSteer.x / W - 0.5) * 2.4, -1, 1);
    pitchIn += clamp((0.5 - mouseSteer.y / H) * 2.2, -1, 1);
  }
  if (keys.has('shift') || keys.has('r')) S.throttle = clamp(S.throttle + dt * 0.55, 0, 1);
  if (keys.has('control') || keys.has('f')) S.throttle = clamp(S.throttle - dt * 0.55, 0, 1);
  const brake = keys.has(' ');
  const targetRoll = clamp(rollIn, -1, 1) * 0.95;
  S.roll += (targetRoll - S.roll) * Math.min(1, dt * 3.2);
  S.pitch = clamp(S.pitch + pitchIn * dt * 0.4, -0.52, 0.46);
  if (!pitchIn) S.pitch += (0.01 - S.pitch) * dt * 0.32; // gentle stability
  S.stall = S.speedKt < 56;
  if (S.stall) { S.pitch = clamp(S.pitch - dt * 0.5, -0.55, 0.46); if (Math.floor(S.t * 2) !== Math.floor((S.t - dt) * 2)) sound.beep(); }
  S.overspeed = S.speedKt > 172;
  S.shake = S.overspeed ? 3.2 : S.stall ? 1.6 : 0;
  // Flight model (arcade-honest): thrust, drag, gravity along flight path.
  const targetKt = 34 + S.throttle * 138 - Math.sin(S.pitch) * 95 - (brake ? 34 : 0);
  S.speedKt += (targetKt - S.speedKt) * Math.min(1, dt * 0.55);
  S.speedKt = clamp(S.speedKt, 28, 196);
  S.hdg += Math.tan(S.roll) * (9.81 / Math.max(18, S.speedKt * 0.514)) * dt * 0.92;
  const v = S.speedKt * 0.514;
  const prevY = S.y;
  S.x += Math.sin(S.hdg) * Math.cos(S.pitch) * v * dt;
  S.z += -Math.cos(S.hdg) * Math.cos(S.pitch) * v * dt;
  S.y += Math.sin(S.pitch) * v * dt - (S.stall ? 7.5 * dt : 0);
  S.y = Math.min(S.y, 1500);
  S.vsFpm = dt > 0 ? ((S.y - prevY) / dt) * 196.85 : 0;
  S.lowAlt = S.y - Math.max(terrainH(S.x, S.z), WATER_Y) < 90;
  updateTarget();
  // Ring capture
  if (S.nextRing < RINGS.length && ringPassed(S.x, S.y, S.z, RINGS[S.nextRing])) {
    S.nextRing++;
    const bonus = 1000 + Math.max(0, 300 - Math.floor(S.elapsed));
    S.score += bonus;
    S.flash = 1.6;
    S.flashText = S.nextRing >= 8 ? 'ALL RINGS! NOW LAND ON THE STRIP ✈' : `RING ${S.nextRing} ✓  +${bonus}`;
    sound.chime();
    announce(S.flashText);
    updateTarget();
  }
  if (S.flash > 0) S.flash -= dt;
  // Ground contact: landing, ditching, or crash.
  const ground = Math.max(terrainH(S.x, S.z), WATER_Y);
  if (S.y <= ground + 2.2) {
    if (onRunway(S.x, S.z) && S.nextRing >= 8) {
      const grade = landingGrade(S.vsFpm, S.speedKt, S.x - RUNWAY.x);
      if (grade) {
        S.mode = 'win'; S.grade = grade; S.y = RUNWAY.y + 2.2;
        S.score += grade === 'GREASED IT' ? 2500 : grade === 'SMOOTH' ? 1800 : grade === 'FIRM' ? 1100 : 600;
        S.score += Math.max(0, 1800 - Math.floor(S.elapsed) * 4);
        if (S.score > S.best) { S.best = S.score; localStorage.setItem('skyward-best', String(S.best)); }
        sound.thud(); sound.fanfare();
        announce(`Landed. ${grade}. Score ${S.score}.`);
        return;
      }
      crash('You slammed it in — flare gentler, under 105 kt.');
    } else if (onRunway(S.x, S.z)) {
      crash('Down on the strip, but the rings are still waiting. Patrol first!');
    } else if (ground <= WATER_Y + 0.5) {
      crash('Ditched in the lake. The dawn patrol fishes you out, soggy.');
    } else {
      crash('Terrain wins this round. Watch the altitude tape.');
    }
  }
  sound.update(S.throttle, S.speedKt, true);
}
function crash(reason) {
  S.mode = 'crash'; S.crashReason = reason; S.shake = 9;
  sound.crash(); sound.update(0, 0, false);
  announce('Crashed. ' + reason);
}

// ---- Drawing ----
const cam = new Camera(W, H);
function draw() {
  cam.w = W; cam.h = H; cam.f = H * 1.05;
  const shakeX = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  const shakeY = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  if (S.cockpit && S.mode !== 'title') {
    cam.set(S.x, S.y + 2, S.z, S.hdg, S.pitch - 0.02, S.roll * 0.92);
  } else if (S.mode === 'title') {
    const bx = S.x - Math.sin(S.hdg) * 95, bz = S.z + Math.cos(S.hdg) * 95;
    cam.set(bx, S.y + 26, bz, S.hdg + 0.12, -0.06, S.roll * 0.5);
  } else {
    const back = 118, up = 34;
    const bx = S.x - Math.sin(S.hdg) * Math.cos(S.pitch) * back;
    const bz = S.z + Math.cos(S.hdg) * Math.cos(S.pitch) * back;
    cam.set(bx, S.y + up - Math.sin(S.pitch) * back * 0.55, bz,
      S.hdg, S.pitch * 0.72 - 0.045, S.roll * 0.55);
  }
  drawSky(ctx, W, H, cam, S.t);
  drawTerrain(ctx, cam);
  drawTrees(ctx, cam);
  drawRunway(ctx, cam, S.t, S.nextRing >= 8);
  drawRings(ctx, cam, S.nextRing, S.t);
  if (S.cockpit && S.mode !== 'title') {
    drawCockpit(ctx, W, H, S, S.t);
    drawHUD(ctx, W, H, S);
  } else {
    const planeScale = clamp(H / 720, 0.7, 1.25);
    drawPlane(ctx, W / 2, S.mode === 'title' ? H * 0.465 : H * 0.585, planeScale, S.roll, S.pitch, S.t, S.throttle);
    if (S.mode !== 'title') drawHUD(ctx, W, H, S);
  }
  if (S.flash > 0 && S.mode === 'play') {
    ctx.globalAlpha = clamp(S.flash, 0, 1);
    ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,20,38,0.55)';
    const tw = ctx.measureText(S.flashText).width + 56;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, H * 0.3 - 30, tw, 60, 14); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(S.flashText, W / 2, H * 0.3 + 1);
    ctx.globalAlpha = 1;
  }
  if (S.mode === 'title') drawTitle();
  if (S.mode === 'pause') overlay('PAUSED', 'P or Esc to resume · C cockpit · M mute');
  if (S.mode === 'win') drawEnd(true);
  if (S.mode === 'crash') drawEnd(false);
  ctx.restore();
}
function panelBox(wBox, hBox) { return panelBoxAt(wBox, hBox, H / 2); }
function panelBoxAt(wBox, hBox, centreY) {
  const x = W / 2 - wBox / 2, y = centreY - hBox / 2;
  ctx.fillStyle = 'rgba(14,18,36,0.78)';
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, wBox, hBox, 20); ctx.fill(); ctx.stroke();
  return { x, y };
}
function drawTitle() {
  ctx.fillStyle = 'rgba(20,16,44,0.28)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('SKYWARD RINGS', W / 2 + 3, H * 0.2 + 3);
  const g = ctx.createLinearGradient(0, H * 0.12, 0, H * 0.24);
  g.addColorStop(0, '#fff3d6'); g.addColorStop(0.55, '#ffd166'); g.addColorStop(1, '#ff9a6a');
  ctx.fillStyle = g;
  ctx.fillText('SKYWARD RINGS', W / 2, H * 0.2);
  ctx.font = 'bold 27px system-ui, sans-serif'; ctx.fillStyle = '#ffe9c4';
  ctx.fillText('—  D A W N   P A T R O L  —', W / 2, H * 0.2 + 48);
  const { y } = panelBoxAt(660, 252, H * 0.765);
  const cy = y + 252 / 2;
  ctx.font = '19px system-ui, sans-serif'; ctx.fillStyle = '#f4ead2';
  const lines = [
    'Eight golden rings hang over the valley at first light.',
    'Thread them all, then bring her home to the coastal strip.',
    '',
    '← → / A D  bank      ↑ ↓ / W S  pitch (pull = climb)',
    'Shift / R  throttle up    Ctrl / F  throttle down    Space  brake',
    'Drag mouse to steer · C cockpit · P pause · M mute',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, cy - 78 + i * 30));
  const pulse = 0.75 + Math.sin(S.t * 3.4) * 0.25;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.fillText('▶  PRESS ENTER OR CLICK TO FLY', W / 2, cy + 108);
  if (S.best) {
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillStyle = '#aef0c0';
    ctx.fillText(`BEST PATROL  ${S.best}`, W / 2, H - 34);
  }
}
function overlay(title, sub) {
  ctx.fillStyle = 'rgba(12,14,30,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(title, W / 2, H / 2 - 14);
  ctx.font = '19px system-ui, sans-serif'; ctx.fillStyle = '#f4ead2';
  ctx.fillText(sub, W / 2, H / 2 + 34);
}
function drawEnd(won) {
  ctx.fillStyle = won ? 'rgba(30,26,10,0.34)' : 'rgba(40,10,10,0.45)';
  ctx.fillRect(0, 0, W, H);
  const { y } = panelBox(640, 330);
  const cy = y + 165;
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = won ? '#ffd166' : '#ff8a7a';
  ctx.fillText(won ? 'PATROL COMPLETE ✈' : 'DOWN IN THE VALLEY', W / 2, cy - 104);
  ctx.font = '20px system-ui, sans-serif'; ctx.fillStyle = '#f4ead2';
  if (won) {
    ctx.fillText(`Touchdown: ${S.grade}`, W / 2, cy - 56);
    const par = S.elapsed < 210 ? 'under par — the valley salutes you'
      : S.elapsed < 300 ? 'on par for the dawn patrol'
      : 'a leisurely patrol, but home safe';
    ctx.fillText(`Rings 8/8 · Time ${fmtTime(S.elapsed)} · ${par}`, W / 2, cy - 22);
  } else {
    ctx.fillText(S.crashReason, W / 2, cy - 52);
    ctx.fillText(`Rings ${S.nextRing}/8 · Time ${fmtTime(S.elapsed)}`, W / 2, cy - 18);
  }
  ctx.font = 'bold 40px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`SCORE  ${S.score}`, W / 2, cy + 36);
  if (S.best) {
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#aef0c0';
    ctx.fillText(`BEST  ${S.best}`, W / 2, cy + 72);
  }
  const pulse = 0.75 + Math.sin(S.t * 3.4) * 0.25;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.fillText('ENTER / CLICK — FLY AGAIN', W / 2, cy + 122);
}

// ---- Self-test hook (scripted checks run headless by the builder) ----
window.__skyward = {
  state: S,
  test() {
    const out = [];
    out.push(['ring-centre passes', ringPassed(RINGS[0].x, RINGS[0].y, RINGS[0].z, RINGS[0]) === true]);
    out.push(['far point misses', ringPassed(0, 900, 0, RINGS[0]) === false]);
    out.push(['greased landing', landingGrade(-170, 74, 2) === 'GREASED IT']);
    out.push(['hard landing rejected', landingGrade(-900, 80, 0) === null]);
    out.push(['fast landing rejected', landingGrade(-180, 130, 0) === null]);
    out.push(['runway contains centre', onRunway(RUNWAY.x, RUNWAY.z) === true]);
    out.push(['off-strip is not runway', onRunway(0, 0) === false]);
    out.push(['terrain finite', Number.isFinite(terrainH(123, -456))]);
    out.push(['8 rings', RINGS.length === 8]);
    const fails = out.filter(([, ok]) => !ok).map(([n]) => n);
    return { pass: out.length - fails.length, total: out.length, fails };
  },
};

if (shot) stage(shot);
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) step(dt); else { S.t += dt * 0.25; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
