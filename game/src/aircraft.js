// The Borealis-9 rescue jet: high-vis white/orange STOL jet drawn as a
// detailed rear three-quarter sprite, plus a lit glass cockpit.
import { H, W, clamp, fmt } from './config.js';

function shape(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawJet(ctx, p, time, cx = W / 2, cy = H * 0.66, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.roll * 0.82);
  ctx.scale(scale, scale * (1 - Math.abs(p.pitch) * 0.18));
  // Contrails streaming from the wingtips.
  ctx.strokeStyle = 'rgba(240,250,255,0.55)'; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(s * 238, 34);
    ctx.quadraticCurveTo(s * 330, 92, s * 430, 190); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(240,250,255,0.35)';
    ctx.beginPath(); ctx.moveTo(s * 238, 40);
    ctx.quadraticCurveTo(s * 310, 116, s * 390, 230); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,250,255,0.55)';
  }
  // Swept wings with orange tips and lit nav lights.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 24, -14], [s * 238, 44], [s * 248, 64], [s * 118, 62], [s * 32, 42]],
      s < 0 ? '#dfeaf1' : '#f4f9fc');
    shape(ctx, [[s * 190, 34], [s * 238, 44], [s * 248, 64], [s * 192, 60]], '#ff5a36');
    shape(ctx, [[s * 60, 44], [s * 150, 54], [s * 150, 66], [s * 62, 58]], '#b9cdd9');
    if (p.flaps > 0) shape(ctx, [[s * 66, 56], [s * 178, 64], [s * 182, 92], [s * 70, 84]], '#7d99ad');
    const nav = s < 0 ? '#ff4040' : '#39f28a';
    const glow = ctx.createRadialGradient(s * 250, 42, 0, s * 250, 42, 30);
    glow.addColorStop(0, nav); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(s * 250, 42, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 250, 42, 5, 0, 7); ctx.fill();
  }
  // Twin canted tails with SAR markings.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 34, 6], [s * 74, -96], [s * 104, -92], [s * 76, 22]], s < 0 ? '#e8f1f6' : '#ffffff');
    shape(ctx, [[s * 58, -58], [s * 74, -96], [s * 104, -92], [s * 88, -50]], '#ff5a36');
    ctx.fillStyle = '#123d63'; ctx.font = '900 19px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(s * 72, -34); ctx.rotate(s * 0.32); ctx.fillText('SAR', 0, 0); ctx.restore();
  }
  // Fuselage: shaded spine, orange cheatline, rescue titles.
  const body = ctx.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, '#a9c2d2'); body.addColorStop(0.38, '#ffffff');
  body.addColorStop(0.72, '#e6f0f6'); body.addColorStop(1, '#8fa9ba');
  shape(ctx, [[-30, -118], [30, -118], [52, -30], [56, 52], [34, 88], [-34, 88], [-56, 52], [-52, -30]], body);
  shape(ctx, [[-54, 6], [54, 6], [56, 30], [-56, 30]], '#ff5a36');
  ctx.fillStyle = '#123d63'; ctx.font = '900 17px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BOREALIS-9', 0, 24);
  // Canopy glass with aurora reflection.
  const glass = ctx.createLinearGradient(0, -150, 0, -70);
  glass.addColorStop(0, '#bdf3ff'); glass.addColorStop(0.45, '#1d6f96'); glass.addColorStop(1, '#0a2c48');
  ctx.beginPath(); ctx.ellipse(0, -108, 24, 58, 0, 0, 7); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = 'rgba(57,242,176,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(-3, -114, 13, 30, -0.25, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-11, -128, 7, 15, -0.35, 0, 7); ctx.fill();
  // Intakes and twin exhausts with afterburner glow.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 40, 26], [s * 78, 34], [s * 76, 74], [s * 42, 78]], '#5d7688');
    const burn = p.throttle > 0.78 ? 0.5 + (p.throttle - 0.78) * 2.6 + Math.sin(time * 31 + s) * 0.05 : 0.16 + p.throttle * 0.14;
    const flame = ctx.createRadialGradient(s * 27, 88, 2, s * 27, 88 + 62 * burn, 74 * burn);
    flame.addColorStop(0, 'rgba(255,246,220,0.98)');
    flame.addColorStop(0.32, 'rgba(255,170,60,0.9)');
    flame.addColorStop(0.68, 'rgba(255,90,54,0.45)');
    flame.addColorStop(1, 'rgba(255,90,54,0)');
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.ellipse(s * 27, 88 + 34 * burn, 21, 58 * burn, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#22303f'; ctx.beginPath(); ctx.ellipse(s * 27, 86, 19, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.ellipse(s * 27, 86, 10, 6.5, 0, 0, 7); ctx.fill();
  }
  // Gear legs and wheels when down.
  if (p.gear) {
    ctx.strokeStyle = '#9fb8c8'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 44, 66); ctx.lineTo(s * 58, 126); ctx.stroke();
      shape(ctx, [[s * 38, 62], [s * 52, 64], [s * 56, 104], [s * 44, 102]], '#c8432b');
      ctx.fillStyle = '#16222e'; ctx.beginPath(); ctx.ellipse(s * 60, 136, 15, 19, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9d8e1'; ctx.beginPath(); ctx.arc(s * 60, 136, 6, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(0, -6); ctx.stroke();
  }
  // Strobe flash.
  if (Math.sin(time * 5.2) > 0.93) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, -146, 8, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawCockpit(ctx, p, state, time) {
  // Canopy pillars and glareshield frame the forward view.
  ctx.fillStyle = '#101c28';
  shape(ctx, [[0, 0], [150, 0], [238, 470], [150, 800], [0, 800]], '#101c28');
  shape(ctx, [[W, 0], [W - 150, 0], [W - 238, 470], [W - 150, 800], [W, 800]], '#101c28');
  shape(ctx, [[0, 0], [W, 0], [W - 150, 66], [150, 66]], '#0c1622');
  ctx.strokeStyle = 'rgba(125,240,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(150, 66); ctx.lineTo(238, 470); ctx.lineTo(150, 800); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W - 150, 66); ctx.lineTo(W - 238, 470); ctx.lineTo(W - 150, 800); ctx.stroke();
  // Windshield glare and pillar rivets.
  ctx.fillStyle = 'rgba(190,235,255,0.10)';
  shape(ctx, [[330, 66], [520, 66], [380, 520], [260, 520]], 'rgba(190,235,255,0.10)');
  shape(ctx, [[900, 66], [1010, 66], [1060, 520], [980, 520]], 'rgba(190,235,255,0.07)');
  ctx.fillStyle = 'rgba(200,225,240,0.55)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(178 + i * 7, 120 + i * 72, 3.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 178 - i * 7, 120 + i * 72, 3.2, 0, 7); ctx.fill();
  }
  // Nose and wingtips visible below the combiner.
  shape(ctx, [[520, 800], [760, 800], [700, 560], [580, 560]], '#dfeaf1');
  shape(ctx, [[560, 640], [720, 640], [700, 560], [580, 560]], '#ff5a36');
  // Instrument panel.
  const panelY = 566;
  const grad = ctx.createLinearGradient(0, panelY, 0, H);
  grad.addColorStop(0, '#26384a'); grad.addColorStop(1, '#0e1a28');
  ctx.fillStyle = grad; ctx.fillRect(150, panelY, W - 300, H - panelY);
  ctx.fillStyle = '#0a141f'; ctx.fillRect(150, panelY, W - 300, 16);
  drawMfdTerrain(ctx, 196, panelY + 30, 252, 140, p, state);
  drawAttitude(ctx, W / 2, panelY + 100, 76, p);
  drawMfdEngine(ctx, W - 448, panelY + 30, 252, 140, p, state);
  // Annunciator strip: lit, labelled, honest about state.
  const lamps = [
    ['TERRAIN', p.agl < 260 ? '#ffb347' : '#2c4a3a'],
    ['DROP ARMED', state.mission.phase === 1 && !state.mission.podDropped ? '#39f28a' : '#2c4a3a'],
    ['GEAR', p.gear ? '#39f28a' : '#33465e'],
    ['FLAPS', p.flaps > 0 ? '#39f28a' : '#33465e'],
    ['STALL', p.stalled ? '#ff4040' : '#4a2c2c'],
    ['FUEL', p.fuel < 25 ? '#ffb347' : '#33465e'],
  ];
  lamps.forEach(([label, col], i) => {
    const x = 330 + i * 108, y = panelY + 184;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(x, y, 96, 30, 6); ctx.fill();
    ctx.fillStyle = col === '#33465e' || col === '#4a2c2c' || col === '#2c4a3a' ? '#cfe8f2' : '#071426'; ctx.font = '900 13px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 48, y + 20);
  });
  // Throttle quadrant (left) and control stick (centre) for panel depth.
  ctx.fillStyle = '#162636'; ctx.beginPath(); ctx.roundRect(158, panelY + 118, 34, 96, 8); ctx.fill();
  ctx.strokeStyle = '#7df0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(175, panelY + 200); ctx.lineTo(175, panelY + 200 - p.throttle * 62); ctx.stroke();
  ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.arc(175, panelY + 198 - p.throttle * 62, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0a141f'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(W / 2, H + 6); ctx.lineTo(W / 2 - p.roll * 44, panelY + 196); ctx.stroke();
  ctx.fillStyle = '#22384c'; ctx.beginPath();
  ctx.ellipse(W / 2 - p.roll * 44, panelY + 188, 27, 19, -p.roll * 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(W / 2 - p.roll * 44 - 12, panelY + 182, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#aef4ff'; ctx.font = '900 13px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THR', 175, panelY + 232);
  void time;
}

function mfdFrame(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#04101e'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#3d7d99'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#7df0ff'; ctx.font = '900 15px Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(title, x + 14, y + 24);
}

function drawMfdTerrain(ctx, x, y, w, h, p, state) {
  mfdFrame(ctx, x, y, w, h, 'TERRAIN · NAV');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 30, w - 12, h - 66, 8); ctx.clip();
  // Contour rings and the route line to the target.
  for (let i = 5; i > 0; i--) {
    ctx.strokeStyle = i % 2 ? 'rgba(57,242,176,0.75)' : 'rgba(255,179,71,0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.62, i * 21, i * 12, 0.4, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = '#ff5a36'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.moveTo(x + 40, y + h - 24);
  ctx.quadraticCurveTo(x + w * 0.55, y + h * 0.45, x + w - 42, y + 44); ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.62 - 13);
  ctx.lineTo(x + w / 2 - 10, y + h * 0.62 + 11); ctx.lineTo(x + w / 2 + 10, y + h * 0.62 + 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(4,16,30,0.88)'; ctx.fillRect(x + 8, y + h - 34, w - 16, 28);
  ctx.fillStyle = '#aef4ff'; ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText(`AGL ${fmt(Math.max(0, p.agl * 3.281))} FT`, x + 14, y + h - 14);
  ctx.fillText(`SCORE ${fmt(state.mission.score)}`, x + w - 118, y + h - 14);
}

function drawAttitude(ctx, cx, cy, r, p) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-p.roll);
  const off = clamp(p.pitch * 190, -60, 60);
  ctx.fillStyle = '#2e7fb8'; ctx.fillRect(-r * 1.5, -r * 1.5 + off, r * 3, r * 1.5);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r * 1.5, off, r * 3, r * 1.5);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r * 1.5, off - 2, r * 3, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  for (const d of [-44, -22, 22, 44]) {
    ctx.beginPath(); ctx.moveTo(-34, off + d); ctx.lineTo(34, off + d); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#3d7d99'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 58, cy); ctx.lineTo(cx - 18, cy); ctx.lineTo(cx, cy + 14);
  ctx.lineTo(cx + 18, cy); ctx.lineTo(cx + 58, cy); ctx.stroke();
}

function drawMfdEngine(ctx, x, y, w, h, p, state) {
  mfdFrame(ctx, x, y, w, h, 'ENGINES · FUEL');
  const rows = [
    ['N1', p.throttle * 100, '%'], ['EGT', 420 + p.throttle * 430, '°C'],
    ['FUEL', p.fuel, '%'], ['G LOAD', p.g * 34, ''],
  ];
  rows.forEach(([label, v, unit], i) => {
    const yy = y + 50 + i * 27;
    ctx.fillStyle = '#aef4ff'; ctx.font = '700 15px Arial, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 14, yy + 5);
    ctx.fillStyle = '#123d63'; ctx.fillRect(x + 84, yy - 9, 104, 15);
    ctx.fillStyle = i === 2 && p.fuel < 25 ? '#ffb347' : '#39f2b0';
    ctx.fillRect(x + 84, yy - 9, clamp(v, 0, 100) * 1.04, 15);
    ctx.fillStyle = '#fff'; ctx.font = '900 15px Arial, sans-serif';
    ctx.fillText(i === 3 ? p.g.toFixed(1) : `${fmt(v)}${unit}`, x + 196, yy + 5);
  });
  void state;
}
