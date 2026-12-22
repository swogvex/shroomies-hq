// The room's own small sounds (10-spec-room), made on the spot with Web Audio: no files, nothing from the artist.
// Off until the visitor turns them on. A quiet vinyl crackle underneath; clicks, pops and radio static on top.
let ctx: AudioContext | null = null;
let on = false;

/** `seconds` of sound from a function of the sample index. */
const buffer = (c: AudioContext, seconds: number, sample: (i: number) => number) => {
  const b = c.createBuffer(1, Math.round(c.sampleRate * seconds), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = sample(i);
  return b;
};

function crackle(c: AudioContext) {
  let pop = 0; // each speck of dust: a sudden tick that dies away in a few samples
  const src = c.createBufferSource();
  src.buffer = buffer(c, 6, () => {
    if (Math.random() < 14 / c.sampleRate) pop = (Math.random() * 2 - 1) * (Math.random() ** 3 * 0.9 + 0.1);
    pop *= -0.72;
    return pop + (Math.random() * 2 - 1) * 0.012;
  });
  src.loop = true;
  const gain = c.createGain();
  gain.gain.value = 0.14;
  src.connect(gain).connect(c.destination);
  src.start();
}

/** Called from the button's click, which is what lets the browser make sound. */
export function power(wanted: boolean) {
  on = wanted;
  if (on && !ctx) crackle((ctx = new AudioContext()));
  void (on ? ctx?.resume() : ctx?.suspend());
}
document.addEventListener('visibilitychange', () => {
  if (on) void (document.hidden ? ctx?.suspend() : ctx?.resume());
});

function noise(c: AudioContext, at: number, length: number, freq: [number, number], volume: number) {
  const src = c.createBufferSource();
  src.buffer = buffer(c, length, () => Math.random() * 2 - 1);
  const band = c.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(freq[0], at);
  band.frequency.exponentialRampToValueAtTime(freq[1], at + length);
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  src.connect(band).connect(gain).connect(c.destination);
  src.start(at);
}

export function fx(name: 'switch' | 'pop' | 'tune') {
  if (!on || !ctx) return;
  const now = ctx.currentTime;
  if (name === 'switch') {
    noise(ctx, now, 0.018, [2600, 1800], 0.5);
    noise(ctx, now + 0.045, 0.03, [1300, 700], 0.4);
  } else if (name === 'tune') noise(ctx, now, 0.28, [900 + Math.random() * 900, 2600], 0.16);
  else {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.07);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}
