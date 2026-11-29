// Ember Clash: every sound is synthesized with WebAudio at run time, so the game
// ships no audio files and loads nothing over the network. Sounds start only after a
// player gesture, as browsers require; the staged screenshots never need them.

export function createAudio() {
  return { ctx: null, master: null, enabled: true };
}

export function unlockAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.ctx.destination);
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, dur, type, slideTo, gain) {
  if (!audio.ctx || !audio.enabled) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(audio, dur, filterFreq, gain) {
  if (!audio.ctx || !audio.enabled) return;
  const t = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  src.start(t);
}

export function playHit(audio, heavy) {
  noise(audio, heavy ? 0.16 : 0.09, heavy ? 900 : 1600, heavy ? 0.9 : 0.6);
  tone(audio, heavy ? 130 : 190, 0.12, 'square', 60, 0.5);
}

export function playBlock(audio) {
  tone(audio, 620, 0.06, 'triangle', 420, 0.4);
  noise(audio, 0.05, 3200, 0.25);
}

export function playJump(audio) {
  noise(audio, 0.14, 700, 0.2);
}

export function playWave(audio) {
  tone(audio, 320, 0.3, 'sawtooth', 90, 0.35);
  noise(audio, 0.28, 1100, 0.3);
}

export function playKo(audio) {
  tone(audio, 90, 0.7, 'sine', 35, 0.9);
  noise(audio, 0.6, 400, 0.7);
}

export function playRound(audio) {
  tone(audio, 523, 0.09, 'triangle', null, 0.4);
  setTimeout(() => tone(audio, 784, 0.14, 'triangle', null, 0.4), 110);
}
