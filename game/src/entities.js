// Living things and how they move: the courier on foot (walk, sprint,
// swim), the lantern cart and sail skiff with their own handling,
// villagers who wander their home patch, and the vale's animals.

import { SPEED } from './config.js';
import { makeRng, clamp, dist, angleLerp, TAU } from './rng.js';
import { isWaterAt, resolveCollisions, terrainAt } from './world.js';

export function makePlayer() {
  return {
    x: 905, y: 1535, vx: 0, vy: 0, facing: 0.4, moving: 0,
    swimming: false, walkPhase: 0, stepTimer: 0, hasParcel: false,
  };
}

export function makeVehicles() {
  return [
    {
      id: 'cart', name: 'Lantern Cart', kind: 'cart',
      x: 1010, y: 1565, heading: -0.5, speed: 0, wheelPhase: 0,
      hint: 'Roads are fastest. W/S drive, A/D steer.',
    },
    {
      id: 'boat', name: 'Sail Skiff "Moth"', kind: 'boat',
      x: 2560, y: 1790, heading: -0.9, speed: 0, wheelPhase: 0,
      hint: 'Open water only. W/S sail, A/D rudder.',
    },
  ];
}

const VILLAGER_LINES = [
  'The lanterns go up at dusk — best night of the year.',
  'Mind the deer by the windmill road, courier.',
  'Stonebridge is the only dry way over the Bell River.',
  'Healer June swears by sun-herb oil. Smells like summer.',
  'Saw gulls over Gullharbor this morning. Fair weather coming.',
  'The observatory folk named a constellation after a parcel once.',
  'Cart handles better on the road than across the meadow, trust me.',
  'If you sail to the lighthouse, watch the east shore rocks.',
];

export function makeNpcs(seed) {
  const rng = makeRng(seed + 77);
  const defs = [
    ['Elder Mara', 985, 1470, '#7a4a6b', 'elder'],
    ['Tomas the miller', 1505, 1115, '#8c5a3b', 'miller'],
    ['Healer June', 2425, 1835, '#2e7f86', 'healer'],
    ['Pip the baker', 880, 1560, '#d94f70', 'villager'],
    ['Old Bram', 1020, 1600, '#5d7a52', 'villager'],
    ['Sella the fisher', 2470, 1900, '#38618c', 'villager'],
    ['Fern the woodcutter', 620, 790, '#2c5f46', 'villager'],
    ['Astronomer Wren', 3300, 545, '#7a6fd0', 'villager'],
    ['Keeper Alba', 3285, 1660, '#e84c3c', 'villager'],
    ['Nomad Suri', 735, 2480, '#e8a33c', 'villager'],
  ];
  return defs.map(([name, x, y, color, role], i) => ({
    name, x, y, homeX: x, homeY: y, color, role,
    facing: rng() * TAU, moving: 0, walkPhase: rng() * 6,
    wanderTimer: rng() * 4, tx: x, ty: y,
    line: VILLAGER_LINES[i % VILLAGER_LINES.length],
    questNpc: role !== 'villager',
  }));
}

export function makeAnimals(seed) {
  const rng = makeRng(seed + 131);
  const animals = [];
  const scatter = (kind, n, cx, cy, spread) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rng() - 0.5) * spread, y = cy + (rng() - 0.5) * spread;
      if (isWaterAt(x, y)) continue;
      animals.push({
        kind, x, y, homeX: x, homeY: y, facing: rng() * TAU,
        moving: 0, phase: rng() * 6, timer: rng() * 5, tx: x, ty: y,
      });
    }
  };
  scatter('sheep', 9, 1350, 1850, 520);
  scatter('deer', 7, 900, 800, 700);
  scatter('deer', 4, 1750, 900, 420);
  scatter('rabbit', 8, 1150, 1250, 800);
  scatter('goat', 5, 3050, 700, 500);
  for (let i = 0; i < 9; i++) {
    animals.push({
      kind: 'gull', x: 2500 + rng() * 700, y: 1300 + rng() * 500,
      homeX: 2750, homeY: 1500, facing: rng() * TAU, moving: 1,
      phase: rng() * 6, timer: 0, tx: 0, ty: 0, orbit: 180 + rng() * 380, orbitSpeed: 0.12 + rng() * 0.15,
    });
  }
  return animals;
}

function wanderStep(e, dt, radius, speed, rngFree) {
  e.timer = (e.timer ?? e.wanderTimer ?? 0) - dt;
  if (e.timer <= 0) {
    e.timer = 2.5 + Math.random() * 4;
    if (Math.random() < 0.45) { e.tx = e.x; e.ty = e.y; }
    else {
      const a = Math.random() * TAU, r = Math.random() * radius;
      e.tx = e.homeX + Math.cos(a) * r;
      e.ty = e.homeY + Math.sin(a) * r;
    }
  }
  const d = dist(e.x, e.y, e.tx, e.ty);
  if (d > 8) {
    const want = Math.atan2(e.ty - e.y, e.tx - e.x);
    e.facing = angleLerp(e.facing, want, Math.min(1, dt * 5));
    const step = Math.min(d, speed * dt);
    const nx = e.x + Math.cos(e.facing) * step;
    const ny = e.y + Math.sin(e.facing) * step;
    if (!isWaterAt(nx, ny)) { e.x = nx; e.y = ny; e.moving = 1; }
    else e.timer = 0;
  } else e.moving = 0;
  e.walkPhase = (e.walkPhase ?? e.phase ?? 0) + dt * (e.moving ? 9 : 1.5);
  if (e.phase !== undefined) e.phase = e.walkPhase;
  void rngFree;
}

export function updateNpcs(g, dt) {
  for (const npc of g.npcs) {
    if (g.dialogue && g.dialogue.name === npc.name) { npc.moving = 0; continue; }
    wanderStep(npc, dt, npc.questNpc ? 55 : 130, 62);
  }
}

