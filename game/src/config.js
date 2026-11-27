// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Turkey Run: a side-scrolling escape runner. The turkey auto-runs to the right; the world
// scrolls left. Jump the ovens and fences, duck the flying carving knives, grab the corn,
// and keep ahead of the farmer until the farm gate at the end of the field.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey runs at this fixed screen x; the world moves past it. */
export const PLAYER_X = 250;

export const PLAYER = {
  width: 64,
  height: 78,
  duckHeight: 44,
  jumpVelocity: 1080,
  gravity: 2900,
  invulnerable: 1.6,
};

/** The farmer starts this far behind the turkey (px). He closes in on every stumble. */
export const FARMER = {
  startGap: 170,
  catchGap: 26,
  stumbleClose: 95,
  width: 74,
  height: 108,
};

/** Distance, in metres, the turkey must cover to escape through the farm gate. */
export const ESCAPE_DISTANCE = 1500;

export const LIVES = 3;

export const OBSTACLE = {
  /** px per second at the start; grows with distance. */
  speedStart: 400,
  speedPerMetre: 0.22,
  speedMax: 760,
  interval: 1.05,
  intervalMin: 0.5,
  /** Kinds: 'oven' (tall, jump it), 'fence' (low, jump it), 'knife' (flies at head height, duck it). */
  kinds: ['oven', 'fence', 'knife'],
};

export const CORN = {
  size: 30,
  points: 10,
  interval: 1.15,
  intervalJitter: 0.9,
  /** Every Nth corn is golden and worth more. */
  goldenEvery: 5,
  goldenPoints: 25,
};

/** Points per metre run. */
export const DISTANCE_POINTS = 1;

/** How many obstacles can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#2b1d12',
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyBottom: '#e56b6f',
  sun: '#ffd97d',
  cloud: '#ffe8c9',
  hillFar: '#c97b3d',
  hillNear: '#a85f2c',
  barn: '#8e2f23',
  barnRoof: '#5e1f16',
  barnTrim: '#f6ead2',
  ground: '#7a4a21',
  groundTop: '#9c6b32',
  grass: '#5c7a2e',
  fence: '#6b4423',
  hay: '#e0a83c',
  leaf: ['#d94f30', '#e8a33c', '#c96a2e', '#e8c33c'],
  player: '#8a5230',
  playerDark: '#6b3d22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3a1e', '#c96a2e'],
  head: '#f2e6d0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b4a6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c27a',
  oven: '#3d3d46',
  ovenDoor: '#24242c',
  ovenFire: '#ff7b24',
  knife: '#dfe3ea',
  knifeEdge: '#f4f6fa',
  handle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#5c7a2e',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff3e0',
  muted: '#e8c9a0',
  heart: '#e5534b',
  heartEmpty: '#5a4030',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
