// Everything drawn over the world: quest tracker, compass, minimap,
// the full parchment map, dialogue, toasts, and the title, pause,
// help and festival screens. The map is the terrain painting itself,
// so it always matches the ground you are crossing.

import { WORLD_W, WORLD_H, PALETTE, FONT, timeName } from './config.js';
import { clamp, TAU } from './rng.js';
import { LANDMARKS } from './world.js';
import { QUESTS, questProgressText, questTarget } from './quests.js';

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// Shared map painter for the minimap and the full map.
export function drawMapInto(ctx, g, x, y, w, h, opts = {}) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  const px = (wx) => x + wx * sx, py = (wy) => y + wy * sy;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, opts.radius ?? 12); ctx.clip();
  ctx.drawImage(g.terrainCanvas, x, y, w, h);
  ctx.fillStyle = 'rgba(247, 234, 210, 0.10)';
  ctx.fillRect(x, y, w, h);
  if (g.routePoints) {
    ctx.strokeStyle = 'rgba(60,40,5,0.55)';
    ctx.lineWidth = opts.routeWidth ? opts.routeWidth + 2.5 : 4.5;
    ctx.setLineDash([1, opts.routeWidth ? 11 : 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    g.routePoints.forEach(([wx, wy], i) => i ? ctx.lineTo(px(wx), py(wy)) : ctx.moveTo(px(wx), py(wy)));
    ctx.stroke();
    ctx.strokeStyle = PALETTE.route;
    ctx.lineWidth = opts.routeWidth ?? 3;
    ctx.beginPath();
    g.routePoints.forEach(([wx, wy], i) => i ? ctx.lineTo(px(wx), py(wy)) : ctx.moveTo(px(wx), py(wy)));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (g.waypoint) {
    ctx.strokeStyle = PALETTE.waypoint;
    ctx.lineWidth = 2.4;
    const wx = px(g.waypoint.x), wy = py(g.waypoint.y);
    ctx.beginPath();
    ctx.moveTo(wx - 7, wy); ctx.lineTo(wx + 7, wy);
    ctx.moveTo(wx, wy - 7); ctx.lineTo(wx, wy + 7);
    ctx.stroke();
  }
  // Landmarks: icon discs, with names on the full map.
  for (const lm of LANDMARKS) {
    const lx = px(lm.x), ly = py(lm.y);
    ctx.fillStyle = lm.color;
    ctx.strokeStyle = '#fdf6e3';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(lx, ly, opts.iconR ?? 8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffdf4';
    ctx.font = `bold ${opts.iconFont ?? 10}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lm.icon, lx, ly + 0.5);
    if (opts.labels) {
      ctx.font = '600 14.5px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(lm.name).width;
      const labelX = clamp(lx, x + tw / 2 + 8, x + w - tw / 2 - 8);
      // The village cluster labels stack by hand so none hides another.
      const dy = { 'lantern-tree': -40, village: 17, market: 38 }[lm.id] ?? 16;
      ctx.fillStyle = 'rgba(24,34,26,0.78)';
      ctx.beginPath(); ctx.roundRect(labelX - tw / 2 - 7, ly + dy - 1, tw + 14, 21, 8); ctx.fill();
      ctx.fillStyle = '#fdf6e3';
      ctx.fillText(lm.name, labelX, ly + dy + 10);
    }
  }
  for (const b of g.world.beacons) {
    ctx.fillStyle = b.lit ? '#ffb347' : 'rgba(90,80,70,0.9)';
    ctx.beginPath(); ctx.arc(px(b.x), py(b.y), opts.labels ? 6 : 3.6, 0, TAU); ctx.fill();
  }
  // Vehicles wait where you left them.
  for (const v of g.vehicles) {
    if (g.riding === v) continue;
    ctx.fillStyle = '#fdf6e3';
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(px(v.x) - 6, py(v.y) - 4.5, 12, 9, 3); ctx.fill(); ctx.stroke();
  }
  // Quest target star.
  const target = questTarget(g);
  if (target) {
    const tx = px(target.x), ty = py(target.y);
    const r = (opts.labels ? 13 : 9) + Math.sin(g.time * 4) * 2;
    ctx.fillStyle = PALETTE.route;
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU;
      const rr = i % 2 ? r * 0.48 : r;
      const vx = tx + Math.cos(a) * rr, vy = ty + Math.sin(a) * rr;
      i ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // You are here: a white arrow that turns with you.
  const meX = px(g.player.x), meY = py(g.player.y);
  ctx.save();
  ctx.translate(meX, meY);
  ctx.rotate(g.riding ? g.riding.heading : g.player.facing);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#22301f';
  ctx.lineWidth = 1.8;
  const s = opts.labels ? 13 : 10;
  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(-s * 0.75, -s * 0.62); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.75, s * 0.62);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, opts.radius ?? 12); ctx.stroke();
  ctx.restore();
}

function drawQuestCard(ctx, g) {
  const q = QUESTS[g.questIndex];
  panel(ctx, 16, 16, 356, q ? 122 : 84);
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(q ? `✦ QUEST ${g.questIndex + 1} OF ${QUESTS.length}` : '✦ THE FESTIVAL', 34, 40);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(q ? q.title : 'Lanterns Over the Vale', 34, 66);
  ctx.font = '14.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  const lastLine = wrapText(ctx, questProgressText(g), 34, 90, 322, 18);
  const target = questTarget(g);
  if (target && q) {
    const d = Math.round(Math.hypot(target.x - g.player.x, target.y - g.player.y) / 10);
    ctx.fillStyle = PALETTE.route;
    ctx.font = 'bold 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`➤ ${target.label} · ${d} m · reward ${q.reward} coins`, 34, Math.max(112, lastLine + 22));
  }
  ctx.restore();
}

function drawCompass(ctx, g) {
  const cx = g.view.w / 2, w = 330;
  panel(ctx, cx - w / 2, 16, w, 36, 18);
  const heading = g.riding ? g.riding.heading : g.player.facing;
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 4, 18, w - 8, 32, 16); ctx.clip();
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = -8; i <= 8; i++) {
    const a = Math.round(heading / (Math.PI / 4)) * (Math.PI / 4) + i * (Math.PI / 4);
    let d = a - heading;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const x = cx + d * 105;
    const idx = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
    const cardinal = idx % 2 === 0;
    ctx.fillStyle = cardinal ? PALETTE.goldBright : PALETTE.textDim;
    ctx.fillText(dirs[idx], x, 40);
    ctx.fillRect(x - 0.75, 44, 1.5, 5);
  }
  // Gold tick for the quest target bearing.
  const target = questTarget(g);
  if (target) {
    let d = Math.atan2(target.y - g.player.y, target.x - g.player.x) - heading;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const x = cx + clamp(d, -1.45, 1.45) * 105;
    ctx.fillStyle = PALETTE.route;
    ctx.beginPath();
    ctx.moveTo(x, 20); ctx.lineTo(x - 6, 29); ctx.lineTo(x + 6, 29);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, 52); ctx.lineTo(cx - 5, 44); ctx.lineTo(cx + 5, 44);
  ctx.closePath(); ctx.fill();
}

function drawMinimap(ctx, g) {
  const w = 238, h = 179, x = g.view.w - w - 16, y = 16;
  panel(ctx, x - 6, y - 6, w + 12, h + 34);
  drawMapInto(ctx, g, x, y, w, h, { iconR: 7.5, iconFont: 9 });
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('✦ LANTERN VALE', x + 2, y + h + 22);
  ctx.fillStyle = PALETTE.textDim;
  ctx.textAlign = 'right';
  ctx.fillText('M — full map', x + w - 2, y + h + 22);
  ctx.restore();
}

function drawStatusBar(ctx, g) {
  const y = g.view.h - 58;
  panel(ctx, 16, y, 512, 44, 12);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(`◉ ${g.coins} coins`, 34, y + 29);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '14.5px "Segoe UI", system-ui, sans-serif';
  const mode = g.riding ? `${g.riding.name} · ${g.speedKmh} km/h`
    : g.player.swimming ? 'Swimming' : 'On foot';
  ctx.fillText(`${mode}   ·   ${timeName(g.timeOfDay)}`, 158, y + 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(253,246,227,0.88)';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  const hint = g.riding
    ? 'W/S drive · A/D steer · E step out · M map · P pause'
    : 'WASD move · Shift sprint · E talk/ride · Click waypoint · M map · H help';
  const w = ctx.measureText(hint).width + 30;
  panel(ctx, g.view.w - w - 16, y, w, 44, 12);
  ctx.fillText(hint, g.view.w - 31, y + 28);
  ctx.restore();
}

export function drawHud(ctx, g) {
  drawQuestCard(ctx, g);
  drawCompass(ctx, g);
  drawMinimap(ctx, g);
  drawStatusBar(ctx, g);
  if (g.banner) {
    ctx.save();
    const title = 'LANTERN VALE COURIER';
    ctx.font = 'bold 34px Georgia, serif';
    const w = ctx.measureText(title).width + 72;
    const x = g.view.w / 2 - w / 2;
    panel(ctx, x, 62, w, 76, 16);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText(title, g.view.w / 2, 102);
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('Cross the vale on foot, by cart and by sail — light the festival', g.view.w / 2, 126);
    ctx.restore();
  }
  if (g.prompt) {
    ctx.save();
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(g.prompt).width + 44;
    const x = g.view.w / 2 - w / 2, y = g.view.h - 118;
    panel(ctx, x, y, w, 40, 20);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(g.prompt, g.view.w / 2, y + 26);
    ctx.restore();
  }
  if (g.dialogue) {
    const w = Math.min(760, g.view.w - 80), x = g.view.w / 2 - w / 2, y = g.view.h - 196;
    panel(ctx, x, y, w, 72, 14);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(g.dialogue.name, x + 22, y + 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15.5px "Segoe UI", system-ui, sans-serif';
    wrapText(ctx, g.dialogue.text, x + 22, y + 50, w - 44, 19);
    ctx.restore();
  }
  g.toasts.forEach((toast, i) => {
    ctx.save();
    ctx.globalAlpha = clamp(toast.life, 0, 1);
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(toast.text).width + 48;
    const x = g.view.w / 2 - w / 2, y = 64 + i * 48;
    panel(ctx, x, y, w, 40, 20);
    ctx.fillStyle = PALETTE.goldBright;
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, g.view.w / 2, y + 26);
    ctx.restore();
  });
}

export function drawFullMap(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 22, 18, 0.72)';
  ctx.fillRect(0, 0, g.view.w, g.view.h);
  const mapW = Math.min(g.view.w - 300, (g.view.h - 120) * (WORLD_W / WORLD_H));
  const mapH = mapW * (WORLD_H / WORLD_W);
  const x = 36, y = (g.view.h - mapH) / 2;
  panel(ctx, x - 12, y - 52, mapW + 24, mapH + 96, 18);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Map of Lantern Vale', x, y - 18);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.textAlign = 'right';
  ctx.fillText('gold dots: your route · ★ task · arrow: you', x + mapW, y - 18);
  drawMapInto(ctx, g, x, y, mapW, mapH, { labels: true, iconR: 11, iconFont: 12, routeWidth: 4 });
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '13.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click the map to set a waypoint · M / Tab / Esc to close', x, y + mapH + 30);
  // Side panel: the task and the places of the vale.
  const px = x + mapW + 44, pw = g.view.w - px - 30;
  panel(ctx, px, y - 52, pw, mapH + 96, 18);
  const q = QUESTS[g.questIndex];
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CURRENT TASK', px + 20, y - 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px Georgia, serif';
  wrapText(ctx, q ? q.title : 'The Festival Is Lit', px + 20, y + 6, pw - 40, 23);
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  let yy = wrapText(ctx, questProgressText(g), px + 20, y + 58, pw - 40, 19);
  const target = questTarget(g);
  if (target) {
    const d = Math.round(Math.hypot(target.x - g.player.x, target.y - g.player.y) / 10);
    ctx.fillStyle = PALETTE.route;
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`➤ ${target.label} — ${d} m away`, px + 20, yy + 26);
    yy += 26;
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PLACES OF THE VALE', px + 20, yy + 44);
  ctx.font = '13.5px "Segoe UI", system-ui, sans-serif';
  LANDMARKS.forEach((lm, i) => {
    const ly = yy + 70 + i * 24;
    ctx.fillStyle = lm.color;
    ctx.beginPath(); ctx.arc(px + 28, ly - 4.5, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffdf4';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(lm.icon, px + 28, ly - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(lm.name, px + 46, ly);
  });
  const chainY = yy + 70 + LANDMARKS.length * 24 + 22;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('THE FESTIVAL ERRANDS', px + 20, chainY);
  QUESTS.forEach((quest, i) => {
    const ly = chainY + 26 + i * 23;
    const done = i < g.questIndex, current = i === g.questIndex;
    ctx.fillStyle = done ? '#8fba60' : current ? PALETTE.route : PALETTE.textDim;
    ctx.font = `${current ? 'bold ' : ''}13.5px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(`${done ? '✓' : current ? '➤' : '·'}  ${quest.title}`, px + 20, ly);
  });
  ctx.restore();
  g.mapRect = { x, y, w: mapW, h: mapH };
}

function centrePanel(ctx, g, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 22, 18, 0.62)';
  ctx.fillRect(0, 0, g.view.w, g.view.h);
  const x = g.view.w / 2 - w / 2, y = g.view.h / 2 - h / 2;
  panel(ctx, x, y, w, h, 20);
  ctx.restore();
  return { x, y };
}

export function drawTitle(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, g.view.w * 0.72, 0);
  grad.addColorStop(0, 'rgba(16, 28, 22, 0.88)');
  grad.addColorStop(0.62, 'rgba(16, 28, 22, 0.55)');
  grad.addColorStop(1, 'rgba(16, 28, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, g.view.w, g.view.h);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('✦  AN OPEN-WORLD DELIVERY ADVENTURE  ✦', 64, 104);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('Lantern Vale', 60, 178);
  ctx.fillText('Courier', 60, 252);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  wrapText(ctx, 'The festival lanterns are dark, and you are the courier who will light them. Cross meadows, pine forest, dunes and snow — on foot, by lantern cart, and by sail across the lake.', 64, 296, 520, 27);
  const rows = [
    ['WASD / Arrows', 'walk · drive · sail'],
    ['Shift', 'sprint on foot'],
    ['E', 'talk · ride · light beacons'],
    ['M / Tab', 'map of the vale'],
    ['Mouse click', 'set a waypoint'],
    ['Wheel', 'zoom · P pause · H help · N mute'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 398 + i * 30;
    ctx.fillStyle = 'rgba(247,234,210,0.14)';
    ctx.beginPath(); ctx.roundRect(64, y - 19, 148, 25, 7); ctx.fill();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(key, 76, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(what, 228, y);
  });
  const pulse = 0.75 + 0.25 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('Press Enter or click to begin the deliveries  ➤', 64, 618);
  ctx.globalAlpha = 1;
  ctx.font = '13.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Seven errands · eleven landmarks · one very large tree', 64, 650);
  ctx.restore();
}

export function drawPause(ctx, g) {
  const { x, y } = centrePanel(ctx, g, 460, 330);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Paused', g.view.w / 2, y + 66);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  const lines = [
    `Quest ${Math.min(g.questIndex + 1, QUESTS.length)} of ${QUESTS.length} · ${g.coins} coins`,
    `Distance travelled: ${(g.distanceTravelled / 1000).toFixed(2)} km`,
    '',
    'P / Esc — keep going',
    'M — map of the vale',
    'H — help and controls',
    'R — restart the deliveries',
  ];
  lines.forEach((line, i) => ctx.fillText(line, g.view.w / 2, y + 118 + i * 30));
  void x;
  ctx.restore();
}

