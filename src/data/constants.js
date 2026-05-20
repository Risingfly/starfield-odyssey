export const GAME_WIDTH = 1080;
export const GAME_HEIGHT = 1920;

export const SHIPS = {
  starflare: {
    name: '星芒 Starflare',
    type: 'balance',
    speed: 400,
    fireRate: 200,
    firepower: 3,
    shield: 3,
    description: '扇形扩散弹',
    color: 0x4488ff,
    bulletPattern: 'spread',
    skill: {
      name: '能量脉冲',
      description: '360° 冲击波，清除周围子弹',
      cooldown: 8000,
      duration: 300,
    },
  },
  rednova: {
    name: '赤焰 · 破坏神',
    type: 'power',
    speed: 600,
    fireRate: 180,
    firepower: 6,
    shield: 5,
    bonusWeapon: 2,
    description: '全属性拉满的终极战机',
    color: 0xff4422,
    bulletPattern: 'laser',
    // God-mode passives
    auraRadius: 220,
    auraSlow: 0.45,
    autoHealInterval: 25000,
    piercingShots: 3,
    bulletSpeed: 1200,
    reflectChance: 0.25,
    shieldRegen: 18000,
    deathSave: true,
    invulnDuration: 1500,
    skill: {
      name: '超载激光',
      description: '持续粗激光，穿透一切',
      cooldown: 6000,
      duration: 2000,
    },
  },
  voidphantom: {
    name: '幻影 Void Phantom',
    type: 'speed',
    speed: 520,
    fireRate: 150,
    firepower: 2,
    shield: 4,
    description: '追踪导弹',
    color: 0x44ff66,
    bulletPattern: 'homing',
    skill: {
      name: '相位闪现',
      description: '瞬间前移，路径上无敌',
      cooldown: 5000,
      duration: 200,
    },
  },
};

export const POWERUP_TYPES = {
  WEAPON: 'weapon',
  SHIELD: 'shield',
  BOMB: 'bomb',
  SPEED: 'speed',
  SCORE: 'score',
};

// New enemy types beyond basic/fast/tank
export const ENEMY_TYPES = {
  BASIC: 'basic',
  FAST: 'fast',
  TANK: 'tank',
  SNIPER: 'sniper',
  ORBITER: 'orbiter',
  RUSHER: 'rusher',
};

export const ENEMY_CONFIGS = {
  basic: { texture: 'enemy-basic', scale: 1.2, health: 1, points: 100, bodyW: 28, bodyH: 28 },
  fast: { texture: 'enemy-fast', scale: 1.3, health: 1, points: 150, bodyW: 22, bodyH: 22 },
  tank: { texture: 'enemy-tank', scale: 1.4, health: 3, points: 300, bodyW: 36, bodyH: 36 },
  sniper: { texture: 'enemy-sniper', scale: 1.3, health: 1, points: 200, bodyW: 24, bodyH: 32 },
  orbiter: { texture: 'enemy-orbiter', scale: 1.2, health: 2, points: 250, bodyW: 24, bodyH: 24 },
  rusher: { texture: 'enemy-rusher', scale: 1.1, health: 1, points: 120, bodyW: 20, bodyH: 28 },
};

