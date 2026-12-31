// The guards' chief gone, beaten (the user, 2026-12-31: "he teleports as he is beaten"; then "less saturated, more science
// fiction"): a clean machine that folds space round him (fold.ts), no longer the halberds' torn current. A field gathers for a second, he
// falls in on himself in one deep drop of pitch, next to nothing, then a glitter that dies away. Every pitch moves all the time: no
// hum held, no note, no tune; nothing rings, nothing whines. The user's choice of three, 2026-12-31.
import type { Curve } from '../current';
import type { Fold, Tone, Wash } from './fold';

/** Seconds the field gathers for before he is gone: the sound starts that long before it. */
export const GATHERS = 1;
/** `c`, its times counted from the moment he is gone. */
const gone = (c: Curve): Curve => c.map(([t, v]) => [t + GATHERS, v] as const);
/** The field's level: under his last word, which ends 0.1 s before he is gone, then up at once, and shut. */
const swell = (v: number, early = 0.3): Curve => [
  [0, 0],
  [0.3, early * 0.5 * v],
  [0.75, early * v],
  [0.9, Math.max(early, 0.45) * v],
  [0.975, v],
  [GATHERS, 0],
];
/** Him falling in: `from` to `to` Hz in `secs`, the whole weight of it, soft at both ends. */
const drop = (from: number, to: number, secs: number, vol: number): Tone => ({
  hz: gone([
    [0, from],
    [secs * 0.35, from * (to / from) ** 0.62],
    [secs, to],
  ]),
  // Its harmonics are for speakers with no lows.
  parts: [1, 0.45, 0.22, 0.1],
  vol: gone([
    [0, 0],
    [0.008, vol],
    [secs * 0.4, 0.8 * vol],
    [secs, 0],
  ]),
});
/** The air that goes in with him. */
const drawn = (from: number, to: number, secs: number, vol: number): Wash => ({
  band: gone([
    [0, from],
    [secs, to],
  ]),
  q: 0.7,
  comb: gone([
    [0, 0.4],
    [secs, 5],
  ]),
  vol: gone([
    [0, 0],
    [0.006, vol],
    [secs * 0.35, 0.4 * vol],
    [secs, 0],
  ]),
});

/** Smooth: a field that climbs three octaves, pulsing ever faster, and one long clean fall. */
export const VANISH: Fold = {
  tones: [
    {
      hz: [
        [0, 55],
        [0.6, 120],
        [GATHERS, 460],
      ],
      parts: [1, 0.5, 0.3, 0.16],
      apart: 0.013,
      vol: swell(0.42),
      pulse: {
        hz: [
          [0, 5],
          [GATHERS, 26],
        ],
        depth: 0.6,
      },
    },
    drop(270, 36, 0.5, 1),
  ],
  washes: [
    {
      band: [
        [0, 240],
        [GATHERS, 2100],
      ],
      q: 0.8,
      comb: [
        [0, 7],
        [GATHERS, 0.5],
      ],
      vol: swell(0.2),
    },
    drawn(1700, 110, 0.42, 0.55),
  ],
  grains: [
    {
      rate: gone([
        [0.6, 260],
        [1.7, 30],
      ]),
      hz: gone([
        [0.6, 2900],
        [1.7, 1700],
      ]),
      spread: 0.7,
      secs: 0.022,
      glide: -1.1,
      vol: gone([
        [0.58, 0],
        [0.64, 0.26],
        [1.1, 0.15],
        [1.7, 0],
      ]),
    },
  ],
  glue: 0.2,
};
