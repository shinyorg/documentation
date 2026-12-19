// Procedural synthwave track, 120 BPM, A minor. Writes music.wav
const fs = require('fs');
const SR = 44100, DUR = 86, N = SR * DUR;
const BPM = 120, BEAT = 60 / BPM, BAR = BEAT * 4;
const L = new Float32Array(N), R = new Float32Array(N);

const midi = m => 440 * Math.pow(2, (m - 69) / 12);
// Am  F  C  G   (2 bars each)
const prog = [
  [57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67],
];
const roots = [45, 41, 48, 43];
const chordAt = t => Math.floor(t / (BAR * 2)) % 4;

// sections (seconds)
const KICK_IN = 6, HAT_IN = 12, ARP_IN = 24, BASS_IN = 4, DROP_OUT = 78;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;

const env = (t, a, d) => t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d);
const saw = p => 2 * (p - Math.floor(p + 0.5));

// ---- pad (detuned saws, low-passed) ----
{
  let lpL = 0, lpR = 0;
  const det = [-0.11, -0.04, 0.05, 0.12];
  const ph = new Float64Array(64);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const c = prog[chordAt(t)];
    let sl = 0, sr = 0, k = 0;
    for (const n of c) for (let d = 0; d < det.length; d++) {
      const f = midi(n) * Math.pow(2, det[d] / 12);
      ph[k] = (ph[k] + f / SR) % 1;
      const s = saw(ph[k]);
      if (d % 2) sl += s; else sr += s;
      k++;
    }
    // filter opens over the intro
    const open = Math.min(1, 0.15 + t / 10) * (t > DROP_OUT ? Math.max(0.35, 1 - (t - DROP_OUT) / 6) : 1);
    const a = 0.02 + 0.10 * open;
    lpL += a * (sl - lpL); lpR += a * (sr - lpR);
    // side-chain duck on kick
    let duck = 1;
    if (t >= KICK_IN && t < DROP_OUT) { const bt = t % BEAT; duck = 0.45 + 0.55 * Math.min(1, bt / 0.22); }
    const fadeIn = Math.min(1, t / 2.5), fadeOut = t > DUR - 3 ? Math.max(0, (DUR - t) / 3) : 1;
    const g = 0.022 * duck * fadeIn * fadeOut;
    L[i] += lpL * g; R[i] += lpR * g;
  }
}

// ---- kick ----
const kick = (t0, gain = 0.9) => {
  const s0 = Math.floor(t0 * SR); let ph = 0;
  for (let j = 0; j < SR * 0.45 && s0 + j < N; j++) {
    const t = j / SR;
    const f = 45 + 110 * Math.exp(-t * 28);
    ph += f / SR;
    const v = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 7) * gain + (j < 60 ? rnd() * 0.3 * (1 - j / 60) : 0);
    L[s0 + j] += v * 0.55; R[s0 + j] += v * 0.55;
  }
};
for (let t = KICK_IN; t < DROP_OUT - 0.01; t += BEAT) kick(t);
kick(DROP_OUT + BEAT * 2, 1.1); // final hit

// ---- clap on 2 & 4 ----
for (let t = KICK_IN + BAR * 2 + BEAT; t < DROP_OUT; t += BEAT * 2) {
  const s0 = Math.floor(t * SR); let bp = 0, lp = 0;
  for (let j = 0; j < SR * 0.25 && s0 + j < N; j++) {
    const tt = j / SR; const n = rnd();
    lp += 0.35 * (n - lp); bp = n - lp;
    const e = Math.exp(-tt * 18) * (tt < 0.03 ? (Math.floor(tt / 0.01) % 2 ? 0.6 : 1) : 1);
    L[s0 + j] += bp * e * 0.16; R[s0 + j] += bp * e * 0.16;
  }
}

// ---- hats (offbeat 8ths + 16th ghosts) ----
for (let t = HAT_IN; t < DROP_OUT; t += BEAT / 4) {
  const step = Math.round((t - HAT_IN) / (BEAT / 4)) % 4;
  const g = step === 2 ? 0.11 : (t > ARP_IN ? 0.035 : 0);
  const s0 = Math.floor(t * SR); let prev = 0;
  const pan = step === 2 ? 0.5 : (step === 1 ? 0.3 : 0.7);
  for (let j = 0; g > 0 && j < SR * 0.06 && s0 + j < N; j++) {
    const n = rnd(); const hp = n - prev; prev = n;
    const v = hp * Math.exp(-j / SR * 60) * g;
    L[s0 + j] += v * (1 - pan) * 2 * 0.5; R[s0 + j] += v * pan * 2 * 0.5;
  }
}

