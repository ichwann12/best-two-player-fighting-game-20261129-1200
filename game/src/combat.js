// Ember Clash: the fight itself. One fixed-step world: two fighters, their moves, the
// projectiles, the particles, the round timer and the round / match flow. It knows
// nothing about the keyboard or the canvas; input.js and ai.js feed it inputs, render.js
// draws the state it keeps. Deterministic: the same seed and the same inputs always give
// the same fight, which is what the staged screenshot scenes rely on.

import {
  ARENA_LEFT, ARENA_RIGHT, CROUCH_HEIGHT, FIGHTER_HEIGHT, FIGHTER_WIDTH,
  GRAVITY, GROUND_Y, HITSTOP_HEAVY, HITSTOP_KO, HITSTOP_LIGHT, JUMP_SPEED,
  MAX_HEALTH, MAX_METER, METER_ON_BLOCK, METER_ON_HIT, METER_ON_TAKE_HIT,
  PROJECTILE_RANGE, PROJECTILE_SPEED, ROUNDS_TO_WIN, ROUND_SECONDS, STEP,
  WALK_SPEED, DASH_FRAMES, DASH_SPEED,
} from './config.js';
import { fighterDef } from './fighters.js';
import { makeRng, range } from './rng.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 100;
const ROUND_END_FRAMES = 150;
const MATCH_END_FRAMES = 260;
const DOWN_FRAMES = 34;
const ATTACK_NAMES = ['jab', 'kick', 'sweep', 'uppercut', 'wave'];

function freshFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    health: MAX_HEALTH, meter: 0, roundsWon: 0,
    state: 'idle', stateFrame: 0, attack: null, attackHit: false,
    stun: 0, onGround: true, dashDir: 0, dashFrames: 0,
    walkCycle: 0, flash: 0, down: false,
  };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    rng, seed,
    fighters: [freshFighter(fighterDef('ember'), 430, 1), freshFighter(fighterDef('tide'), 850, -1)],
    projectiles: [],
    particles: [],
    floaters: [],
    phase: PHASE_INTRO,
    phaseFrame: 0,
    round: 1,
    timerFrames: ROUND_SECONDS * 60,
    hitstop: 0,
    shake: 0,
    lastHit: null,
    winner: -1,
    roundWinner: -1,
    slowmo: 0,
    frame: 0,
  };
  for (let i = 0; i < 26; i += 1) {
    world.floaters.push({ x: range(rng, 0, 1280), y: range(rng, 80, 620), s: range(rng, 1.5, 4), v: range(rng, 6, 18), drift: range(rng, -8, 8), ember: rng() < 0.6 });
  }
  return world;
}

function resetPositions(world) {
  const [a, b] = world.fighters;
  Object.assign(a, { x: 430, y: GROUND_Y, vx: 0, vy: 0, facing: 1, health: MAX_HEALTH, state: 'idle', stateFrame: 0, attack: null, attackHit: false, stun: 0, onGround: true, down: false, flash: 0 });
  Object.assign(b, { x: 850, y: GROUND_Y, vx: 0, vy: 0, facing: -1, health: MAX_HEALTH, state: 'idle', stateFrame: 0, attack: null, attackHit: false, stun: 0, onGround: true, down: false, flash: 0 });
  world.projectiles.length = 0;
  world.particles.length = 0;
  world.timerFrames = ROUND_SECONDS * 60;
  world.hitstop = 0;
  world.shake = 0;
  world.lastHit = null;
  world.roundWinner = -1;
  world.slowmo = 0;
}

function burst(world, x, y, color, count, speed, life = 22) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.35, speed);
    world.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 40,
      life: Math.floor(range(world.rng, life * 0.5, life)), maxLife: life,
      size: range(world.rng, 2, 4.5), color, kind: 'spark',
    });
  }
}

function ring(world, x, y, color) {
  world.particles.push({ x, y, vx: 0, vy: 0, life: 14, maxLife: 14, size: 8, color, kind: 'ring' });
}

function isBlocking(fighter, input) {
  if (!fighter.onGround) return false;
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'down' || fighter.state === 'ko') return false;
  const away = fighter.facing === 1 ? input.left : input.right;
  return away || input.down;
}

