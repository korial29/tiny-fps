// The guards' chief gone, beaten (the user, 2026-12-31: "he teleports as he is beaten"; then "less saturated, more science
// fiction"): a clean machine that folds space round him (fold.ts), no longer the halberds' torn current. A field gathers for a second, he
// falls in on himself in one deep drop of pitch, next to nothing, then a glitter that dies away. Every pitch moves all the time: no
// hum held, no note, no tune; nothing rings, nothing whines. Three of them, VANISH the one he has.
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
export const IMPLOSION: Fold = {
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

/** Phased: a beam that locks on him in pulses, each quicker, and takes him in three steps down. */
export const BEAM: Fold = {
  tones: [
    {
      // Each pulse starts over from below: a scan that closes in, not a scale.
      hz: [0, 0.27, 0.48, 0.64, 0.76, 0.85, 0.92].flatMap((t, i, all): Curve => {
        const top = 190 * 1.22 ** i;
        return [
          [t, 0.45 * top],
          [(all[i + 1] ?? 0.985) - 0.006, top],
        ];
      }),
      parts: [1, 0.6, 0.42, 0.3, 0.2, 0.12],
      apart: 0.009,
      vol: [0, 0.27, 0.48, 0.64, 0.76, 0.85, 0.92].flatMap((t, i, all): Curve => {
        const v = [0.06, 0.07, 0.08, 0.09, 0.12, 0.22, 0.36][i];
        const end = all[i + 1] ?? 0.985;
        return [
          [t, 0],
          [t + 0.7 * (end - t), v],
          [end - 0.004, 0],
        ];
      }),
    },
    drop(330, 120, 0.13, 0.7),
    ...[
      [0.13, 210, 72, 0.15, 0.85],
      [0.28, 140, 36, 0.36, 1],
    ].map(([late, from, to, secs, vol]): Tone => {
      const d = drop(from, to, secs, vol);
      const later = (c: Curve): Curve => c.map(([t, v]) => [t + late, v] as const);
      return { ...d, hz: later(d.hz), vol: later(d.vol) };
    }),
  ],
  washes: [
    {
      band: [
        [0, 700],
        [GATHERS, 1500],
      ],
      q: 0.7,
      comb: [
        [0, 1],
        [0.25, 5],
        [0.5, 0.8],
        [0.7, 4],
        [0.85, 0.6],
        [GATHERS, 3],
      ],
      vol: swell(0.2, 0.18),
    },
    drawn(1200, 160, 0.5, 0.28),
  ],
  grains: [
    {
      rate: gone([
        [0.72, 60],
        [1.75, 26],
      ]),
      hz: gone([
        [0.72, 2600],
        [1.75, 900],
      ]),
      spread: 0.3,
      secs: 0.025,
      glide: -0.6,
      vol: gone([
        [0.72, 0],
        [0.76, 0.2],
        [1.2, 0.11],
        [1.75, 0],
      ]),
    },
  ],
  glue: 0.2,
};

/** Shimmering: he comes apart in grains of light, drawn in as if played backwards, and what is left of them falls for longest. */
export const PARTICLES: Fold = {
  tones: [
    {
      hz: [
        [0, 42],
        [GATHERS, 105],
      ],
      parts: [1, 0.4, 0.15],
      apart: 0.02,
      vol: swell(0.3),
    },
    drop(190, 34, 0.42, 1),
  ],
  washes: [drawn(2600, 200, 0.3, 0.34)],
  grains: [
    {
      rate: [
        [0, 40],
        [0.7, 220],
        [GATHERS, 520],
      ],
      hz: [
        [0, 700],
        [GATHERS, 2000],
      ],
      spread: 0.9,
      secs: 0.09,
      glide: 0.7,
      back: true,
      vol: swell(0.34, 0.2),
    },
    // Those that go in with him.
    {
      rate: gone([
        [0, 600],
        [0.25, 80],
      ]),
      hz: gone([
        [0, 1900],
        [0.25, 500],
      ]),
      spread: 0.6,
      secs: 0.07,
      glide: -1.6,
      vol: gone([
        [0, 0],
        [0.01, 0.36],
        [0.25, 0],
      ]),
    },
    {
      rate: gone([
        [0.5, 160],
        [1.8, 16],
      ]),
      hz: gone([
        [0.5, 2900],
        [1.8, 1300],
      ]),
      spread: 0.8,
      secs: 0.04,
      glide: -0.9,
      vol: gone([
        [0.52, 0],
        [0.62, 0.2],
        [1.1, 0.1],
        [1.8, 0],
      ]),
    },
  ],
  glue: 0.2,
};

export const VANISH = IMPLOSION;
