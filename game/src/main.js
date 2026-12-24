// Lantern Vale Courier — the game itself. You are the vale's courier
// on festival day: seven errands across one continuous open world of
// meadow, pine forest, dunes, snow peaks and a great lake, crossed
// on foot, by lantern cart on the roads, and by sail skiff on the
// water. Follow the golden route, talk to villagers, light the
// beacons and the lighthouse, and wake the Grand Lantern Tree.

import { WORLD_W, WORLD_H, DEFAULT_SEED, DAY_LENGTH, HERBS_NEEDED } from './config.js';
import { clamp, dist, lerp, makeRng, TAU } from './rng.js';
import { buildWorld, LANDMARKS, routeBetween, roadDistanceAt, isWaterAt } from './world.js';
import { QUESTS, questTarget } from './quests.js';
import { makePlayer, makeVehicles, makeNpcs, makeAnimals, updateCourier, updateVehicle, updateNpcs, updateAnimals } from './entities.js';
import { createInput } from './input.js';
import { audio } from './audio.js';
import {
  makeTerrainCanvas, drawTerrain, drawWaterFx, drawRoute, drawGroundDetail,
  drawTree, drawHouse, drawStall, drawTent, drawCrate, drawLanternPost,
  drawHerb, drawBeacon,
} from './render-world.js';
import { drawLandmark } from './render-landmarks.js';
import { drawCourier, drawNpc, drawVehicle, drawAnimal, drawParticles } from './render-actors.js';
import { drawHud, drawFullMap, drawTitle, drawPause, drawHelp, drawVictory } from './render-hud.js';

const canvas = document.getElementById('vale');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || DEFAULT_SEED;
const shot = params.get('shot');

const g = {
  view: { w: 1280, h: 720 },
  mode: 'title', // title | play | pause | help | victory
  mapOpen: false,
  banner: false,
  frozen: false,
  time: 0,
  timeOfDay: 0.66,
  darkness: 0,
  elapsed: 0,
  distanceTravelled: 0,
  coins: 0,
  questIndex: 0,
  herbsHeld: 0,
  lighthouseLit: false,
  treeLit: false,
  riding: null,
  speedKmh: 0,
  dialogue: null,
  prompt: null,
  toasts: [],
  particles: [],
  waypoint: null,
  routePoints: null,
  routeTimer: 0,
  cam: { x: 1150, y: 1420, zoom: 0.95 },
  camLock: null,
  mapRect: null,
  helpers: { roadDistanceAt },
  bumpCooldown: 0,
  fireworkTimer: 0,
};

function resetWorld() {
  g.world = buildWorld(seed);
  g.terrainCanvas = makeTerrainCanvas();
  g.player = makePlayer();
  g.vehicles = makeVehicles();
  g.npcs = makeNpcs(seed);
  g.animals = makeAnimals(seed);
  g.riding = null;
  g.coins = 0;
  g.questIndex = 0;
  g.herbsHeld = 0;
  g.lighthouseLit = false;
  g.treeLit = false;
  g.dialogue = null;
  g.toasts = [];
  g.particles = [];
  g.waypoint = null;
  g.routePoints = null;
  g.elapsed = 0;
  g.distanceTravelled = 0;
  g.mapOpen = false;
  g.banner = false;
  const rng = makeRng(seed + 999);
  g.clouds = Array.from({ length: 16 }, () => ({
    x: rng() * WORLD_W, y: rng() * WORLD_H,
    s: 0.7 + rng() * 1.5, speed: 9 + rng() * 14,
  }));
  g.stars = Array.from({ length: 150 }, () => ({
    x: rng(), y: rng() * 0.62, r: 0.6 + rng() * 1.5, tw: rng() * TAU,
  }));
}

