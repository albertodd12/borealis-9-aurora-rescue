// The rescue sortie: three fjord gates, a caldera supply drop, a low
// icebreaker escort, then a graded landing on the ice runway.
import { ROUTE } from './config.js';
import { terrainHeight } from './terrain.js';
import { touchdownGrade } from './flight-model.js';

export function newMission() {
  return {
    phase: 0, gate: 0, score: 0, time: 0, message: '', messageT: 0,
    pod: null, podDropped: false, escort: 0, landed: null, crashed: false,
    events: [],
  };
}

export function targetFor(m) {
  if (m.phase === 0) return ROUTE.gates[m.gate];
  if (m.phase === 1) return ROUTE.caldera;
  if (m.phase === 2) return ROUTE.ship;
  return { x: ROUTE.runway.x, y: 90, z: ROUTE.runway.z0 + 500, label: ROUTE.runway.label };
}

function say(m, text) { m.message = text; m.messageT = 3.2; m.events.push(text); }

export function stepMission(m, p, input, dt) {
  m.time += dt;
  m.messageT = Math.max(0, m.messageT - dt);
  const t = targetFor(m);
  const dist = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
  if (m.phase === 0 && dist < ROUTE.gates[m.gate].r) {
    m.score += 250; say(m, `${ROUTE.gates[m.gate].label} CLEAR  +250`);
    m.gate += 1;
    if (m.gate >= ROUTE.gates.length) { m.phase = 1; say(m, 'CALDERA OUTPOST AHEAD — ARM THE POD'); }
  } else if (m.phase === 1) {
    if (input.drop && !m.podDropped) {
      m.podDropped = true;
      m.pod = { x: p.x, y: p.y - 8, z: p.z, vx: Math.sin(p.heading) * p.speed * 0.55,
        vy: 0, vz: Math.cos(p.heading) * p.speed * 0.55, landed: false };
      say(m, 'SUPPLY POD AWAY');
    }
    if (m.pod && !m.pod.landed) {
      const pod = m.pod;
      pod.vy -= 26 * dt; pod.vx *= (1 - dt * 0.7); pod.vz *= (1 - dt * 0.7);
      pod.x += pod.vx * dt; pod.y += pod.vy * dt; pod.z += pod.vz * dt;
      const g = terrainHeight(pod.x, pod.z);
      if (pod.y <= g + 4) {
        pod.y = g + 4; pod.landed = true;
        const miss = Math.hypot(pod.x - ROUTE.outpost.x, pod.z - ROUTE.outpost.z);
        const pts = miss < 220 ? 500 : miss < 520 ? 300 : 120;
        m.score += pts; say(m, `POD DOWN ${Math.round(miss)} M FROM PAD  +${pts}`);
        m.phase = 2;
      }
    } else if (!m.podDropped && dist < ROUTE.caldera.r * 0.8) {
      say(m, 'PRESS SPACE — DROP THE POD');
    }
  } else if (m.phase === 2) {
    if (dist < 620) m.escort = Math.min(100, m.escort + dt * 16);
    if (m.escort >= 100) {
      m.score += 400; m.phase = 3; say(m, 'ESCORT COMPLETE  +400 — TURN FINAL RWY 36');
    }
  } else if (m.phase === 3 && !m.landed) {
    const onStrip = Math.abs(p.x - ROUTE.runway.x) < ROUTE.runway.width
      && p.z > ROUTE.runway.z0 && p.z < ROUTE.runway.z1;
    if (onStrip && p.agl < 7 && p.gear) {
      m.landed = touchdownGrade(p);
      m.score += m.landed.score * 6;
      say(m, `TOUCHDOWN ${m.landed.grade} · ${m.landed.label}`);
    }
  }
  if (p.agl < 3 && !m.landed && m.phase !== 3) {
    m.crashed = true; say(m, 'TERRAIN IMPACT — PRESS R TO RETRY');
  }
  if (m.phase === 3 && p.agl < 3 && !m.landed) {
    const onStrip = Math.abs(p.x - ROUTE.runway.x) < ROUTE.runway.width
      && p.z > ROUTE.runway.z0 && p.z < ROUTE.runway.z1;
    if (!onStrip || !p.gear) { m.crashed = true; say(m, 'ROUGH ARRIVAL — PRESS R TO RETRY'); }
  }
  return dist;
}
