// The typewriter's key (the user, 2026-12-16: muffled, low and discreet, like a typewriter heard
// through a wall, in place of the first 8-bit square blip): a dull thud of the type bar on the
// platen under a soft low-passed click, synthesised at run time in a few variants, played at a
// slightly different pitch each time, at the game's effects volume (the events bus and the
// master of the Options menu's mix), silent when muted.
import { LEVELS, gain } from '../../../src/client/sfx/audio';
import { savedMute } from '../../../src/client/sfx/mute';
import { RATE, mulberry } from '../../../src/client/sfx/synth';

/** The key's tuned numbers. */
export const KEY = {
  /** Seconds of the whole sound. */
  length: 0.07,
  /** The thud: a sine falling from `hz` to `to` Hz, fading with this time constant (s). */
  thud: { hz: 170, to: 105, decay: 0.016, amp: 0.7 },
  /** The click: noise through two one-pole low-passes at `cut` Hz, this decay (s) and loudness. */
  click: { cut: 1400, decay: 0.0035, amp: 0.9 },
  /** The bar falling back: a softer click this many seconds later. */
  back: { at: 0.032, amp: 0.25 },
  /** The peak the sound is scaled to, under the effects' level: discreet. */
  peak: 0.32,
  /** Variants built, one picked at random for each key. */
  variants: 4,
  /** The pitch's spread either way, as a playback rate. */
  spread: 0.06,
} as const;
/** The events' bus, in LEVELS' order, and the master. */
const EVENTS = 5;
const MASTER = 7;

/** One key's samples at RATE, from a seed: thud, click and the bar's softer return. */
export const keystroke = (seed: number): Float32Array => {
  const { length, thud, click, back, peak } = KEY;
  const out = new Float32Array(Math.round(length * RATE));
  const noise = mulberry(seed);
  // One-pole low-pass coefficient for the click's cut.
  const a = 1 - Math.exp((-2 * Math.PI * click.cut) / RATE);
  const backAt = Math.round(back.at * RATE);
  let [l1, l2, phase] = [0, 0, 0];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * (thud.to + (thud.hz - thud.to) * Math.exp(-t / 0.02))) / RATE;
    const body = Math.sin(phase) * Math.exp(-t / thud.decay) * Math.min(1, t / 0.0015) * thud.amp;
    const tb = i >= backAt ? (i - backAt) / RATE : -1;
    const env =
      Math.exp(-t / click.decay) * click.amp +
      (tb >= 0 ? Math.exp(-tb / click.decay) * back.amp : 0);
    l1 += a * (noise() * env - l1);
    l2 += a * (l1 - l2);
    out[i] = body + l2 * 3;
  }
  let max = 0;
  for (const v of out) {
    max = Math.max(max, Math.abs(v));
  }
  // The last 3 ms fade to silence, so no key ends on a click of its own.
  const tail = Math.round(0.003 * RATE);
  for (let i = 0; i < out.length; i++) {
    out[i] *= (peak / (max || 1)) * Math.min(1, (out.length - i) / tail);
  }
  return out;
};

/** The key's gain: the effects' level, or 0 when the game's sound is muted. */
export const blipLevel = (): number => (savedMute() ? 0 : gain(LEVELS[EVENTS] + LEVELS[MASTER]));

export const createBlip = () => {
  let ctx: AudioContext | undefined;
  let buffers: AudioBuffer[] = [];
  return {
    play() {
      const level = blipLevel();
      if (!level) {
        return;
      }
      try {
        ctx ??= new AudioContext();
        if (ctx.state == 'suspended') {
          void ctx.resume();
        }
        if (!buffers.length) {
          for (let v = 0; v < KEY.variants; v++) {
            const samples = keystroke(v + 1);
            const b = ctx.createBuffer(1, samples.length, RATE);
            b.getChannelData(0).set(samples);
            buffers.push(b);
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buffers[Math.floor(Math.random() * buffers.length)]!;
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * KEY.spread;
        const g = ctx.createGain();
        g.gain.value = level;
        src.connect(g).connect(ctx.destination);
        src.start();
      } catch {
        // No Web Audio: the text types in silence.
      }
    },
    destroy() {
      void ctx?.close().catch(() => {});
      ctx = undefined;
      buffers = [];
    },
  };
};