export function updateAnimals(g, dt) {
  for (const a of g.animals) {
    if (a.kind === 'gull') {
      a.phase += dt * a.orbitSpeed;
      const px = a.x, py = a.y;
      a.x = a.homeX + Math.cos(a.phase) * a.orbit;
      a.y = a.homeY + Math.sin(a.phase) * a.orbit * 0.72;
      a.facing = Math.atan2(a.y - py, a.x - px);
      continue;
    }
    const flee = dist(a.x, a.y, g.player.x, g.player.y) < 120 && a.kind !== 'sheep';
    if (flee) {
      a.tx = a.x + (a.x - g.player.x) * 1.6;
      a.ty = a.y + (a.y - g.player.y) * 1.6;
      a.timer = 1.2;
      wanderStep(a, dt, 200, 190);
    } else {
      wanderStep(a, dt, 190, a.kind === 'rabbit' ? 95 : 55);
    }
  }
}

// On foot: eight-way movement with a little weight, sprint on Shift,
// and a slow paddle when the vale gets wet.
export function updateCourier(g, dt, input) {
  const p = g.player;
  let dx = 0, dy = 0;
  if (input.held('KeyA', 'ArrowLeft')) dx -= 1;
  if (input.held('KeyD', 'ArrowRight')) dx += 1;
  if (input.held('KeyW', 'ArrowUp')) dy -= 1;
  if (input.held('KeyS', 'ArrowDown')) dy += 1;
  p.swimming = isWaterAt(p.x, p.y);
  const sprint = input.held('ShiftLeft', 'ShiftRight') && !p.swimming;
  const top = p.swimming ? SPEED.swim : sprint ? SPEED.sprint : SPEED.walk;
  const len = Math.hypot(dx, dy) || 1;
  const tx = (dx / len) * top * (dx || dy ? 1 : 0);
  const ty = (dy / len) * top * (dx || dy ? 1 : 0);
  const accel = p.swimming ? 3.2 : 9;
  p.vx += (tx - p.vx) * Math.min(1, dt * accel);
  p.vy += (ty - p.vy) * Math.min(1, dt * accel);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  resolveCollisions(g.world, p, 17);
  const speed = Math.hypot(p.vx, p.vy);
  p.moving = clamp(speed / SPEED.walk, 0, 1.6);
  if (speed > 24) p.facing = angleLerp(p.facing, Math.atan2(p.vy, p.vx), Math.min(1, dt * 12));
  p.walkPhase += dt * speed * 0.045;
  p.stepTimer -= dt;
  if (speed > 60 && p.stepTimer <= 0) {
    p.stepTimer = p.swimming ? 0.42 : sprint ? 0.27 : 0.36;
    g.onStep(p.swimming);
  }
  g.speedKmh = Math.round(speed * 0.09);
}

// Vehicles steer like vehicles: throttle, brake/reverse, and a
// turning circle that widens with speed. The cart bogs down off-road
// and refuses deep water; the skiff only floats.
export function updateVehicle(g, dt, input) {
  const v = g.riding;
  const p = g.player;
  const throttle = (input.held('KeyW', 'ArrowUp') ? 1 : 0) - (input.held('KeyS', 'ArrowDown') ? 1 : 0);
  const steer = (input.held('KeyD', 'ArrowRight') ? 1 : 0) - (input.held('KeyA', 'ArrowLeft') ? 1 : 0);
  const isBoat = v.kind === 'boat';
  const ground = terrainAt(v.x, v.y);
  let maxSpeed = isBoat ? SPEED.boatMax : SPEED.cartMax;
  if (!isBoat && ground !== 'plaza') {
    // Off the packed roads the cart works harder.
    const { roadDistanceAt } = g.helpers;
    if (roadDistanceAt(v.x, v.y) > 40) maxSpeed *= ground === 'desert' || ground === 'snow' ? 0.45 : 0.68;
  }
  const engine = isBoat ? 235 : 385;
  if (throttle > 0) v.speed += engine * dt * (1 - Math.max(0, v.speed) / (maxSpeed * 1.15));
  else if (throttle < 0) v.speed -= (v.speed > 8 ? 540 : engine * 0.55) * dt;
  v.speed -= v.speed * (isBoat ? 0.12 : 0.18) * dt;
  v.speed = clamp(v.speed, -SPEED.cartReverse, maxSpeed);
  if (Math.abs(v.speed) < 2 && !throttle) v.speed = 0;

  const grip = clamp(Math.abs(v.speed) / 130, 0, 1);
  v.heading += steer * dt * (isBoat ? 1.05 : 1.45) * grip * Math.sign(v.speed || 1);

  const nx = v.x + Math.cos(v.heading) * v.speed * dt;
  const ny = v.y + Math.sin(v.heading) * v.speed * dt;
  const wet = isWaterAt(nx, ny);
  if (isBoat ? wet : !wet) {
    v.x = nx; v.y = ny;
  } else {
    if (Math.abs(v.speed) > 130) g.onBump();
    v.speed *= 0.35;
  }
  resolveCollisions(g.world, v, isBoat ? 26 : 30);
  v.wheelPhase += (v.speed * dt) / 22;
  p.x = v.x; p.y = v.y;
  p.facing = v.heading;
  p.moving = 0;
  p.swimming = false;
  g.speedKmh = Math.round(Math.abs(v.speed) * 0.09);
  if (Math.abs(v.speed) > 160 && Math.random() < dt * 22) {
    g.spawnParticle(
      v.x - Math.cos(v.heading) * 34, v.y - Math.sin(v.heading) * 34 + 10,
      isBoat ? 'wake' : 'dust',
    );
  }
}
