// The Dawn Patrol biplane-ish tourer, drawn as layered vector shapes.
// Chase view: seen from behind-above, banking/pitching with the controls.
export function drawPlane(ctx, cx, cy, s, roll, pitch, t, throttle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-roll * 0.85);
  const squash = 1 - Math.abs(pitch) * 0.35;
  ctx.scale(s, s * squash);
  const bob = Math.sin(t * 7) * 1.6;
  ctx.translate(0, bob + pitch * 26);
  // Wingtip vortices / contrail wisps
  ctx.strokeStyle = 'rgba(255,244,230,0.35)'; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 168, 26);
    ctx.quadraticCurveTo(side * 196, 66, side * 178, 128);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,230,0.16)'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(side * 168, 34);
    ctx.quadraticCurveTo(side * 204, 84, side * 184, 162);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,230,0.35)';
  }
  const wing = (y, span, chord, c1, c2) => {
    const g = ctx.createLinearGradient(-span, y, span, y);
    g.addColorStop(0, c2); g.addColorStop(0.5, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-span, y + chord * 0.32);
    ctx.quadraticCurveTo(-span * 0.55, y - chord * 0.55, 0, y - chord * 0.42);
    ctx.quadraticCurveTo(span * 0.55, y - chord * 0.55, span, y + chord * 0.32);
    ctx.quadraticCurveTo(span * 0.5, y + chord * 0.72, 0, y + chord * 0.62);
    ctx.quadraticCurveTo(-span * 0.5, y + chord * 0.72, -span, y + chord * 0.32);
    ctx.fill();
    // Cream tip stripes
    ctx.fillStyle = '#f6e3bd';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * span * 0.82, y - chord * 0.34);
      ctx.lineTo(side * span * 0.97, y + chord * 0.22);
      ctx.lineTo(side * span * 0.9, y + chord * 0.5);
      ctx.lineTo(side * span * 0.76, y + chord * 0.28);
      ctx.closePath(); ctx.fill();
    }
  };
  // Tailplane first (behind fuselage from this angle it reads lower)
  wing(86, 74, 30, '#b63a2e', '#7e241c');
  // Main wing — scarlet with dawn-lit top surface
  wing(8, 178, 52, '#e0523d', '#93302a');
  // Wing ribs
  ctx.strokeStyle = 'rgba(90,20,16,0.35)'; ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    if (!i) continue;
    ctx.beginPath();
    ctx.moveTo(i * 25, -12 + Math.abs(i) * 1.6);
    ctx.lineTo(i * 26, 34 - Math.abs(i));
    ctx.stroke();
  }
  // Fuselage: tapered teardrop, cream over scarlet
  const fg = ctx.createLinearGradient(-30, 0, 30, 0);
  fg.addColorStop(0, '#8c2b22'); fg.addColorStop(0.42, '#f3d9ae');
  fg.addColorStop(0.58, '#ffe9c4'); fg.addColorStop(1, '#8c2b22');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(27, -104, 34, -52, 27, 6);
  ctx.bezierCurveTo(21, 58, 11, 96, 0, 112);
  ctx.bezierCurveTo(-11, 96, -21, 58, -27, 6);
  ctx.bezierCurveTo(-34, -52, -27, -104, 0, -118);
  ctx.fill();
  // Scarlet cheatline
  ctx.fillStyle = '#c73e2f';
  ctx.beginPath();
  ctx.moveTo(-26, -6); ctx.quadraticCurveTo(0, 4, 26, -6);
  ctx.lineTo(21, 34); ctx.quadraticCurveTo(0, 44, -21, 34);
  ctx.closePath(); ctx.fill();
  // Vertical fin + rudder stripes
  ctx.fillStyle = '#c73e2f';
  ctx.beginPath();
  ctx.moveTo(-4, 62); ctx.quadraticCurveTo(0, 30, 5, 58);
  ctx.lineTo(9, 104); ctx.lineTo(-9, 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6e3bd';
  ctx.fillRect(-8, 88, 16, 7);
  // Canopy with dawn glint
  const cg = ctx.createLinearGradient(-16, -64, 16, -18);
  cg.addColorStop(0, '#20365e'); cg.addColorStop(0.45, '#7fb6d9');
  cg.addColorStop(0.62, '#ffe3ae'); cg.addColorStop(1, '#2c4a72');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(0, -40, 17, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,44,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, -40); ctx.lineTo(16, -40);
  ctx.strokeStyle = 'rgba(20,26,44,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Pilot silhouette
  ctx.fillStyle = 'rgba(24,22,34,0.85)';
  ctx.beginPath(); ctx.arc(0, -46, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -28, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Nose + spinner + prop blur disc
  ctx.fillStyle = '#5d1d17';
  ctx.beginPath(); ctx.ellipse(0, -112, 19, 15, 0, 0, Math.PI * 2); ctx.fill();
  const spin = 0.16 + throttle * 0.2;
  ctx.fillStyle = `rgba(240,230,215,${spin})`;
  ctx.beginPath(); ctx.ellipse(0, -122, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(60,40,30,${0.25 + throttle * 0.3})`; ctx.lineWidth = 4;
  const a = t * (26 + throttle * 40);
  for (const off of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + off) * -58, -122 + Math.sin(a + off) * 11);
    ctx.lineTo(Math.cos(a + off) * 58, -122 - Math.sin(a + off) * 11);
    ctx.stroke();
  }
  ctx.fillStyle = '#f6e3bd';
  ctx.beginPath(); ctx.arc(0, -122, 7, 0, Math.PI * 2); ctx.fill();
  // Fixed gear + wheel spats
  ctx.strokeStyle = '#3a2c28'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 18, 30); ctx.lineTo(side * 44, 66); ctx.stroke();
    ctx.fillStyle = '#c73e2f';
    ctx.beginPath(); ctx.ellipse(side * 46, 74, 11, 17, side * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6e3bd';
    ctx.beginPath(); ctx.ellipse(side * 46, 80, 5, 8, side * 0.18, 0, Math.PI * 2); ctx.fill();
  }
  // Nav lights: red port, green starboard, white tail — with glow
  const lamp = (x, y, col) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 20);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  };
  lamp(-178, 18, 'rgba(255,60,50,0.9)');
  lamp(178, 18, 'rgba(60,255,140,0.9)');
  if (Math.sin(t * 4.4) > 0.55) lamp(0, 112, 'rgba(255,255,255,0.95)');
  ctx.restore();
}