export function drawHelp(ctx, g) {
  const { x, y } = centrePanel(ctx, g, 640, 520);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('How to courier the vale', x + 40, y + 58);
  const rows = [
    ['Move', 'WASD or arrow keys. Shift sprints. You can swim, slowly.'],
    ['Vehicles', 'Stand by the cart or skiff and press E. W/S throttle, A/D steer.'],
    ['    Cart', 'Fastest on roads; meadows slow it, sand and snow bog it down.'],
    ['    Skiff', 'Sails the lake and river. Beach it gently, step out with E.'],
    ['Talk & light', 'E near villagers, beacons, the lighthouse and the great tree.'],
    ['Route', 'Gold dots follow the roads to your task. The compass tick agrees.'],
    ['Waypoint', 'Click the world or the map for a cyan marker of your own.'],
    ['Map', 'M or Tab. Every landmark is named; the map matches the ground.'],
    ['Day & night', 'Lanterns, windows and fireflies come out after dusk. N mutes.'],
    ['Goal', 'Finish seven errands and light the Grand Lantern Tree.'],
  ];
  rows.forEach(([key, what], i) => {
    const yy = y + 106 + i * 40;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(key, x + 40, yy);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    wrapText(ctx, what, x + 150, yy, 440, 19);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Press H or Esc to return to the road', g.view.w / 2, y + 492);
  ctx.restore();
}

export function drawVictory(ctx, g) {
  const { y } = centrePanel(ctx, g, 620, 430);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('✦  THE FESTIVAL IS LIT  ✦', g.view.w / 2, y + 56);
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('A Thousand Lanterns', g.view.w / 2, y + 112);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  wrapText(ctx, 'From the lighthouse beam to the last beacon, the whole vale glows — and every parcel arrived on time. Fine work, courier.', g.view.w / 2 - 240, y + 152, 480, 24);
  const mins = Math.floor(g.elapsed / 60), secs = Math.floor(g.elapsed % 60);
  const stats = [
    ['Coins earned', `${g.coins}`],
    ['Distance travelled', `${(g.distanceTravelled / 1000).toFixed(2)} km`],
    ['Delivery time', `${mins}:${String(secs).padStart(2, '0')}`],
    ['Errands complete', `${QUESTS.length} of ${QUESTS.length}`],
  ];
  stats.forEach(([k, v], i) => {
    const yy = y + 228 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(k, g.view.w / 2 - 190, yy);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(v, g.view.w / 2 + 190, yy);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Enter — keep roaming the vale      R — deliver it all again', g.view.w / 2, y + 392);
  ctx.restore();
}

export { FONT };