g.spawnParticle = (x, y, kind) => {
  if (g.particles.length > 420) return;
  const base = { x, y, kind, life: 1, maxLife: 1, vx: 0, vy: 0, size: 9, rot: Math.random() * TAU };
  if (kind === 'dust') { base.maxLife = base.life = 0.8; base.vx = (Math.random() - 0.5) * 36; base.vy = -14 - Math.random() * 22; base.size = 8 + Math.random() * 8; }
  if (kind === 'wake') { base.maxLife = base.life = 1.5; base.size = 13 + Math.random() * 10; }
  if (kind === 'sparkle') {
    base.maxLife = base.life = 0.9;
    const a = Math.random() * TAU, sp = 26 + Math.random() * 90;
    base.vx = Math.cos(a) * sp; base.vy = Math.sin(a) * sp - 46; base.size = 7 + Math.random() * 8;
  }
  if (kind === 'leaf') {
    base.maxLife = base.life = 3.4;
    base.vx = 24 + Math.random() * 30; base.vy = 16 + Math.random() * 22;
    base.color = ['#e8a33c', '#d94f70', '#7fae56', '#f2bfd2'][Math.floor(Math.random() * 4)];
  }
  if (kind === 'firefly') {
    base.maxLife = base.life = 3;
    base.vx = (Math.random() - 0.5) * 30; base.vy = (Math.random() - 0.5) * 24;
  }
  g.particles.push(base);
};

g.onStep = (swim) => {
  audio.step(swim);
  if (swim) g.spawnParticle(g.player.x, g.player.y + 8, 'wake');
};
g.onBump = () => {
  if (g.bumpCooldown > 0) return;
  g.bumpCooldown = 1.4;
  audio.thud();
  toast(g.riding?.kind === 'boat' ? 'The skiff scrapes the shore — deeper water!' : 'The cart will not ford deep water — find Stonebridge');
};

function toast(text) {
  g.toasts.push({ text, life: 3.4 });
  if (g.toasts.length > 3) g.toasts.shift();
}

function say(name, text, seconds = 7) {
  g.dialogue = { name, text, life: seconds };
  audio.talk();
}

function sparkleBurst(x, y, n = 16) {
  for (let i = 0; i < n; i++) g.spawnParticle(x, y, 'sparkle');
}

// Finish the current errand: pay the reward, play the fanfare, and
// point the golden route at whatever comes next.
function advanceQuest() {
  const done = QUESTS[g.questIndex];
  if (!done) return;
  g.coins += done.reward;
  g.questIndex += 1;
  g.player.hasParcel = g.questIndex === 1;
  audio.fanfare();
  toast(`✦ ${done.title} complete · +${done.reward} coins`);
  if (done.dialogue) say(done.dialogue[0], done.dialogue[1], 8.5);
  const next = QUESTS[g.questIndex];
  if (next?.id === 'beacons' && g.world.beacons.every((b) => b.lit)) advanceQuest();
  if (next?.id === 'herbs') toast('Sun-herbs glow gold in the clearings — follow the route');
  g.routeTimer = 0;
}

function startGame() {
  resetWorld();
  g.mode = 'play';
  g.timeOfDay = 0.37;
  g.cam = { x: g.player.x, y: g.player.y, zoom: 1 };
  g.camLock = null;
  audio.ensure();
  say('Elder Mara', 'Courier! Over here by the plaza — the festival parcel will not deliver itself.', 6.5);
  toast('Follow the golden route · M opens the map');
}

// What E would do right now, and the prompt that advertises it.
function currentInteraction() {
  const p = g.player;
  if (g.riding) {
    return Math.abs(g.riding.speed) < 175
      ? { kind: 'exit', label: `E — step out of the ${g.riding.name}` }
      : null;
  }
  const quest = QUESTS[g.questIndex];
  // The villager your errand names outranks a parked vehicle nearby.
  const questNpcName = { elder: 'Elder Mara', parcel: 'Tomas the miller', healer: 'Healer June' }[quest?.id];
  if (questNpcName) {
    const npc = g.npcs.find((n) => n.name === questNpcName);
    if (npc && dist(p.x, p.y, npc.x, npc.y) < 115) {
      return { kind: 'npc', npc, label: `E — ${quest.id === 'elder' ? 'talk to' : 'deliver to'} ${npc.name}` };
    }
  }
  for (const b of g.world.beacons) {
    if (!b.lit && dist(p.x, p.y, b.x, b.y) < 105) {
      return { kind: 'beacon', beacon: b, label: `E — light the ${b.name}` };
    }
  }
  if (dist(p.x, p.y, 3330, 1645) < 120) {
    return { kind: 'lighthouse', label: g.lighthouseLit ? 'E — the great lamp is lit' : 'E — climb and light the great lamp' };
  }
  if (dist(p.x, p.y, 1045, 1445) < 145) {
    return { kind: 'tree', label: g.treeLit ? 'E — the lanterns are blooming' : 'E — touch the Grand Lantern Tree' };
  }
  for (const v of g.vehicles) {
    if (dist(p.x, p.y, v.x, v.y) < 115) {
      return { kind: 'vehicle', vehicle: v, label: `E — ride the ${v.name}` };
    }
  }
  let nearest = null, nd = 105;
  for (const npc of g.npcs) {
    const d = dist(p.x, p.y, npc.x, npc.y);
    if (d < nd) { nd = d; nearest = npc; }
  }
  if (nearest) {
    const verb = quest && ((quest.id === 'elder' && nearest.name === 'Elder Mara')
      || (quest.id === 'parcel' && nearest.name === 'Tomas the miller')
      || (quest.id === 'healer' && nearest.name === 'Healer June')) ? 'deliver' : 'talk to';
    return { kind: 'npc', npc: nearest, label: `E — ${verb} ${nearest.name}` };
  }
  return null;
}

