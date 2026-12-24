// Drawing the vale: a pre-rendered terrain painting (biomes, roads,
// fields, shores) with living detail on top — shimmering water,
// swaying trees, cottages, and the eleven landmarks, each drawn by
// hand in canvas paths. No image files anywhere.

import { WORLD_W, WORLD_H, PALETTE } from './config.js';
import { clamp, dist, fbm, TAU } from './rng.js';
import { LAKE, RIVER, ROAD_PATHS, terrainAt } from './world.js';

const TERRAIN_SCALE = 0.5;

const GROUND = {
  meadow: ['#7fae56', '#8fba60', '#74a34e'],
  forest: ['#4e7d46', '#598a4e', '#456f3f'],
  field: ['#c9a959', '#d9ba68', '#bfa04e'],
  desert: ['#e3c184', '#eccf97', '#d9b476'],
  snow: ['#eef3f6', '#e2ecf2', '#f6fafc'],
  rock: ['#8d8a80', '#9b978c', '#7e7b71'],
  beach: ['#ecd9a8', '#f2e2b4', '#e4cd96'],
  plaza: ['#c9b18c', '#d3bc95', '#bfa67e'],
  water: ['#3d8fa8', '#3590ad', '#2e7f9c'],
};

export function makeTerrainCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD_W * TERRAIN_SCALE;
  c.height = WORLD_H * TERRAIN_SCALE;
  const ctx = c.getContext('2d');
  const cell = 14;
  for (let y = 0; y < WORLD_H; y += cell) {
    for (let x = 0; x < WORLD_W; x += cell) {
      const t = terrainAt(x + cell / 2, y + cell / 2);
      const shades = GROUND[t] || GROUND.meadow;
      const n = fbm(x * 0.01 + 40, y * 0.01 + 9);
      ctx.fillStyle = shades[n < 0.38 ? 0 : n < 0.66 ? 1 : 2];
      ctx.fillRect(x * TERRAIN_SCALE - 1, y * TERRAIN_SCALE - 1, cell * TERRAIN_SCALE + 2, cell * TERRAIN_SCALE + 2);
    }
  }
  const S = TERRAIN_SCALE;
  // Lake depth shading and a pale foam rim.
  const grad = ctx.createRadialGradient(LAKE.x * S, LAKE.y * S, 60, LAKE.x * S, LAKE.y * S, LAKE.rx * S);
  grad.addColorStop(0, 'rgba(18, 80, 110, 0.55)');
  grad.addColorStop(0.75, 'rgba(30, 110, 140, 0.18)');
  grad.addColorStop(1, 'rgba(190, 235, 240, 0.35)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(LAKE.x * S, LAKE.y * S, LAKE.rx * S, LAKE.ry * S, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 250, 248, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(LAKE.x * S, LAKE.y * S, (LAKE.rx - 4) * S, (LAKE.ry - 4) * S, 0, 0, TAU);
  ctx.stroke();
  // River ribbon.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3d8fa8';
  ctx.lineWidth = 124 * S;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160, 220, 235, 0.5)';
  ctx.lineWidth = 40 * S;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S));
  ctx.stroke();
  // Crop rows in the fields.
  ctx.strokeStyle = 'rgba(140, 110, 40, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 1180; x < 1720; x += 42) {
    ctx.beginPath(); ctx.moveTo(x * S, 1660 * S); ctx.lineTo((x + 60) * S, 2020 * S); ctx.stroke();
  }
  // Dune arcs in the desert.
  ctx.strokeStyle = 'rgba(190, 150, 90, 0.45)';
  for (let i = 0; i < 26; i++) {
    const x = 120 + fbm(i * 3.1, 4) * 1850, y = 2380 + fbm(8, i * 2.7) * 520;
    ctx.beginPath();
    ctx.arc(x * S, y * S, (60 + fbm(i, i) * 90) * S, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  }
  // Village plaza: a ring of setts around a lantern mosaic.
  ctx.fillStyle = '#d8c096';
  ctx.beginPath(); ctx.arc(950 * S, 1500 * S, 218 * S, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(150, 120, 80, 0.5)';
  for (const r of [70, 130, 190]) {
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(950 * S, 1500 * S, r * S, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath(); ctx.arc(950 * S, 1500 * S, 26 * S, 0, TAU); ctx.fill();
  // Roads: dark edge, sandy bed, pale centre wear.
  for (const [width, style] of [[58, 'rgba(120, 95, 60, 0.55)'], [48, '#dcc493'], [30, '#e7d3a4']]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width * S;
    for (const path of ROAD_PATHS) {
      ctx.beginPath();
      path.forEach(([x, y], i) => i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S));
      ctx.stroke();
    }
  }
  return c;
}

export function drawTerrain(ctx, g) {
  const { cam } = g;
  const vw = g.view.w / cam.zoom, vh = g.view.h / cam.zoom;
  const x0 = cam.x - vw / 2, y0 = cam.y - vh / 2;
  ctx.fillStyle = '#5d8a4c';
  ctx.fillRect(x0 - 80, y0 - 80, vw + 160, vh + 160);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    g.terrainCanvas,
    x0 * TERRAIN_SCALE, y0 * TERRAIN_SCALE, vw * TERRAIN_SCALE, vh * TERRAIN_SCALE,
    x0, y0, vw, vh,
  );
}

// Animated sparkle on lake and river, plus waterfall mist handled in
// the landmark pass.
export function drawWaterFx(ctx, g) {
  const { cam, time } = g;
  const vw = g.view.w / cam.zoom, vh = g.view.h / cam.zoom;
  const x0 = cam.x - vw / 2, y0 = cam.y - vh / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 250, 252, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = LAKE.x + Math.cos(seed) * LAKE.rx * 0.82 * ((i % 7) / 7 + 0.18);
    const y = LAKE.y + Math.sin(seed * 1.7) * LAKE.ry * 0.8;
    if (x < x0 - 60 || x > x0 + vw + 60 || y < y0 - 60 || y > y0 + vh + 60) continue;
    const w = 16 + (i % 5) * 7 + Math.sin(time * 1.6 + i) * 5;
    ctx.globalAlpha = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(time * 2 + i * 1.3));
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x, y - 4, x + w, y);
    ctx.stroke();
  }
  ctx.restore();
}

