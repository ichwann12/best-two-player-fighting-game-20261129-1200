// Ember Clash: the entry point. Owns the canvas, the screens (title, fight, rematch),
// the fixed-step loop, the sound triggers and the ?shot= staged scenes the screenshots
// are taken from. The fight itself lives in combat.js; this file only drives it.

import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, createWorld, stepWorld } from './combat.js';
import { attachKeyboard, createInput, readInputs } from './input.js';
import { createPilot, pilotInput } from './ai.js';
import { createAudio, playBlock, playHit, playJump, playKo, playRound, playWave, unlockAudio } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const VIEW_W = 1280;
const VIEW_H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;

const audio = createAudio();
const input = createInput();
let screen = 'title';
let world = createWorld(seed);
let cpuMode = false;
let pilot2 = createPilot(21, 'balanced');
let pilot1 = createPilot(22, 'rash');
let lastHitRef = null;
let lastPhase = world.phase;
let lastJump = [false, false];

function startMatch(vsCpu) {
  cpuMode = vsCpu;
  world = createWorld((seed * 31 + Math.floor(Math.random() * 1000)) >>> 0);
  pilot2 = createPilot(21, 'balanced');
  screen = 'fight';
  lastHitRef = null;
  lastPhase = world.phase;
  unlockAudio(audio);
  playRound(audio);
}

attachKeyboard(input, (code) => {
  unlockAudio(audio);
  if (shotName) return;
  if (screen === 'title') {
    if (code === 'Enter') startMatch(false);
    if (code === 'KeyC') startMatch(true);
    return;
  }
  if (world.phase === PHASE_MATCH_END && (code === 'KeyR' || code === 'Enter')) {
    startMatch(cpuMode);
  }
});

canvas.addEventListener('mousedown', () => {
  unlockAudio(audio);
  if (shotName) return;
  if (screen === 'title') startMatch(false);
  else if (world.phase === PHASE_MATCH_END) startMatch(cpuMode);
});

function playSounds() {
  if (world.lastHit !== lastHitRef) {
    lastHitRef = world.lastHit;
    if (world.lastHit) {
      if (world.lastHit.blocked) playBlock(audio);
      else playHit(audio, world.lastHit.heavy);
    }
  }
  if (world.phase !== lastPhase) {
    if (world.phase === PHASE_FIGHT && lastPhase !== PHASE_FIGHT) playRound(audio);
    if (world.phase === PHASE_ROUND_END) playKo(audio);
    lastPhase = world.phase;
  }
  for (let i = 0; i < 2; i += 1) {
    const jumping = !world.fighters[i].onGround && world.fighters[i].state === 'jump';
    if (jumping && !lastJump[i]) playJump(audio);
    lastJump[i] = jumping;
    if (world.fighters[i].attack === 'wave' && world.fighters[i].stateFrame === 1) playWave(audio);
  }
}

let staged = false;
let lastTime = 0;
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;

  if (shotName) {
    if (!staged) {
      staged = true;
      const stagedWorld = createWorld(seed);
      const result = stageShot(shotName, stagedWorld);
      world = stagedWorld;
      screen = result.screen;
      window.__world = world;
      window.__staged = true;
    }
    render(ctx, world, screen, world.frame);
    return;
  }

  if (screen === 'title') {
    // Attract mode: the two pilots spar behind the title.
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      accumulator -= 1 / 60;
      stepWorld(world, pilotInput(pilot1, world, 0), pilotInput(pilot2, world, 1));
      if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) {
        world = createWorld((world.seed + 1) >>> 0);
      }
    }
    render(ctx, world, 'title', world.frame);
    return;
  }

  accumulator += dt;
  while (accumulator >= 1 / 60) {
    accumulator -= 1 / 60;
    const { p1, p2 } = readInputs(input);
    const in2 = cpuMode ? pilotInput(pilot2, world, 1) : p2;
    stepWorld(world, p1, in2);
    playSounds();
  }
  render(ctx, world, 'fight', world.frame);
}

window.__world = world;
requestAnimationFrame(frame);
