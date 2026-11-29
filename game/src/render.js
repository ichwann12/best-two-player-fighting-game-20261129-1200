// Ember Clash: everything the eye sees, drawn on one canvas with plain 2D calls.
// The stage is a bridge over still water at sunset; the fighters are drawn as vector
// figures with distinct silhouettes and colours, and every pose reads from the state
// the combat world keeps, so a screenshot is a true frame of a real fight.

import { COLORS, GROUND_Y, MAX_HEALTH, MAX_METER, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './combat.js';
import { CONTROL_LINES } from './input.js';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function shade(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, w, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlame(ctx, x, y, size, t, color) {
  const wob = Math.sin(t * 0.09 + x * 0.05) * size * 0.12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.5, y);
  ctx.quadraticCurveTo(x - size * 0.6 + wob, y - size * 0.9, x + wob * 0.5, y - size * 1.5);
  ctx.quadraticCurveTo(x + size * 0.6, y - size * 0.9, x + size * 0.5, y);
  ctx.closePath();
  ctx.fill();
}

// One fighter, drawn at its feet (x, y) facing `facing`. The pose comes from the
// fighter's state and how long it has been in it; `t` is the world frame.
export function drawFighter(ctx, f, t) {
  const def = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x * 0.01) * 3 : 0;
  const hipY = -78 + bob * 0.4;
  const shoulderY = -122 + bob;
  const headY = -140 + bob;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.globalAlpha = 0.55 + (f.flash % 2) * 0.45;

  if (f.state === 'down' || f.state === 'ko') {
    // Lying flat on the bridge, head toward the foe.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.ellipse(-30, -14, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(-30, -20, 52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(42, -16, 14, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -70, -12, -95, -4, 9, def.dark);
    limb(ctx, -60, -10, -88, -22, 9, def.dark);
    limb(ctx, 8, -14, 30, -26, 9, def.skin);
    if (def.id === 'ember') drawFlame(ctx, 30, -30, 16, t, def.light);
    else limb(ctx, 42, -28, 52, -44, 6, def.light);
    ctx.restore();
    return;
  }

  const crouch = f.state === 'crouch' || f.attack === 'sweep';
  const scaleY = crouch ? 0.72 : 1;
  const drop = crouch ? 26 : 0;
  ctx.translate(0, drop);
  ctx.scale(1, scaleY);

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.45) * 16 : 0;
  const backLeg = f.state === 'jump' ? [-14, -40, -26, -6] : [-10 + walkSwing * 0.4, -40, -18 + walkSwing, 0];
  const frontLeg = f.state === 'jump' ? [12, -40, 26, -14] : [10 - walkSwing * 0.4, -40, 18 - walkSwing, 0];
  if (f.attack === 'kick') {
    limb(ctx, 0, hipY, -12, -40, 13, def.dark);
    limb(ctx, -12, -40, -20, 0, 11, def.dark);
    limb(ctx, 0, hipY, 30, -72, 13, def.dark);
    limb(ctx, 30, -72, 66, -72, 11, def.skin);
  } else if (f.attack === 'sweep') {
    limb(ctx, 0, hipY, -14, -34, 13, def.dark);
    limb(ctx, -14, -34, -24, 0, 11, def.dark);
    limb(ctx, 0, hipY, 26, -46, 13, def.dark);
    limb(ctx, 26, -46, 62, -18, 11, def.skin);
  } else {
    limb(ctx, 0, hipY, backLeg[0], backLeg[1], 13, def.dark);
    limb(ctx, backLeg[0], backLeg[1], backLeg[2], backLeg[3], 11, def.dark);
    limb(ctx, 0, hipY, frontLeg[0], frontLeg[1], 13, def.dark);
    limb(ctx, frontLeg[0], frontLeg[1], frontLeg[2], frontLeg[3], 11, def.dark);
  }

  // Torso: a broad trapezoid, Ember wide and Tide slim.
  const lean = f.state === 'hit' ? -14 : f.attack === 'uppercut' ? -10 : f.attack === 'kick' ? 8 : f.state === 'block' ? 4 : 0;
  const topW = def.id === 'ember' ? 26 : 20;
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-20, hipY + 4);
  ctx.lineTo(-topW + lean, shoulderY);
  ctx.lineTo(topW + lean, shoulderY);
  ctx.lineTo(20, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.light;
  ctx.fillRect(-topW + lean + 2, shoulderY + 4, (topW * 2 - 4) * 0.5, 8);

  // Head and crest: Ember's flame crest, Tide's wave fin.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(lean * 0.4, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'ember') {
    drawFlame(ctx, lean * 0.4, headY - 10, 18, t + f.x, def.light);
  } else {
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.moveTo(lean * 0.4 - 12, headY - 6);
    ctx.quadraticCurveTo(lean * 0.4 + 2, headY - 30, lean * 0.4 + 16, headY - 12);
    ctx.quadraticCurveTo(lean * 0.4 + 4, headY - 6, lean * 0.4 - 12, headY - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(lean * 0.4 + 7, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Arms by pose.
  const guardY = shoulderY + 14;
  if (f.attack === 'jab') {
    limb(ctx, 0, guardY, -8, guardY + 26, 10, def.skin);
    limb(ctx, 0, guardY, 34, guardY - 2, 10, def.skin);
    limb(ctx, 34, guardY - 2, 62, guardY - 2, 9, def.color);
  } else if (f.attack === 'uppercut') {
    limb(ctx, 0, guardY, -10, guardY + 24, 10, def.skin);
    limb(ctx, 0, guardY, 18, guardY - 34, 10, def.skin);
    limb(ctx, 18, guardY - 34, 26, guardY - 62, 9, def.color);
  } else if (f.attack === 'wave') {
    limb(ctx, 0, guardY, 26, guardY + 4, 10, def.skin);
    limb(ctx, 26, guardY + 4, 48, guardY + 2, 9, def.light);
    limb(ctx, 0, guardY + 8, 24, guardY + 22, 10, def.skin);
    limb(ctx, 24, guardY + 22, 46, guardY + 20, 9, def.light);
  } else if (f.state === 'block') {
    limb(ctx, 0, guardY, 20, guardY - 18, 10, def.skin);
    limb(ctx, 20, guardY - 18, 24, guardY - 44, 9, def.skin);
    limb(ctx, 0, guardY + 10, 18, guardY - 8, 10, def.skin);
    limb(ctx, 18, guardY - 8, 22, guardY - 30, 9, def.skin);
  } else if (f.state === 'hit') {
    limb(ctx, 0, guardY, -16, guardY - 20, 10, def.skin);
    limb(ctx, 0, guardY + 8, -12, guardY + 30, 10, def.skin);
  } else if (f.state === 'win') {
    const wave = Math.sin(t * 0.12) * 6;
    limb(ctx, 0, guardY, 16, guardY - 34, 10, def.skin);
    limb(ctx, 16, guardY - 34, 20 + wave, guardY - 60, 9, def.color);
    limb(ctx, 0, guardY + 8, -14, guardY + 26, 10, def.skin);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.45) * 8 : 0;
    limb(ctx, 0, guardY, 14, guardY + 8, 10, def.skin);
    limb(ctx, 14, guardY + 8, 26 + swing * 0.4, guardY + 22, 9, def.skin);
    limb(ctx, 0, guardY + 6, -12, guardY + 12, 10, def.skin);
    limb(ctx, -12, guardY + 12, -20 - swing * 0.4, guardY + 26, 9, def.skin);
  }
  ctx.restore();
}

function drawProjectile(ctx, p, t) {
  const glow = p.color;
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 22;
  const bob = Math.sin(t * 0.3) * 3;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = glow;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(p.x - Math.sign(p.vx) * 18, p.y + bob);
  ctx.lineTo(p.x - Math.sign(p.vx) * 52, p.y + bob + 4);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = p.size * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = COLORS.barBack;
  ctx.fillRect(x, y, w, h);
  const fillW = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  ctx.strokeStyle = COLORS.hudFrame;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.save();
  ctx.fillStyle = COLORS.hudBack;
  ctx.fillRect(0, 0, VIEW_WIDTH, 86);
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER', 30, 22);
  ctx.textAlign = 'right';
  ctx.fillText('TIDE', VIEW_WIDTH - 30, 22);
  bar(ctx, 30, 34, 480, 20, a.health / MAX_HEALTH, COLORS.barP1, false);
  bar(ctx, VIEW_WIDTH - 510, 34, 480, 20, b.health / MAX_HEALTH, COLORS.barP2, true);
  // Meter bars with their key, under each health bar.
  bar(ctx, 30, 60, 200, 8, a.meter / MAX_METER, COLORS.meterP1, false);
  bar(ctx, VIEW_WIDTH - 230, 60, 200, 8, b.meter / MAX_METER, COLORS.meterP2, true);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.textAlign = 'left';
  ctx.fillText('METER — K: EMBER WAVE', 240, 64);
  ctx.textAlign = 'right';
  ctx.fillText('METER — ; : TIDE WAVE', VIEW_WIDTH - 240, 64);
  // Round pips flanking the timer.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? COLORS.barP1 : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(578 - i * 26, 44, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? COLORS.barP2 : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(702 + i * 26, 44, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  const seconds = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH / 2, 44, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudFrame;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds), VIEW_WIDTH / 2, 45);
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(`ROUND ${world.round}`, VIEW_WIDTH / 2, 82);
  ctx.restore();
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 110px Arial Black, Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(text, VIEW_WIDTH / 2, 300);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_WIDTH / 2, 300);
  if (sub) {
    ctx.font = '700 30px Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, VIEW_WIDTH / 2, 380);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, VIEW_WIDTH / 2, 380);
  }
  ctx.restore();
}