function startAttack(fighter, name) {
  const move = fighter.def.moves[name];
  if (name === 'wave' && fighter.meter < move.cost) return false;
  if (name === 'wave') fighter.meter -= move.cost;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.attack = name;
  fighter.attackHit = false;
  fighter.vx = 0;
  return true;
}

function applyHit(world, attacker, defender, move, blocked) {
  const dir = attacker.facing;
  const midX = defender.x;
  const midY = defender.y - 95;
  if (blocked) {
    defender.health = Math.max(1, defender.health - 1);
    defender.state = 'hit';
    defender.stateFrame = 0;
    defender.stun = move.blockstun;
    defender.vx = dir * 170;
    defender.meter = Math.min(MAX_METER, defender.meter + METER_ON_BLOCK);
    attacker.meter = Math.min(MAX_METER, attacker.meter + METER_ON_BLOCK);
    burst(world, midX - dir * 30, midY, '#7df0ff', 8, 190, 14);
    world.lastHit = { x: midX - dir * 30, y: midY, blocked: true, heavy: false };
    world.hitstop = Math.max(world.hitstop, 3);
  } else {
    defender.health = Math.max(0, defender.health - move.damage);
    defender.flash = 6;
    defender.meter = Math.min(MAX_METER, defender.meter + METER_ON_TAKE_HIT);
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
    const heavy = move.damage >= 9;
    defender.stun = move.knockdown ? DOWN_FRAMES : move.hitstun;
    defender.state = move.knockdown ? 'down' : 'hit';
    defender.stateFrame = 0;
    defender.down = move.knockdown;
    defender.vx = dir * move.knockback;
    if (move.launch > 0) {
      defender.vy = -move.launch;
      defender.onGround = false;
    }
    const color = attacker.def.id === 'ember' ? '#ffb347' : '#7df0ff';
    burst(world, midX, midY, color, heavy ? 18 : 11, heavy ? 330 : 250, heavy ? 26 : 20);
    ring(world, midX, midY, '#ffe066');
    world.lastHit = { x: midX, y: midY, blocked: false, heavy };
    world.hitstop = Math.max(world.hitstop, heavy ? HITSTOP_HEAVY : HITSTOP_LIGHT);
    world.shake = Math.max(world.shake, heavy ? 9 : 5);
    if (defender.health <= 0) {
      world.hitstop = HITSTOP_KO;
      world.shake = 14;
      world.slowmo = 40;
    }
  }
}

function attackHits(attacker, defender, move) {
  const front = attacker.x + attacker.facing * (FIGHTER_WIDTH / 2);
  const reach = front + attacker.facing * move.range;
  const lo = Math.min(front, reach);
  const hi = Math.max(front, reach);
  const dLo = defender.x - FIGHTER_WIDTH / 2;
  const dHi = defender.x + FIGHTER_WIDTH / 2;
  if (hi < dLo || lo > dHi) return false;
  if (defender.state === 'down' || defender.state === 'ko') return false;
  if (move.antiAir && defender.onGround && defender.state !== 'jump') return true;
  if (move.height === 'low' && defender.state === 'jump') return false;
  return true;
}

