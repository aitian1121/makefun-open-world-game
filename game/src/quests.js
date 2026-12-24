// The Lantern Festival quest chain: seven errands that walk you
// across the whole vale — village, windmill, meadows, harbor, the
// three shore beacons, the lighthouse, and home to the great tree.
// Each stage names its target so the route, tracker and map agree.

import { HERBS_NEEDED, BEACONS_NEEDED } from './config.js';

export const QUESTS = [
  {
    id: 'elder', title: 'The Festival Parcel', reward: 5,
    objective: 'Talk to Elder Mara in Emberwick plaza',
    target: { x: 985, y: 1470, label: 'Elder Mara' },
    dialogue: ['Elder Mara', 'Ah, courier! The festival parcel must reach Tomas at the windmill before dusk. Take it — and mind the deer on the meadow road.'],
  },
  {
    id: 'parcel', title: 'A Parcel for the Windmill', reward: 20,
    objective: 'Deliver the parcel to Tomas at Windmill Hill',
    target: { x: 1505, y: 1115, label: 'Tomas the miller' },
    dialogue: ['Tomas the miller', 'The festival ribbons! Perfect timing. But the harbor healer needs sun-herbs for the lantern oil — five sprigs, they glow gold in the clearings.'],
  },
  {
    id: 'herbs', title: 'Five Sun-Herbs', reward: 15,
    objective: 'Gather glowing sun-herbs in the clearings',
    target: null, // nearest remaining herb, resolved live
    dialogue: null,
  },
  {
    id: 'healer', title: 'Herbs for Gullharbor', reward: 25,
    objective: 'Bring the sun-herbs to Healer June at Gullharbor',
    target: { x: 2425, y: 1835, label: 'Healer June' },
    dialogue: ['Healer June', 'Golden and fresh — the oil will burn bright tonight. Now light the three shore beacons so the boats find their way to the festival.'],
  },
  {
    id: 'beacons', title: 'Light the Shore Beacons', reward: 30,
    objective: 'Light the three beacons around the lake',
    target: null, // nearest unlit beacon, resolved live
    dialogue: null,
  },
  {
    id: 'lighthouse', title: 'The Lamp of the Vale', reward: 40,
    objective: 'Climb the lighthouse and light the great lamp',
    target: { x: 3330, y: 1645, label: 'Lighthouse door' },
    dialogue: ['The Lamp of the Vale', 'The great lamp catches with a soft whoomph. Its beam sweeps the lake — every boat in the vale turns toward home.'],
  },
  {
    id: 'festival', title: 'The Grand Lantern Tree', reward: 60,
    objective: 'Return to Emberwick and light the Grand Lantern Tree',
    target: { x: 1045, y: 1445, label: 'Grand Lantern Tree' },
    dialogue: ['The Grand Lantern Tree', 'One touch, and a thousand lanterns bloom at once. The whole vale glows. The festival can begin!'],
  },
];

// Where the golden route should point right now.
export function questTarget(g) {
  const q = QUESTS[g.questIndex];
  if (!q) return null;
  if (q.id === 'herbs') {
    let best = null, bd = Infinity;
    for (const h of g.world.herbs) {
      if (h.taken) continue;
      const d = Math.hypot(h.x - g.player.x, h.y - g.player.y);
      if (d < bd) { bd = d; best = h; }
    }
    return best ? { x: best.x, y: best.y, label: 'Sun-herb' } : q.target;
  }
  if (q.id === 'beacons') {
    let best = null, bd = Infinity;
    for (const b of g.world.beacons) {
      if (b.lit) continue;
      const d = Math.hypot(b.x - g.player.x, b.y - g.player.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best ? { x: best.x, y: best.y, label: best.name } : q.target;
  }
  return q.target;
}

export function questProgressText(g) {
  const q = QUESTS[g.questIndex];
  if (!q) return 'The festival is lit — roam free, courier.';
  if (q.id === 'herbs') return `${q.objective}  (${g.herbsHeld}/${HERBS_NEEDED})`;
  if (q.id === 'beacons') {
    const lit = g.world.beacons.filter((b) => b.lit).length;
    return `${q.objective}  (${lit}/${BEACONS_NEEDED})`;
  }
  return q.objective;
}