function drawStage(ctx, world, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.45, COLORS.skyMid);
  sky.addColorStop(0.85, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 4);
  // Sun.
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(640, 330, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.35)';
  ctx.beginPath();
  ctx.arc(640, 330, 88, 0, Math.PI * 2);
  ctx.fill();
  // Mountains.
  ctx.fillStyle = COLORS.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 300);
  ctx.lineTo(360, 470);
  ctx.lineTo(560, 330);
  ctx.lineTo(760, 470);
  ctx.lineTo(960, 290);
  ctx.lineTo(1160, 470);
  ctx.lineTo(1280, 400);
  ctx.lineTo(1280, 520);
  ctx.lineTo(0, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(240, 420);
  ctx.lineTo(480, 520);
  ctx.lineTo(760, 430);
  ctx.lineTo(1020, 520);
  ctx.lineTo(1280, 440);
  ctx.lineTo(1280, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  // Water with shimmer.
  ctx.fillStyle = COLORS.water;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = COLORS.waterLight;
  for (let i = 0; i < 14; i += 1) {
    const y = GROUND_Y + 14 + i * 8;
    const w = 40 + ((i * 37 + Math.floor(t / 20)) % 90);
    ctx.globalAlpha = 0.16;
    ctx.fillRect((i * 173) % 1280, y, w, 3);
  }
  ctx.globalAlpha = 1;
  // Bridge deck.
  ctx.fillStyle = COLORS.bridge;
  ctx.fillRect(0, GROUND_Y - 26, VIEW_WIDTH, 30);
  ctx.fillStyle = COLORS.bridgeDark;
  for (let x = 0; x < VIEW_WIDTH; x += 86) {
    ctx.fillRect(x, GROUND_Y - 26, 3, 30);
  }
  ctx.fillStyle = COLORS.bridgeEdge;
  ctx.fillRect(0, GROUND_Y - 28, VIEW_WIDTH, 5);
  // Torches at both ends, flames flickering.
  for (const tx of [90, 1190]) {
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(tx - 4, GROUND_Y - 96, 8, 70);
    drawFlame(ctx, tx, GROUND_Y - 96, 30, t + tx, '#ff7a2a');
    drawFlame(ctx, tx, GROUND_Y - 92, 18, t + tx + 5, '#ffb347');
  }
  // Floating embers and petals drifting over the water.
  for (const f of world.floaters) {
    ctx.fillStyle = f.ember ? 'rgba(255,150,60,0.8)' : 'rgba(125,240,255,0.8)';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTitle(ctx, world, t) {
  drawStage(ctx, world, t);
  // The attract fight plays behind the title.
  for (const f of world.fighters) shade(ctx, f.x, GROUND_Y + 4, 46);
  for (const f of world.fighters) drawFighter(ctx, f, t);
  for (const p of world.projectiles) drawProjectile(ctx, p, t);
  drawParticles(ctx, world);
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 96px Arial Black, Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('EMBER CLASH', VIEW_WIDTH / 2, 150);
  const grad = ctx.createLinearGradient(0, 100, 0, 200);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(0.5, '#ff5a2a');
  grad.addColorStop(1, '#19c2d8');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', VIEW_WIDTH / 2, 150);
  ctx.font = '700 30px Arial, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText('A two-player fighting game — flame against tide, best of three rounds', VIEW_WIDTH / 2, 215);
  ctx.font = '900 34px Arial, sans-serif';
  ctx.fillStyle = '#ff7a2a';
  ctx.fillText('EMBER', 380, 300);
  ctx.fillStyle = '#19c2d8';
  ctx.fillText('TIDE', 900, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText('VS', VIEW_WIDTH / 2, 300);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(CONTROL_LINES[0], VIEW_WIDTH / 2, 420);
  ctx.fillText(CONTROL_LINES[1], VIEW_WIDTH / 2, 450);
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(CONTROL_LINES[2], VIEW_WIDTH / 2, 486);
  ctx.fillText('Jab · Kick · Sweep (knockdown) · Uppercut (anti-air, launches) · Wave (costs 50 meter)', VIEW_WIDTH / 2, 516);
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ENTER — TWO PLAYERS   ·   PRESS C — VS CPU   ·   CLICK TO START', VIEW_WIDTH / 2, 578);
  ctx.font = '700 18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(245,230,200,0.75)';
  ctx.fillText('An original game: its own fighters, stage, art and sounds. No network, no files beyond this page.', VIEW_WIDTH / 2, 640);
  ctx.restore();
}

export function render(ctx, world, screen, t) {
  if (screen === 'title') {
    drawTitle(ctx, world, t);
    return;
  }
  ctx.save();
  if (world.shake > 0.5) {
    const s = world.shake;
    ctx.translate(Math.sin(t * 1.7) * s * 0.5, Math.cos(t * 2.3) * s * 0.4);
  }
  // Fight camera: zoom in on the midpoint between the fighters so the duel fills
  // the frame instead of rattling around in the middle of the arena.
  const zoom = 1.3;
  const midX = (world.fighters[0].x + world.fighters[1].x) / 2;
  const cx = Math.max(640 / zoom, Math.min(1280 - 640 / zoom, midX));
  ctx.save();
  ctx.translate(640, 400);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -400);
  drawStage(ctx, world, t);
  for (const f of world.fighters) shade(ctx, f.x, GROUND_Y + 4, f.state === 'down' || f.state === 'ko' ? 70 : 46);
  for (const f of world.fighters) drawFighter(ctx, f, t);
  for (const p of world.projectiles) drawProjectile(ctx, p, t);
  drawParticles(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (world.phase === PHASE_INTRO) {
    if (world.phaseFrame < 55) banner(ctx, `ROUND ${world.round}`, world.round === 1 ? 'First to two rounds takes the match' : '', '#f5e6c8');
    else banner(ctx, 'FIGHT!', '', '#ffe066');
  } else if (world.phase === PHASE_ROUND_END) {
    if (world.roundWinner >= 0) {
      const w = world.fighters[world.roundWinner];
      const isKo = world.fighters[world.roundWinner === 0 ? 1 : 0].health <= 0;
      banner(ctx, isKo ? 'K.O.!' : 'TIME!', `${w.def.name} TAKES ROUND ${world.round}`, COLORS.ko);
    } else {
      banner(ctx, 'DRAW', 'No one takes the round', '#f5e6c8');
    }
  } else if (world.phase === PHASE_MATCH_END) {
    const w = world.fighters[world.winner];
    banner(ctx, `${w.def.name} WINS!`, 'Press R or click for a rematch', w.def.color);
  }
  ctx.restore();
}