function doInteract(action) {
  if (!action) return;
  const quest = QUESTS[g.questIndex];
  if (action.kind === 'exit') {
    const v = g.riding;
    g.riding = null;
    v.speed = 0;
    const side = v.heading + Math.PI / 2;
    g.player.x = v.x + Math.cos(side) * 58;
    g.player.y = v.y + Math.sin(side) * 58;
    if (isWaterAt(g.player.x, g.player.y) && v.kind === 'cart') {
      g.player.x = v.x - Math.cos(side) * 58;
      g.player.y = v.y - Math.sin(side) * 58;
    }
    audio.enterVehicle();
    return;
  }
  if (action.kind === 'vehicle') {
    g.riding = action.vehicle;
    g.player.x = action.vehicle.x;
    g.player.y = action.vehicle.y;
    audio.enterVehicle();
    toast(`${action.vehicle.name} — ${action.vehicle.hint}`);
    return;
  }
  if (action.kind === 'beacon') {
    action.beacon.lit = true;
    audio.beacon();
    sparkleBurst(action.beacon.x, action.beacon.y - 90, 22);
    const lit = g.world.beacons.filter((b) => b.lit).length;
    toast(`🔥 ${action.beacon.name} lit (${lit} of ${g.world.beacons.length})`);
    if (quest?.id === 'beacons' && lit === g.world.beacons.length) advanceQuest();
    return;
  }
  if (action.kind === 'lighthouse') {
    if (!g.lighthouseLit) {
      g.lighthouseLit = true;
      audio.beacon();
      sparkleBurst(3330, 1360, 30);
      if (quest?.id === 'lighthouse') advanceQuest();
      else say('The Lamp of the Vale', 'The great lamp catches early. Keeper Alba will be pleased — but the beacons still wait.', 6);
    } else say('Keeper Alba', 'She burns bright tonight, courier. Every boat can see home.', 5);
    return;
  }
  if (action.kind === 'tree') {
    if (quest?.id === 'festival' && !g.treeLit) {
      g.treeLit = true;
      g.timeOfDay = Math.max(g.timeOfDay, 0.8);
      sparkleBurst(1045, 1210, 60);
      advanceQuest();
      g.mode = 'victory';
      g.camLock = { x: 1000, y: 1400, zoom: 0.9 };
    } else if (g.treeLit) {
      say('The Grand Lantern Tree', 'A thousand lanterns, and every one of them earned.', 5);
    } else {
      say('Elder Mara', 'Not yet, courier. Parcel, herbs, beacons, lighthouse — then the tree. In that order, mind.', 6);
    }
    return;
  }
  if (action.kind === 'npc') {
    const npc = action.npc;
    npc.facing = Math.atan2(g.player.y - npc.y, g.player.x - npc.x);
    if (quest?.id === 'elder' && npc.name === 'Elder Mara') advanceQuest();
    else if (quest?.id === 'parcel' && npc.name === 'Tomas the miller') advanceQuest();
    else if (quest?.id === 'healer' && npc.name === 'Healer June') advanceQuest();
    else say(npc.name, npc.line, 5.5);
  }
}

function collectHerbs() {
  if (QUESTS[g.questIndex]?.id !== 'herbs') return;
  for (const herb of g.world.herbs) {
    if (herb.taken) continue;
    if (dist(g.player.x, g.player.y, herb.x, herb.y) < 46) {
      herb.taken = true;
      g.herbsHeld += 1;
      audio.pickup();
      sparkleBurst(herb.x, herb.y - 26, 14);
      toast(`🌼 Sun-herb gathered (${g.herbsHeld} of ${HERBS_NEEDED})`);
      g.routeTimer = 0;
      if (g.herbsHeld >= HERBS_NEEDED) advanceQuest();
    }
  }
}

