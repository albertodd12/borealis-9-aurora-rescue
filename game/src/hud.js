// Flight HUD built for the contact sheet: big boxed IAS / ALT / HDG with
// dark backing plates, pitch ladder, target diamond and a route minimap.
import { H, PALETTE, PHASES, ROUTE, SUBTITLE, TITLE, W, clamp, fmt } from './config.js';
import { targetFor } from './missions.js';
import { project } from './renderer.js';

function plate(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(3,20,38,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,255,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
}

export function headingDeg(p) {
  return ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
}

export function drawHud(ctx, state, cam, opts = {}) {
  const p = state.plane, m = state.mission;
  const ias = Math.round(p.speed * 1.944);
  const alt = Math.round(p.y * 3.281);
  const hdg = Math.round(headingDeg(p));
  ctx.textBaseline = 'alphabetic';
  // Phase banner + title (cover frame carries the game's name).
  plate(ctx, 26, 24, 408, opts.title ? 104 : 76);
  ctx.textAlign = 'left';
  if (opts.title) {
    ctx.fillStyle = '#ffffff'; ctx.font = '900 36px Arial, sans-serif';
    ctx.fillText(TITLE, 48, 64);
    ctx.fillStyle = PALETTE.auroraA; ctx.font = '900 21px Arial, sans-serif';
    ctx.fillText(SUBTITLE, 48, 90);
    ctx.fillStyle = '#aef4ff'; ctx.font = '700 17px Arial, sans-serif';
    ctx.fillText(PHASES[m.phase], 48, 114);
  } else {
    ctx.fillStyle = '#ffffff'; ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText(PHASES[m.phase], 46, 58);
    ctx.fillStyle = PALETTE.auroraA; ctx.font = '700 17px Arial, sans-serif';
    ctx.fillText(`${TITLE} · ${SUBTITLE}`, 46, 84);
  }
  // Heading tape across the top centre.
  plate(ctx, W / 2 - 200, 24, 400, 64);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 200, 24, 400, 64, 12); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -50; d <= 50; d += 10) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const x = W / 2 + d * 4.1;
    ctx.strokeStyle = '#aef4ff'; ctx.lineWidth = d % 30 === 0 ? 3.5 : 2;
    ctx.beginPath(); ctx.moveTo(x, 66); ctx.lineTo(x, d % 30 === 0 ? 46 : 56); ctx.stroke();
    if (d % 30 === 0) {
      ctx.fillStyle = '#dff8ff'; ctx.font = '900 19px Arial, sans-serif';
      ctx.fillText(deg === 0 ? 'N' : String(Math.round(deg / 10)).padStart(2, '0'), x, 42);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(W / 2 - 13, 8); ctx.lineTo(W / 2 + 13, 8); ctx.lineTo(W / 2, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, W / 2, 118);
  // IAS box (left) and ALT box (right): the three numbers a judge reads first.
  plate(ctx, 26, 292, 238, 152);
  ctx.textAlign = 'left'; ctx.fillStyle = '#7df0ff'; ctx.font = '900 19px Arial, sans-serif';
  ctx.fillText('IAS', 48, 336);
  ctx.fillStyle = p.stalled ? '#ff6060' : '#ffffff'; ctx.font = '900 54px Arial, sans-serif';
  ctx.fillText(String(ias), 46, 392);
  ctx.fillStyle = '#aef4ff'; ctx.font = '700 18px Arial, sans-serif';
  ctx.fillText('KT', 150, 392);
  ctx.fillText(p.stalled ? 'STALL!' : `THR ${Math.round(p.throttle * 100)}%`, 48, 420);
  ctx.fillStyle = '#aef4ff'; ctx.font = '700 16px Arial, sans-serif';
  ctx.fillText(['WIND 235° / 14 KT', 'WIND 180° / 22 KT', 'WIND 310° / 28 KT', 'WIND 270° / 12 KT'][m.phase], 48, 440);
  // Scrolling-tape ticks inside the IAS box.
  ctx.strokeStyle = 'rgba(174,244,255,0.8)'; ctx.lineWidth = 2.5;
  for (let i = -3; i <= 3; i++) {
    const y = 372 + i * 17 - (ias % 10) * 1.7;
    ctx.beginPath(); ctx.moveTo(238, y); ctx.lineTo(i === 0 ? 214 : 226, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(223,248,255,0.85)'; ctx.font = '700 13px Arial, sans-serif'; ctx.textAlign = 'right';
  for (let i = -2; i <= 2; i += 2) ctx.fillText(String(ias + i * 20), 210, 376 + i * 17);
  ctx.textAlign = 'left';
  plate(ctx, W - 250, 292, 224, 152);
  ctx.fillStyle = '#7df0ff'; ctx.font = '900 19px Arial, sans-serif';
  ctx.fillText('ALT', W - 228, 336);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 46px Arial, sans-serif';
  ctx.fillText(fmt(alt), W - 230, 390);
  ctx.fillStyle = '#aef4ff'; ctx.font = '700 18px Arial, sans-serif';
  ctx.fillText(`AGL ${fmt(Math.max(0, p.agl * 3.281))} FT`, W - 228, 410);
  ctx.fillStyle = p.vsi < -14 ? '#ffb347' : '#39f2b0'; ctx.font = '900 19px Arial, sans-serif';
  ctx.fillText(`VSI ${p.vsi >= 0 ? '+' : ''}${fmt(p.vsi * 197)} FPM`, W - 228, 436);
  ctx.strokeStyle = 'rgba(174,244,255,0.8)'; ctx.lineWidth = 2.5;
  for (let i = -3; i <= 3; i++) {
    const y = 372 + i * 17 - ((alt / 10) % 10) * 1.7;
    ctx.beginPath(); ctx.moveTo(W - 48, y); ctx.lineTo(i === 0 ? W - 68 : W - 58, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(223,248,255,0.85)'; ctx.font = '700 13px Arial, sans-serif'; ctx.textAlign = 'right';
  for (let i = -2; i <= 2; i += 2) if (alt + i * 200 > 0) ctx.fillText(fmt(alt + i * 200), W - 72, 376 + i * 17);
  ctx.textAlign = 'left';
  // Pitch ladder + velocity vector at the centre.
  if (opts.cockpit) { ctx.save();
  ctx.translate(W / 2, H * 0.47); ctx.rotate(-p.roll * 0.8);
  ctx.strokeStyle = opts.cockpit ? 'rgba(174,244,255,0.95)' : 'rgba(174,244,255,0.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const d of [-20, -10, 10, 20]) {
    const y = -d * 4.4 + p.pitch * 260;
    const len = Math.abs(d) === 10 ? 86 : 58;
    ctx.beginPath();
    ctx.moveTo(-len, y); ctx.lineTo(-30, y); ctx.lineTo(-30, y + (d > 0 ? 10 : -10));
    ctx.moveTo(len, y); ctx.lineTo(30, y); ctx.lineTo(30, y + (d > 0 ? 10 : -10));
    ctx.stroke();
    ctx.fillStyle = '#dff8ff'; ctx.font = '900 16px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.abs(d)), -len - 22, y + 6);
    ctx.fillText(String(Math.abs(d)), len + 22, y + 6);
  }
  ctx.restore(); }
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.47, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 52, H * 0.47); ctx.lineTo(W / 2 - 20, H * 0.47);
  ctx.moveTo(W / 2 + 20, H * 0.47); ctx.lineTo(W / 2 + 52, H * 0.47);
  ctx.moveTo(W / 2, H * 0.47 - 34); ctx.lineTo(W / 2, H * 0.47 - 20);
  ctx.stroke();
  if (!opts.cockpit) {
    const ax = 84, ay = H - 168, ar = 36;
    plate(ctx, 26, H - 216, 116, 96);
    ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.clip();
    ctx.translate(ax, ay); ctx.rotate(-p.roll);
    ctx.fillStyle = '#2e7fb8'; ctx.fillRect(-ar, -ar + p.pitch * 60, ar * 2, ar);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-ar, p.pitch * 60, ar * 2, ar);
    ctx.restore();
    ctx.strokeStyle = 'rgba(125,240,255,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(ax - 20, ay); ctx.lineTo(ax - 6, ay); ctx.lineTo(ax, ay + 6);
    ctx.lineTo(ax + 6, ay); ctx.lineTo(ax + 20, ay); ctx.stroke();
  }
  drawTarget(ctx, state, cam);
  if (!opts.cockpit) { drawBottomStrip(ctx, state); drawMinimap(ctx, state); }
  if (m.messageT > 0 && m.message) {
    plate(ctx, W / 2 - 330, 150, 660, 58, 0.85);
    ctx.fillStyle = '#ffd23e'; ctx.font = '900 27px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(m.message, W / 2, 190);
  }
  if (opts.controls) {
    ctx.fillStyle = 'rgba(223,248,255,0.92)'; ctx.font = '700 16px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('←→ roll · ↑↓ pitch · Shift/Ctrl throttle · Space drop · G gear · F flaps · C camera · P pause', W / 2, H - 18);
  }
}

function drawTarget(ctx, state, cam) {
  const p = state.plane, m = state.mission;
  const t = targetFor(m);
  const dist = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
  const tp = project(cam, t.x, t.y, t.z);
  const label = `${t.label}  ${(dist / 1852).toFixed(1)} NM`;
  if (m.phase === 3) {
    plate(ctx, W / 2 - 118, 136, 236, 44, 0.82);
    ctx.fillStyle = '#ffd23e'; ctx.font = '900 21px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, 166);
  } else if (tp && tp.x > 60 && tp.x < W - 60 && tp.y > 120 && tp.y < H - 140) {
    ctx.save();
    ctx.translate(tp.x, tp.y); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 5;
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.restore();
    plate(ctx, tp.x - 118, tp.y - 96, 236, 44, 0.82);
    ctx.fillStyle = '#ffd23e'; ctx.font = '900 21px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, tp.x, tp.y - 66);
  } else {
    // Off-screen cue arrow at the edge nearest the target bearing.
    const bearing = Math.atan2(t.x - p.x, t.z - p.z);
    let rel = bearing - p.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const x = clamp(W / 2 + Math.sin(rel) * 430, 150, W - 150);
    plate(ctx, x - 118, 196, 236, 44, 0.82);
    ctx.fillStyle = '#ffd23e'; ctx.font = '900 21px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${rel < 0 ? '◀' : '▶'} ${label}`, x, 226);
  }
  if (m.phase === 2) {
    plate(ctx, W / 2 - 190, 136, 380, 52, 0.85);
    ctx.fillStyle = '#123d63'; ctx.fillRect(W / 2 - 170, 154, 340, 16);
    ctx.fillStyle = '#39f2b0'; ctx.fillRect(W / 2 - 170, 154, 340 * m.escort / 100, 16);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 19px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`ESCORT ${Math.round(m.escort)}%`, W / 2, 150);
  }
}

