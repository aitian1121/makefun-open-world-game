// Drawing the cast: the courier with hat, scarf and parcel, the
// lantern cart and sail skiff, villagers with name tags when near,
// sheep, deer, rabbits, goats and gulls, and drifting particles.

import { TAU, clamp } from './rng.js';
import { drawLanternGlow } from './render-world.js';

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(35,45,30,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, TAU); ctx.fill();
}

// A little person seen from a three-quarter top view. Facing flips
// the body; legs and arms swing with the walk phase.
export function drawPerson(ctx, x, y, facing, walkPhase, moving, outfit) {
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  const bob = moving > 0.05 ? Math.abs(Math.sin(walkPhase)) * 3.2 : Math.sin(walkPhase * 0.4) * 0.8;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 3, 17);
  ctx.scale(flip, 1);
  const swing = Math.sin(walkPhase) * 9 * clamp(moving, 0, 1);
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = outfit.legs;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-3, -16 - bob); ctx.lineTo(-3 + swing, -1);
  ctx.moveTo(4, -16 - bob); ctx.lineTo(4 - swing, -1);
  ctx.stroke();
  ctx.fillStyle = '#4a3423';
  ctx.beginPath(); ctx.ellipse(-3 + swing + 3, -1, 6, 3.4, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4 - swing + 3, -1, 6, 3.4, 0, 0, TAU); ctx.fill();
  // Coat body.
  ctx.fillStyle = outfit.coat;
  ctx.beginPath();
  ctx.roundRect(-11, -40 - bob, 22, 28, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-11, -40 - bob, 8, 28);
  ctx.fillStyle = outfit.belt || '#6b4630';
  ctx.fillRect(-11, -20 - bob, 22, 5);
  // Arms.
  ctx.strokeStyle = outfit.coat;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-9, -36 - bob); ctx.lineTo(-13 - swing * 0.7, -18 - bob);
  ctx.moveTo(9, -36 - bob); ctx.lineTo(13 + swing * 0.7, -18 - bob);
  ctx.stroke();
  ctx.fillStyle = outfit.skin;
  ctx.beginPath(); ctx.arc(-13 - swing * 0.7, -17 - bob, 3.6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(13 + swing * 0.7, -17 - bob, 3.6, 0, TAU); ctx.fill();
  // Head, hair, hat.
  ctx.fillStyle = outfit.skin;
  ctx.beginPath(); ctx.arc(1, -50 - bob, 10.5, 0, TAU); ctx.fill();
  ctx.fillStyle = outfit.hair;
  ctx.beginPath(); ctx.arc(-1, -54 - bob, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (outfit.hat) {
    ctx.fillStyle = outfit.hat;
    ctx.beginPath(); ctx.ellipse(1, -57 - bob, 17, 5, -0.06, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-8, -70 - bob, 18, 14, 6); ctx.fill();
    ctx.fillStyle = outfit.scarf || '#e8643c';
    ctx.fillRect(-8, -59 - bob, 18, 4);
  }
  // Eyes look where you walk.
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(6, -50 - bob, 1.7, 0, TAU); ctx.fill();
  ctx.restore();
  return bob;
}

export function drawCourier(ctx, g) {
  const p = g.player;
  if (g.riding) return; // drawn seated in the vehicle
  if (p.swimming) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = 'rgba(235,250,252,0.75)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const r = 18 + ((g.time * 26 + i * 13) % 26);
      ctx.globalAlpha = 0.7 - r / 60;
      ctx.beginPath(); ctx.ellipse(0, 2, r, r * 0.42, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    drawPerson(ctx, p.x, p.y + 12, p.facing, p.walkPhase, p.moving * 0.5, {
      coat: '#2e7f86', legs: '#2e7f86', skin: '#f2c49b', hair: '#5a3a22',
      hat: '#e8a33c', scarf: '#e8643c',
    });
    return;
  }
  const bob = drawPerson(ctx, p.x, p.y, p.facing, p.walkPhase, p.moving, {
    coat: '#2e7f86', legs: '#54432e', skin: '#f2c49b', hair: '#5a3a22',
    hat: '#e8a33c', scarf: '#e8643c',
  });
  // Flowing scarf and the parcel on your back.
  ctx.save();
  ctx.translate(p.x, p.y);
  const flip = Math.cos(p.facing) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  ctx.strokeStyle = '#e8643c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const wave = Math.sin(g.time * 6) * 3 * (0.4 + p.moving);
  ctx.beginPath();
  ctx.moveTo(-6, -44 - bob);
  ctx.quadraticCurveTo(-16, -38 - bob + wave, -23 - p.moving * 6, -29 - bob + wave * 1.6);
  ctx.stroke();
  if (p.hasParcel) {
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(-24, -46 - bob, 17, 15);
    ctx.strokeStyle = '#8c6f2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(-24, -46 - bob, 17, 15);
    ctx.beginPath();
    ctx.moveTo(-24, -38.5 - bob); ctx.lineTo(-7, -38.5 - bob);
    ctx.moveTo(-15.5, -46 - bob); ctx.lineTo(-15.5, -31 - bob);
    ctx.stroke();
    ctx.fillStyle = '#d94f70';
    ctx.beginPath(); ctx.arc(-15.5, -46 - bob, 4, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // A soft ring so you never lose yourself in a crowd.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 207, 77, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -g.time * 24;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 24, 10, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}

export function drawNpc(ctx, npc, g) {
  const bob = drawPerson(ctx, npc.x, npc.y, npc.facing, npc.walkPhase, npc.moving, {
    coat: npc.color, legs: '#4c4034', skin: '#eebd93', hair: '#3d2c1e',
    hat: npc.role === 'elder' ? '#5a4030' : npc.role === 'healer' ? '#f2e3c6' : null,
    scarf: '#ffb347',
  });
  void bob;
  if (npc.questNpc) {
    const bobY = Math.sin(g.time * 3 + npc.x) * 3;
    ctx.save();
    ctx.translate(npc.x, npc.y - 88 + bobY);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#5a3410';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  }
  const near = Math.hypot(npc.x - g.player.x, npc.y - g.player.y) < 330;
  if (near) {
    ctx.save();
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(npc.name).width + 16;
    ctx.fillStyle = 'rgba(24,34,26,0.72)';
    ctx.beginPath(); ctx.roundRect(npc.x - w / 2, npc.y - 80, w, 20, 9); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.fillText(npc.name, npc.x, npc.y - 66);
    ctx.restore();
  }
}

export function drawCart(ctx, v, g, occupied) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.heading);
  shadow(ctx, 0, 14, 52);
  // Wheels with spokes, turning as you roll.
  for (const [wx, wy] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillStyle = '#4a3423';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const a = v.wheelPhase + (i / 3) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -10, Math.sin(a) * -10);
      ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#8c6f2e';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Wooden bed with parcels and a hay bale.
  ctx.fillStyle = '#8a6238';
  ctx.beginPath(); ctx.roundRect(-46, -30, 92, 60, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,40,0.85)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 13, -30); ctx.lineTo(i * 13, 30); ctx.stroke();
  }
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-46, -30, 92, 60, 8); ctx.stroke();
  ctx.fillStyle = '#d9ba68';
  ctx.beginPath(); ctx.ellipse(-26, 12, 17, 13, 0.3, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(160,125,55,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-26, 12, 11, 8, 0.3, 0, TAU); ctx.stroke();
  for (const [px, py, s] of [[-34, -16, 20], [-8, -18, 16]]) {
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(px, py, s, s * 0.8);
    ctx.strokeStyle = '#8c6f2e';
    ctx.strokeRect(px, py, s, s * 0.8);
  }
  // Driver bench at the front.
  ctx.fillStyle = '#a03d4e';
  ctx.beginPath(); ctx.roundRect(20, -24, 20, 48, 6); ctx.fill();
  ctx.fillStyle = '#7d2f3d';
  ctx.fillRect(20, -24, 7, 48);
  // Lanterns on corner posts.
  for (const [lx, ly] of [[44, -34], [44, 34], [-44, -34], [-44, 34]]) {
    if (g.darkness > 0.1) drawLanternGlow(ctx, lx, ly, 58, g.darkness);
    ctx.fillStyle = g.darkness > 0.1 ? '#ffd97a' : '#e8d3ac';
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(lx - 6, ly - 7, 12, 14, 5); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (occupied) {
    drawPerson(ctx, v.x + Math.cos(v.heading) * 30, v.y + Math.sin(v.heading) * 30 + 16,
      v.heading, 0, 0, {
        coat: '#2e7f86', legs: '#54432e', skin: '#f2c49b', hair: '#5a3a22',
        hat: '#e8a33c', scarf: '#e8643c',
      });
  }
}

export function drawBoat(ctx, v, g, occupied) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.heading);
  ctx.fillStyle = 'rgba(25,65,85,0.35)';
  ctx.beginPath(); ctx.ellipse(2, 12, 56, 20, 0, 0, TAU); ctx.fill();
  // Hull, pointed at the bow.
  ctx.fillStyle = '#38618c';
  ctx.beginPath();
  ctx.moveTo(-48, -17); ctx.lineTo(28, -19); ctx.lineTo(58, 0);
  ctx.lineTo(28, 19); ctx.lineTo(-48, 17); ctx.lineTo(-56, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.moveTo(-42, -12); ctx.lineTo(26, -13); ctx.lineTo(48, 0);
  ctx.lineTo(26, 13); ctx.lineTo(-42, 12); ctx.lineTo(-48, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,110,70,0.7)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 14, -12); ctx.lineTo(i * 14, 12); ctx.stroke();
  }
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(-40, -9, 17, 14);
  ctx.strokeStyle = '#8c6f2e';
  ctx.strokeRect(-40, -9, 17, 14);
  // Mast and a sail that bellies with speed.
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, -72); ctx.stroke();
  const belly = 12 + clamp(Math.abs(v.speed) / 22, 0, 20);
  ctx.fillStyle = 'rgba(250, 243, 226, 0.97)';
  ctx.beginPath();
  ctx.moveTo(11, -70);
  ctx.quadraticCurveTo(11 - belly, -38, -34, -8);
  ctx.lineTo(11, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(170,140,95,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8643c';
  ctx.beginPath();
  ctx.moveTo(8, -72); ctx.lineTo(30, -66); ctx.lineTo(8, -60);
  ctx.closePath(); ctx.fill();
  if (g.darkness > 0.1) drawLanternGlow(ctx, 52, 0, 62, g.darkness);
  ctx.fillStyle = g.darkness > 0.1 ? '#ffd97a' : '#e8d3ac';
  ctx.strokeStyle = '#7a4a21';
  ctx.beginPath(); ctx.roundRect(46, -7, 12, 14, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (occupied) {
    drawPerson(ctx, v.x - Math.cos(v.heading) * 26, v.y - Math.sin(v.heading) * 26 + 14,
      v.heading, 0, 0, {
        coat: '#2e7f86', legs: '#54432e', skin: '#f2c49b', hair: '#5a3a22',
        hat: '#e8a33c', scarf: '#e8643c',
      });
  }
}

export function drawVehicle(ctx, v, g) {
  if (v.kind === 'cart') drawCart(ctx, v, g, g.riding === v);
  else drawBoat(ctx, v, g, g.riding === v);
}

export function drawAnimal(ctx, a, g) {
  const flip = Math.cos(a.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(a.x, a.y);
  if (a.kind === 'gull') {
    const flap = Math.sin(g.time * 9 + a.phase * 7) * 9;
    ctx.rotate(a.facing);
    shadow(ctx, 0, 46, 14);
    ctx.strokeStyle = '#f4f7f7';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -14 - flap, -22, -8 - flap);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, 14 + flap, -22, 8 + flap);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(2, 0, 13, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.moveTo(14, -2); ctx.lineTo(22, 0); ctx.lineTo(14, 2);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  shadow(ctx, 0, 3, a.kind === 'rabbit' ? 11 : 20);
  ctx.scale(flip, 1);
  const hop = a.kind === 'rabbit' && a.moving ? Math.abs(Math.sin(a.phase * 2)) * 7 : 0;
  ctx.translate(0, -hop);
  const legSwing = Math.sin(a.phase * 1.6) * 6 * a.moving;
  ctx.lineCap = 'round';
  if (a.kind === 'sheep') {
    ctx.strokeStyle = '#6b5a48'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -12); ctx.lineTo(-10 + legSwing, 0);
    ctx.moveTo(11, -12); ctx.lineTo(11 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#f6f1e4';
    for (const [px, py, r] of [[-13, -24, 14], [0, -30, 16], [13, -24, 14], [0, -18, 15]]) {
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath(); ctx.ellipse(24, -26, 9, 7.5, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(27, -28, 2, 0, TAU); ctx.fill();
  } else if (a.kind === 'deer') {
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-13, -20); ctx.lineTo(-13 + legSwing, 0);
    ctx.moveTo(13, -20); ctx.lineTo(13 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#b08348';
    ctx.beginPath(); ctx.ellipse(0, -28, 24, 14, -0.05, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2e3c6';
    for (const [px, py] of [[-10, -32], [2, -26], [10, -34]]) {
      ctx.beginPath(); ctx.arc(px, py, 3, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#b08348'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(18, -34); ctx.lineTo(28, -52); ctx.stroke();
    ctx.fillStyle = '#c09458';
    ctx.beginPath(); ctx.ellipse(32, -56, 10, 7, 0.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a5638'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(28, -62); ctx.lineTo(22, -78); ctx.moveTo(25, -70); ctx.lineTo(16, -74);
    ctx.moveTo(34, -62); ctx.lineTo(34, -80); ctx.moveTo(34, -72); ctx.lineTo(42, -78);
    ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(36, -57, 1.8, 0, TAU); ctx.fill();
  } else if (a.kind === 'goat') {
    ctx.strokeStyle = '#8d8578'; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-10, -16); ctx.lineTo(-10 + legSwing, 0);
    ctx.moveTo(11, -16); ctx.lineTo(11 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#ddd6c8';
    ctx.beginPath(); ctx.ellipse(0, -24, 20, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c9c0ac';
    ctx.beginPath(); ctx.ellipse(22, -34, 9, 7, 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7d7869'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -40); ctx.quadraticCurveTo(10, -52, 16, -56);
    ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(25, -35, 1.7, 0, TAU); ctx.fill();
  } else { // rabbit
    ctx.fillStyle = '#cbb9a4';
    ctx.beginPath(); ctx.ellipse(0, -10, 14, 9.5, -0.15, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -16, 7.5, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(11, -22);
    ctx.rotate(-0.25 + Math.sin(a.phase) * 0.08);
    ctx.fillStyle = '#cbb9a4';
    ctx.beginPath(); ctx.ellipse(0, -11, 3.6, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2bfd2';
    ctx.beginPath(); ctx.ellipse(0, -11, 1.8, 8.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-14, -13, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(15, -17, 1.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, g) {
  ctx.save();
  for (const p of g.particles) {
    const t = p.life / p.maxLife;
    if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(220, 196, 147, ${0.4 * t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - t), 0, TAU); ctx.fill();
    } else if (p.kind === 'wake') {
      ctx.strokeStyle = `rgba(235, 250, 252, ${0.55 * t})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (1.8 - t), p.size * 0.5 * (1.8 - t), 0, 0, TAU); ctx.stroke();
    } else if (p.kind === 'sparkle') {
      ctx.fillStyle = `rgba(255, 217, 122, ${t})`;
      const s = p.size * t;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.35, p.y);
      ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.35, p.y);
      ctx.closePath(); ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'firefly') {
      drawLanternGlow(ctx, p.x, p.y, 22, t * g.darkness);
      ctx.fillStyle = `rgba(255, 240, 170, ${t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}