// The dotted golden route along the roads to the current task, and
// the cyan line to a clicked waypoint.
export function drawRoute(ctx, points, color, time, width = 7) {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40, 30, 10, 0.35)';
  ctx.lineWidth = width + 4;
  ctx.setLineDash([2, 26]);
  ctx.lineDashOffset = -time * 46;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.setLineDash([]);
  const [tx, ty] = points[points.length - 1];
  const pulse = 16 + Math.sin(time * 4) * 4;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(tx, ty, pulse, 0, TAU); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(tx, ty, 6, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawGroundDetail(ctx, g) {
  const { cam } = g;
  const vw = g.view.w / cam.zoom, vh = g.view.h / cam.zoom;
  const x0 = cam.x - vw / 2 - 40, x1 = cam.x + vw / 2 + 40;
  const y0 = cam.y - vh / 2 - 40, y1 = cam.y + vh / 2 + 40;
  ctx.lineWidth = 2;
  for (const t of g.world.tufts) {
    if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
    ctx.strokeStyle = t.dry ? 'rgba(180,150,90,0.8)' : 'rgba(70,130,60,0.75)';
    const s = 7 * t.s;
    ctx.beginPath();
    ctx.moveTo(t.x - s, t.y); ctx.lineTo(t.x - s * 0.4, t.y - s * 1.5);
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + s * 0.2, t.y - s * 1.8);
    ctx.moveTo(t.x + s, t.y); ctx.lineTo(t.x + s * 0.7, t.y - s * 1.3);
    ctx.stroke();
  }
  for (const f of g.world.flowers) {
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
    ctx.fillStyle = f.c;
    const r = 3.2 * f.s;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + f.x;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, r * 0.75, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(f.x, f.y, r * 0.55, 0, TAU); ctx.fill();
  }
  for (const r of g.world.rocks) {
    if (r.x < x0 || r.x > x1 || r.y < y0 || r.y > y1) continue;
    drawRock(ctx, r);
  }
}

