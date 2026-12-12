/** Sound for the jobs, made on the spot with Web Audio (no files). One mute switch for all of them. */
let ac: AudioContext | null = null, muted = false;
export function setMuted(m: boolean) { muted = m; }
function ctx(): AudioContext | null {
  if (muted) return null;
  try { ac ??= new AudioContext(); if (ac.state === "suspended") void ac.resume(); return ac; } catch { return null; }
}
export function tone(freq: number, secs: number, type: OscillatorType = "square", vol = 0.06, delay = 0, slideTo = 0) {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + secs);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + secs);
}
/** a burst of filtered noise: gunshots, thumps, hiss */
export function noise(secs: number, vol: number, cutoff: number, delay = 0) {
  const a = ctx(); if (!a) return;
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * secs), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = "lowpass"; f.frequency.value = cutoff; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + delay);
}
export const FX = {
  shot: () => { noise(0.2, 0.4, 1600); tone(110, 0.2, "sine", 0.28, 0, 38); },
  perfect: () => { tone(988, 0.08, "triangle", 0.1); tone(1480, 0.12, "triangle", 0.09, 0.06); },
  good: () => tone(784, 0.1, "triangle", 0.09),
  bad: () => tone(130, 0.28, "sawtooth", 0.11, 0, 80),
  stage: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, "square", 0.05, i * 0.08)),
  over: () => [330, 247, 165].forEach((f, i) => tone(f, 0.3, "sawtooth", 0.09, i * 0.22)),
  click: () => tone(1200, 0.03, "square", 0.04),
  work: () => { noise(0.06, 0.2, 3000); noise(0.06, 0.2, 3000, 0.12); },
  done: () => { tone(660, 0.07, "square", 0.06); tone(990, 0.12, "square", 0.06, 0.07); },
  alarm: () => { tone(880, 0.14, "square", 0.08); tone(660, 0.14, "square", 0.08, 0.16); },
  horn: () => { tone(220, 0.35, "sawtooth", 0.09); tone(277, 0.35, "sawtooth", 0.07); },
};
