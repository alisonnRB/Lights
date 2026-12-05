// Todos os sons são sintetizados na hora com a Web Audio API (nenhum arquivo de áudio).

let ctx = null;
let master = null;
let reverb = null;
let noise = null;
let hum = null;
let muted = false;

function noiseBuffer(seconds, decay) {
  const buffer = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (decay ? (1 - i / data.length) ** decay : 1);
    }
  }
  return buffer;
}

/** Cria o contexto no primeiro gesto do usuário (exigência dos navegadores). */
export function unlockAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const limiter = ctx.createDynamicsCompressor();
    const warmth = ctx.createBiquadFilter(); // tira o brilho agudo de todos os sons
    warmth.type = 'lowpass';
    warmth.frequency.value = 4200;
    master.connect(warmth).connect(limiter).connect(ctx.destination);

    // Reverberação curta, de um cômodo pequeno.
    reverb = ctx.createConvolver();
    reverb.buffer = noiseBuffer(0.45, 3.5);
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    reverb.connect(wet).connect(master);

    noise = noiseBuffer(1);

    // Zumbido da rede elétrica, proporcional à luz acesa.
    hum = ctx.createGain();
    hum.gain.value = 0;
    hum.connect(master);
    [[120, 0.7], [240, 0.2]].forEach(([freq, level]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = level;
      osc.connect(gain).connect(hum);
      osc.start();
    });
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.9, ctx.currentTime, 0.02);
}

export function setHum(amount) {
  if (hum) hum.gain.setTargetAtTime(Math.min(amount, 3) * 0.004, ctx.currentTime, 0.04);
}

function output(pan) {
  const node = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  if (node.pan) node.pan.value = pan;
  node.connect(master);
  node.connect(reverb);
  return node;
}

function envelope(out, at, level, decay) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  gain.connect(out);
  return gain;
}

function burst(out, at, { freq, q, level, decay, type = 'bandpass' }) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  src.buffer = noise;
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  src.connect(filter).connect(envelope(out, at, level, decay));
  src.start(at, Math.random() * 0.5, decay + 0.02);
}

function tone(out, at, { from, to = from, level, decay, type = 'sine' }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + decay);
  osc.connect(envelope(out, at, level, decay));
  osc.start(at);
  osc.stop(at + decay + 0.02);
}

/**
 * Interruptor de tecla macio: toque do contato, corpo "amadeirado" e um segundo
 * contato discreto (repique).
 */
export function playSwitch({ on = true, pan = 0, pitch = 1, volume = 1 } = {}) {
  if (!ctx) return;
  const out = output(pan);
  const t = ctx.currentTime + 0.005;
  const p = pitch * (on ? 1 : 0.8) * (0.98 + Math.random() * 0.04);
  const v = volume * (on ? 1 : 0.5);

  burst(out, t, { freq: 2100 * p, q: 1.8, level: 0.5 * v, decay: 0.022 });
  tone(out, t, { from: 190 * p, to: 92 * p, level: 0.42 * v, decay: 0.07 });
  tone(out, t, { from: 620 * p, to: 540 * p, level: 0.09 * v, decay: 0.09 });
  burst(out, t + 0.022, { freq: 1400 * p, q: 3, level: 0.22 * v, decay: 0.026 });
}

/** Interruptor de cordinha: leve catraca ao puxar e o "clac" duplo. */
export function playPullCord() {
  if (!ctx) return;
  const out = output(-0.6);
  const t = ctx.currentTime + 0.005;
  for (let i = 0; i < 3; i++) {
    burst(out, t + i * 0.016, { freq: 2600, q: 4, level: 0.1, decay: 0.01 });
  }
  playSwitch({ pan: -0.6, pitch: 0.75 });
  burst(out, t + 0.095, { freq: 1100, q: 2.5, level: 0.38, decay: 0.045 });
}

/** Fim de partida: o interruptor geral desliga e duas notas graves descem. */
export function playPowerDown() {
  if (!ctx) return;
  const out = output(0);
  const t = ctx.currentTime + 0.005;
  burst(out, t, { freq: 500, q: 1, level: 0.5, decay: 0.09, type: 'lowpass' });
  tone(out, t, { from: 120, to: 55, level: 0.4, decay: 0.3 });
  tone(out, t + 0.16, { from: 330, level: 0.11, decay: 0.5 });
  tone(out, t + 0.42, { from: 247, level: 0.11, decay: 0.8 });
}

/** Rodada concluída: cascata de cliques da esquerda para a direita. */
export function playCascade() {
  if (!ctx) return;
  for (let i = 0; i < 7; i++) {
    setTimeout(() => playSwitch({ pan: i / 3.5 - 0.85, pitch: 1 + i * 0.09, volume: 0.3 }), i * 70);
  }
}
