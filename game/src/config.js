// Central game configuration, stage definitions, tuning constants, and Thanksgiving autumn palette.
// Logical viewport is 1280x720; renderer scales cleanly to any desktop browser window.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 604,
};

export const STEP = 1 / 60;
export const MAX_FRAME_DELTA = 0.25;
export const STORAGE_KEY = 'gobble-dash.best.v1';

export const GOAL_DISTANCE = 1200; // meters from Farmyard Coop to Autumn Woods Sanctuary

export const STAGES = [
  {
    id: 0,
    name: 'Golden Farmyard',
    subtitle: 'Dodge pitchforks & knives — duck behind hay bales!',
    startDist: 0,
    endDist: 400,
    scrollSpeed: 235,
    knifeInterval: 1.75,
    ovenInterval: 99,
    rollerInterval: 3.1,
    coverInterval: 4.2,
    pickupInterval: 1.35,
    farmerAggro: 1.0,
  },
  {
    id: 1,
    name: 'Twilight Pantry',
    subtitle: 'Watch the lantern beam — spring off roasting pans!',
    startDist: 400,
    endDist: 800,
    scrollSpeed: 285,
    knifeInterval: 1.25,
    ovenInterval: 4.5,
    rollerInterval: 2.5,
    coverInterval: 4.6,
    pickupInterval: 1.2,
    farmerAggro: 1.22,
  },
  {
    id: 2,
    name: 'Midnight Kitchen',
    subtitle: 'Final dash! Evade blazing ovens & carving knives!',
    startDist: 800,
    endDist: 1200,
    scrollSpeed: 335,
    knifeInterval: 0.92,
    ovenInterval: 2.75,
    rollerInterval: 2.1,
    coverInterval: 5.2,
    pickupInterval: 1.05,
    farmerAggro: 1.44,
  },
];

export const TURKEY = {
  width: 68,
  height: 62,
  hitboxInsetX: 14,
  hitboxInsetY: 10,
  minX: 250,
  maxX: 1120,
  startX: 520,
  moveSpeed: 420,
  jumpVelocity: -760,
  gravity: 2150,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  dashSpeed: 840,
  dashDuration: 0.22,
  dashCost: 42,
  dashRegen: 22,
  maxStamina: 100,
  invulnSeconds: 1.45,
  maxLives: 3,
};

export const FARMER = {
  width: 84,
  height: 124,
  baseX: 112,
  minX: 60,
  maxCatchX: 980,
  chaseRate: 28,
  hiddenDecayRate: 52,
  lungeCooldown: 4.2,
  lungeSpeed: 210,
  lungeDuration: 0.65,
  knifeThrowInterval: 2.8,
  searchDuration: 1.6,
};

export const SCORING = {
  meterPoints: 1,
  cornPoints: 35,
  cranberryPoints: 60,
  closeCallPoints: 25,
  hideEscapePoints: 40,
  escapeBonus: 350,
  lifeBonus: 120,
  maxCombo: 5,
  comboTimeout: 4.5,
};

export const PALETTE = {
  letterbox: '#160c07',
  cream: '#fff5e1',
  gold: '#f5b83d',
  amber: '#e07a24',
  crimson: '#c9382a',
  plum: '#421d2d',
  ink: '#24130d',
  mutedText: '#f0cfa6',
  hudBg: 'rgba(26, 13, 8, 0.78)',
  hudBorder: 'rgba(245, 184, 61, 0.45)',
  turkeyBody: '#7a4424',
  turkeyBelly: '#9c5a32',
  turkeyWing: '#5c3118',
  turkeyTail: ['#b8332a', '#de6e24', '#f2b83a', '#6b271e'],
  wattle: '#df3b32',
  beak: '#f5a623',
  farmerSkin: '#f2c19c',
  farmerOveralls: '#2e4e73',
  farmerShirt: '#b83c2b',
  farmerHat: '#d8a648',
  farmerApron: '#f4eee4',
  steelLight: '#eef3f8',
  steelEdge: '#9ba8b8',
  woodHandle: '#6d3b1e',
  ovenIron: '#2c272b',
  ovenTrim: '#635962',
  ovenGlow: '#ff6e1a',
  ovenCore: '#ffe066',
  hayGold: '#ddb049',
  hayShade: '#ab7e27',
  pumpkin: '#e86a1f',
  cornGold: '#f7cc46',
  cornHusk: '#6a994e',
  cranberry: '#b51d3a',
  featherCyan: '#ffcf5c',
  forestSkyTop: '#161b33',
  forestSkyBot: '#4e2e3d',
  pineDark: '#1b3528',
  pineMid: '#284d38',
};

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
