// The eleven landmarks, each with its own silhouette so you can
// navigate by sight: turning windmill, striped lighthouse with a
// sweeping beam, observatory dome, waterfall, stone bridge, harbor
// dock, dune shrine and the Grand Lantern Tree.

import { TAU } from './rng.js';
import { drawLanternGlow } from './render-world.js';

function shadow(ctx, w, y = 8) {
  ctx.fillStyle = 'rgba(35,45,30,0.28)';
  ctx.beginPath(); ctx.ellipse(6, y, w, w * 0.24, 0, 0, TAU); ctx.fill();
}

export function drawWindmill(ctx, lm, time) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  shadow(ctx, 66);
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.moveTo(-42, 26); ctx.lineTo(-26, -118); ctx.lineTo(26, -118); ctx.lineTo(42, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,130,90,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.lineTo(26, -118); ctx.lineTo(42, 26); ctx.lineTo(8, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a03d4e';
  ctx.beginPath();
  ctx.moveTo(-34, -114); ctx.lineTo(0, -152); ctx.lineTo(34, -114);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4630';
  ctx.beginPath(); ctx.roundRect(-11, -14, 22, 40, 9); ctx.fill();
  ctx.fillStyle = '#ffdf8f';
  ctx.fillRect(-8, -88, 16, 20);
  ctx.strokeStyle = '#7a5638'; ctx.lineWidth = 2;
  ctx.strokeRect(-8, -88, 16, 20);
  // Four lattice sails, always turning in the vale breeze.
  ctx.save();
  ctx.translate(0, -122);
  ctx.rotate(time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i / 4) * TAU);
    ctx.strokeStyle = '#7a5638';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -96); ctx.stroke();
    ctx.fillStyle = 'rgba(247, 234, 210, 0.92)';
    ctx.fillRect(3, -94, 30, 66);
    ctx.strokeStyle = 'rgba(150,115,75,0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, -94, 30, 66);
    ctx.beginPath();
    ctx.moveTo(3, -72); ctx.lineTo(33, -72);
    ctx.moveTo(3, -50); ctx.lineTo(33, -50);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#5a4030';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawLighthouse(ctx, lm, time, darkness, lit) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  // Rocky point.
  ctx.fillStyle = '#8d8578';
  ctx.beginPath();
  ctx.moveTo(-78, 34); ctx.lineTo(-40, -6); ctx.lineTo(44, -4); ctx.lineTo(82, 36);
  ctx.closePath(); ctx.fill();
  shadow(ctx, 52, 30);
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const yTop = -168 + i * 38, yBot = yTop + 38;
    const wTop = 27 - i * -2.2, wBot = 27 - (i + 1) * -2.2;
    ctx.fillStyle = i % 2 ? '#e84c3c' : '#f7ead2';
    ctx.beginPath();
    ctx.moveTo(-wTop, yTop); ctx.lineTo(wTop, yTop);
    ctx.lineTo(wBot, yBot); ctx.lineTo(-wBot, yBot);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#5a4030';
  ctx.beginPath(); ctx.roundRect(-10, -32, 20, 54, 8); ctx.fill();
  ctx.fillStyle = '#ffdf8f';
  ctx.fillRect(-7, -118, 14, 18);
  ctx.fillRect(-7, -62, 14, 18);
  // Gallery and lamp room.
  ctx.fillStyle = '#3d4a52';
  ctx.fillRect(-38, -184, 76, 14);
  ctx.fillStyle = lit || darkness > 0.2 ? '#ffe9a8' : '#bcd6dc';
  ctx.fillRect(-20, -216, 40, 32);
  ctx.strokeStyle = '#3d4a52'; ctx.lineWidth = 3;
  ctx.strokeRect(-20, -216, 40, 32);
  ctx.beginPath();
  ctx.moveTo(0, -216); ctx.lineTo(0, -184);
  ctx.stroke();
  ctx.fillStyle = '#a03d4e';
  ctx.beginPath();
  ctx.moveTo(-30, -216); ctx.lineTo(0, -248); ctx.lineTo(30, -216);
  ctx.closePath(); ctx.fill();
  if (lit || darkness > 0.25) {
    drawLanternGlow(ctx, 0, -200, 130, Math.max(0.5, darkness));
    // The beam sweeps the lake, guiding boats home.
    const a = time * 0.35;
    ctx.save();
    ctx.translate(0, -200);
    ctx.rotate(a);
    const beam = ctx.createLinearGradient(0, 0, 620, 0);
    beam.addColorStop(0, `rgba(255, 232, 160, ${0.34 * Math.max(0.4, darkness)})`);
    beam.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(620, -86); ctx.lineTo(620, 86);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawObservatory(ctx, lm, time, darkness) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  shadow(ctx, 92);
  ctx.fillStyle = '#ddd2e8';
  ctx.beginPath();
  ctx.moveTo(-72, 30); ctx.lineTo(-62, -62); ctx.lineTo(62, -62); ctx.lineTo(72, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,105,170,0.3)';
  ctx.beginPath();
  ctx.moveTo(10, -62); ctx.lineTo(62, -62); ctx.lineTo(72, 30); ctx.lineTo(24, 30);
  ctx.closePath(); ctx.fill();
  // Dome with its slit open to the sky.
  ctx.fillStyle = '#7a6fd0';
  ctx.beginPath(); ctx.arc(0, -62, 64, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9588dd';
  ctx.beginPath(); ctx.arc(-14, -78, 40, Math.PI, Math.PI * 1.7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c2a4a';
  ctx.fillRect(6, -128, 20, 66);
  // Telescope poking through the slit.
  ctx.save();
  ctx.translate(16, -104);
  ctx.rotate(-0.62 + Math.sin(time * 0.14) * 0.05);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(0, -9, 96, 18);
  ctx.fillStyle = '#8c6f2e';
  ctx.fillRect(78, -12, 20, 24);
  ctx.fillStyle = '#a8d8e8';
  ctx.beginPath(); ctx.arc(98, 0, 9, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5a4a7a';
  ctx.beginPath(); ctx.roundRect(-12, -24, 24, 54, 10); ctx.fill();
  for (const wx of [-42, 42]) {
    if (darkness > 0.15) drawLanternGlow(ctx, wx, -26, 30, darkness * 0.8);
    ctx.fillStyle = darkness > 0.15 ? '#ffdf8f' : '#b8cfe0';
    ctx.beginPath(); ctx.arc(wx, -26, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a6fa0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(wx, -26, 11, 0, TAU); ctx.stroke();
  }
  // Star chart banner.
  ctx.strokeStyle = '#5a4a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-84, 28); ctx.lineTo(-84, -52); ctx.stroke();
  ctx.fillStyle = '#2c2a4a';
  ctx.fillRect(-84, -52, 40, 28);
  ctx.fillStyle = '#ffd97a';
  for (const [sx, sy] of [[-74, -44], [-62, -34], [-52, -42], [-68, -28]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawWaterfall(ctx, lm, time) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  // Cliff face.
  ctx.fillStyle = '#7e7b71';
  ctx.beginPath();
  ctx.moveTo(-150, 90); ctx.lineTo(-120, -130); ctx.lineTo(-40, -168);
  ctx.lineTo(90, -150); ctx.lineTo(140, 60); ctx.lineTo(90, 100);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96917f';
  ctx.beginPath();
  ctx.moveTo(-120, -130); ctx.lineTo(-40, -168); ctx.lineTo(10, -60);
  ctx.lineTo(-30, 80); ctx.lineTo(-110, 70);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d8a4c';
  ctx.beginPath(); ctx.ellipse(-10, -158, 120, 26, 0, 0, TAU); ctx.fill();
  // Falling water, streaked and animated.
  const fall = ctx.createLinearGradient(0, -150, 0, 90);
  fall.addColorStop(0, 'rgba(210, 240, 248, 0.95)');
  fall.addColorStop(1, 'rgba(120, 200, 225, 0.85)');
  ctx.fillStyle = fall;
  ctx.beginPath();
  ctx.moveTo(-38, -150); ctx.lineTo(38, -150); ctx.lineTo(52, 86); ctx.lineTo(-52, 86);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = -34 + i * 11;
    const off = (time * 260 + i * 47) % 210;
    ctx.beginPath();
    ctx.moveTo(x, -150 + off);
    ctx.lineTo(x + 3, -118 + off);
    ctx.stroke();
  }
  // Plunge pool foam and drifting mist.
  ctx.fillStyle = 'rgba(240, 252, 252, 0.9)';
  ctx.beginPath(); ctx.ellipse(0, 92, 86, 20, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const mx = Math.sin(time * 0.7 + i * 1.9) * 46;
    ctx.fillStyle = `rgba(235, 250, 252, ${0.16 + 0.1 * Math.sin(time + i)})`;
    ctx.beginPath();
    ctx.ellipse(mx, 66 - i * 9, 44 + i * 7, 13, 0, 0, TAU);
    ctx.fill();
  }
  // Bell chimes strung beside the falls.
  ctx.strokeStyle = 'rgba(90,64,48,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-138, -96);
  ctx.quadraticCurveTo(-88, -70, -44, -92);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const x = -138 + t * 94, y = -96 + Math.sin(t * Math.PI) * 16 + 8;
    ctx.fillStyle = '#c9a24d';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 10); ctx.lineTo(x, y - 4); ctx.lineTo(x + 6, y + 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawBridge(ctx, lm) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  ctx.fillStyle = 'rgba(30,60,80,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 34, 150, 20, 0, 0, TAU); ctx.fill();
  // Stone arch deck spanning the river.
  ctx.fillStyle = '#a8a294';
  ctx.beginPath();
  ctx.moveTo(-150, 18);
  ctx.quadraticCurveTo(0, -34, 150, 18);
  ctx.lineTo(150, 44);
  ctx.quadraticCurveTo(0, -2, -150, 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8d897c';
  ctx.beginPath();
  ctx.moveTo(-52, 40);
  ctx.quadraticCurveTo(0, -16, 52, 40);
  ctx.lineTo(30, 40);
  ctx.quadraticCurveTo(0, 2, -30, 40);
  ctx.closePath(); ctx.fill();
  // Paving and parapets.
  ctx.strokeStyle = 'rgba(110,105,92,0.7)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    const x = i * 22, y = -26 + Math.abs(i) * 3.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke();
  }
  ctx.strokeStyle = '#7d7869';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-150, 6);
  ctx.quadraticCurveTo(0, -46, 150, 6);
  ctx.stroke();
  for (const px of [-128, -64, 0, 64, 128]) {
    const py = -40 + Math.abs(px) * 0.28;
    ctx.fillStyle = '#8d897c';
    ctx.fillRect(px - 5, py, 10, 26);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(px, py - 6, 6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawHarbor(ctx, lm, time, darkness) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  // Wooden dock reaching into the lake.
  ctx.save();
  ctx.rotate(-0.5);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(30, -16, 230, 34);
  ctx.strokeStyle = 'rgba(90,64,40,0.8)';
  ctx.lineWidth = 2;
  for (let x = 44; x < 256; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, -16); ctx.lineTo(x, 18); ctx.stroke();
  }
  ctx.fillStyle = '#6b4630';
  for (const px of [60, 140, 220]) {
    ctx.beginPath(); ctx.arc(px, -22, 7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(px, 24, 7, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Moored fishing boats bobbing.
  for (const [bx, by, c, ph] of [[150, -120, '#38618c', 0], [215, -60, '#a03d4e', 2], [120, 90, '#2e7f86', 4]]) {
    const bob = Math.sin(time * 1.7 + ph) * 3;
    ctx.save();
    ctx.translate(bx, by + bob);
    ctx.rotate(0.5 + Math.sin(time + ph) * 0.04);
    ctx.fillStyle = 'rgba(30,70,90,0.3)';
    ctx.beginPath(); ctx.ellipse(3, 8, 44, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-44, 0); ctx.lineTo(30, -13); ctx.lineTo(48, 0); ctx.lineTo(30, 14); ctx.lineTo(-34, 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(-26, -8, 44, 15);
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -44); ctx.stroke();
    ctx.fillStyle = 'rgba(247,234,210,0.95)';
    ctx.beginPath();
    ctx.moveTo(4, -44); ctx.lineTo(4, -6); ctx.lineTo(30, -6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Harbor sign and lantern string.
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-70, 40); ctx.lineTo(-70, -52); ctx.stroke();
  ctx.fillStyle = '#7a5638';
  ctx.fillRect(-112, -66, 92, 26);
  ctx.fillStyle = '#f7ead2';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GULLHARBOR', -66, -48);
  if (darkness > 0.12) drawLanternGlow(ctx, -70, -30, 70, darkness);
  ctx.restore();
}

export function drawShrine(ctx, lm, time) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  shadow(ctx, 96);
  ctx.fillStyle = '#d9b476';
  ctx.beginPath(); ctx.ellipse(0, 22, 118, 30, 0, 0, TAU); ctx.fill();
  // Ring of weathered pillars, two still holding a lintel.
  const pillars = [[-88, 6, 74], [-52, -16, 104], [52, -16, 104], [88, 6, 62], [-96, 34, 40], [96, 34, 46]];
  for (const [px, py, ph] of pillars) {
    ctx.fillStyle = '#c9b18c';
    ctx.fillRect(px - 13, py - ph, 26, ph);
    ctx.fillStyle = 'rgba(150,120,80,0.45)';
    ctx.fillRect(px + 3, py - ph, 10, ph);
    ctx.fillStyle = '#bfa67e';
    ctx.fillRect(px - 17, py - ph - 9, 34, 11);
  }
  ctx.fillStyle = '#c9b18c';
  ctx.fillRect(-70, -138, 140, 17);
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath(); ctx.arc(0, -96, 25 + Math.sin(time * 1.4) * 2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(0, -96, 16, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + time * 0.08;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 32, -96 + Math.sin(a) * 32);
    ctx.lineTo(Math.cos(a) * 44, -96 + Math.sin(a) * 44);
    ctx.stroke();
  }
  ctx.fillStyle = '#a87c48';
  ctx.fillRect(-34, -6, 68, 16);
  ctx.restore();
}

export function drawLanternTree(ctx, lm, time, darkness, lit) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  shadow(ctx, 86);
  ctx.strokeStyle = '#5a4030';
  ctx.lineCap = 'round';
  ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(-6, -50, 0, -96); ctx.stroke();
  ctx.lineWidth = 13;
  for (const [bx, by] of [[-78, -128], [74, -136], [-46, -164], [44, -172], [0, -188]]) {
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.quadraticCurveTo(bx * 0.5, -120, bx, by);
    ctx.stroke();
  }
  const puffs = [[0, -176, 66], [-72, -140, 46], [72, -148, 48], [-34, -204, 42], [38, -208, 40], [0, -132, 44]];
  const greens = ['#3f7d40', '#4d8f4a', '#5da354'];
  puffs.forEach(([px, py, r], i) => {
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
  });
  ctx.fillStyle = 'rgba(200,235,160,0.45)';
  ctx.beginPath(); ctx.arc(-26, -196, 30, 0, TAU); ctx.fill();
  // A hundred paper lanterns hang in the branches.
  const glow = lit ? 1 : darkness;
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const r = 26 + (i % 9) * 11;
    const x = Math.cos(a) * r * 1.25;
    const y = -168 + Math.sin(a) * r * 0.72 + Math.sin(time * 1.6 + i) * 2;
    if (glow > 0.1) drawLanternGlow(ctx, x, y, lit ? 44 : 30, glow * (lit ? 1 : 0.75));
    ctx.fillStyle = ['#ffb347', '#ff8a5c', '#ffd97a', '#f6c6d8'][i % 4];
    ctx.beginPath(); ctx.ellipse(x, y, 7.5, 9.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(122,74,33,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 9); ctx.stroke();
  }
  ctx.restore();
}

export function drawCamp(ctx, lm, time, darkness) {
  ctx.save();
  ctx.translate(lm.x, lm.y);
  // Campfire with logs and a cooking pot.
  ctx.fillStyle = 'rgba(60,45,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 10, 34, 12, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const a of [0.4, 2.2, 4.1]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -20, 8 + Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a) * 20, 8 - Math.sin(a) * 6);
    ctx.stroke();
  }
  drawLanternGlow(ctx, 0, -8, 84, Math.max(0.4, darkness));
  const flick = Math.sin(time * 12) * 3;
  ctx.fillStyle = '#e8643c';
  ctx.beginPath();
  ctx.moveTo(-13, 8);
  ctx.quadraticCurveTo(-9, -20 + flick, 0, -36 + flick);
  ctx.quadraticCurveTo(10, -18 - flick, 13, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.quadraticCurveTo(0, -16 + flick, 6, 8);
  ctx.closePath(); ctx.fill();
  // Log pile and stump seats.
  ctx.fillStyle = '#8a6238';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(64 + (i % 2) * 20, 16 - Math.floor(i / 2) * 15, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d9ba68';
    ctx.beginPath(); ctx.arc(64 + (i % 2) * 20, 16 - Math.floor(i / 2) * 15, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a6238';
  }
  ctx.restore();
}

export function drawLandmark(ctx, lm, g) {
  const { time, darkness } = g;
  switch (lm.id) {
    case 'windmill': drawWindmill(ctx, lm, time); break;
    case 'lighthouse': drawLighthouse(ctx, lm, time, darkness, g.lighthouseLit); break;
    case 'observatory': drawObservatory(ctx, lm, time, darkness); break;
    case 'waterfall': drawWaterfall(ctx, lm, time); break;
    case 'bridge': drawBridge(ctx, lm); break;
    case 'harbor': drawHarbor(ctx, lm, time, darkness); break;
    case 'shrine': drawShrine(ctx, lm, time); break;
    case 'lantern-tree': drawLanternTree(ctx, lm, time, darkness, g.treeLit); break;
    case 'pinewatch': drawCamp(ctx, lm, time, darkness); break;
    default: break; // village and market are houses and stalls
  }
}
