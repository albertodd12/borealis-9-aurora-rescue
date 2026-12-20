// Low-poly polar renderer on Canvas 2D: aurora sky, faceted fjord terrain,
// glowing mission rings, icebreaker, outpost and a lit ice runway.
import { H, PALETTE, ROUTE, W, clamp, hash2 } from './config.js';
import { fogMix, pinesNear, terrainColor, terrainHeight } from './terrain.js';

export function makeCamera(p, mode) {
  const fh = { x: Math.sin(p.heading), z: Math.cos(p.heading) };
  const back = mode === 'cockpit' ? 0 : 150;
  const up = mode === 'cockpit' ? 7 : 42;
  return {
    x: p.x - fh.x * back, y: p.y + up, z: p.z - fh.z * back,
    heading: p.heading, pitch: p.pitch * 0.55 - (mode === 'cockpit' ? 0.02 : 0.1),
    roll: p.roll * 0.35, focal: 830,
  };
}

export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sh = Math.sin(cam.heading), ch = Math.cos(cam.heading);
  const rx = dx * ch - dz * sh;
  const fwd = dx * sh + dz * ch;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const cy = dy * cp - fwd * sp;
  const cz = dy * sp + fwd * cp;
  if (cz < 12) return null;
  let sx = W / 2 + (rx / cz) * cam.focal;
  let sy = H * 0.47 - (cy / cz) * cam.focal;
  if (cam.roll) {
    const c = Math.cos(-cam.roll), s = Math.sin(-cam.roll);
    const ox = sx - W / 2, oy = sy - H * 0.47;
    sx = W / 2 + ox * c - oy * s; sy = H * 0.47 + ox * s + oy * c;
  }
  return { x: sx, y: sy, z: cz, s: cam.focal / cz };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

