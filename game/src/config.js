// Lantern Vale Courier — shared constants: world size, palette, pacing.
// The whole vale is one continuous 4000x3000 world you cross on foot,
// by lantern cart on the roads, or by sail skiff on the lake.

export const WORLD_W = 4000;
export const WORLD_H = 3000;
export const DEFAULT_SEED = 20261224;

// One full day-night cycle, in seconds of play.
export const DAY_LENGTH = 360;
// timeOfDay runs 0..1; these are the moments the light is named for.
export const TIME_NAMES = [
  [0.0, 'deep night'], [0.22, 'first light'], [0.34, 'morning'],
  [0.5, 'midday'], [0.66, 'golden afternoon'], [0.76, 'dusk'],
  [0.86, 'lantern hour'], [1.0, 'deep night'],
];

export const PALETTE = {
  ink: '#22301f',
  parchment: '#f7ead2',
  parchmentDark: '#e8d3ac',
  gold: '#ffb347',
  goldBright: '#ffd97a',
  ember: '#e8643c',
  teal: '#2e7f86',
  deepTeal: '#1d4e57',
  leaf: '#4d8f4a',
  pine: '#2c5f46',
  route: '#ffcf4d',
  waypoint: '#6fe3e0',
  panel: 'rgba(24, 34, 26, 0.86)',
  panelEdge: 'rgba(255, 201, 120, 0.75)',
  text: '#fdf6e3',
  textDim: '#d8c9a3',
};

export const FONT = {
  title: 'Georgia, "Times New Roman", serif',
  body: '"Segoe UI", system-ui, -apple-system, sans-serif',
};

// Movement tuning, in world units per second.
export const SPEED = {
  walk: 215,
  sprint: 335,
  swim: 105,
  cartMax: 560,
  cartReverse: 170,
  boatMax: 470,
};

export const INTERACT_RADIUS = 105;
export const HERBS_NEEDED = 5;
export const BEACONS_NEEDED = 3;

export function timeName(t) {
  let name = TIME_NAMES[0][1];
  for (const [at, label] of TIME_NAMES) if (t >= at) name = label;
  return name;
}
