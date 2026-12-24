// The vale itself: biomes, the lake and river, the road network,
// landmarks, and everything scattered across the ground. Terrain is a
// pure function of position, so the minimap, the full map and the
// ground under your feet always agree.

import { WORLD_W, WORLD_H } from './config.js';
import { makeRng, clamp, dist, fbm, distToPolyline, pick } from './rng.js';

export const LAKE = { x: 2750, y: 1500, rx: 565, ry: 435 };

// The Bell River runs down from the snow peaks, over the waterfall,
// under Stonebridge, and into the west shore of the lake.
export const RIVER = [
  [2430, -40], [2330, 380], [2200, 700], [2130, 900],
  [2080, 1150], [2140, 1400], [2280, 1520],
];

export const LANDMARKS = [
  { id: 'village', name: 'Emberwick Village', x: 950, y: 1500, icon: '⌂', color: '#e8643c', desc: 'Home of the courier guild and the market row.' },
  { id: 'lantern-tree', name: 'Grand Lantern Tree', x: 1045, y: 1385, icon: '✦', color: '#ffb347', desc: 'Lit once a year, when the vale is ready.' },
  { id: 'windmill', name: 'Windmill Hill', x: 1560, y: 1040, icon: '✿', color: '#f2e3c6', desc: 'Tomas grinds grain and watches the weather.' },
  { id: 'pinewatch', name: 'Pinewatch Camp', x: 620, y: 740, icon: '▲', color: '#2c5f46', desc: 'Woodcutters, tents and very strong tea.' },
  { id: 'shrine', name: 'Sunshrine of the Dunes', x: 680, y: 2560, icon: '☀', color: '#e8a33c', desc: 'Old stones that hum at noon.' },
  { id: 'bridge', name: 'Stonebridge', x: 2140, y: 1420, icon: '⌒', color: '#b8b0a0', desc: 'The only dry crossing of the Bell River.' },
  { id: 'waterfall', name: 'Waterfall of Bells', x: 2110, y: 830, icon: '≋', color: '#6fc3d8', desc: 'The falls ring like distant chimes.' },
  { id: 'harbor', name: 'Gullharbor', x: 2380, y: 1880, icon: '⚓', color: '#2e7f86', desc: 'Fishing boats, crates and Healer June.' },
  { id: 'lighthouse', name: 'Lamp of the Vale', x: 3330, y: 1560, icon: '♜', color: '#e84c3c', desc: 'Its beam guides every boat home.' },
  { id: 'observatory', name: 'Starwatch Observatory', x: 3350, y: 430, icon: '★', color: '#7a6fd0', desc: 'Astronomers chart the lantern constellations.' },
  { id: 'market', name: 'Market Row', x: 845, y: 1610, icon: '⚑', color: '#d94f70', desc: 'Stalls, ribbons and spiced plums.' },
];

export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }

// Roads are polylines joining the landmarks. The dotted quest route
// follows this same network, so the map never lies about the way.
export const ROAD_PATHS = [
  [[950, 1500], [1240, 1390], [1450, 1200], [1560, 1090]],                       // village -> windmill
  [[950, 1500], [1320, 1570], [1720, 1510], [2020, 1430], [2260, 1430], [2330, 1660], [2380, 1880]], // village -> bridge -> harbor
  [[2380, 1880], [2620, 2060], [3020, 2030], [3290, 1860], [3330, 1630]],        // harbor -> south shore -> lighthouse
  [[2260, 1430], [2240, 1180], [2140, 950], [2280, 700], [2620, 560], [3050, 480], [3350, 500]], // bridge -> waterfall -> observatory
  [[950, 1500], [900, 1920], [770, 2260], [680, 2490]],                          // village -> sunshrine
  [[950, 1500], [760, 1180], [660, 920], [620, 790]],                            // village -> pinewatch
  [[3330, 1630], [3460, 1200], [3420, 760], [3350, 500]],                        // lighthouse -> observatory coast path
  [[680, 2490], [1180, 2660], [1820, 2420], [2320, 2180], [2620, 2060]],         // shrine -> desert crossing -> harbor road
  [[1560, 1090], [1850, 1250], [2020, 1430]],                                    // windmill -> bridge shortcut
];