const PHASE_SKY = [
  ['#0a2140', '#1a4a72', '#5d93ad', '#c9a877'],  // fjord golden-blue twilight
  ['#140f26', '#33254d', '#5c4a63', '#a8765a'],  // caldera volcanic dusk
  ['#16222e', '#2c4256', '#546b7d', '#93a8b5'],  // escort grey storm
  ['#081a33', '#123d63', '#3d7d99', '#7fb6c9'],  // final floodlit night
];
export function drawSky(ctx, cam, time, phase = 0) {
  const sky = PHASE_SKY[phase] || PHASE_SKY[0];
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, sky[0]); g.addColorStop(0.45, sky[1]);
  g.addColorStop(0.82, sky[2]); g.addColorStop(1, sky[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Stars fading toward the horizon.
  ctx.fillStyle = '#eaf8ff';
  for (let i = 0; i < 150; i++) {
    const x = hash2(i, 7) * W, y = hash2(i, 13) * H * 0.42;
    ctx.globalAlpha = 0.25 + hash2(i, 3) * 0.7 * (1 - y / (H * 0.5));
    ctx.fillRect(x, y, hash2(i, 5) > 0.9 ? 2.4 : 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  // Moon with halo, upper left.
  const mx = 190 - Math.sin(cam.heading) * 60, my = 96;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  halo.addColorStop(0, 'rgba(240,250,255,0.55)'); halo.addColorStop(1, 'rgba(240,250,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4faff'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(180,205,225,0.7)';
  ctx.beginPath(); ctx.arc(mx - 9, my - 5, 6, 0, 7); ctx.arc(mx + 10, my + 9, 4, 0, 7); ctx.fill();
  const glow = ctx.createLinearGradient(0, H * 0.34, 0, H * 0.62);
  glow.addColorStop(0, 'rgba(255,150,90,0)');
  glow.addColorStop(0.75, 'rgba(255,150,90,0.20)');
  glow.addColorStop(1, 'rgba(255,180,110,0.30)');
  ctx.fillStyle = glow; ctx.fillRect(0, H * 0.34, W, H * 0.28);
  drawAurora(ctx, time);
  drawFarRidges(ctx, cam);
  // Soft twilight cloud puffs drifting over the ridges.
  for (let i = 0; i < 16; i++) {
    const cx = ((hash2(i, 21) * (W + 420) + time * (6 + i)) % (W + 420)) - 210;
    const cy = 70 + hash2(i, 23) * 170;
    const s = 34 + hash2(i, 27) * 52;
    for (let k = 0; k < 9; k++) {
      const ox = (hash2(i * 9 + k, 31) - 0.5) * 2.1;
      const oy = (hash2(i * 9 + k, 37) - 0.5) * 0.55;
      const r = 0.34 + hash2(i * 9 + k, 41) * 0.5;
      ctx.fillStyle = `rgba(226,240,248,${0.10 + hash2(i * 9 + k, 43) * 0.13})`;
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s, s * r, s * r * 0.52, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,196,150,0.20)';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.22, s * 0.9, s * 0.2, 0, 0, 7); ctx.fill();
  }
}

function drawAurora(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [
    { y: 58, amp: 44, col: PALETTE.auroraA, a: 0.5, ph: 0 },
    { y: 112, amp: 58, col: PALETTE.auroraC, a: 0.34, ph: 2.1 },
    { y: 164, amp: 40, col: PALETTE.auroraB, a: 0.3, ph: 4.4 },
  ];
  for (const r of ribbons) {
    const grad = ctx.createLinearGradient(0, r.y - 30, 0, r.y + 190);
    grad.addColorStop(0, r.col); grad.addColorStop(1, 'rgba(20,80,90,0)');
    ctx.globalAlpha = r.a; ctx.fillStyle = grad;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = r.y + Math.sin(x / 330 + r.ph + time * 0.07) * r.amp
        + Math.sin(x / 121 + r.ph) * 13;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = r.y + 150 + Math.sin(x / 330 + r.ph + time * 0.07) * r.amp
        + Math.sin(x / 97 + r.ph) * 22;
      ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    // Vertical curtain streaks.
    ctx.globalAlpha = r.a * 0.22; ctx.strokeStyle = r.col; ctx.lineWidth = 2;
    for (let x = 30; x < W; x += 46) {
      const y = r.y + Math.sin(x / 330 + r.ph + time * 0.07) * r.amp;
      ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x - 10, y + 82); ctx.stroke();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawFarRidges(ctx, cam) {
  const layers = [
    { base: 392, amp: 128, col: 'rgba(58,96,128,0.75)', seed: 3, par: 26 },
    { base: 430, amp: 96, col: 'rgba(38,70,98,0.88)', seed: 11, par: 52 },
  ];
  for (const L of layers) {
    ctx.beginPath(); ctx.moveTo(-20, H * 0.62);
    for (let x = -20; x <= W + 20; x += 40) {
      const n = hash2(Math.floor((x + cam.heading * L.par * 8) / 40), L.seed);
      const y = L.base - n * L.amp - Math.sin(x / 260 + L.seed) * 26;
      ctx.lineTo(x, y);
      ctx.lineTo(x + 20, y + 34 + n * 30);
    }
    ctx.lineTo(W + 20, H * 0.62); ctx.closePath();
    ctx.fillStyle = L.col; ctx.fill();
    // Snow caps catching twilight.
    ctx.fillStyle = 'rgba(234,246,251,0.5)';
    for (let x = 0; x <= W; x += 80) {
      const n = hash2(Math.floor((x + cam.heading * L.par * 8) / 40), L.seed);
      const y = L.base - n * L.amp - Math.sin(x / 260 + L.seed) * 26;
      ctx.beginPath(); ctx.moveTo(x - 16, y + 20); ctx.lineTo(x, y); ctx.lineTo(x + 16, y + 20);
      ctx.lineTo(x + 5, y + 13); ctx.lineTo(x, y + 20); ctx.lineTo(x - 6, y + 12);
      ctx.closePath(); ctx.fill();
    }
  }
}

const PHASE_TINT = [[1.1, 0.99, 0.8], [0.94, 0.8, 0.98], [0.8, 0.88, 0.96], [0.72, 0.84, 1.08]];
export function drawTerrain(ctx, cam, phase = 0) {
  // World-aligned facet grid: irregular low-poly facets, not a camera quilt.
  const step = 300;
  const x0 = Math.floor((cam.x - 7500) / step) * step;
  const z0 = Math.floor((cam.z - 1200) / step) * step;
  const quads = [];
  for (let gz = 0; gz < 56; gz++) {
    for (let gx = 0; gx < 50; gx++) {
      const x = x0 + gx * step, z = z0 + gz * step;
      const corners = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
        .map(([px, pz]) => ({ x: px, z: pz, y: terrainHeight(px, pz) }));
      const mx = x + step / 2, mz = z + step / 2;
      const dist = Math.hypot(mx - cam.x, mz - cam.z);
      if (dist > 15500) continue;
      const pts = corners.map((c) => project(cam, c.x, c.y, c.z));
      if (pts.some((p) => !p)) continue;
      if (pts.every((p) => p.x < -80 || p.x > W + 80 || p.y < -80 || p.y > H + 80)) continue;
      quads.push({ corners, pts, mx, mz, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const mh = q.corners.reduce((s, c) => s + c.y, 0) / 4;
    const slope = (Math.abs(q.corners[2].y - q.corners[0].y)
      + Math.abs(q.corners[1].y - q.corners[3].y)) / (step * 1.6);
    let rgb = terrainColor(q.mx, q.mz, mh, slope);
    const shade = clamp(0.985 + (q.corners[1].y - q.corners[0].y) / 2600, 0.94, 1.03);
    const tint = PHASE_TINT[phase] || PHASE_TINT[0];
    rgb = rgb.map((v, i) => clamp(v * shade * tint[i], 0, 255));
    poly(ctx, q.pts, fogMix(rgb, q.dist));
  }
}

function glowDot(ctx, p, r, col) {
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
}

export function drawRing(ctx, cam, ring, active, time) {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const p = project(cam, ring.x + Math.cos(a) * ring.r, ring.y + Math.sin(a) * ring.r, ring.z);
    if (!p) return;
    pts.push(p);
  }
  const centre = project(cam, ring.x, ring.y, ring.z);
  const width = clamp(centre.s * 7, 3, 15);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    ctx.strokeStyle = i % 2 ? (active ? '#ffb347' : 'rgba(160,190,205,0.55)')
      : (active ? '#39f2b0' : 'rgba(120,160,180,0.55)');
    ctx.lineWidth = width;
    ctx.shadowColor = active ? '#ffb347' : 'transparent'; ctx.shadowBlur = active ? 16 : 0;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (active) {
    const pulse = 1 + Math.sin(time * 4) * 0.12;
    ctx.strokeStyle = 'rgba(125,240,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, ring.r * centre.s * pulse, 0, 7); ctx.stroke();
  }
  ctx.restore();
  return centre;
}

function box(ctx, cam, x, y, z, w, h, d, cols) {
  const c = [
    [x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d],
    [x - w, y + h, z - d], [x + w, y + h, z - d], [x + w, y + h, z + d], [x - w, y + h, z + d],
  ].map(([px, py, pz]) => project(cam, px, py, pz));
  if (c.some((p) => !p)) return;
  poly(ctx, [c[0], c[1], c[5], c[4]], cols[0]);
  poly(ctx, [c[1], c[2], c[6], c[5]], cols[1]);
  poly(ctx, [c[4], c[5], c[6], c[7]], cols[2]);
}

export function drawObjects(ctx, cam, state, time) {
  const p = state.plane;
  // Pines on the fjord shoulders.
  for (const t of pinesNear(p.x, p.z)) {
    const base = project(cam, t.x, t.y, t.z);
    const top = project(cam, t.x, t.y + t.s, t.z);
    if (!base || !top || base.z > 8000) continue;
    const wdt = clamp(t.s * 0.32 * base.s, 1, 26);
    ctx.fillStyle = 'rgba(20,50,80,0.35)';
    ctx.beginPath(); ctx.ellipse(base.x + wdt * 0.7, base.y, wdt * 1.15, wdt * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = PALETTE.pine;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(base.x - wdt, base.y); ctx.lineTo(base.x + wdt, base.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(234,246,251,0.75)';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y); ctx.lineTo(base.x - wdt * 0.45, top.y + (base.y - top.y) * 0.42);
    ctx.lineTo(base.x + wdt * 0.45, top.y + (base.y - top.y) * 0.42);
    ctx.closePath(); ctx.fill();
  }
  drawRunway(ctx, cam, time);
  drawVillage(ctx, cam, time);
  if (state.mission.phase === 2) drawSnowfall(ctx, time);
  drawOutpost(ctx, cam, time);
  drawShip(ctx, cam, time);
  drawLighthouse(ctx, cam, time);
  // Mission rings, far to near.
  const rings = [...ROUTE.gates.map((g, i) => ({ ...g, active: state.mission.phase === 0 && state.mission.gate === i })),
    { ...ROUTE.caldera, active: state.mission.phase === 1 },
    { ...ROUTE.ship, active: state.mission.phase === 2 }];
  rings.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z));
  for (const r of rings) drawRing(ctx, cam, r, r.active, time);
  // Supply pod with orange smoke.
  const pod = state.mission.pod;
  if (pod) {
    const pp = project(cam, pod.x, pod.y, pod.z);
    if (pp) {
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = `rgba(255,110,50,${0.5 - i * 0.06})`;
        ctx.beginPath(); ctx.arc(pp.x - i * 7, pp.y - i * 11, clamp(9 * pp.s, 3, 18) + i * 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ff5a36';
      const s = clamp(14 * pp.s, 5, 30);
      ctx.fillRect(pp.x - s / 2, pp.y - s / 2, s, s * 0.8);
      ctx.fillStyle = '#fff'; ctx.font = `700 ${clamp(s * 0.55, 7, 16)}px Arial, sans-serif`;
      ctx.textAlign = 'center'; ctx.fillText('+', pp.x, pp.y + s * 0.22);
    }
  }
}

function drawRunway(ctx, cam, time) {
  const { x, z0, z1, width } = ROUTE.runway;
  const y = 27;
  const corners = [[x - width, z0], [x + width, z0], [x + width, z1], [x - width, z1]]
    .map(([px, pz]) => project(cam, px, y, pz));
  if (corners.some((c) => !c)) return;
  poly(ctx, corners, '#2c3e50');
  // Snow banks either side.
  for (const side of [-1, 1]) {
    const bank = [[x + side * width, z0], [x + side * (width + 55), z0],
      [x + side * (width + 55), z1], [x + side * width, z1]]
      .map(([px, pz]) => project(cam, px, y + 3, pz));
    if (!bank.some((c) => !c)) poly(ctx, bank, '#dceef6');
  }
  // Threshold bars, centreline, touchdown zone.
  ctx.fillStyle = '#f4faff';
  for (let i = -3; i <= 3; i++) {
    const a = project(cam, x + i * 20 - 6, y + 1, z0 + 60);
    const b = project(cam, x + i * 20 + 6, y + 1, z0 + 60);
    const c = project(cam, x + i * 20 + 6, y + 1, z0 + 190);
    const d = project(cam, x + i * 20 - 6, y + 1, z0 + 190);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f4faff');
  }
  for (let z = z0 + 320; z < z1 - 200; z += 260) {
    const a = project(cam, x - 5, y + 1, z), b = project(cam, x + 5, y + 1, z);
    const c = project(cam, x + 5, y + 1, z + 130), d = project(cam, x - 5, y + 1, z + 130);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f4faff');
  }
  const num = project(cam, x, y + 2, z0 + 620);
  if (num && num.z < 7000) {
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = `900 ${clamp(120 * num.s, 12, 92)}px Arial, sans-serif`;
    ctx.fillText('36', num.x, num.y);
  }
  // Amber edge lights + PAPI (2 white / 2 red on glide).
  for (let z = z0; z <= z1; z += 300) {
    for (const side of [-1, 1]) {
      const lp = project(cam, x + side * (width + 14), y + 6, z);
      if (lp && lp.z < 9000) glowDot(ctx, lp, clamp(3.2 * lp.s, 1.1, 4.2), 'rgba(255,179,71,0.9)');
    }
  }
  for (let i = 0; i < 4; i++) {
    const lp = project(cam, x - width - 70 - i * 34, y + 8, z0 + 420);
    if (lp) glowDot(ctx, lp, clamp(7 * lp.s, 2, 9), i < 2 ? 'rgba(255,255,255,0.95)' : 'rgba(255,60,40,0.95)');
  }
  // Approach light gantry flashing in sequence.
  for (let i = 0; i < 6; i++) {
    const lp = project(cam, x, y + 10, z0 - 140 - i * 150);
    if (!lp) continue;
    ctx.strokeStyle = 'rgba(220,235,245,0.8)'; ctx.lineWidth = clamp(3 * lp.s, 1, 4);
    ctx.beginPath(); ctx.moveTo(lp.x - 26 * lp.s, lp.y); ctx.lineTo(lp.x + 26 * lp.s, lp.y); ctx.stroke();
    const bright = Math.floor(time * 3 + i) % 6 === 0;
    glowDot(ctx, lp, clamp((bright ? 7 : 3.4) * lp.s, 1.2, 8),
      bright ? 'rgba(255,255,255,0.95)' : 'rgba(200,225,240,0.55)');
  }
}

function drawOutpost(ctx, cam, time) {
  const { x, z } = ROUTE.outpost;
  const y = 64;
  box(ctx, cam, x - 190, y, z, 150, 84, 110, ['#c8432b', '#a93420', '#e8f2f7']);
  box(ctx, cam, x + 180, y, z + 90, 128, 68, 96, ['#e8eef2', '#c3d2dc', '#ffffff']);
  box(ctx, cam, x + 10, y, z - 220, 96, 56, 76, ['#2e6f8e', '#245a75', '#e8f2f7']);
  // Lit windows.
  for (let i = 0; i < 8; i++) {
    const wp = project(cam, x - 190 + i * 34, y + 30, z - 72);
    if (wp && wp.z < 8000) glowDot(ctx, wp, clamp(5 * wp.s, 1.4, 6), 'rgba(255,205,110,0.95)');
  }
  // Radio mast with blinking beacon + steam from the geothermal vent.
  const mastBase = project(cam, x + 230, y, z - 90);
  const mastTop = project(cam, x + 230, y + 210, z - 90);
  if (mastBase && mastTop) {
    ctx.strokeStyle = '#d7e6ee'; ctx.lineWidth = clamp(3 * mastBase.s, 1, 5);
    ctx.beginPath(); ctx.moveTo(mastBase.x, mastBase.y); ctx.lineTo(mastTop.x, mastTop.y); ctx.stroke();
    if (Math.sin(time * 2.6) > 0) glowDot(ctx, mastTop, clamp(7 * mastTop.s, 2, 9), 'rgba(255,70,50,0.95)');
  }
  for (let i = 0; i < 9; i++) {
    const sp = project(cam, x - 320 + Math.sin(time * 0.8 + i) * 26, y + 30 + i * 42, z + 190);
    if (sp) {
      ctx.fillStyle = `rgba(240,248,252,${0.34 - i * 0.03})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, clamp((26 + i * 17) * sp.s, 4, 90), 0, 7); ctx.fill();
    }
  }
  // Drop pad circle.
  const pad = project(cam, x, y + 2, z);
  if (pad) {
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = clamp(6 * pad.s, 2, 9);
    ctx.beginPath(); ctx.ellipse(pad.x, pad.y, 190 * pad.s, 52 * pad.s, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.textAlign = 'center';
    ctx.font = `900 ${clamp(90 * pad.s, 10, 64)}px Arial, sans-serif`;
    ctx.fillText('H', pad.x, pad.y + 24 * pad.s);
  }
}

function drawShip(ctx, cam, time) {
  const { x, z } = ROUTE.ship;
  const y = 2;
  // Icebreaker hull, superstructure, crane and searchlight.
  box(ctx, cam, x, y, z, 330, 70, 80, ['#b33a26', '#8f2c1c', '#d84c30']);
  box(ctx, cam, x - 140, y + 70, z, 120, 130, 68, ['#eef4f7', '#c9d8e1', '#ffffff']);
  box(ctx, cam, x + 110, y + 70, z, 88, 84, 62, ['#2e6f8e', '#245a75', '#e8f2f7']);
  box(ctx, cam, x + 30, y + 70, z, 52, 44, 58, ['#2e8e6f', '#24755c', '#3aa883']);
  box(ctx, cam, x + 150, y + 70, z, 48, 38, 54, ['#e0a32e', '#bd8620', '#f2bc4a']);
  box(ctx, cam, x - 270, y + 70, z, 44, 60, 50, ['#2e6f8e', '#245a75', '#3d86ab']);
  const bow = project(cam, x + 430, y + 26, z);
  const stern = project(cam, x - 230, y + 30, z);
  const hullTop = project(cam, x + 200, y + 48, z);
  if (bow && stern && hullTop) poly(ctx, [stern, hullTop, bow], '#c8432b');
  for (let i = 0; i < 7; i++) {
    const wp = project(cam, x - 150 + i * 42, y + 96, z - 46);
    if (wp && wp.z < 8000) glowDot(ctx, wp, clamp(5 * wp.s, 1.4, 6), 'rgba(255,205,110,0.95)');
  }
  const mast = project(cam, x - 90, y + 235, z);
  const mastB = project(cam, x - 90, y + 130, z);
  if (mast && mastB) {
    ctx.strokeStyle = '#e8f2f7'; ctx.lineWidth = clamp(4 * mastB.s, 1, 6);
    ctx.beginPath(); ctx.moveTo(mastB.x, mastB.y); ctx.lineTo(mast.x, mast.y); ctx.stroke();
    glowDot(ctx, mast, clamp(7 * mast.s, 2, 9), 'rgba(255,220,150,0.95)');
    // Searchlight cone sweeping the ice.
    const sweep = Math.sin(time * 0.9) * 420;
    const hit = project(cam, x + sweep, y + 4, z - 520);
    if (hit) {
      const grad = ctx.createLinearGradient(mast.x, mast.y, hit.x, hit.y);
      grad.addColorStop(0, 'rgba(255,240,190,0.5)'); grad.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(mast.x, mast.y);
      ctx.lineTo(hit.x - 90 * hit.s, hit.y); ctx.lineTo(hit.x + 90 * hit.s, hit.y);
      ctx.closePath(); ctx.fill();
    }
  }
  // Broken ice channel astern.
  for (let i = 0; i < 12; i++) {
    const ip = project(cam, x - 320 - i * 130, y + 3, z + Math.sin(i * 2.4) * 60);
    if (ip) {
      ctx.fillStyle = 'rgba(205,235,248,0.55)';
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2;
        const rr = clamp(95 * ip.s, 3, 80) * (0.7 + hash2(i, k) * 0.55);
        const px = ip.x + Math.cos(a) * rr, py = ip.y + Math.sin(a) * rr * 0.24;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawLighthouse(ctx, cam, time) {
  const x = -980, z = 1500, y = terrainHeight(x, z);
  box(ctx, cam, x, y, z, 34, 190, 34, ['#eef4f7', '#c8432b', '#ffffff']);
  const lamp = project(cam, x, y + 215, z);
  if (lamp && lamp.z < 10000) {
    glowDot(ctx, lamp, clamp(10 * lamp.s, 2, 12), 'rgba(255,220,150,0.95)');
    const sweep = Math.sin(time * 0.55) * 900;
    const hit = project(cam, x + 700, y + 10, z + sweep);
    if (hit) {
      ctx.fillStyle = 'rgba(255,240,190,0.16)';
      ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y);
      ctx.lineTo(hit.x - 60 * hit.s, hit.y); ctx.lineTo(hit.x + 60 * hit.s, hit.y);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawVillage(ctx, cam, time) {
  // Lit arctic village beside the runway: houses, warm windows, a tower.
  for (let i = 0; i < 14; i++) {
    const x = 620 + (i % 5) * 190 + hash2(i, 3) * 80;
    const z = 12100 + Math.floor(i / 5) * 620 + hash2(i, 5) * 240;
    const y = terrainHeight(x, z);
    box(ctx, cam, x, y, z, 62, 44, 52,
      i % 3 ? ['#e8eef2', '#c3d2dc', '#ffffff'] : ['#c8432b', '#a93420', '#e8f2f7']);
    const wp = project(cam, x, y + 26, z - 54);
    if (wp && wp.z < 9000) glowDot(ctx, wp, clamp(4.5 * wp.s, 1.2, 5), 'rgba(255,205,110,0.95)');
  }
  const tx = -560, tz = 12600, ty = terrainHeight(tx, tz);
  box(ctx, cam, tx, ty, tz, 46, 190, 46, ['#dfeaf1', '#b9cdd9', '#ffffff']);
  const cab = project(cam, tx, ty + 215, tz);
  if (cab && cab.z < 9000) glowDot(ctx, cab, clamp(8 * cab.s, 2, 9), 'rgba(255,220,150,0.95)');
  void time;
}

function drawSnowfall(ctx, time) {
  ctx.strokeStyle = 'rgba(240,250,255,0.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 130; i++) {
    const x = ((hash2(i, 51) * W + time * 130) % W);
    const y = ((hash2(i, 53) * H + time * 260) % H);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 15); ctx.stroke();
  }
}