function screenToWorld(sx, sy) {
  return {
    x: g.cam.x + (sx - g.view.w / 2) / g.cam.zoom,
    y: g.cam.y + (sy - g.view.h / 2) / g.cam.zoom,
  };
}

function handleClick(click) {
  audio.ensure();
  if (g.mode === 'title') { startGame(); return; }
  if (g.mode !== 'play') return;
  if (g.mapOpen && g.mapRect) {
    const r = g.mapRect;
    if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
      g.waypoint = {
        x: ((click.x - r.x) / r.w) * WORLD_W,
        y: ((click.y - r.y) / r.h) * WORLD_H,
      };
      toast('Waypoint set — cyan marker on your map');
      audio.talk();
    }
    return;
  }
  const w = screenToWorld(click.x, click.y);
  const action = currentInteraction();
  if (action && action.kind !== 'exit' && dist(w.x, w.y, g.player.x, g.player.y) < 170) {
    doInteract(action);
    return;
  }
  g.waypoint = { x: clamp(w.x, 30, WORLD_W - 30), y: clamp(w.y, 30, WORLD_H - 30) };
  sparkleBurst(g.waypoint.x, g.waypoint.y, 6);
  audio.talk();
}

function handleKeys() {
  if (input.pressed('KeyN')) {
    audio.ensure();
    toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
  }
  if (g.mode === 'title') {
    if (input.pressed('Enter') || input.pressed('Space')) startGame();
    return;
  }
  if (g.mode === 'victory') {
    if (input.pressed('Enter')) { g.mode = 'play'; g.camLock = null; }
    if (input.pressed('KeyR')) startGame();
    return;
  }
  if (g.mode === 'pause') {
    if (input.pressed('KeyP') || input.pressed('Escape') || input.pressed('Enter')) g.mode = 'play';
    else if (input.pressed('KeyH')) g.mode = 'help';
    else if (input.pressed('KeyR')) startGame();
    return;
  }
  if (g.mode === 'help') {
    if (input.pressed('KeyH') || input.pressed('Escape') || input.pressed('Enter')) g.mode = 'play';
    return;
  }
  // play mode
  if (input.pressed('KeyM') || input.pressed('Tab')) g.mapOpen = !g.mapOpen;
  else if (input.pressed('Escape')) { if (g.mapOpen) g.mapOpen = false; else g.mode = 'pause'; }
  else if (input.pressed('KeyP')) g.mode = 'pause';
  else if (input.pressed('KeyH')) g.mode = 'help';
  else if (input.pressed('KeyQ')) { g.waypoint = null; toast('Waypoint cleared'); }
  if (!g.mapOpen && (input.pressed('KeyE') || input.pressed('KeyF'))) {
    doInteract(currentInteraction());
  }
  if (input.wheel) {
    g.cam.zoom = clamp(g.cam.zoom * (input.wheel > 0 ? 0.9 : 1.11), 0.62, 1.55);
  }
}

