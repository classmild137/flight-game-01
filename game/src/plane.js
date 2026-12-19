// The Dawn Patrol tourer, drawn as layered vector shapes with dawn
// shading: scarlet-and-cream low-wing monoplane, glass canopy with pilot
// and fluttering scarf, prop blur, wheel spats, nav lights, exhaust puffs
// and wingtip vortices. Chase view, banking/pitching with the controls.
export function drawPlane(ctx, cx, cy, s, roll, pitch, t, throttle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-roll * 0.85);
  const squash = 1 - Math.abs(pitch) * 0.32;
  ctx.scale(s, s * squash);
  const bob = Math.sin(t * 7) * 1.6;
  ctx.translate(0, bob + pitch * 26);

  // Exhaust puffs drifting back from the cowling
  for (let i = 0; i < 6; i++) {
    const f = ((t * 1.6 + i / 6) % 1);
    const px = 20 + f * 26, py = -88 + f * 150;
    ctx.fillStyle = `rgba(240,232,224,${0.20 * (1 - f) * (0.4 + throttle)})`;
    ctx.beginPath(); ctx.arc(px, py, 4 + f * 13, 0, Math.PI * 2); ctx.fill();
  }
  // Wingtip vortices: twin helical wisps
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (const [wid, alpha, off] of [[9, 0.07, 8], [4, 0.20, 0]]) {
      ctx.strokeStyle = `rgba(255,244,230,${alpha})`;
      ctx.lineWidth = wid;
      ctx.beginPath();
      ctx.moveTo(side * 186, 24 + off);
      ctx.bezierCurveTo(side * 212, 64 + off, side * 198, 104 + off, side * 178, 148 + off);
      ctx.stroke();
    }
  }

  const wing = (y, span, chord, top, edge, tipStripe = true) => {
    const g = ctx.createLinearGradient(-span, y - chord, span, y + chord);
    g.addColorStop(0, edge); g.addColorStop(0.34, top);
    g.addColorStop(0.58, '#f08a6a'); g.addColorStop(0.72, top); g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-span, y + chord * 0.30);
    ctx.quadraticCurveTo(-span * 0.98, y - chord * 0.34, -span * 0.55, y - chord * 0.52);
    ctx.quadraticCurveTo(0, y - chord * 0.60, span * 0.55, y - chord * 0.52);
    ctx.quadraticCurveTo(span * 0.98, y - chord * 0.34, span, y + chord * 0.30);
    ctx.quadraticCurveTo(span * 0.5, y + chord * 0.74, 0, y + chord * 0.64);
    ctx.quadraticCurveTo(-span * 0.5, y + chord * 0.74, -span, y + chord * 0.30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,16,12,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    // Sunlit leading edge highlight (east side stronger)
    ctx.strokeStyle = 'rgba(255,214,160,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(span * 0.08, y - chord * 0.58);
    ctx.quadraticCurveTo(span * 0.55, y - chord * 0.52, span * 0.97, y - chord * 0.30);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,160,0.35)';
    ctx.beginPath();
    ctx.moveTo(-span * 0.97, y - chord * 0.30);
    ctx.quadraticCurveTo(-span * 0.55, y - chord * 0.52, -span * 0.08, y - chord * 0.58);
    ctx.stroke();
    if (tipStripe) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#f6e3bd';
        ctx.beginPath();
        ctx.moveTo(side * span * 0.80, y - chord * 0.38);
        ctx.lineTo(side * span * 0.965, y + chord * 0.20);
        ctx.lineTo(side * span * 0.90, y + chord * 0.52);
        ctx.lineTo(side * span * 0.74, y + chord * 0.30);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2c6e8a';
        ctx.beginPath();
        ctx.moveTo(side * span * 0.76, y - chord * 0.30);
        ctx.lineTo(side * span * 0.80, y - chord * 0.38);
        ctx.lineTo(side * span * 0.74, y + chord * 0.30);
        ctx.lineTo(side * span * 0.70, y + chord * 0.24);
        ctx.closePath(); ctx.fill();
      }
    }
  };

  // Tailplane behind, then main wing
  wing(92, 82, 34, '#c24334', '#7e241c', false);
  // Elevator hinge line
  ctx.strokeStyle = 'rgba(70,16,12,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-74, 104); ctx.quadraticCurveTo(0, 112, 74, 104); ctx.stroke();

  wing(10, 196, 58, '#e0523d', '#8c2b22');
  // Wing ribs + aileron hinge + rivet rows
  ctx.strokeStyle = 'rgba(90,20,16,0.32)'; ctx.lineWidth = 2;
  for (let i = -7; i <= 7; i++) {
    if (!i) continue;
    ctx.beginPath();
    ctx.moveTo(i * 26, -14 + Math.abs(i) * 1.7);
    ctx.lineTo(i * 27, 38 - Math.abs(i) * 1.1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,16,12,0.55)'; ctx.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 92, 30); ctx.quadraticCurveTo(side * 150, 36, side * 188, 28);
    ctx.stroke();
    // Roundel on each wing
    const rx = side * 128, ry = 6;
    ctx.fillStyle = '#f6e3bd';
    ctx.beginPath(); ctx.ellipse(rx, ry, 21, 15, side * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c6e8a';
    ctx.beginPath(); ctx.ellipse(rx, ry, 14.5, 10.4, side * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(rx, ry, 7, 5, side * 0.06, 0, Math.PI * 2); ctx.fill();
  }
  // Pitot tube under the left wing
  ctx.strokeStyle = '#3a2c28'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-104, 34); ctx.lineTo(-104, 50); ctx.lineTo(-112, 54); ctx.stroke();

  // Fuselage: cream spine over scarlet, shaded flanks
  const fg = ctx.createLinearGradient(-34, 0, 34, 0);
  fg.addColorStop(0, '#7e241c'); fg.addColorStop(0.30, '#c97a5a');
  fg.addColorStop(0.46, '#f7e3bc'); fg.addColorStop(0.60, '#ffeecb');
  fg.addColorStop(0.78, '#e8a878'); fg.addColorStop(1, '#8c2b22');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -126);
  ctx.bezierCurveTo(29, -112, 37, -56, 30, 4);
  ctx.bezierCurveTo(24, 62, 12, 102, 0, 120);
  ctx.bezierCurveTo(-12, 102, -24, 62, -30, 4);
  ctx.bezierCurveTo(-37, -56, -29, -112, 0, -126);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,16,12,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  // Scarlet cheatline sweeping to the tail
  ctx.fillStyle = '#c73e2f';
  ctx.beginPath();
  ctx.moveTo(-29, -8); ctx.quadraticCurveTo(0, 3, 29, -8);
  ctx.lineTo(22, 40); ctx.quadraticCurveTo(0, 50, -22, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c6e8a';
  ctx.beginPath();
  ctx.moveTo(-29, -14); ctx.quadraticCurveTo(0, -3, 29, -14);
  ctx.lineTo(29, -8); ctx.quadraticCurveTo(0, 3, -29, -8);
  ctx.closePath(); ctx.fill();
  // Panel lines + fuel cap
  ctx.strokeStyle = 'rgba(90,50,36,0.35)'; ctx.lineWidth = 1.6;
  for (const yy of [-84, 56, 88]) {
    ctx.beginPath(); ctx.moveTo(-24 + Math.abs(yy) * 0.08, yy);
    ctx.quadraticCurveTo(0, yy + 6, 24 - Math.abs(yy) * 0.08, yy); ctx.stroke();
  }
  ctx.fillStyle = '#8c2b22';
  ctx.beginPath(); ctx.arc(0, -84, 4.5, 0, Math.PI * 2); ctx.fill();

  // Vertical fin with sun emblem + rudder stripes
  const finG = ctx.createLinearGradient(-10, 40, 12, 112);
  finG.addColorStop(0, '#e0523d'); finG.addColorStop(1, '#93302a');
  ctx.fillStyle = finG;
  ctx.beginPath();
  ctx.moveTo(-5, 66); ctx.quadraticCurveTo(-2, 34, 4, 52);
  ctx.quadraticCurveTo(10, 76, 10, 112); ctx.lineTo(-10, 112);
  ctx.quadraticCurveTo(-10, 86, -5, 66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,16,12,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 82, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 9.5, 82 + Math.sin(a) * 9.5);
    ctx.lineTo(Math.cos(a) * 13, 82 + Math.sin(a) * 13);
    ctx.stroke();
  }
  ctx.fillStyle = '#f6e3bd'; ctx.fillRect(-9.5, 100, 19, 6);
  // Antenna mast + wire to the fin
  ctx.strokeStyle = 'rgba(30,26,36,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(3, 16, 1, 52); ctx.stroke();

  // Canopy: teardrop glass, frame, dawn reflection, pilot with scarf
  const cg = ctx.createLinearGradient(-18, -72, 18, -12);
  cg.addColorStop(0, '#1d3258'); cg.addColorStop(0.38, '#6fa8cc');
  cg.addColorStop(0.58, '#ffe3ae'); cg.addColorStop(0.74, '#9fc6de');
  cg.addColorStop(1, '#274a72');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.bezierCurveTo(16, -66, 19, -40, 15, -16);
  ctx.quadraticCurveTo(8, -4, 0, -4);
  ctx.quadraticCurveTo(-8, -4, -15, -16);
  ctx.bezierCurveTo(-19, -40, -16, -66, 0, -74);
  ctx.fill();
  // Pilot: leather helmet, goggles, shoulders
  ctx.fillStyle = 'rgba(36,28,30,0.92)';
  ctx.beginPath(); ctx.ellipse(0, -22, 11.5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4430';
  ctx.beginPath(); ctx.arc(0, -43, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2226'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-8.5, -45); ctx.quadraticCurveTo(0, -41, 8.5, -45); ctx.stroke();
  // Fluttering cream scarf streaming back
  ctx.strokeStyle = '#f6e3bd'; ctx.lineCap = 'round';
  for (const [wid, ph] of [[7, 0], [4.5, 1.4]]) {
    ctx.lineWidth = wid;
    ctx.beginPath();
    ctx.moveTo(3, -30);
    ctx.bezierCurveTo(16, -18 + Math.sin(t * 11 + ph) * 4,
      24, 2 + Math.sin(t * 13 + ph) * 6, 17, 24 + Math.sin(t * 15 + ph) * 7);
    ctx.stroke();
  }
  // Canopy frame + glass glint
  ctx.strokeStyle = 'rgba(20,26,44,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.bezierCurveTo(16, -66, 19, -40, 15, -16);
  ctx.quadraticCurveTo(8, -4, 0, -4);
  ctx.quadraticCurveTo(-8, -4, -15, -16);
  ctx.bezierCurveTo(-19, -40, -16, -66, 0, -74);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-16.5, -46); ctx.quadraticCurveTo(0, -40, 16.5, -46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -74); ctx.quadraticCurveTo(2, -40, 0, -6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(7.5, -58, 3.4, 9, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(-8, -30, 2.4, 6, -0.3, 0, Math.PI * 2); ctx.fill();

  // Cowling with cooling slots + exhaust stubs
  const cow = ctx.createLinearGradient(-22, 0, 22, 0);
  cow.addColorStop(0, '#6e2018'); cow.addColorStop(0.5, '#a83a2c'); cow.addColorStop(1, '#7e241c');
  ctx.fillStyle = cow;
  ctx.beginPath(); ctx.ellipse(0, -116, 21, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,12,10,0.6)'; ctx.lineWidth = 2.2;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * (8 + i * 5), -124 + i * 2);
      ctx.lineTo(side * (10 + i * 5), -110 + i * 2);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#4a3630'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -100); ctx.quadraticCurveTo(26, -92, 24, -82); ctx.stroke();

  // Propeller: translucent blur disc with arc highlights + blade ghosts
  const spin = 0.15 + throttle * 0.20;
  const disc = ctx.createRadialGradient(0, -128, 4, 0, -128, 70);
  disc.addColorStop(0, `rgba(245,236,220,${spin * 0.5})`);
  disc.addColorStop(0.75, `rgba(240,230,215,${spin})`);
  disc.addColorStop(1, `rgba(240,230,215,${spin * 1.7})`);
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(0, -128, 70, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,240,214,${0.35 + throttle * 0.3})`; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, -128, 69, 14.6, 0, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  const a = t * (26 + throttle * 42);
  for (const off of [0, Math.PI, 0.5, Math.PI + 0.5]) {
    ctx.strokeStyle = `rgba(56,38,30,${off % 1 ? 0.16 : 0.34 + throttle * 0.26})`;
    ctx.lineWidth = off % 1 ? 6 : 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + off) * -64, -128 + Math.sin(a + off) * 12.5);
    ctx.lineTo(Math.cos(a + off) * 64, -128 - Math.sin(a + off) * 12.5);
    ctx.stroke();
  }
  const spinG = ctx.createRadialGradient(-3, -131, 1, 0, -128, 9);
  spinG.addColorStop(0, '#fff3d6'); spinG.addColorStop(1, '#c9a86a');
  ctx.fillStyle = spinG;
  ctx.beginPath(); ctx.arc(0, -128, 8, 0, Math.PI * 2); ctx.fill();

  // Fixed gear: struts, wheel spats with shading, tailwheel
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#3a2c28'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 16, 26); ctx.lineTo(side * 48, 64); ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(side * 8, 40); ctx.lineTo(side * 48, 64); ctx.stroke();
    const spat = ctx.createLinearGradient(side * 34, 0, side * 62, 0);
    spat.addColorStop(0, '#8c2b22'); spat.addColorStop(0.55, '#e0523d'); spat.addColorStop(1, '#93302a');
    ctx.fillStyle = spat;
    ctx.beginPath(); ctx.ellipse(side * 50, 76, 12.5, 19, side * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,16,12,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f6e3bd';
    ctx.beginPath(); ctx.ellipse(side * 50, 68, 10.5, 5, side * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2226';
    ctx.beginPath(); ctx.ellipse(side * 50, 92, 5.2, 4.2, side * 0.16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2c2226';
  ctx.beginPath(); ctx.arc(0, 120, 5, 0, Math.PI * 2); ctx.fill();

  // Nav lights with glow + strobe
  const lamp = (x, y, col, r = 22) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  };
  lamp(-196, 22, 'rgba(255,60,50,0.92)');
  lamp(196, 22, 'rgba(60,255,140,0.92)');
  if (Math.sin(t * 4.4) > 0.45) lamp(0, 118, 'rgba(255,255,255,0.95)', 26);
  // Landing light beam when low is handled by caller glow; wing root fairings
  ctx.fillStyle = 'rgba(140,43,34,0.9)';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 30, 16, 12, 20, side * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
