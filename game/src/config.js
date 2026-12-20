// Borealis-9 — Aurora Rescue. Polar-twilight search-and-rescue sortie:
// fjord gates -> caldera supply drop -> icebreaker escort -> ice-runway landing.
export const W = 1280;
export const H = 800;
export const TITLE = 'BOREALIS-9';
export const SUBTITLE = 'AURORA RESCUE';

export const PALETTE = {
  skyTop: '#081a33', skyMid: '#123d63', horizon: '#7fb6c9',
  auroraA: '#39f2b0', auroraB: '#7b6cff', auroraC: '#2fd4ff',
  snow: '#eaf6fb', ice: '#bfe6f2', water: '#14506e', rock: '#33465e',
  basalt: '#22303f', pine: '#123c33', amber: '#ffb347', orange: '#ff5a36',
  cyan: '#7df0ff', hud: '#aef4ff', panel: 'rgba(3,20,38,0.78)',
};

export const ROUTE = {
  start: { x: -180, y: 620, z: -4600, heading: 0.04 },
  gates: [
    { x: 120, y: 560, z: -1400, r: 150, label: 'GATE 1' },
    { x: -420, y: 500, z: 900, r: 150, label: 'GATE 2' },
    { x: 380, y: 470, z: 3200, r: 150, label: 'GATE 3' },
  ],
  caldera: { x: 950, y: 430, z: 6200, r: 170, label: 'DROP ZONE' },
  outpost: { x: 950, z: 6400 },
  ship: { x: -520, y: 240, z: 9300, r: 180, label: 'ESCORT RING' },
  runway: { x: 0, z0: 12200, z1: 14600, width: 135, label: 'RWY 36' },
};

export const PHASES = [
  'PHASE 1 · FJORD GATES',
  'PHASE 2 · CALDERA DROP',
  'PHASE 3 · ICEBREAKER ESCORT',
  'PHASE 4 · FINAL · RWY 36',
];

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smooth(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export function fmt(n, d = 0) {
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
// Deterministic hash noise: same world on every machine, no assets.
export function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function valueNoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(
    lerp(hash2(xi, zi), hash2(xi + 1, zi), u),
    lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
export function fbm(x, z) {
  return valueNoise(x, z) * 0.55 + valueNoise(x * 2.1 + 13, z * 2.1 + 7) * 0.3
    + valueNoise(x * 4.3 + 31, z * 4.3 + 17) * 0.15;
}
