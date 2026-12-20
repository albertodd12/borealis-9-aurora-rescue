// Arcade-but-honest flight model: bank-to-turn, stall, flaps/gear drag,
// crosswind gusts, fuel burn, terrain damage and graded touchdown.
import { ROUTE, clamp } from './config.js';
import { terrainHeight } from './terrain.js';

export function newPlane() {
  return {
    x: ROUTE.start.x, y: ROUTE.start.y, z: ROUTE.start.z,
    heading: ROUTE.start.heading, pitch: 0.02, roll: 0,
    speed: 118, throttle: 0.72, gear: false, flaps: 0,
    fuel: 100, damage: 0, g: 1, vsi: 0, agl: 600, stalled: false,
  };
}

export function stepPlane(p, input, dt, time) {
  const gust = Math.sin(time * 0.7 + p.z / 900) * 0.012
    + Math.sin(time * 2.3) * 0.006;
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 3.2);
  p.pitch += ((input.pitch * 0.42) - p.pitch) * Math.min(1, dt * 2.4);
  if (input.throttle) p.throttle = clamp(p.throttle + input.throttle * dt * 0.45, 0, 1);
  const drag = 0.16 + p.flaps * 0.1 + (p.gear ? 0.12 : 0)
    + Math.abs(p.roll) * 0.05 + Math.max(0, p.pitch) * 0.22;
  const thrust = p.throttle * 62;
  p.speed += (thrust - drag * p.speed * 0.62 - Math.sin(p.pitch) * 34) * dt;
  p.speed = clamp(p.speed, 28, 205);
  p.stalled = p.speed < 58 && p.pitch > 0.08;
  if (p.stalled) p.pitch -= dt * 0.55;
  p.heading += Math.tan(p.roll) * (9.81 / Math.max(45, p.speed)) * dt + gust * dt;
  const climb = Math.sin(p.pitch) * p.speed - (p.stalled ? 16 : 0);
  p.vsi = climb;
  p.g = 1 / Math.max(0.45, Math.cos(p.roll)) + Math.max(0, input.pitch) * 0.7;
  p.x += Math.sin(p.heading) * p.speed * dt + Math.sin(time * 0.5) * 2.2 * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  p.y += climb * dt;
  p.fuel = Math.max(0, p.fuel - dt * (0.16 + p.throttle * 0.34));
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.2);
  const ground = terrainHeight(p.x, p.z);
  p.agl = p.y - ground;
  return ground;
}

export function touchdownGrade(p) {
  const sink = Math.abs(Math.min(0, p.vsi));
  const centre = Math.abs(p.x - ROUTE.runway.x);
  const score = 100 - sink * 5.2 - centre * 0.55
    - Math.abs(p.roll) * 46 - Math.max(0, p.speed - 82) * 0.5;
  if (score >= 88) return { grade: 'S', label: 'GREASER', score: Math.round(score) };
  if (score >= 74) return { grade: 'A', label: 'SMOOTH', score: Math.round(score) };
  if (score >= 58) return { grade: 'B', label: 'FIRM', score: Math.round(score) };
  if (score >= 40) return { grade: 'C', label: 'HARD', score: Math.round(score) };
  return { grade: 'D', label: 'SURVIVED', score: Math.max(0, Math.round(score)) };
}
