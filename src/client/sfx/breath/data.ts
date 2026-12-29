// The breath taken as the head comes out of the water after a dive (the user, 2026-12-29), forged as
// the katana's air is (katana/forge.ts): INHALE and EXHALE are a mask's, dull and even; this one is an
// open mouth's, its noise through the bands a wide open throat lets by. Between a man's and a woman's,
// as only breath is heard: no voice in it.
import type { Air, Blow, Partial } from '../katana/forge';

/** The breath let out starts here, seconds: the lungs full, held for a moment. */
const OUT = 0.6;

/** Drops running off the hair and the chin: [seconds, hz, volume], a tick on the water and its bubble, never evenly apart. */
const DROPS: [number, number, number][] = [
  [0.06, 1500, 0.09],
  [0.17, 2150, 0.05],
  [0.215, 1180, 0.07],
  [0.41, 1760, 0.05],
  [0.56, 1320, 0.09],
  [0.64, 2350, 0.05],
  [0.85, 1610, 0.06],
  [1.05, 1240, 0.045],
];

export const GASPING: Blow = {
  air: [
    // The mouth torn open: the air rushes in at once and keeps on, the lips' wet edge on it.
    [1150, 1500, 1700, 1.1, 0, 0.045, 0.62, 2.3, 0.2],
    [3600, 4800, 4200, 1.2, 0.004, 0.025, 0.16, 0.55, 0.4],
    // The intake, "hhaah": the mouth's bands climb as the chest fills, then the throat shuts on it.
    [620, 860, 720, 2.6, 0.01, 0.34, 0.16, 3.4, 0.3],
    [1250, 1640, 1450, 3.5, 0.01, 0.36, 0.15, 2.8, 0.3],
    [2500, 3000, 2800, 3, 0.02, 0.36, 0.14, 1.5, 0.3],
    [4200, 5600, 5000, 1.5, 0.04, 0.35, 0.12, 0.5],
    // The throat rasping under it, uneven.
    [380, 480, 400, 3.5, 0.03, 0.28, 0.2, 2.4, 0.95],
    // Let out: shorter, lower, falling, "hah".
    [780, 700, 460, 2.2, OUT, 0.07, 0.5, 2.9, 0.25],
    [1400, 1250, 900, 2.8, OUT, 0.07, 0.46, 1.8, 0.25],
    [2700, 2500, 2000, 2.5, OUT, 0.06, 0.36, 0.7],
    ...DROPS.map(([late, hz, vol]): Air => [
      hz * 3,
      hz * 2.6,
      hz * 2,
      1.5,
      late,
      0.001,
      0.012,
      vol * 7,
    ]),
  ],
  steel: DROPS.map(([late, hz, vol]): Partial => [hz, 7, late + 0.006, 0.003, 0.05, vol]),
};
