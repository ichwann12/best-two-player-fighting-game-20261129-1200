// Ember Clash: the autopilot that plays a fighter on its own. It drives the attract
// mode behind the title screen and the staged screenshot scenes, and it is the sparring
// partner when a player picks a CPU opponent. A simple readable brain: close the gap,
// strike when in reach, block when the foe winds up, jump the projectile, spend meter
// on the wave when it is full. Its aggression and patience are tuned per fighter so the
// two pilots do not mirror each other.

import { emptyInput } from './combat.js';

export function createPilot(seed, style) {
  return {
    seed,
    style: style ?? 'balanced',
    cool: 0,
    plan: null,
    planFrames: 0,
    jumpCool: 0,
  };
}

function distanceTo(fighter, foe) {
  return Math.abs(foe.x - fighter.x);
}

function foeAttacking(foe) {
  return foe.state === 'attack' && foe.stateFrame <= (foe.def.moves[foe.attack]?.startup ?? 99);
}

function foeProjectileComing(world, fighter) {
  for (const p of world.projectiles) {
    if (p.owner !== fighter && Math.sign(p.vx) === Math.sign(fighter.x - p.x) && Math.abs(p.x - fighter.x) < 320) return true;
  }
  return false;
}

export function pilotInput(pilot, world, meIndex) {
  const me = world.fighters[meIndex];
  const foe = world.fighters[meIndex === 0 ? 1 : 0];
  const out = emptyInput();
  const rng = world.rng;
  pilot.cool -= 1;
  pilot.jumpCool -= 1;
  if (pilot.planFrames > 0) {
    pilot.planFrames -= 1;
    Object.assign(out, pilot.plan);
    return out;
  }

  const dist = distanceTo(me, foe);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const aggression = pilot.style === 'rash' ? 0.75 : pilot.style === 'patient' ? 0.35 : 0.55;

  // Block a winding-up foe or an incoming wave.
  if ((foeAttacking(foe) && dist < 200 && rng() < 0.6) || (foeProjectileComing(world, me) && rng() < 0.5)) {
    out[away] = true;
    if (rng() < 0.25) out.down = true;
    return out;
  }

  // Jump over a wave that is already close.
  if (foeProjectileComing(world, me) && pilot.jumpCool <= 0 && rng() < 0.6) {
    out.jump = true;
    pilot.jumpCool = 90;
    return out;
  }

  // Spend a full meter on the wave from mid range.
  if (me.meter >= 50 && dist > 260 && dist < 620 && rng() < 0.3) {
    out.wave = true;
    return out;
  }

  // In reach: pick a move by range and temperament.
  if (dist < 200 && me.onGround && me.state !== 'attack') {
    if (pilot.cool <= 0) {
      const roll = rng();
      if (dist < 85 && roll < 0.4) out.jab = true;
      else if (dist < 130 && roll < 0.65) out.kick = true;
      else if (roll < 0.75 && rng() < aggression) out.sweep = true;
      else if (!foe.onGround && rng() < 0.8) out.uppercut = true;
      else if (roll < 0.9) out.kick = true;
      else out.jab = true;
      pilot.cool = Math.floor(14 + rng() * 22);
      return out;
    }
  }

  // Anti-air when the foe jumps in close.
  if (!foe.onGround && dist < 140 && me.onGround && rng() < 0.5) {
    out.uppercut = true;
    pilot.cool = 20;
    return out;
  }

  // Otherwise close the gap, sometimes with a hop or a dash.
  if (dist > 190) {
    out[toward] = true;
    if (rng() < 0.06 && pilot.jumpCool <= 0) {
      out.jump = true;
      pilot.jumpCool = 120;
    }
    if (rng() < 0.04) {
      pilot.plan = { ...emptyInput(), [toward]: true };
      pilot.planFrames = 8;
    }
  } else if (rng() < 0.1) {
    out[away] = true;
  }
  return out;
}