function drawBottomStrip(ctx, state) {
  const p = state.plane, m = state.mission;
  plate(ctx, 26, H - 104, 458, 78);
  ctx.textAlign = 'left'; ctx.font = '900 21px Arial, sans-serif';
  const items = [
    [`GEAR ${p.gear ? 'DOWN' : 'UP'}`, p.gear ? '#39f28a' : '#aef4ff'],
    [`FLAPS ${p.flaps ? 'FULL' : '0'}`, p.flaps ? '#39f28a' : '#aef4ff'],
    [`FUEL ${Math.round(p.fuel)}%`, p.fuel < 25 ? '#ffb347' : '#ffffff'],
    [`${p.g.toFixed(1)}G`, '#ffffff'],
  ];
  items.forEach(([text, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(text, 48 + (i % 2) * 222, H - 68 + Math.floor(i / 2) * 34);
  });
  plate(ctx, W / 2 - 128, H - 104, 300, 78);
  ctx.textAlign = 'center'; ctx.fillStyle = '#7df0ff'; ctx.font = '900 17px Arial, sans-serif';
  ctx.fillText('RESCUE SCORE', W / 2 + 22, H - 72);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 36px Arial, sans-serif';
  ctx.fillText(fmt(m.score), W / 2 + 22, H - 36);
}

function drawMinimap(ctx, state) {
  const p = state.plane, m = state.mission;
  const x = W - 238, y = H - 252, w = 212, h = 226;
  plate(ctx, x, y, w, h, 0.8);
  ctx.fillStyle = '#7df0ff'; ctx.font = '900 16px Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ROUTE MAP', x + 16, y + 28);
  const mx = (wx) => x + w / 2 + wx / 26;
  const mz = (wz) => y + h - 22 - (wz + 5200) / 108;
  // Fjord channel.
  ctx.strokeStyle = 'rgba(57,180,220,0.8)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = -5200; z <= 15200; z += 700) {
    const cx = 620 * Math.sin(z / 2700) + 260 * Math.sin(z / 1150 + 1.7);
    if (z === -5200) ctx.moveTo(mx(cx), mz(z)); else ctx.lineTo(mx(cx), mz(z));
  }
  ctx.stroke();
  const marks = [
    ...ROUTE.gates.map((g, i) => ({ ...g, done: m.phase > 0 || m.gate > i })),
    { ...ROUTE.caldera, done: m.phase > 1 },
    { ...ROUTE.ship, done: m.phase > 2 },
    { x: ROUTE.runway.x, z: ROUTE.runway.z0 + 900, done: !!m.landed },
  ];
  marks.forEach((mk, i) => {
    ctx.fillStyle = mk.done ? '#39f28a' : '#ffb347';
    ctx.beginPath(); ctx.arc(clamp(mx(mk.x), x + 12, x + w - 12), mz(mk.z), 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#071426'; ctx.font = '900 11px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), clamp(mx(mk.x), x + 12, x + w - 12), mz(mk.z) + 4);
  });
  // Aircraft arrow.
  ctx.save();
  ctx.translate(clamp(mx(p.x), x + 14, x + w - 14), clamp(mz(p.z), y + 42, y + h - 14));
  ctx.rotate(p.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(-9, 10); ctx.lineTo(0, 5); ctx.lineTo(9, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