// ---- bass (8ths, octave pump) ----
{
  let ph = 0, lp = 0;
  for (let i = Math.floor(BASS_IN * SR); i < N; i++) {
    const t = i / SR; if (t > DROP_OUT) break;
    const r = roots[chordAt(t)];
    const e8 = (t - BASS_IN) % (BEAT / 2);
    const idx = Math.floor((t - BASS_IN) / (BEAT / 2)) % 2;
    const f = midi(r - 12 + (idx ? 12 : 0));
    ph = (ph + f / SR) % 1;
    const s = saw(ph);
    const cut = 0.04 + 0.25 * Math.exp(-e8 * 14);
    lp += cut * (s - lp);
    const v = lp * env(e8, 0.004, 0.18) * 0.32 * Math.min(1, (t - BASS_IN) / 2);
    L[i] += v; R[i] += v;
  }
}

// ---- arp (16ths, triangle-ish, ping-pong delay) ----
{
  const dl = Math.floor(BEAT * 0.75 * SR);
  const bufL = new Float32Array(N), bufR = new Float32Array(N);
  const pattern = [0, 1, 2, 3, 2, 1, 3, 2];
  for (let t = ARP_IN, k = 0; t < DROP_OUT; t += BEAT / 4, k++) {
    const c = prog[chordAt(t)];
    const n = c[pattern[k % pattern.length]] + 12;
    const f = midi(n), s0 = Math.floor(t * SR);
    let ph = 0;
    for (let j = 0; j < SR * 0.2 && s0 + j < N; j++) {
      ph = (ph + f / SR) % 1;
      const tri = 1 - 4 * Math.abs(ph - 0.5);
      const v = (tri * 0.7 + Math.sin(2 * Math.PI * ph * 2) * 0.3) * env(j / SR, 0.003, 0.07) * 0.06;
      bufL[s0 + j] += v; bufR[s0 + j] += v;
    }
  }
  for (let i = 0; i < N; i++) {
    // ping-pong: dry centre, first echo right, second echo left
    L[i] += bufL[i] + (i >= 2 * dl ? bufL[i - 2 * dl] * 0.2 : 0);
    R[i] += bufR[i] + (i >= dl ? bufR[i - dl] * 0.35 : 0);
  }
}

// ---- risers into the drops (noise sweep) ----
const riser = (start, len, g = 0.12) => {
  let lp = 0;
  for (let i = Math.floor(start * SR); i < (start + len) * SR && i < N; i++) {
    const p = (i / SR - start) / len;
    const n = rnd(); lp += (0.02 + 0.5 * p * p) * (n - lp);
    const v = (n - lp) * p * p * g;
    L[i] += v * (0.5 + 0.5 * Math.sin(p * 20)); R[i] += v * (0.5 - 0.5 * Math.sin(p * 20));
  }
};
riser(4, 2, 0.18);
riser(22, 2, 0.08);
riser(DROP_OUT - 2, 2, 0.12);

// ---- impact shimmer at the logo / drops ----
const shimmer = (t0, g) => {
  const s0 = Math.floor(t0 * SR);
  for (let j = 0; j < SR * 3 && s0 + j < N; j++) {
    const t = j / SR; let v = 0;
    for (const m of [81, 88, 93, 100]) v += Math.sin(2 * Math.PI * midi(m) * t + m);
    v *= Math.exp(-t * 1.6) * g * 0.25;
    L[s0 + j] += v; R[s0 + j] += v * 0.9;
  }
};
shimmer(0.6, 0.05); shimmer(KICK_IN, 0.05); shimmer(DROP_OUT + BEAT * 2, 0.06);

// ---- master: soft clip + normalize ----
let peak = 0;
for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.2); R[i] = Math.tanh(R[i] * 1.2); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const norm = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(L[i] * norm * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(R[i] * norm * 32767), 46 + i * 4);
}
fs.writeFileSync(__dirname + '/music.wav', buf);
console.log('music.wav written, peak', peak.toFixed(2));
