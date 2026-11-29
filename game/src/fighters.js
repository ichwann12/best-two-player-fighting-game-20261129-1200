// The two fighters and their move tables. Ember is the flame brawler: slower, heavier
// hits, a long-reaching kick. Tide is the wave duelist: quicker jabs, a fast wave
// projectile, a shorter sweep. Every move states its reach and its recovery so a round
// rewards reading the opponent instead of mashing one button.

export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Flame of the Old Forge',
    color: '#ff5a2a',
    light: '#ffb347',
    dark: '#8a1f0e',
    skin: '#f2a56b',
    walkSpeed: 250,
    jumpSpeed: 800,
    // Moves: startup / active / recovery in frames, range in pixels from the fighter's
    // front edge, damage, hitstun, knockback and whether it launches the victim up.
    moves: {
      jab: { startup: 5, active: 3, recovery: 8, range: 78, damage: 5, hitstun: 13, blockstun: 8, knockback: 60, launch: 0, meter: 10, hitstop: 4, height: 'mid' },
      kick: { startup: 9, active: 4, recovery: 14, range: 118, damage: 9, hitstun: 18, blockstun: 11, knockback: 150, launch: 0, meter: 14, hitstop: 6, height: 'mid' },
      sweep: { startup: 11, active: 4, recovery: 20, range: 108, damage: 8, hitstun: 26, blockstun: 9, knockback: 110, launch: 0, meter: 12, hitstop: 6, height: 'low', knockdown: true },
      uppercut: { startup: 8, active: 5, recovery: 22, range: 82, damage: 12, hitstun: 30, blockstun: 12, knockback: 90, launch: 620, meter: 18, hitstop: 8, height: 'mid', antiAir: true },
      wave: { startup: 14, active: 2, recovery: 24, range: 0, damage: 9, hitstun: 16, blockstun: 10, knockback: 120, launch: 0, meter: 0, hitstop: 5, height: 'mid', projectile: true, cost: 50 },
    },
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'Voice of the Deep Current',
    color: '#19c2d8',
    light: '#7df0ff',
    dark: '#0a4a63',
    skin: '#8fd8c8',
    walkSpeed: 275,
    jumpSpeed: 840,
    moves: {
      jab: { startup: 4, active: 3, recovery: 7, range: 72, damage: 4, hitstun: 12, blockstun: 8, knockback: 50, launch: 0, meter: 10, hitstop: 4, height: 'mid' },
      kick: { startup: 8, active: 4, recovery: 13, range: 108, damage: 8, hitstun: 17, blockstun: 11, knockback: 140, launch: 0, meter: 14, hitstop: 6, height: 'mid' },
      sweep: { startup: 10, active: 4, recovery: 18, range: 104, damage: 7, hitstun: 24, blockstun: 9, knockback: 100, launch: 0, meter: 12, hitstop: 6, height: 'low', knockdown: true },
      uppercut: { startup: 7, active: 5, recovery: 21, range: 78, damage: 11, hitstun: 28, blockstun: 12, knockback: 80, launch: 600, meter: 18, hitstop: 8, height: 'mid', antiAir: true },
      wave: { startup: 11, active: 2, recovery: 20, range: 0, damage: 9, hitstun: 16, blockstun: 10, knockback: 120, launch: 0, meter: 0, hitstop: 5, height: 'mid', projectile: true, cost: 50 },
    },
  },
};

export function fighterDef(id) {
  return FIGHTERS[id] ?? FIGHTERS.ember;
}