function updateFighter(world, fighter, foe, input) {
  const def = fighter.def;
  fighter.stateFrame += 1;
  if (fighter.flash > 0) fighter.flash -= 1;

  if (fighter.state === 'ko' || fighter.state === 'win') return;

  // Face the foe while standing on the ground and free to act.
  if (fighter.onGround && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'down') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  if (fighter.state === 'hit' || fighter.state === 'down') {
    if (fighter.stateFrame >= fighter.stun) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.down = false;
      fighter.vx = 0;
    }
  } else if (fighter.state === 'attack') {
    const move = def.moves[fighter.attack];
    const total = move.startup + move.active + move.recovery;
    if (!fighter.attackHit && fighter.stateFrame > move.startup && fighter.stateFrame <= move.startup + move.active) {
      if (move.projectile) {
        if (!fighter.attackHit) {
          fighter.attackHit = true;
          world.projectiles.push({
            x: fighter.x + fighter.facing * 55, y: fighter.y - 108, vx: fighter.facing * PROJECTILE_SPEED,
            owner: fighter, damage: move.damage, traveled: 0, color: fighter.def.id === 'ember' ? '#ff7a2a' : '#19c2d8',
          });
          burst(world, fighter.x + fighter.facing * 55, fighter.y - 108, fighter.def.light, 6, 160, 12);
        }
      } else if (attackHits(fighter, foe, move)) {
        fighter.attackHit = true;
        const foeInput = fighter === world.fighters[0] ? world.lastInput[1] : world.lastInput[0];
        const blocked = isBlocking(foe, foeInput) && (move.height !== 'low' || foeInput.down);
        applyHit(world, fighter, foe, move, blocked);
      }
    }
    if (fighter.stateFrame >= total) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.attack = null;
    }
  } else {
    // Free to act.
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const blocking = isBlocking(fighter, input);
    if (input.jump && fighter.onGround) {
      fighter.vy = -def.jumpSpeed;
      fighter.onGround = false;
      fighter.state = 'jump';
      fighter.stateFrame = 0;
      burst(world, fighter.x, GROUND_Y, '#d8c8a8', 5, 120, 12);
    } else if (input.dash && fighter.onGround && fighter.dashFrames <= 0) {
      fighter.dashFrames = DASH_FRAMES;
      fighter.dashDir = fighter.facing;
      fighter.state = 'dash';
      fighter.stateFrame = 0;
    } else if (blocking && !input.down) {
      fighter.state = 'block';
      fighter.stateFrame = 0;
      fighter.vx = 0;
    } else if (input.down && fighter.onGround) {
      fighter.state = 'crouch';
      fighter.stateFrame = 0;
      fighter.vx = 0;
    } else if (moveDir !== 0 && fighter.onGround) {
      fighter.state = 'walk';
      fighter.walkCycle += 1;
      fighter.vx = moveDir * def.walkSpeed;
    } else {
      fighter.state = fighter.onGround ? 'idle' : 'jump';
      fighter.vx = 0;
    }

    if (fighter.state === 'dash') {
      fighter.vx = fighter.dashDir * DASH_SPEED;
      fighter.dashFrames -= 1;
      if (fighter.dashFrames <= 0) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
        fighter.vx = 0;
      }
    }

    for (const name of ATTACK_NAMES) {
      if (input[name]) {
        if (name === 'wave' && fighter.meter < def.moves.wave.cost) break;
        startAttack(fighter, name);
        break;
      }
    }
  }

  // Gravity and ground.
  if (!fighter.onGround) {
    fighter.vy += GRAVITY * STEP;
    fighter.y += fighter.vy * STEP;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
      burst(world, fighter.x, GROUND_Y, '#d8c8a8', 4, 100, 10);
    }
  }

  fighter.x += fighter.vx * STEP;
  fighter.x = Math.max(ARENA_LEFT + FIGHTER_WIDTH / 2, Math.min(ARENA_RIGHT - FIGHTER_WIDTH / 2, fighter.x));
}

function updateProjectiles(world) {
  const [a, b] = world.fighters;
  for (const p of world.projectiles) {
    p.x += p.vx * STEP;
    p.traveled += Math.abs(p.vx * STEP);
    const foe = p.owner === a ? b : a;
    const foeInput = world.lastInput[p.owner === a ? 1 : 0];
    const hitX = Math.abs(p.x - foe.x) < FIGHTER_WIDTH / 2 + 14;
    const hitY = p.y > foe.y - FIGHTER_HEIGHT - 20 && p.y < foe.y + 6;
    if (hitX && hitY && foe.state !== 'down' && foe.state !== 'ko') {
      const move = p.owner.def.moves.wave;
      const blocked = isBlocking(foe, foeInput);
      applyHit(world, p.owner, foe, move, blocked);
      p.dead = true;
    }
    if (p.traveled > PROJECTILE_RANGE || p.x < ARENA_LEFT - 40 || p.x > ARENA_RIGHT + 40) p.dead = true;
    if (world.rng() < 0.5) {
      world.particles.push({ x: p.x - p.vx * 0.02, y: p.y + range(world.rng, -10, 10), vx: -p.vx * 0.05, vy: range(world.rng, -20, 20), life: 12, maxLife: 12, size: range(world.rng, 2, 4), color: p.color, kind: 'spark' });
    }
  }
  world.projectiles = world.projectiles.filter((p) => !p.dead);
}

