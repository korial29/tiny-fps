// The infiltration's sounds rendered into samples (data.ts), for its chunk to bank (Audio.bank()): the
// wind joined into a loop, what is far with the walls' echo on it. No DOM, no Web Audio.
import { bandpass } from '../bandpass';
import { forge } from '../katana/forge';
import { render } from '../render';
import { SOUND } from '../sounds';
import { RATE, mulberry } from '../synth';
import { scream, seam } from '../voices';
import { BREAKS, BREAK_PEAK } from './breaks';
import {
  BARK,
  BARKS,
  CLOTH,
  DULL,
  EASE,
  ECHO,
  GATE,
  GEAR,
  HM,
  LAID,
  OWL,
  SIREN,
  SNIFF,
  STIFLE,
  WIND,
} from './data';

/** `s` brought to `peak`. */
const to = (s: Float32Array, peak: number) => {
  const top = s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return s.map(x => (x / top) * peak);
};

/** `s` as from afar: dulled, and the walls' answers after it. As loud at its peak. */
const far = (s: Float32Array): Float32Array => {
  const out = new Float32Array(s.length + Math.round(ECHO[ECHO.length - 1][0] * RATE));
  let low = 0;
  let peak = 0;
  for (let i = 0; i < s.length; i++) {
    low += (s[i] - low) * DULL;
    peak = Math.max(peak, Math.abs(s[i]));
    out[i] += low;
    for (const [late, share] of ECHO) {
      out[i + Math.round(late * RATE)] += low * share;
    }
  }
  return to(out, peak);
};

const wind = (): Float32Array => {
  const s = new Float32Array((WIND.secs + 1) * RATE);
  const rand = mulberry(290);
  // Two soft bands an octave or two apart, no whistle: a night's wind over walls.
  const [low, high] = [bandpass(RATE), bandpass(RATE)];
  for (let i = 0; i < s.length; i++) {
    const x = rand();
    s[i] = low(x, WIND.from, 0.6) + 0.5 * high(x, WIND.to, 0.5);
  }
  return to(seam(s, RATE), WIND.peak);
};

const dog = (): Float32Array => {
  const out = new Float32Array(Math.round((BARKS[BARKS.length - 1][0] + 0.3) * RATE));
  BARKS.forEach(([at, pitch, vol], n) => {
    const bark = scream({
      ...BARK,
      hz: BARK.hz.map(v => v * pitch) as typeof BARK.hz,
      seed: BARK.seed + n,
    });
    out.set(
      bark.map(x => x * vol),
      Math.round(at * RATE),
    );
  });
  return far(out);
};

/** The rotor's note: a soft-edged saw whose pitch and strength go with its speed. */
const siren = (): Float32Array => {
  const { turns, turn, low, high, tail, vol } = SIREN;
  const n = Math.round((turns * turn + tail) * RATE);
  const out = new Float32Array(n);
  let [phase, soft] = [0, 0];
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    // It is cranked up on each turn and let go; past the last one it runs down.
    const k = t < turns * turn ? Math.sin((Math.PI * t) / turn) ** 2 : 0;
    const left = Math.min(1, (n - i) / RATE / tail);
    phase = (phase + (low * (0.6 + 0.4 * left) + (high - low) * k) / RATE) % 1;
    soft += (1 - 2 * phase - soft) * 0.12;
    out[i] = soft * (0.3 + 0.7 * k) * Math.min(1, t / 0.12) * left ** 2;
  }
  return to(far(out), vol);
};

const MAKE: Record<number, () => Float32Array> = {
  [SOUND.NIGHT_WIND]: wind,
  [SOUND.NIGHT_OWL]: () => far(render(0, [OWL])),
  [SOUND.NIGHT_DOG]: dog,
  [SOUND.NIGHT_GATE]: () => far(render(0, [GATE])),
  [SOUND.NIGHT_HM]: () => scream(HM),
  [SOUND.NIGHT_SNIFF]: () => forge(SNIFF, 295),
  [SOUND.NIGHT_SIREN]: siren,
  [SOUND.NIGHT_EASE]: () => far(render(0, [EASE])),
  [SOUND.NIGHT_CLOTH]: () => to(forge(CLOTH, 298), 0.5),
  [SOUND.NIGHT_STIFLE]: () => scream(STIFLE),
  [SOUND.NIGHT_LAID]: () => forge(LAID, 300),
  [SOUND.NIGHT_GEAR]: () => to(forge(GEAR, 301), 0.5),
};

for (const [id, blow] of Object.entries(BREAKS)) {
  MAKE[+id] = () => to(forge(blow, +id), BREAK_PEAK);
}

/** The infiltration's sounds. */
export const NIGHT_SOUNDS = Object.keys(MAKE).map(Number);
export const nightSamples = (id: number): Float32Array => MAKE[id]();