function update(dt) {
  g.time += dt;
  g.bumpCooldown = Math.max(0, g.bumpCooldown - dt);
  const sun = Math.sin(((g.timeOfDay - 0.22) / 0.58) * Math.PI);
  g.darkness = clamp(1 - Math.pow(clamp(sun, 0, 1), 0.65), 0, 1);

  if (g.frozen) return; // screenshot staging: world holds still, light lives

  for (const t of g.toasts) t.life -= dt;
  g.toasts = g.toasts.filter((t) => t.life > 0);
  if (g.dialogue) {
    g.dialogue.life -= dt;
    if (g.dialogue.life <= 0) g.dialogue = null;
  }
  for (const p of g.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'sparkle') p.vy += 130 * dt;
    if (p.kind === 'leaf') p.rot += dt * 2.4;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const c of g.clouds) {
    c.x += c.speed * dt;
    if (c.x - 320 > WORLD_W) c.x = -320;
  }

  if (g.mode === 'title') {
    const a = g.time * 0.045;
    g.cam.x = 1420 + Math.cos(a) * 420;
    g.cam.y = 1400 + Math.sin(a * 1.3) * 190;
    g.cam.zoom = 0.88;
    updateNpcs(g, dt);
    updateAnimals(g, dt);
    return;
  }
  if (g.mode === 'victory') {
    g.fireworkTimer -= dt;
    if (g.fireworkTimer <= 0) {
      g.fireworkTimer = 0.55;
      sparkleBurst(1045 + (Math.random() - 0.5) * 520, 1150 + Math.random() * 160, 26);
    }
    updateNpcs(g, dt);
    return;
  }
  if (g.mode !== 'play') return;

  g.elapsed += dt;
  g.timeOfDay = (g.timeOfDay + dt / DAY_LENGTH) % 1;
  const beforeX = g.player.x, beforeY = g.player.y;
  if (!g.mapOpen) {
    if (g.riding) updateVehicle(g, dt, input);
    else updateCourier(g, dt, input);
    collectHerbs();
  }
  g.distanceTravelled += dist(beforeX, beforeY, g.player.x, g.player.y);
  updateNpcs(g, dt);
  updateAnimals(g, dt);

  // Ambient life: leaves by day, fireflies after dark.
  if (Math.random() < dt * 2.2) {
    const x = g.player.x + (Math.random() - 0.5) * 900;
    const y = g.player.y + (Math.random() - 0.5) * 620;
    if (g.darkness > 0.45) g.spawnParticle(x, y, 'firefly');
    else if (!isWaterAt(x, y)) g.spawnParticle(x, y - 60, 'leaf');
  }

  // Golden route, refreshed as you travel.
  g.routeTimer -= dt;
  const target = questTarget(g);
  if (target && g.routeTimer <= 0) {
    g.routeTimer = 0.6;
    g.routePoints = (g.riding?.kind === 'boat' || isWaterAt(g.player.x, g.player.y))
      ? [[g.player.x, g.player.y], [target.x, target.y]]
      : routeBetween(g.player.x, g.player.y, target.x, target.y);
  } else if (!target) g.routePoints = null;

  const action = g.mapOpen ? null : currentInteraction();
  g.prompt = action ? action.label : null;

  // Camera: follow with a lookahead in the direction of travel.
  if (g.camLock) {
    g.cam.x = g.camLock.x; g.cam.y = g.camLock.y; g.cam.zoom = g.camLock.zoom;
  } else {
    const lookX = g.riding ? Math.cos(g.riding.heading) * clamp(Math.abs(g.riding.speed) * 0.32, 0, 150) : g.player.vx * 0.22;
    const lookY = g.riding ? Math.sin(g.riding.heading) * clamp(Math.abs(g.riding.speed) * 0.32, 0, 110) : g.player.vy * 0.22;
    const k = Math.min(1, dt * 4.2);
    g.cam.x = lerp(g.cam.x, g.player.x + lookX, k);
    g.cam.y = lerp(g.cam.y, g.player.y + lookY, k);
  }
  clampCamera();
  audio.ambient(dt, g.timeOfDay, !!g.riding && Math.abs(g.riding.speed) > 60);
}

function clampCamera() {
  const vw = g.view.w / g.cam.zoom, vh = g.view.h / g.cam.zoom;
  g.cam.x = vw >= WORLD_W ? WORLD_W / 2 : clamp(g.cam.x, vw / 2 - 140, WORLD_W - vw / 2 + 140);
  g.cam.y = vh >= WORLD_H ? WORLD_H / 2 : clamp(g.cam.y, vh / 2 - 110, WORLD_H - vh / 2 + 110);
}

function drawClouds(ctx2) {
  for (const c of g.clouds) {
    ctx2.save();
    ctx2.translate(c.x, c.y);
    ctx2.scale(c.s, c.s);
    ctx2.fillStyle = 'rgba(50, 70, 50, 0.07)';
    ctx2.beginPath(); ctx2.ellipse(46, 120, 150, 42, 0, 0, TAU); ctx2.fill();
    ctx2.fillStyle = 'rgba(255, 252, 244, 0.27)';
    for (const [px, py, r] of [[-80, 0, 52], [-24, -18, 66], [42, -8, 58], [96, 4, 44]]) {
      ctx2.beginPath(); ctx2.ellipse(px, py, r, r * 0.52, 0, 0, TAU); ctx2.fill();
    }
    ctx2.restore();
  }
}