function updateParticles(world) {
  for (const p of world.particles) {
    p.life -= 1;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 300 * STEP;
    if (p.kind === 'ring') p.size += 6;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= f.v * STEP;
    f.x += f.drift * STEP;
    if (f.y < 60) { f.y = 620; f.x = range(world.rng, 0, 1280); }
  }
}

function endRound(world, winnerIndex) {
  world.phase = PHASE_ROUND_END;
  world.phaseFrame = 0;
  world.roundWinner = winnerIndex;
  const loser = world.fighters[winnerIndex === 0 ? 1 : 0];
  const winner = world.fighters[winnerIndex];
  if (winnerIndex >= 0) {
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateFrame = 0;
    winner.attack = null;
    winner.vx = 0;
    loser.state = 'ko';
    loser.stateFrame = 0;
    loser.attack = null;
    loser.vx = 0;
    if (winner.roundsWon >= ROUNDS_TO_WIN) world.winner = winnerIndex;
  } else {
    world.fighters[0].state = 'idle';
    world.fighters[1].state = 'idle';
  }
}

export function stepWorld(world, input0, input1) {
  world.frame += 1;
  world.lastInput = [input0, input1];
  if (world.shake > 0) world.shake *= 0.88;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }

  world.phaseFrame += 1;
  if (world.phase === PHASE_INTRO) {
    if (world.phaseFrame >= INTRO_FRAMES) {
      world.phase = PHASE_FIGHT;
      world.phaseFrame = 0;
    }
    updateParticles(world);
    return;
  }
  if (world.phase === PHASE_ROUND_END) {
    updateParticles(world);
    if (world.phaseFrame >= ROUND_END_FRAMES) {
      if (world.winner >= 0) {
        world.phase = PHASE_MATCH_END;
        world.phaseFrame = 0;
      } else {
        world.round += 1;
        resetPositions(world);
        world.phase = PHASE_INTRO;
        world.phaseFrame = 0;
      }
    }
    return;
  }
  if (world.phase === PHASE_MATCH_END) {
    updateParticles(world);
    return;
  }

  // PHASE_FIGHT
  if (world.slowmo > 0) {
    world.slowmo -= 1;
    // KO slow motion: step the world every other frame while the banner builds.
    if (world.frame % 2 === 0) {
      updateParticles(world);
      return;
    }
  }
  world.timerFrames -= 1;
  if (world.timerFrames <= 0) {
    const [a, b] = world.fighters;
    if (a.health === b.health) endRound(world, -1);
    else endRound(world, a.health > b.health ? 0 : 1);
    return;
  }

  updateFighter(world, world.fighters[0], world.fighters[1], input0);
  updateFighter(world, world.fighters[1], world.fighters[0], input1);

  // The fighters never pass through each other.
  const [a, b] = world.fighters;
  const minGap = FIGHTER_WIDTH * 0.9;
  if (a.onGround && b.onGround && Math.abs(a.x - b.x) < minGap) {
    const mid = (a.x + b.x) / 2;
    const dir = a.x < b.x ? -1 : 1;
    a.x = Math.max(ARENA_LEFT + FIGHTER_WIDTH / 2, mid + dir * minGap / 2);
    b.x = Math.min(ARENA_RIGHT - FIGHTER_WIDTH / 2, mid - dir * minGap / 2);
  }

  updateProjectiles(world);
  updateParticles(world);

  for (let i = 0; i < 2; i += 1) {
    if (world.fighters[i].health <= 0 && world.phase === PHASE_FIGHT) {
      endRound(world, i === 0 ? 1 : 0);
      break;
    }
  }
}

export function emptyInput() {
  return { left: false, right: false, jump: false, down: false, dash: false, jab: false, kick: false, sweep: false, uppercut: false, wave: false };
}