function drawRock(ctx, r) {
  const s = 16 * r.s;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = 'rgba(40,45,40,0.22)';
  ctx.beginPath(); ctx.ellipse(3, s * 0.5, s * 1.05, s * 0.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = r.snow ? '#c9d4da' : '#96917f';
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.45); ctx.lineTo(-s * 0.55, -s * 0.55); ctx.lineTo(s * 0.15, -s * 0.85);
  ctx.lineTo(s * 0.9, -s * 0.2); ctx.lineTo(s, s * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = r.snow ? '#f4f9fb' : '#b0ab98';
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, -s * 0.55); ctx.lineTo(s * 0.15, -s * 0.85); ctx.lineTo(s * 0.45, -s * 0.1);
  ctx.lineTo(-s * 0.1, s * 0.1); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawTree(ctx, t, time, darkness) {
  const sway = Math.sin(time * 1.1 + t.sway) * 2.2;
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.fillStyle = 'rgba(35,50,30,0.28)';
  ctx.beginPath(); ctx.ellipse(6, 4, 26 * t.s, 10 * t.s, 0, 0, TAU); ctx.fill();
  if (t.kind === 'cactus') {
    ctx.strokeStyle = '#4d8f5a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 13 * t.s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 0.4, -52 * t.s); ctx.stroke();
    ctx.lineWidth = 9 * t.s;
    ctx.beginPath();
    ctx.moveTo(0, -26 * t.s); ctx.lineTo(-20 * t.s, -26 * t.s); ctx.lineTo(-20 * t.s, -42 * t.s);
    ctx.moveTo(0, -34 * t.s); ctx.lineTo(20 * t.s, -34 * t.s); ctx.lineTo(20 * t.s, -50 * t.s);
    ctx.stroke();
    ctx.fillStyle = '#f6c6d8';
    ctx.beginPath(); ctx.arc(sway * 0.4, -56 * t.s, 5 * t.s, 0, TAU); ctx.fill();
  } else if (t.kind === 'pine') {
    ctx.fillStyle = '#6b4630';
    ctx.fillRect(-4 * t.s, -16 * t.s, 8 * t.s, 18 * t.s);
    const greens = ['#27543f', '#2c5f46', '#35704f'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = (-92 + i * 26) * t.s, base = (-34 + i * 22) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(sway * (i + 1) * 0.5, top);
      ctx.lineTo(-w / 2, base); ctx.lineTo(w / 2, base);
      ctx.closePath(); ctx.fill();
    }
    if (t.snow) {
      ctx.fillStyle = 'rgba(245,250,252,0.9)';
      ctx.beginPath();
      ctx.moveTo(sway * 1.5, -92 * t.s); ctx.lineTo(-11 * t.s, -68 * t.s); ctx.lineTo(11 * t.s, -68 * t.s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#6b4630';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9 * t.s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3 * t.s, -24 * t.s, sway, -40 * t.s); ctx.stroke();
    const blobs = t.kind === 'blossom'
      ? ['#e8a7bf', '#f2bfd2', '#df92ae']
      : ['#4d8f4a', '#5da354', '#3f7d40'];
    const puffs = [[0, -62, 30], [-24, -48, 22], [24, -48, 23], [-8, -80, 21], [14, -78, 19]];
    puffs.forEach(([px, py, r], i) => {
      ctx.fillStyle = blobs[i % 3];
      ctx.beginPath();
      ctx.arc((px + sway) * t.s, py * t.s, r * t.s, 0, TAU);
      ctx.fill();
    });
    ctx.fillStyle = t.kind === 'blossom' ? 'rgba(255,240,246,0.75)' : 'rgba(190,230,150,0.5)';
    ctx.beginPath(); ctx.arc((-10 + sway) * t.s, -74 * t.s, 13 * t.s, 0, TAU); ctx.fill();
    if (darkness > 0.35 && t.hue > 0.6) drawLanternGlow(ctx, sway * t.s, -52 * t.s, 30 * t.s, darkness);
  }
  ctx.restore();
}

export function drawLanternGlow(ctx, x, y, r, strength) {
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, `rgba(255, 205, 110, ${0.55 * strength})`);
  grad.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

export function drawLanternPost(ctx, post, darkness) {
  ctx.save();
  ctx.translate(post.x, post.y);
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.lineTo(12, -44); ctx.stroke();
  if (darkness > 0.12) drawLanternGlow(ctx, 14, -34, 62, darkness);
  ctx.fillStyle = darkness > 0.12 ? '#ffd97a' : '#e8d3ac';
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(6, -44, 16, 20, 6);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHouse(ctx, h, darkness) {
  const { x, y, w, h: hh } = h;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(35,45,30,0.28)';
  ctx.beginPath(); ctx.ellipse(6, hh * 0.42, w * 0.62, 14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = h.wall;
  ctx.fillRect(-w / 2, -hh / 2, w, hh);
  ctx.strokeStyle = 'rgba(110,80,50,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2, -hh / 2, w, hh);
  // Timber framing.
  ctx.strokeStyle = 'rgba(122,84,50,0.7)';
  ctx.beginPath();
  ctx.moveTo(-w / 2, -hh / 6); ctx.lineTo(w / 2, -hh / 6);
  ctx.moveTo(-w / 4, -hh / 2); ctx.lineTo(-w / 4, hh / 2);
  ctx.moveTo(w / 4, -hh / 2); ctx.lineTo(w / 4, hh / 2);
  ctx.stroke();
  // Roof with ridge and chimney.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 12, -hh / 2 + 4);
  ctx.lineTo(0, -hh / 2 - hh * 0.62);
  ctx.lineTo(w / 2 + 12, -hh / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, -hh / 2 - hh * 0.62);
  ctx.lineTo(w / 2 + 12, -hh / 2 + 4);
  ctx.lineTo(w * 0.18, -hh / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8d8578';
  ctx.fillRect(w * 0.22, -hh / 2 - hh * 0.52, 13, 24);
  // Door and glowing windows.
  ctx.fillStyle = '#6b4630';
  ctx.beginPath(); ctx.roundRect(-11, hh / 2 - 38, 22, 38, 9); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(6, hh / 2 - 19, 2.6, 0, TAU); ctx.fill();
  for (const wx of [-w * 0.33, w * 0.33]) {
    if (darkness > 0.15) drawLanternGlow(ctx, wx, -2, 34, darkness * 0.8);
    ctx.fillStyle = darkness > 0.15 ? '#ffdf8f' : '#9fc6cf';
    ctx.fillRect(wx - 10, -14, 20, 24);
    ctx.strokeStyle = '#7a5638';
    ctx.strokeRect(wx - 10, -14, 20, 24);
    ctx.beginPath();
    ctx.moveTo(wx, -14); ctx.lineTo(wx, 10);
    ctx.moveTo(wx - 10, -2); ctx.lineTo(wx + 10, -2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStall(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(35,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(4, 26, 52, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(-42, -6, 84, 32);
  ctx.fillStyle = '#a87c48';
  ctx.fillRect(-42, -6, 84, 8);
  const goods = ['#e8643c', '#ffb347', '#7fae56', '#d94f70', '#f2e3c6'];
  goods.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(-30 + i * 15, -12 - (i % 2) * 4, 7, 0, TAU); ctx.fill();
  });
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-44, 26); ctx.lineTo(-44, -34);
  ctx.moveTo(44, 26); ctx.lineTo(44, -34);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f7ead2' : s.c;
    ctx.beginPath();
    ctx.moveTo(-52 + i * 17.3, -34);
    ctx.lineTo(-52 + (i + 1) * 17.3, -34);
    ctx.lineTo(-46 + (i + 1) * 17.3, -52 - Math.sin(time * 2 + i) * 1.5);
    ctx.lineTo(-46 + i * 17.3, -52);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawTent(ctx, t) {
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.fillStyle = 'rgba(35,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(4, 22, 46, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = t.c;
  ctx.beginPath();
  ctx.moveTo(-46, 24); ctx.lineTo(0, -46); ctx.lineTo(46, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(46, 24); ctx.lineTo(10, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2c1e';
  ctx.beginPath();
  ctx.moveTo(-13, 24); ctx.lineTo(0, -12); ctx.lineTo(13, 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, -58); ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(0, -58); ctx.lineTo(18, -52); ctx.lineTo(0, -46);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawCrate(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rot);
  const s = 30 * c.s;
  ctx.fillStyle = 'rgba(35,45,30,0.22)';
  ctx.fillRect(-s / 2 + 3, -s / 2 + 5, s, s);
  ctx.fillStyle = '#b08348';
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = '#7a5638';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(s / 2, s / 2);
  ctx.moveTo(s / 2, -s / 2); ctx.lineTo(-s / 2, s / 2);
  ctx.stroke();
  ctx.restore();
}

// Sun-herbs and beacons: the things quests send you to touch.
export function drawHerb(ctx, herb, time, active) {
  if (herb.taken) return;
  const bob = Math.sin(time * 2.4 + herb.id * 1.7) * 3;
  ctx.save();
  ctx.translate(herb.x, herb.y);
  if (active) {
    const grad = ctx.createRadialGradient(0, -14, 2, 0, -14, 52);
    grad.addColorStop(0, 'rgba(255, 215, 110, 0.55)');
    grad.addColorStop(1, 'rgba(255, 215, 110, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, -14, 52, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#4d8f4a';
  ctx.lineWidth = 3;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(dx, 0);
    ctx.quadraticCurveTo(dx * 1.4, -14, dx * 1.8, -24 + bob);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd97a';
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath(); ctx.arc(dx, -26 + bob, 6, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(0, -30 + bob, 4, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawBeacon(ctx, b, time, darkness) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = 'rgba(35,45,30,0.3)';
  ctx.beginPath(); ctx.ellipse(4, 8, 34, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8d8578';
  ctx.beginPath();
  ctx.moveTo(-24, 8); ctx.lineTo(-13, -58); ctx.lineTo(13, -58); ctx.lineTo(24, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a39a89';
  ctx.beginPath();
  ctx.moveTo(-13, -58); ctx.lineTo(0, -58); ctx.lineTo(4, 8); ctx.lineTo(-24, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-19, -72, 38, 14);
  if (b.lit) {
    drawLanternGlow(ctx, 0, -86, 120, Math.max(0.45, darkness));
    const flick = Math.sin(time * 11 + b.id * 4) * 3;
    ctx.fillStyle = '#e8643c';
    ctx.beginPath();
    ctx.moveTo(-13, -72);
    ctx.quadraticCurveTo(-8, -98 + flick, 0, -112 + flick);
    ctx.quadraticCurveTo(9, -96 - flick, 13, -72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.moveTo(-7, -72);
    ctx.quadraticCurveTo(0, -94 + flick, 7, -72);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#4a3a28';
    ctx.beginPath(); ctx.ellipse(0, -72, 14, 5, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export { clamp, dist, PALETTE };