// Wave-based level configs
export const LEVEL_WAVES = {
  1: {
    bgColor: [5, 3, 20],
    waves: [
      { enemies: [{ type: 'basic', count: 6, spawnInterval: 800 }], rest: 2.5 },
      { enemies: [{ type: 'basic', count: 4 }, { type: 'fast', count: 3, spawnInterval: 600 }], rest: 2.5 },
      { enemies: [{ type: 'basic', count: 8 }, { type: 'tank', count: 1, spawnInterval: 1500 }], rest: 3 },
    ],
  },
  2: {
    bgColor: [8, 2, 18],
    waves: [
      { enemies: [{ type: 'basic', count: 5 }, { type: 'fast', count: 4, spawnInterval: 550 }], rest: 2.5 },
      { enemies: [{ type: 'tank', count: 2, spawnInterval: 1200 }, { type: 'sniper', count: 2, spawnInterval: 1800 }], rest: 2.5 },
      { enemies: [{ type: 'fast', count: 6, spawnInterval: 400 }, { type: 'basic', count: 4 }], rest: 2 },
      { enemies: [{ type: 'tank', count: 3, spawnInterval: 1000 }, { type: 'sniper', count: 3, spawnInterval: 1500 }, { type: 'rusher', count: 2, spawnInterval: 2000 }], rest: 3 },
    ],
  },
  3: {
    bgColor: [12, 2, 22],
    waves: [
      { enemies: [{ type: 'fast', count: 6, spawnInterval: 400 }, { type: 'sniper', count: 3, spawnInterval: 1500 }], rest: 2 },
      { enemies: [{ type: 'orbiter', count: 3, spawnInterval: 2000 }, { type: 'tank', count: 3, spawnInterval: 1000 }], rest: 2.5 },
      { enemies: [{ type: 'rusher', count: 5, spawnInterval: 800 }, { type: 'basic', count: 5 }], rest: 2 },
      { enemies: [{ type: 'sniper', count: 4, spawnInterval: 1200 }, { type: 'orbiter', count: 3, spawnInterval: 1800 }, { type: 'tank', count: 2, spawnInterval: 1000 }], rest: 3 },
    ],
  },
  4: {
    bgColor: [15, 3, 25],
    waves: [
      { enemies: [{ type: 'orbiter', count: 4, spawnInterval: 1500 }, { type: 'sniper', count: 4, spawnInterval: 1200 }], rest: 2 },
      { enemies: [{ type: 'rusher', count: 6, spawnInterval: 600 }, { type: 'fast', count: 5, spawnInterval: 400 }], rest: 2 },
      { enemies: [{ type: 'tank', count: 4, spawnInterval: 800 }, { type: 'orbiter', count: 4, spawnInterval: 1500 }, { type: 'sniper', count: 4, spawnInterval: 1000 }], rest: 2.5 },
      { enemies: [{ type: 'rusher', count: 4, spawnInterval: 500 }, { type: 'tank', count: 4, spawnInterval: 800 }, { type: 'orbiter', count: 3, spawnInterval: 1200 }], rest: 3 },
      { enemies: [{ type: 'sniper', count: 5, spawnInterval: 900 }, { type: 'rusher', count: 4, spawnInterval: 500 }, { type: 'fast', count: 6, spawnInterval: 350 }], rest: 3 },
    ],
  },
  5: {
    bgColor: [18, 3, 28],
    waves: [
      { enemies: [{ type: 'orbiter', count: 5, spawnInterval: 1200 }, { type: 'sniper', count: 5, spawnInterval: 900 }], rest: 2 },
      { enemies: [{ type: 'rusher', count: 8, spawnInterval: 400 }, { type: 'tank', count: 4, spawnInterval: 700 }], rest: 2 },
      { enemies: [{ type: 'sniper', count: 5, spawnInterval: 800 }, { type: 'orbiter', count: 5, spawnInterval: 1000 }, { type: 'rusher', count: 5, spawnInterval: 400 }], rest: 2 },
      { enemies: [{ type: 'tank', count: 6, spawnInterval: 600 }, { type: 'orbiter', count: 4, spawnInterval: 1000 }, { type: 'sniper', count: 4, spawnInterval: 800 }], rest: 2.5 },
      { enemies: [{ type: 'rusher', count: 6, spawnInterval: 350 }, { type: 'orbiter', count: 5, spawnInterval: 900 }, { type: 'sniper', count: 5, spawnInterval: 700 }, { type: 'tank', count: 4, spawnInterval: 600 }], rest: 3 },
    ],
  },
};

// Combo thresholds
export const COMBO_LEVELS = [
  { min: 0, color: '#ffffff', scale: 1.0, label: '' },
  { min: 5, color: '#ffff44', scale: 1.3, label: 'HOT' },
  { min: 10, color: '#ffaa00', scale: 1.6, label: 'ON FIRE' },
  { min: 20, color: '#ff4444', scale: 2.0, label: 'GODLIKE' },
  { min: 35, color: '#ff00ff', scale: 2.5, label: 'ANNIHILATION' },
];

export const COMBO_TIMEOUT = 1500;
export const GRAZE_DISTANCE = 30;

// Boss variants
export const BOSS_VARIANTS = [
  { key: 'boss-red', color: 0xff3344, accent: 0xff5566, style: 'spiral' },
  { key: 'boss-purple', color: 0xcc33ff, accent: 0xdd55ff, style: 'tracking' },
  { key: 'boss-blue', color: 0x3366ff, accent: 0x5588ff, style: 'spread' },
  { key: 'boss-gold', color: 0xffcc00, accent: 0xffdd44, style: 'mixed' },
];

// Formation patterns
export const FORMATIONS = [
  { name: 'vshape', count: 5, type: 'basic', offset: 70 },
  { name: 'line', count: 6, type: 'fast', offset: 80 },
  { name: 'circle', count: 8, type: 'orbiter', offset: 90 },
  { name: 'columns', count: 8, type: 'sniper', offset: 60 },
];

// Elite enemy params
export const ELITE_CHANCE = 0.08; // per wave
export const ELITE_SCALE = 2.0;
export const ELITE_HP_MULT = 3;
export const ELITE_POINTS_MULT = 5;

