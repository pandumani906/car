/**
 * EXTREME RACING 3D - Game Configuration & Car Catalog
 */

export const ROAD_CONFIG = {
  laneCount: 4,
  laneWidth: 3.8,
  laneCenters: [-5.7, -1.9, 1.9, 5.7],
  roadWidth: 18.8, // 4 * 3.8 + 1.8m shoulders on each side
  halfRoadLimit: 7.35, // Max car center X before guardrail contact
  segmentLength: 80,
  segmentCount: 8, // 640m visible ahead/behind pool
};

export const PAINT_PALETTE = [
  { id: 'crimson', name: 'Crimson Velocity', hex: 0xd91438, css: '#d91438' },
  { id: 'cyan', name: 'Electric Cyan', hex: 0x00b8ff, css: '#00b8ff' },
  { id: 'obsidian', name: 'Midnight Carbon', hex: 0x1e2430, css: '#1e2430' },
  { id: 'solar', name: 'Solar Gold', hex: 0xffa600, css: '#ffa600' },
  { id: 'emerald', name: 'Viper Emerald', hex: 0x00c86b, css: '#00c86b' },
  { id: 'pearl', name: 'Glacier Pearl', hex: 0xeaf2ff, css: '#eaf2ff' },
  { id: 'plasma', name: 'Violet Plasma', hex: 0x7a2cff, css: '#7a2cff' },
];

export const CARS = [
  {
    id: 'apex',
    name: 'APEX V8 GT',
    carClass: 'SUPER SPORT',
    description: 'Balanced twin-turbo V8 coupe with crisp cornering and stable high-speed aero.',
    defaultPaint: 0xd91438,
    accentColor: 0x00e5ff,
    stats: {
      topSpeed: 320,     // KM/H (without nitro)
      accel: 85,         // 0-100 UI rating
      handling: 88,      // 0-100 UI rating
      nitro: 82,         // 0-100 UI rating
    },
    physics: {
      maxSpeedKmh: 320,
      nitroMaxSpeedKmh: 395,
      accelRate: 30,       // m/s^2 base forward accel
      brakeRate: 52,
      steerSpeed: 12.2,
      nitroDrain: 24,      // % per second
      nitroRegen: 4.5,     // % per second passive
      durability: 100,
    },
    geometryStyle: 'coupe',
  },
  {
    id: 'valkyrie',
    name: 'VALKYRIE RS',
    carClass: 'TRACK WEAPON',
    description: 'Featherweight carbon chassis built for aggressive lane weaving and rapid nitro recovery.',
    defaultPaint: 0x00b8ff,
    accentColor: 0xff8800,
    stats: {
      topSpeed: 340,
      accel: 92,
      handling: 95,
      nitro: 88,
    },
    physics: {
      maxSpeedKmh: 340,
      nitroMaxSpeedKmh: 420,
      accelRate: 34,
      brakeRate: 56,
      steerSpeed: 14.2,
      nitroDrain: 22,
      nitroRegen: 5.5,
      durability: 95,
    },
    geometryStyle: 'track',
  },
  {
    id: 'phantom',
    name: 'CYBER PHANTOM',
    carClass: 'HYPER WEDGE',
    description: 'Low-drag wedge hypercar engineered for brutal straight-line velocity and extended boost.',
    defaultPaint: 0x7a2cff,
    accentColor: 0x00ffcc,
    stats: {
      topSpeed: 360,
      accel: 90,
      handling: 84,
      nitro: 96,
    },
    physics: {
      maxSpeedKmh: 360,
      nitroMaxSpeedKmh: 450,
      accelRate: 33,
      brakeRate: 54,
      steerSpeed: 11.8,
      nitroDrain: 18,
      nitroRegen: 5.0,
      durability: 105,
    },
    geometryStyle: 'wedge',
  },
  {
    id: 'solaris',
    name: 'SOLARIS HYPER',
    carClass: 'PROTOTYPE X',
    description: 'Endurance-spec V12 prototype with unmatched terminal velocity and reinforced armor.',
    defaultPaint: 0xffa600,
    accentColor: 0xff2255,
    stats: {
      topSpeed: 385,
      accel: 96,
      handling: 90,
      nitro: 92,
    },
    physics: {
      maxSpeedKmh: 385,
      nitroMaxSpeedKmh: 475,
      accelRate: 37,
      brakeRate: 60,
      steerSpeed: 13.0,
      nitroDrain: 20,
      nitroRegen: 5.2,
      durability: 120,
    },
    geometryStyle: 'prototype',
  },
];

export const DIFFICULTY_TIERS = [
  { minDistM: 0,    label: 'TIER 1 · HIGHWAY',       trafficDensity: 0.72, aiSpeedMult: 1.0,  scoreMult: 1.0 },
  { minDistM: 800,  label: 'TIER 2 · RUSH HOUR',     trafficDensity: 0.90, aiSpeedMult: 1.12, scoreMult: 1.3 },
  { minDistM: 2000, label: 'TIER 3 · TURBO CORRIDOR',trafficDensity: 1.08, aiSpeedMult: 1.24, scoreMult: 1.6 },
  { minDistM: 3800, label: 'TIER 4 · APEX VELOCITY', trafficDensity: 1.25, aiSpeedMult: 1.36, scoreMult: 2.0 },
  { minDistM: 6000, label: 'TIER 5 · EXTREME OVERDRIVE', trafficDensity: 1.42, aiSpeedMult: 1.50, scoreMult: 2.5 },
];

export const STORAGE_KEYS = {
  bestScore: 'extreme_racing_3d_best_score',
  coins: 'extreme_racing_3d_coins',
  selectedCar: 'extreme_racing_3d_selected_car',
  selectedPaint: 'extreme_racing_3d_selected_paint',
  muted: 'extreme_racing_3d_muted',
};