function lakeNorm(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isWaterAt(x, y) {
  if (lakeNorm(x, y) < 1) return true;
  return distToPolyline(x, y, RIVER) < 62;
}

// Which biome a point belongs to. Borders wobble with noise so no
// edge of the vale is a straight line.
export function terrainAt(x, y) {
  const n = fbm(x * 0.0035, y * 0.0035);
  const lake = lakeNorm(x, y);
  if (lake < 1 || distToPolyline(x, y, RIVER) < 62) return 'water';
  if (lake < 1.09 || distToPolyline(x, y, RIVER) < 92) return 'beach';
  if (dist(x, y, 950, 1500) < 215) return 'plaza';
  if (y < 470 + n * 260 && x > 2050) return 'snow';
  if (y > 2280 - n * 240 && x < 2150) return 'desert';
  if (dist(x, y, 2130, 850) < 300 || (x > 2900 && y < 760)) return 'rock';
  if (x < 1750 && y < 1080 + n * 200) return 'forest';
  if (x > 1150 && x < 1750 && y > 1620 && y < 2050) return 'field';
  return 'meadow';
}

export function roadDistanceAt(x, y) {
  let best = Infinity;
  for (const path of ROAD_PATHS) best = Math.min(best, distToPolyline(x, y, path));
  return best;
}

// Shortest route along the road network between two free points:
// walk to the nearest road vertex, ride the graph, walk out again.
export function routeBetween(x1, y1, x2, y2) {
  const verts = [];
  const index = new Map();
  const vertId = (x, y) => {
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (!index.has(key)) { index.set(key, verts.length); verts.push([x, y]); }
    return index.get(key);
  };
  const adj = [];
  const link = (a, b) => {
    const w = dist(verts[a][0], verts[a][1], verts[b][0], verts[b][1]);
    (adj[a] ||= []).push([b, w]); (adj[b] ||= []).push([a, w]);
  };
  for (const path of ROAD_PATHS) {
    for (let i = 0; i + 1 < path.length; i++) {
      link(vertId(path[i][0], path[i][1]), vertId(path[i + 1][0], path[i + 1][1]));
    }
  }
  // Stitch vertices that nearly touch (junctions drawn by hand).
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      if (dist(verts[i][0], verts[i][1], verts[j][0], verts[j][1]) < 90) link(i, j);
    }
  }
  const nearest = (x, y) => {
    let best = 0, bd = Infinity;
    verts.forEach(([vx, vy], i) => { const d = dist(x, y, vx, vy); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const start = nearest(x1, y1), goal = nearest(x2, y2);
  const cost = new Array(verts.length).fill(Infinity);
  const prev = new Array(verts.length).fill(-1);
  const done = new Set();
  cost[start] = 0;
  while (done.size < verts.length) {
    let u = -1, bu = Infinity;
    for (let i = 0; i < verts.length; i++) if (!done.has(i) && cost[i] < bu) { bu = cost[i]; u = i; }
    if (u === -1 || u === goal) break;
    done.add(u);
    for (const [v, w] of adj[u] || []) {
      if (cost[u] + w < cost[v]) { cost[v] = cost[u] + w; prev[v] = u; }
    }
  }
  const mid = [];
  for (let at = goal; at !== -1; at = prev[at]) { mid.push(verts[at]); if (at === start) break; }
  mid.reverse();
  return [[x1, y1], ...mid, [x2, y2]];
}

// Grow the vale: trees by biome, houses in the village and harbor,
// tents at the camp, lantern posts along the roads, sun-herbs in the
// clearings, and the three shore beacons waiting for a flame.
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const trees = [], rocks = [], flowers = [], tufts = [], lanterns = [];
  const clearOf = (x, y, gap) => roadDistanceAt(x, y) > gap
    && LANDMARKS.every((l) => dist(x, y, l.x, l.y) > 178);

  for (let i = 0; i < 5200 && trees.length < 1150; i++) {
    const x = 40 + rng() * (WORLD_W - 80), y = 40 + rng() * (WORLD_H - 80);
    const t = terrainAt(x, y);
    const density = { forest: 0.92, meadow: 0.16, snow: 0.4, rock: 0.22, field: 0.03, desert: 0.1, beach: 0.05, plaza: 0.02 }[t] ?? 0;
    if (rng() > density || !clearOf(x, y, 58)) continue;
    const kind = t === 'desert' ? 'cactus'
      : t === 'forest' || t === 'snow' || t === 'rock' ? 'pine'
      : rng() < 0.14 ? 'blossom' : 'oak';
    trees.push({ x, y, kind, s: 0.75 + rng() * 0.7, sway: rng() * 6.28, hue: rng(), snow: t === 'snow' });
  }
  for (let i = 0; i < 2600 && rocks.length < 320; i++) {
    const x = 30 + rng() * (WORLD_W - 60), y = 30 + rng() * (WORLD_H - 60);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'plaza' || !clearOf(x, y, 46)) continue;
    if (rng() > (t === 'rock' || t === 'snow' ? 0.8 : 0.18)) continue;
    rocks.push({ x, y, s: 0.5 + rng() * 1.3, rot: rng() * 6.28, snow: t === 'snow' });
  }
  for (let i = 0; i < 4200 && flowers.length < 900; i++) {
    const x = 30 + rng() * (WORLD_W - 60), y = 30 + rng() * (WORLD_H - 60);
    const t = terrainAt(x, y);
    if (t !== 'meadow' && t !== 'forest' && t !== 'field') continue;
    flowers.push({ x, y, c: pick(rng, ['#f6c6d8', '#ffd97a', '#ffffff', '#c9a7eb', '#ff9d76']), s: 0.7 + rng() * 0.8 });
  }
  for (let i = 0; i < 3600 && tufts.length < 1100; i++) {
    const x = 20 + rng() * (WORLD_W - 40), y = 20 + rng() * (WORLD_H - 40);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'plaza') continue;
    tufts.push({ x, y, s: 0.7 + rng() * 0.9, dry: t === 'desert' || t === 'beach' });
  }
  // Lantern posts light the roads after dark.
  for (const path of ROAD_PATHS) {
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const len = dist(ax, ay, bx, by), steps = Math.floor(len / 330);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const side = (s % 2 ? 1 : -1) * 44;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        lanterns.push({ x: ax + (bx - ax) * t + nx * side, y: ay + (by - ay) * t + ny * side });
      }
    }
  }

  const roofColors = ['#b5523c', '#8c5a3b', '#a03d4e', '#5d7a52', '#7a4a6b', '#c46a35'];
  const wallColors = ['#f3e2c2', '#ecd9b8', '#f7ead2', '#e6d3ae'];
  const houses = [];
  const addHouse = (x, y, w, h) => houses.push({
    x, y, w, h, roof: pick(rng, roofColors), wall: pick(rng, wallColors), seed: rng(),
  });
  // Emberwick: two rings of cottages around the plaza.
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.35;
    const r = i % 2 ? 330 : 265;
    const x = 950 + Math.cos(a) * r, y = 1500 + Math.sin(a) * r * 0.82;
    if (dist(x, y, 1045, 1385) < 170) continue; // keep the Lantern Tree clear
    addHouse(x, y, 92 + rng() * 36, 74 + rng() * 26);
  }
  addHouse(2320, 1740, 96, 78); addHouse(2470, 1760, 88, 72);
  addHouse(2300, 1990, 90, 74); addHouse(2520, 1960, 84, 70); // Gullharbor
  addHouse(1460, 1170, 86, 70); // windmill cottage

  const stalls = [
    { x: 820, y: 1590, c: '#d94f70' }, { x: 905, y: 1635, c: '#2e7f86' },
    { x: 775, y: 1660, c: '#e8a33c' }, { x: 965, y: 1595, c: '#7a6fd0' },
  ];
  const tents = [
    { x: 560, y: 700, c: '#c46a35' }, { x: 690, y: 660, c: '#5d7a52' }, { x: 640, y: 810, c: '#a03d4e' },
  ];
  const crates = [];
  for (let i = 0; i < 16; i++) {
    crates.push({ x: 2330 + rng() * 260, y: 1830 + rng() * 170, s: 0.7 + rng() * 0.7, rot: rng() * 0.6 - 0.3 });
  }

  // Sun-herbs glow in clearings; five are needed, eight grow.
  const herbSpots = [
    [1180, 980], [1420, 830], [760, 1080], [1290, 1760],
    [520, 1240], [1740, 1010], [1080, 2050], [1960, 1760],
  ];
  const herbs = herbSpots.map(([x, y], i) => ({
    id: i, x: x + (rng() - 0.5) * 60, y: y + (rng() - 0.5) * 60, taken: false,
  }));

  const beacons = [
    { id: 0, name: 'North Shore Beacon', x: 2760, y: 1025, lit: false },
    { id: 1, name: 'South Shore Beacon', x: 2820, y: 1995, lit: false },
    { id: 2, name: 'East Shore Beacon', x: 3380, y: 1290, lit: false },
  ];

  const solids = [];
  for (const h of houses) solids.push({ x: h.x, y: h.y + 6, r: Math.max(h.w, h.h) * 0.42 });
  for (const t of trees) if (t.kind !== 'cactus') solids.push({ x: t.x, y: t.y, r: 13 * t.s });
  for (const r of rocks) if (r.s > 1.1) solids.push({ x: r.x, y: r.y, r: 20 * r.s });
  solids.push(
    { x: 1560, y: 1040, r: 62 }, { x: 3330, y: 1560, r: 52 }, { x: 3350, y: 430, r: 74 },
    { x: 1045, y: 1385, r: 40 }, { x: 680, y: 2560, r: 70 },
  );

  return { trees, rocks, flowers, tufts, lanterns, houses, stalls, tents, crates, herbs, beacons, solids };
}

// Push a circle out of every solid it overlaps. Cheap and forgiving:
// you slide around houses and trunks instead of sticking to them.
export function resolveCollisions(world, pos, radius) {
  for (const s of world.solids) {
    const dx = pos.x - s.x, dy = pos.y - s.y;
    const rr = radius + s.r;
    if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < rr) {
      pos.x = s.x + (dx / d) * rr;
      pos.y = s.y + (dy / d) * rr;
    }
  }
  pos.x = clamp(pos.x, 36, WORLD_W - 36);
  pos.y = clamp(pos.y, 36, WORLD_H - 36);
}