function render() {
  const { w, h } = g.view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#47663f';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(g.cam.zoom, g.cam.zoom);
  ctx.translate(-g.cam.x, -g.cam.y);

  drawTerrain(ctx, g);
  drawWaterFx(ctx, g);
  drawGroundDetail(ctx, g);
  if (g.mode !== 'title') {
    if (g.waypoint) {
      drawRoute(ctx, [[g.player.x, g.player.y], [g.waypoint.x, g.waypoint.y]], '#6fe3e0', g.time, 5);
    }
    drawRoute(ctx, g.routePoints, '#ffcf4d', g.time, 7);
  }
  const herbsActive = QUESTS[g.questIndex]?.id === 'herbs';
  for (const herb of g.world.herbs) drawHerb(ctx, herb, g.time, herbsActive);

  // Everything with height, painted back to front.
  const vw = w / g.cam.zoom, vh = h / g.cam.zoom;
  const x0 = g.cam.x - vw / 2 - 300, x1 = g.cam.x + vw / 2 + 300;
  const y0 = g.cam.y - vh / 2 - 340, y1 = g.cam.y + vh / 2 + 300;
  const inView = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
  const drawables = [];
  for (const t of g.world.trees) if (inView(t.x, t.y)) drawables.push([t.y, () => drawTree(ctx, t, g.time, g.darkness)]);
  for (const post of g.world.lanterns) if (inView(post.x, post.y)) drawables.push([post.y, () => drawLanternPost(ctx, post, g.darkness)]);
  for (const house of g.world.houses) if (inView(house.x, house.y)) drawables.push([house.y + 30, () => drawHouse(ctx, house, g.darkness)]);
  for (const s of g.world.stalls) if (inView(s.x, s.y)) drawables.push([s.y + 26, () => drawStall(ctx, s, g.time)]);
  for (const t of g.world.tents) if (inView(t.x, t.y)) drawables.push([t.y + 24, () => drawTent(ctx, t)]);
  for (const c of g.world.crates) if (inView(c.x, c.y)) drawables.push([c.y + 14, () => drawCrate(ctx, c)]);
  for (const b of g.world.beacons) if (inView(b.x, b.y)) drawables.push([b.y + 8, () => drawBeacon(ctx, b, g.time, g.darkness)]);
  const landmarkSortY = {
    windmill: 26, lighthouse: 32, observatory: 30, waterfall: 95, bridge: -70,
    harbor: -130, shrine: 24, 'lantern-tree': 18, pinewatch: 12,
  };
  for (const lm of LANDMARKS) {
    if (landmarkSortY[lm.id] === undefined || !inView(lm.x, lm.y)) continue;
    drawables.push([lm.y + landmarkSortY[lm.id], () => drawLandmark(ctx, lm, g)]);
  }
  for (const npc of g.npcs) if (inView(npc.x, npc.y)) drawables.push([npc.y, () => drawNpc(ctx, npc, g)]);
  for (const a of g.animals) if (inView(a.x, a.y)) drawables.push([a.kind === 'gull' ? a.y + 500 : a.y, () => drawAnimal(ctx, a, g)]);
  for (const v of g.vehicles) if (inView(v.x, v.y)) drawables.push([v.y + 18, () => drawVehicle(ctx, v, g)]);
  if (g.mode !== 'title') drawables.push([g.player.y + 4, () => drawCourier(ctx, g)]);
  drawables.sort((a, b) => a[0] - b[0]);
  for (const [, draw] of drawables) draw();

  drawParticles(ctx, g);
  drawClouds(ctx);
  ctx.restore();

  // Light of the hour: golden wash at dusk, deep blue at night.
  const dusk = clamp(1 - Math.abs(g.timeOfDay - 0.75) / 0.09, 0, 1)
    + clamp(1 - Math.abs(g.timeOfDay - 0.25) / 0.07, 0, 1) * 0.7;
  if (dusk > 0.02) {
    ctx.fillStyle = `rgba(255, 138, 60, ${0.13 * clamp(dusk, 0, 1)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (g.darkness > 0.04) {
    ctx.fillStyle = `rgba(14, 22, 58, ${0.40 * g.darkness})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (g.darkness > 0.55) {
    ctx.save();
    for (const s of g.stars) {
      ctx.globalAlpha = (g.darkness - 0.55) * 1.6 * (0.55 + 0.45 * Math.sin(g.time * 2 + s.tw));
      ctx.fillStyle = '#fdf6e3';
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.52, w / 2, h / 2, Math.max(w, h) * 0.78);
  vignette.addColorStop(0, 'rgba(20,30,20,0)');
  vignette.addColorStop(1, 'rgba(20,30,20,0.26)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  if (g.mode === 'title') drawTitle(ctx, g);
  else {
    drawHud(ctx, g);
    if (g.mapOpen && g.mode === 'play') drawFullMap(ctx, g);
    if (g.mode === 'pause') drawPause(ctx, g);
    if (g.mode === 'help') drawHelp(ctx, g);
    if (g.mode === 'victory') drawVictory(ctx, g);
  }
}

// Screenshot staging: deterministic scenes that show the whole game —
// cover with title ribbon, on-foot herb gathering, the cart crossing
// the south shore road, and the full map with route and task.
function applyShot(name) {
  g.mode = 'play';
  g.frozen = true;
  const cart = g.vehicles[0], boat = g.vehicles[1];
  if (name === 'cover') {
    g.banner = true;
    g.questIndex = 1;
    g.player.hasParcel = true;
    g.coins = 35;
    g.timeOfDay = 0.665;
    g.player.x = 952; g.player.y = 1508; g.player.facing = -0.3; g.player.moving = 0.7;
    cart.x = 1115; cart.y = 1548; cart.heading = -0.42;
    g.camLock = { x: 1110, y: 1425, zoom: 0.82 };
  } else if (name === 'world') {
    g.questIndex = 2;
    g.herbsHeld = 2;
    g.world.herbs[0].taken = true;
    g.world.herbs[2].taken = true;
    g.coins = 60;
    g.timeOfDay = 0.4;
    g.player.x = 1405; g.player.y = 1232; g.player.facing = -0.55; g.player.moving = 0.85;
    g.world.herbs[1].x = 1505; g.world.herbs[1].y = 1145;
    cart.x = 1280; cart.y = 1335; cart.heading = -0.75;
    const deer = g.animals.filter((a) => a.kind === 'deer');
    if (deer[0]) { deer[0].x = 1565; deer[0].y = 1235; deer[0].facing = 2.7; }
    if (deer[1]) { deer[1].x = 1650; deer[1].y = 1170; deer[1].facing = 3.5; }
    const sheep = g.animals.filter((a) => a.kind === 'sheep');
    if (sheep[0]) { sheep[0].x = 1215; sheep[0].y = 1135; }
    if (sheep[1]) { sheep[1].x = 1160; sheep[1].y = 1195; }
    g.camLock = { x: 1425, y: 1125, zoom: 0.98 };
  } else if (name === 'vehicle') {
    g.questIndex = 4;
    g.world.beacons[1].lit = true;
    g.coins = 110;
    g.timeOfDay = 0.725;
    cart.x = 2945; cart.y = 2028; cart.heading = -0.30; cart.speed = 385;
    g.riding = cart;
    g.player.x = cart.x; g.player.y = cart.y; g.player.facing = cart.heading;
    g.speedKmh = 35;
    boat.x = 2760; boat.y = 1660; boat.heading = -0.7;
    for (let i = 0; i < 14; i++) {
      g.spawnParticle(cart.x - 40 - i * 16, cart.y + 16 + (i % 3) * 7, 'dust');
    }
    g.camLock = { x: 3040, y: 1738, zoom: 0.8 };
  } else if (name === 'map') {
    g.questIndex = 4;
    g.world.beacons[1].lit = false;
    g.coins = 110;
    g.timeOfDay = 0.62;
    g.player.x = 2425; g.player.y = 1860; g.player.facing = 0.3;
    cart.x = 2345; cart.y = 1935; cart.heading = 0.5;
    g.mapOpen = true;
    g.camLock = { x: 2425, y: 1860, zoom: 0.9 };
  }
  const target = questTarget(g);
  if (target) g.routePoints = routeBetween(g.player.x, g.player.y, target.x, target.y);
  if (g.camLock) {
    g.cam.x = g.camLock.x; g.cam.y = g.camLock.y; g.cam.zoom = g.camLock.zoom;
  }
  const sun = Math.sin(((g.timeOfDay - 0.22) / 0.58) * Math.PI);
  g.darkness = clamp(1 - Math.pow(clamp(sun, 0, 1), 0.65), 0, 1);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  g.view = { w: canvas.width, h: canvas.height };
}
window.addEventListener('resize', resize);
resize();

resetWorld();
if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (input.anyGesture) audio.ensure();
  handleKeys();
  const click = input.takeClick();
  if (click) handleClick(click);
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated playtests: read the state, drive the
// same keys a player would.
window.__vale = { g, startGame, doInteract, currentInteraction, QUESTS };
