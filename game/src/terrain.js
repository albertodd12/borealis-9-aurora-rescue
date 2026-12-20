// Procedural polar terrain: a meandering ice fjord between snow ridges,
// a geothermal caldera with a research outpost, and a plowed ice runway.
import { ROUTE, clamp, fbm, smooth } from './config.js';

export function fjordCenter(z) {
  return 620 * Math.sin(z / 2700) + 260 * Math.sin(z / 1150 + 1.7);
}

export function terrainHeight(x, z) {
  const dFjord = Math.abs(x - fjordCenter(z));
  // Mountain walls rise away from the fjord channel.
  const wall = smooth(900, 3800, dFjord);
  let h = -6 + wall * (300 + fbm(x / 1700, z / 1700) * 720);
  h += smooth(500, 1600, dFjord) * fbm(x / 900, z / 900) * 120;
  // Snow plain shoulders beside the water.
  h = Math.max(h, smooth(680, 1150, dFjord) * 46 - 4);
  // Caldera: raised rim, sunken warm floor east of the fjord.
  const cd = Math.hypot(x - 1500, z - 6600);
  h += Math.exp(-((cd - 1500) ** 2) / (2 * 420 ** 2)) * 520;
  const floor = smooth(1500, 700, cd);
  h = h * (1 - floor * 0.82) + floor * 58;
  // Outpost pad and runway are graded flat.
  const pad = smooth(520, 180, Math.hypot(x - ROUTE.outpost.x, z - ROUTE.outpost.z));
  h = h * (1 - pad) + pad * 64;
  const rwy = smooth(700, 260, Math.abs(x - ROUTE.runway.x))
    * smooth(ROUTE.runway.z0 - 900, ROUTE.runway.z0 - 150, z)
    * (1 - smooth(ROUTE.runway.z1 + 150, ROUTE.runway.z1 + 900, z));
  h = h * (1 - rwy) + rwy * 26;
  return h;
}

export function isWater(x, z) {
  return terrainHeight(x, z) < 2 && Math.abs(x - fjordCenter(z)) < 760;
}

// Colour for one terrain quad from height, slope and place. Bright snow
// carries the thumbnail; basalt and pine give the fjord its contrast.
export function terrainColor(x, z, h, slope) {
  if (h < 14 && Math.abs(x - fjordCenter(z)) < 880) {
    // Frozen fjord: pale ice sheets blending into deep teal leads.
    const crack = fbm(x / 700, z / 700);
    const t = Math.max(0, Math.min(1, (crack - 0.34) * 1.9));
    return [16 + t * 150, 78 + t * 138, 112 + t * 122];
  }
  const caldera = Math.hypot(x - 1500, z - 6600);
  if (caldera < 950 && h < 130) {
    // Geothermal floor: dark basalt, warm mineral crust near fissures.
    const fiss = fbm(x / 180 + 9, z / 180);
    return fiss > 0.66 ? [176, 96, 52] : [52, 58, 66];
  }
  // Slate-blue mountains with snow only up high; patchy ice on the plain.
  const t = Math.max(0, Math.min(1, (h - 120) / 620));
  const patch = fbm(x / 1100 + 4, z / 1100);
  let rgb = [124 + t * 120 + patch * 14, 158 + t * 92 + patch * 10, 184 + t * 68];
  if (h < 120) rgb = [178 + patch * 34, 214 + patch * 20, 232 + patch * 12];
  if (slope > 0.42) {
    const k = Math.min(1, (slope - 0.42) * 2.4);
    rgb = rgb.map((v, i) => v + ([44, 62, 84][i] - v) * k);
  }
  return rgb;
}

export function fogMix(rgb, dist) {
  const t = clamp(1 - Math.exp(-dist / 9500), 0, 0.86);
  const fog = [127, 182, 201];
  return `rgb(${Math.round(rgb[0] + (fog[0] - rgb[0]) * t)},${
    Math.round(rgb[1] + (fog[1] - rgb[1]) * t)},${
    Math.round(rgb[2] + (fog[2] - rgb[2]) * t)})`;
}

// Deterministic pine stands on the fjord shoulders.
export function pinesNear(cx, cz) {
  const out = [];
  const cell = 420;
  for (let gz = Math.floor((cz - 500) / cell); gz < (cz + 9000) / cell; gz++) {
    for (let gx = -6; gx <= 6; gx++) {
      const seed = Math.sin(gx * 91.7 + gz * 57.3) * 10000;
      const r = seed - Math.floor(seed);
      if (r < 0.35) continue;
      const x = fjordCenter(gz * cell) + gx * cell + r * 180;
      const z = gz * cell + r * 260;
      const h = terrainHeight(x, z);
      if (h > 14 && h < 240 && !(Math.abs(x) < 620 && z > 10800)) out.push({ x, y: h, z, s: 44 + r * 44 });
    }
  }
  return out.filter((p) => Math.hypot(p.x - cx, p.z - cz) < 9500);
}
