// Borealis-9 — Aurora Rescue. A complete rescue sortie in one flight:
// fjord gates, caldera supply drop, icebreaker escort, graded ice landing.
import { H, PHASES, ROUTE, SUBTITLE, TITLE, W, fmt } from './config.js';
import { newPlane, stepPlane } from './flight-model.js';
import { newMission, stepMission } from './missions.js';
import { drawObjects, drawSky, drawTerrain, makeCamera } from './renderer.js';
import { drawCockpit, drawJet } from './aircraft.js';
import { drawHud } from './hud.js';
import { FlightAudio } from './audio.js';
import { makeInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  plane: newPlane(), mission: newMission(),
  camera: 'chase', paused: false, started: false, time: 0,
};
const audio = new FlightAudio();
let lastEvents = 0;

function reset() {
  state.plane = newPlane();
  state.mission = newMission();
  state.paused = false; state.started = true; lastEvents = 0;
}

// Screenshot states are real game states, posed mid-sortie so each frame
// proves a different system: gates, cockpit drop, escort, final approach.
function poseShot(name) {
  const p = state.plane, m = state.mission;
  state.started = true;
  if (name === 'fjord') {
    Object.assign(p, { x: -300, y: 590, z: -2150, heading: 0.2, pitch: 0.02, roll: 0.3,
      speed: 132, throttle: 0.86, gear: false, flaps: 0, fuel: 92, g: 1.3, vsi: 9, agl: 470 });
    m.phase = 0; m.gate = 0; m.score = 0;
    state.camera = 'chase';
  } else if (name === 'caldera') {
    Object.assign(p, { x: -40, y: 560, z: 4650, heading: 0.52, pitch: -0.1, roll: 0.08,
      speed: 118, throttle: 0.68, gear: false, flaps: 0, fuel: 78, g: 1.1, vsi: -3, agl: 430 });
    m.phase = 1; m.gate = 3; m.score = 750;
    state.camera = 'cockpit';
  } else if (name === 'escort') {
    Object.assign(p, { x: -1250, y: 300, z: 8300, heading: 0.58, pitch: -0.04, roll: -0.42,
      speed: 104, throttle: 0.74, gear: false, flaps: 1, fuel: 64, g: 2.1, vsi: 1, agl: 285 });
    m.phase = 2; m.gate = 3; m.score = 1250; m.escort = 62;
    m.podDropped = true;
    m.pod = { x: ROUTE.outpost.x - 60, y: 72, z: ROUTE.outpost.z - 40, landed: true };
    state.camera = 'chase';
  } else if (name === 'landing') {
    Object.assign(p, { x: 14, y: 118, z: 11620, heading: 0.01, pitch: -0.045, roll: 0.03,
      speed: 74, throttle: 0.42, gear: true, flaps: 1, fuel: 51, g: 1.0, vsi: -4.2, agl: 76 });
    m.phase = 3; m.gate = 3; m.score = 1650; m.escort = 100;
    state.camera = 'chase';
  }
  state.time = 42;
}

const input = makeInput(canvas, {
  gear: () => { state.plane.gear = !state.plane.gear; },
  flaps: () => { state.plane.flaps = state.plane.flaps ? 0 : 1; },
  camera: () => { state.camera = state.camera === 'chase' ? 'cockpit' : 'chase'; },
  pause: () => { state.paused = !state.paused; },
  restart: () => reset(),
  gesture: () => { audio.ensure(); if (!state.started) state.started = true; },
});

function render() {
  const cam = makeCamera(state.plane, state.camera);
  drawSky(ctx, cam, state.time, state.mission.phase);
  drawTerrain(ctx, cam, state.mission.phase);
  drawObjects(ctx, cam, state, state.time);
  if (state.camera === 'cockpit') {
    drawCockpit(ctx, state.plane, state, state.time);
  } else {
    const big = shot === 'escort' ? 0.98 : 0.86;
    drawJet(ctx, state.plane, state.time, W / 2 + (shot === 'escort' ? 190 : shot === 'landing' ? -235 : 0), H * 0.68, big);
  }
  drawHud(ctx, state, cam, { title: shot === 'fjord' || !state.started, controls: !shot, cockpit: state.camera === 'cockpit' });
  if (!state.started && !shot) drawTitle();
  if (state.paused) drawCentrePanel('PAUSED', 'Press P to resume · R to restart the sortie');
  if (state.mission.landed) {
    const l = state.mission.landed;
    drawCentrePanel(`TOUCHDOWN ${l.grade} · ${l.label}`,
      `Rescue score ${fmt(state.mission.score)} · sortie time ${fmt(state.mission.time)} s · press R to fly again`);
  } else if (state.mission.crashed) {
    drawCentrePanel('SORTIE LOST', 'The fjord keeps its secrets. Press R to retry.');
  }
}

function drawTitle() {
  ctx.fillStyle = 'rgba(3,20,38,0.62)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 430, 210, 860, 330, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,255,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 72px Arial, sans-serif';
  ctx.fillText(TITLE, W / 2, 300);
  ctx.fillStyle = '#39f2b0'; ctx.font = '900 36px Arial, sans-serif';
  ctx.fillText(SUBTITLE, W / 2, 352);
  ctx.fillStyle = '#dff8ff'; ctx.font = '700 21px Arial, sans-serif';
  ctx.fillText('Fly the fjord gates · drop supplies on the caldera outpost', W / 2, 408);
  ctx.fillText('escort the icebreaker · land on ice runway 36', W / 2, 440);
  ctx.fillStyle = '#ffb347'; ctx.font = '900 24px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ANY KEY TO FLY', W / 2, 496);
}

function drawCentrePanel(title, sub) {
  ctx.fillStyle = 'rgba(3,20,38,0.78)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 420, 300, 840, 170, 22); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 46px Arial, sans-serif';
  ctx.fillText(title, W / 2, 378);
  ctx.fillStyle = '#aef4ff'; ctx.font = '700 21px Arial, sans-serif';
  ctx.fillText(sub, W / 2, 424);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && state.started && !state.paused && !state.mission.landed && !state.mission.crashed) {
    state.time += dt;
    const controls = input.read();
    stepPlane(state.plane, controls, dt, state.time);
    stepMission(state.mission, state.plane, controls, dt);
    if (state.mission.events.length > lastEvents) {
      lastEvents = state.mission.events.length;
      audio.chime();
    }
    if (state.plane.stalled && Math.floor(state.time * 2) % 2 === 0) audio.alert();
    audio.update(state.plane);
  } else if (shot) {
    state.time = 42;
  }
  render();
  requestAnimationFrame(frame);
}

if (shot) poseShot(shot);
window.__borealis = { state, PHASES };
requestAnimationFrame(frame);
