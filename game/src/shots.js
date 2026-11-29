// Ember Clash: the staged screenshot scenes behind ?shot=clash|fireball|uppercut|ko.
// Each scene plays the real fight forward from a fresh seeded world under a small
// director per fighter (a fixed plan: close in and trade, cast a wave, jump into an
// uppercut, press the attack until a knockout), and freezes on the frame the scene is
// about. Nothing is posed by hand: the frame is one the game's own combat produced,
// and the same seed always gives the same frame.

import { GROUND_Y } from './config.js';
import { PHASE_FIGHT, PHASE_ROUND_END, createWorld, emptyInput, stepWorld } from './combat.js';

const MAX_FRAMES = 60 * 70;

function startFight(world) {
  world.phase = PHASE_FIGHT;
  world.phaseFrame = 0;
}

function toward(me, foe) {
  return foe.x > me.x ? 'right' : 'left';
}

function away(me, foe) {
  return foe.x > me.x ? 'left' : 'right';
}

function dist(me, foe) {
  return Math.abs(foe.x - me.x);
}

// A brawler: close the gap and trade kicks and jabs, blocking only sometimes.
function brawler(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  const rng = world.rng;
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (foe.state === 'attack' && foe.stateFrame <= 6 && d < 170 && rng() < 0.15) {
    out[away(me, foe)] = true;
    return out;
  }
  if (d < 125) {
    const roll = rng();
    if (roll < 0.45) out.kick = true;
    else if (roll < 0.8) out.jab = true;
    else if (roll < 0.9) out.sweep = true;
    else out.uppercut = true;
    return out;
  }
  if (d < 200 && rng() < 0.25) {
    out.kick = true;
    return out;
  }
  out[toward(me, foe)] = true;
  if (rng() < 0.02) out.jump = true;
  return out;
}

// A caster: keep mid range and spend a full meter on the wave, ideally while the foe
// is in the air and cannot block it.
function caster(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (me.meter >= 50 && !foe.onGround && d > 250 && d < 650) {
    out.wave = true;
    return out;
  }
  if (me.meter < 50) {
    // Build meter back with quick jabs until the wave is affordable again.
    if (d < 90) {
      out.jab = true;
      return out;
    }
    out[toward(me, foe)] = true;
    return out;
  }
  if (d < 300) out[away(me, foe)] = true;
  else if (d > 520) out[toward(me, foe)] = true;
  else if (world.rng() < 0.5) out[toward(me, foe)] = true;
  return out;
}

// A leaper: close in with a hop every couple of seconds, so the caster gets a
// jumping target to throw its wave at.
function leaper(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (me.onGround && d > 250 && d < 600 && world.frame % 70 < 3) {
    out.jump = true;
    out[toward(me, foe)] = true;
    return out;
  }
  out[toward(me, foe)] = true;
  return out;
}

// A hopper: walk in and jump at the foe, again and again. The jump is gated on the
// world frame so it does not bounce in place forever at the same distance.
function hopper(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (d < 130 && me.onGround && world.frame % 120 < 3) {
    out.jump = true;
    out[toward(me, foe)] = true;
    return out;
  }
  out[toward(me, foe)] = true;
  return out;
}

// An uppercut specialist: stand its ground and launch a jumping foe.
function upper(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (!foe.onGround && d < 130) {
    out.uppercut = true;
    return out;
  }
  if (d < 90 && world.rng() < 0.3) {
    out.jab = true;
    return out;
  }
  return out;
}

// A finisher: press the attack and never block, until the other fighter falls.
// Fast jabs lead the mix so its strikes win the trade instead of being interrupted.
function finisher(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (d < 125) {
    const roll = world.rng();
    if (roll < 0.45) out.jab = true;
    else if (roll < 0.8) out.kick = true;
    else if (roll < 0.9) out.uppercut = true;
    else out.sweep = true;
    return out;
  }
  out[toward(me, foe)] = true;
  return out;
}

// A punchbag: walks into range and almost never fights back.
function punchbag(world, me, foe) {
  const out = emptyInput();
  const d = dist(me, foe);
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return out;
  if (d < 120 && world.rng() < 0.05) {
    out.jab = true;
    return out;
  }
  out[toward(me, foe)] = true;
  return out;
}

const DIRECTORS = {
  clash: [brawler, brawler],
  fireball: [caster, leaper],
  uppercut: [upper, hopper],
  ko: [finisher, punchbag],
};

function runScene(name, world) {
  const directors = DIRECTORS[name] ?? DIRECTORS.clash;
  const step = () => {
    const [d0, d1] = directors;
    const in0 = d0(world, world.fighters[0], world.fighters[1]);
    const in1 = d1(world, world.fighters[1], world.fighters[0]);
    stepWorld(world, in0, in1);
  };
  return step;
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  const seed = name === 'ko' ? 7 : name === 'fireball' ? 11 : name === 'uppercut' ? 5 : 3;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  startFight(world);
  const step = runScene(name, world);

  if (name === 'fireball') {
    // The caster opens the scene with a full meter, as if earned in the round so far.
    world.fighters[0].meter = 60;
    for (let i = 0; i < MAX_FRAMES; i += 1) {
      step();
      const wave = world.projectiles[0];
      const foe = world.fighters[1];
      if (wave && (!foe.onGround || Math.abs(wave.x - foe.x) < 220)) break;
      if (world.phase !== PHASE_FIGHT) break;
    }
    // Let the wave travel a little further into the open.
    for (let i = 0; i < 12 && world.phase === PHASE_FIGHT; i += 1) step();
    return { screen: 'fight' };
  }

  if (name === 'uppercut') {
    for (let i = 0; i < MAX_FRAMES; i += 1) {
      step();
      const launched = world.fighters.some((f) => f.state === 'hit' && !f.onGround && f.y < GROUND_Y - 50);
      if (launched) break;
      if (world.phase !== PHASE_FIGHT) break;
    }
    // Let the victim rise higher and the hit sparks bloom before freezing.
    for (let i = 0; i < 16 && world.phase === PHASE_FIGHT; i += 1) step();
    return { screen: 'fight' };
  }

  if (name === 'ko') {
    for (let i = 0; i < MAX_FRAMES; i += 1) {
      step();
      if (world.phase === PHASE_ROUND_END) break;
    }
    world.phaseFrame = 40;
    return { screen: 'fight' };
  }

  // clash (the cover): freeze on a heavy hit landing in round one, sparks out, both
  // health bars already telling the story of a fight under way.
  for (let i = 0; i < MAX_FRAMES; i += 1) {
    step();
    if (world.round === 1 && world.frame > 60 * 3 && world.hitstop > 0 && (world.lastHit?.heavy ?? false)) break;
    if (world.phase !== PHASE_FIGHT) break;
  }
  return { screen: 'fight' };
}

export function shotNames() {
  return ['clash', 'fireball', 'uppercut', 'ko'];
}

export { emptyInput };
