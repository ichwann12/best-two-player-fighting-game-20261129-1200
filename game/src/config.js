// Ember Clash: shared constants for the arena, the fighters and the round rules.
// One place for every number the combat, the AI and the renderer agree on.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 596;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = 1220;
export const STEP = 1 / 60;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

export const WALK_SPEED = 260;
export const DASH_SPEED = 620;
export const DASH_FRAMES = 10;
export const JUMP_SPEED = 820;
export const GRAVITY = 2400;
export const PUSHBACK = 90;

export const FIGHTER_WIDTH = 64;
export const FIGHTER_HEIGHT = 150;
export const CROUCH_HEIGHT = 104;

export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const METER_ON_HIT = 12;
export const METER_ON_BLOCK = 5;
export const METER_ON_TAKE_HIT = 7;

export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_KO = 26;
export const BLOCKSTUN = 10;
export const HITSTUN_LIGHT = 12;
export const HITSTUN_HEAVY = 20;
export const LAUNCH_STUN = 42;

export const PROJECTILE_SPEED = 520;
export const PROJECTILE_DAMAGE = 9;
export const PROJECTILE_RANGE = 900;

export const COLORS = {
  skyTop: '#2b1a4e',
  skyMid: '#7a2d5e',
  skyLow: '#e2603f',
  sun: '#ffb347',
  mountainFar: '#4a2b5e',
  mountainNear: '#33204a',
  water: '#1d3a5e',
  waterLight: '#2e5d8a',
  bridge: '#5a3a28',
  bridgeDark: '#3e2718',
  bridgeEdge: '#8a5a34',
  ember: '#ff5a2a',
  emberLight: '#ffb347',
  tide: '#19c2d8',
  tideLight: '#7df0ff',
  hudBack: 'rgba(8, 6, 18, 0.72)',
  hudFrame: '#f5e6c8',
  barBack: '#241428',
  barP1: '#ff7a2a',
  barP2: '#19c2d8',
  meterP1: '#ffc23d',
  meterP2: '#4de3ff',
  ko: '#ff3b30',
  spark: '#ffe066',
};
