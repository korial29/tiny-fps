import type { Voice } from '../synth';

/** LAYERS from HARPOON to HUNTER_GROWL: the Hunter's weapons, vision and voice. */
export const HUNTER: Voice[][] = [
  // HER_DEATH, GROAN, HER_GROAN: voices of their own, scream(); render() never reads these.
  [],
  [],
  [],
  // HARPOON (the user, 2026-11-24: darker, more menacing): a dull pneumatic snap, a heavy thud
  // of the launcher kicking, the cable's growl as two low saws a few hertz apart beat against
  // each other while falling, and a dark rush of air after the bolt.
  [
    [3, 1800, -2, 0.001, 0, 0.05, 0, 0.3, 0, 1, 0.4],
    [2, 72, -2, 0.001, 0.02, 0.2, 0, 1, 0, 1, 0.8],
    [1, 145, -0.7, 0.002, 0.03, 0.3, 0.08, 0.14, 0, 1, 0.32, 0.01],
    [1, 149, -0.7, 0.002, 0.03, 0.3, 0.08, 0.14, 0, 1, 0.28, 0.01],
    [3, 900, -1.2, 0.01, 0.03, 0.24, 0, 0.12, 0, 1, 0.38, 0.02],
  ],
  // HUNTER_PAIN: an original guttural chirr, metallic clicks over a low rasp.
  [
    [3, 2600, -1.5, 0.001, 0.02, 0.16, 0.25, 0.18, 0, 1, 0.42],
    [1, 150, 1.1, 0.012, 0.05, 0.2, 0.15, 0.12, 0, 1, 0.4],
    [0, 1700, 0, 0.001, 0, 0.018, 0, 0.45, 0, 1, 0.24, 0.065],
  ],
  // HUNTER_DEATH: an unvoiced shriek climbing into a descending, broken growl.
  [
    [3, 4200, 0.9, 0.015, 0.13, 0.32, 0.35, 0.12, 0, 1, 0.45],
    [1, 95, 1.7, 0.04, 0.18, 0.38, 0.18, 0.11, 0, 1, 0.5],
    [2, 520, -1.5, 0.03, 0.08, 0.28, 0.22, 0.18, 0, 1, 0.3, 0.12],
  ],
  // HUNTER_TAUNT: three dry clicks, a bent metallic call, and a low answering pulse.
  [
    [0, 2200, 0, 0.001, 0, 0.014, 0, 0.4, 0, 1, 0.28],
    [0, 3100, 0, 0.001, 0, 0.013, 0, 0.4, 0, 1, 0.24, 0.075],
    [0, 1900, 0, 0.001, 0, 0.015, 0, 0.4, 0, 1, 0.28, 0.15],
    [1, 190, 1.4, 0.025, 0.1, 0.25, 0.12, 0.16, 0, 1, 0.35, 0.17],
    [2, 720, -0.8, 0.015, 0.05, 0.2, 0.2, 0.2, 0, 1, 0.3, 0.2],
  ],
  // HUNTER_BLADE_DRAW, timed on the blades sliding out (BLADE_EXTEND, 0.3 s; the user,
  // 2026-11-24: a sound as they unfold, the first was too faint to be one): two ratchet teeth, a
  // loud rising scrape of steel on steel all the way out with a whine under it, then each blade's
  // hard locking click as it reaches its stop, the bracer's thunk, and a ring of two partials.
  [
    [0, 1750, -1.8, 0.001, 0, 0.018, 0, 0.35, 0, 1, 0.34],
    [0, 2100, 0, 0.001, 0, 0.012, 0, 0.35, 0, 1, 0.26, 0.03],
    [3, 6000, 1.4, 0.02, 0.19, 0.05, 0, 0.3, 0, 1, 0.42, 0.04],
    [1, 620, 2.4, 0.02, 0.18, 0.05, 0.1, 0.22, 0, 1, 0.26, 0.05],
    [0, 2600, 0, 0.001, 0, 0.018, 0, 0.35, 0, 1, 0.42, 0.29],
    [0, 2250, 0, 0.001, 0, 0.018, 0, 0.35, 0, 1, 0.36, 0.315],
    [2, 130, -1.6, 0.001, 0.01, 0.1, 0, 0.4, 0, 1, 0.5, 0.29],
    [2, 3400, -0.2, 0.001, 0, 0.36, 0.02, 1, 0, 1, 0.16, 0.3],
    [2, 5080, -0.2, 0.001, 0, 0.26, 0.02, 1, 0, 1, 0.09, 0.3],
  ],
  // HUNTER_BLADE_SHEATHE: a clipped latch, a short descending slide and a dull bracer thunk.
  [
    [0, 2300, 0, 0.001, 0, 0.018, 0, 0.3, 0, 1, 0.28],
    [1, 1450, -2.1, 0.003, 0.01, 0.08, 0.1, 0.22, 0, 1, 0.3, 0.015],
    [2, 125, -1.5, 0.002, 0.015, 0.09, 0, 0.3, 0, 1, 0.48, 0.065],
  ],
  // HUNTER_BLADE_SWISH: a filtered metallic rasp with a bent, airy whistle above it.
  [
    [3, 7600, -2.2, 0.002, 0, 0.12, 0, 0.17, 0, 1, 0.42],
    [1, 2100, -2.8, 0.004, 0.012, 0.13, 0.2, 0.24, 0, 1, 0.24],
    [2, 980, 2.8, 0.006, 0.008, 0.095, 0.1, 0.2, 0, 1, 0.2, 0.018],
  ],
  // HUNTER_BLADE_HIT: a low, compact strike under two bright, uneven metal ticks.
  [
    [2, 105, -2.3, 0.001, 0.012, 0.16, 0, 0.5, 0, 1, 0.75],
    [3, 6400, -1, 0.001, 0, 0.055, 0, 0.22, 0, 1, 0.52],
    [1, 1350, -1.9, 0.001, 0.008, 0.12, 0.1, 0.3, 0, 1, 0.32, 0.016],
    [0, 2900, 0, 0.001, 0, 0.013, 0, 0.35, 0, 1, 0.25, 0.038],
  ],
  // HUNTER_DISC_THROW: a blade cutting the air (the user, 2026-11-24: sharper): a bright hiss of
  // air torn open, falling fast, a thinner body under it and a high steel whistle bending down.
  [
    [3, 9500, -2.6, 0.002, 0.012, 0.15, 0, 0.55, 0, 1, 0.48],
    [3, 4200, -1.6, 0.008, 0.02, 0.16, 0, 0.3, 0, 1, 0.28, 0.008],
    [2, 3400, -1.9, 0.002, 0.012, 0.17, 0.06, 1, 0, 1, 0.16],
  ],
  // HUNTER_DISC_RETURN: an inward-bending whistle with two short locator clicks.
  [
    [1, 690, 2.5, 0.005, 0.025, 0.2, 0.25, 0.18, 0, 1, 0.26],
    [2, 1040, 2.1, 0.006, 0.02, 0.18, 0.16, 0.16, 0, 1, 0.23, 0.018],
    [0, 2250, 0, 0.001, 0, 0.014, 0, 0.35, 0, 1, 0.2, 0.045],
    [0, 2850, 0, 0.001, 0, 0.014, 0, 0.35, 0, 1, 0.18, 0.11],
  ],
  // HUNTER_DISC_CATCH: the disc slapped into the palm (the user, 2026-11-24: a dull, light knock):
  // a clap in the low mids (2026-11-24: neither boomy nor sharp): two bursts of dull noise 8 ms
  // apart, as palms meet, over a short body at 210 Hz; then the metal of the disc in the
  // gauntlet (the user, 2026-11-24): two inharmonic partials ringing briefly.
  [
    [3, 1100, -1, 0.001, 0, 0.045, 0, 0.2, 0, 1, 0.55],
    [3, 950, -1, 0.001, 0, 0.06, 0, 0.18, 0, 1, 0.45, 0.008],
    [2, 210, -1.5, 0.001, 0.004, 0.06, 0, 0.5, 0, 1, 0.45],
    [2, 2380, -0.1, 0.001, 0.004, 0.22, 0.02, 1, 0, 1, 0.16, 0.004],
    [2, 3710, -0.1, 0.001, 0.002, 0.14, 0.02, 1, 0, 1, 0.1, 0.004],
  ],
  // HUNTER_LOCK: three rising finder pulses resolve into a steady confirmation tone.
  [
    [0, 720, 0.5, 0.001, 0, 0.035, 0, 0.3, 0, 1, 0.24],
    [0, 980, 0.5, 0.001, 0, 0.035, 0, 0.3, 0, 1, 0.25, 0.095],
    [0, 1320, 0.5, 0.001, 0, 0.04, 0, 0.3, 0, 1, 0.34, 0.19],
    [2, 1760, 0, 0.006, 0.035, 0.15, 0.08, 0.2, 0, 1, 0.2, 0.255],
  ],
  // HUNTER_LASER (the user, 2026-11-29: frightening, powerful): a charge screaming up for 40 ms,
  // then a hard crack, a sub boom diving from 62 Hz and held, a growl of two detuned saws an
  // octave down beating as they fall, a square's grunt, a shriek falling away over them like a
  // beast's, and a long dark rumble rolling off.
  [
    [1, 420, 5, 0.002, 0.03, 0.01, 0.05, 0.25, 0, 1, 0.22],
    [3, 3000, -1.5, 0.001, 0, 0.08, 0, 0.3, 0, 1, 0.55, 0.035],
    [2, 62, -1.1, 0.002, 0.1, 0.75, 0, 1, 0, 1, 1, 0.035],
    [1, 82, -0.6, 0.004, 0.1, 0.6, 0.04, 0.1, 0, 1, 0.45, 0.035],
    [1, 85, -0.6, 0.004, 0.1, 0.6, 0.04, 0.1, 0, 1, 0.4, 0.035],
    [0, 165, -1.5, 0.001, 0.02, 0.26, 0.1, 0.12, 0, 1, 0.24, 0.035],
    [0, 1250, -2.4, 0.002, 0.03, 0.34, 0.12, 0.3, 0, 1, 0.1, 0.04],
    [3, 320, -0.8, 0.02, 0.1, 0.8, 0, 0.05, 0, 1, 0.5, 0.06],
  ],
  // HARPOON_RELOAD: the next bolt sliding home (the user, 2026-11-25: a very short slide and a
  // brief click): a quick hiss of steel on steel for 0.2 s, rising a little, one thin partial in
  // it; as it seats (0.23 s in: harpoonFeed() takes 0.2 of the 1.3 s reload) one dry click.
  [
    [3, 6000, 0.8, 0.02, 0.13, 0.05, 0, 0.3, 0, 1, 0.3],
    [2, 3100, 0.5, 0.02, 0.12, 0.05, 0.05, 1, 0, 1, 0.04],
    [0, 2600, -2, 0.001, 0, 0.012, 0, 0.6, 0, 1, 0.45, 0.23],
    [3, 9000, 0, 0.001, 0, 0.018, 0, 0.7, 0, 1, 0.3, 0.23],
    [2, 320, -2, 0.001, 0, 0.04, 0, 1, 0, 1, 0.22, 0.23],
  ],
  // HUNTER_FLASH: a flash unit's whine charging up in 80 ms, then its pop: a burst of bright noise,
  // a low thump under it and an electric zap falling away.
  [
    [1, 900, 6, 0.01, 0.06, 0.015, 0, 0.3, 0, 1, 0.2],
    [2, 2400, 4, 0.01, 0.05, 0.02, 0, 1, 0, 1, 0.12],
    [3, 9000, -2, 0.001, 0.01, 0.2, 0, 0.5, 0, 1, 0.6, 0.08],
    [2, 170, -3, 0.001, 0.01, 0.14, 0, 1, 0, 1, 0.55, 0.08],
    [0, 3200, -2.5, 0.001, 0, 0.14, 0.1, 0.3, 0, 1, 0.22, 0.085],
  ],
  // HEARTBEAT: one beat of a slow heart (65 a minute), its lub then its dub 0.27 s later, each a
  // deep falling thump with a duller knock over it; a silent voice holds the loop to 0.92 s.
  [
    [2, 58, -1.2, 0.006, 0.03, 0.15, 0, 1, 0, 1, 0.95],
    [2, 120, -2, 0.003, 0.01, 0.08, 0, 1, 0, 1, 0.45],
    [3, 260, 0, 0.004, 0.015, 0.07, 0, 0.12, 0, 1, 0.5],
    [2, 66, -1.4, 0.005, 0.02, 0.13, 0, 1, 0, 1, 0.75, 0.27],
    [2, 135, -2, 0.003, 0.01, 0.06, 0, 1, 0, 1, 0.35, 0.27],
    [2, 1, 0, 0.01, 0.9, 0.01, 0, 1, 0, 1, 0],
  ],
  // STATIC: a voice of its own, radio(); render() never reads this.
  [],
  // HUNTER_TRACK: each click a 700 Hz square burst of 27 ms, low-passed, over a tick of noise;
  // the breath of noise 0.28 s in.
  [
    ...[0, 0.075, 0.15].flatMap((late): Voice[] => [
      [0, 700, 0, 0.001, 0.012, 0.014, 0, 0.35, 0, 1, 0.45, late],
      [3, 7000, 0, 0.001, 0, 0.012, 0, 0.5, 0, 1, 0.22, late],
    ]),
    [3, 5000, 0, 0.05, 0.06, 0.08, 0, 0.25, 0, 1, 0.2, 0.28],
  ],
  // HUNTER_SEEK: 2 s, looped (seam()) like the others. Each tone flanked by two 65 Hz off, the hum's buzz (their
  // beat); the 1500 Hz one beats with 1507 Hz at 7 Hz, the hum's slow sway.
  [
    [2, 1507, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.3],
    [2, 1442, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.13],
    [2, 1572, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.13],
    [2, 1500, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.08],
    [2, 1217, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.15],
    [2, 1152, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.07],
    [2, 1282, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.07],
  ],
  // HARPOON_HIT: a hard crack, a deep thump under it, a dull burst of debris and the bolt's steel
  // ringing briefly.
  [
    [3, 9000, -2, 0.001, 0, 0.04, 0, 0.6, 0, 1, 0.55],
    [2, 95, -2.5, 0.001, 0.015, 0.16, 0, 1, 0, 1, 0.8],
    [3, 1200, -1, 0.001, 0.01, 0.12, 0, 0.2, 0, 1, 0.45],
    [2, 2650, -0.2, 0.001, 0.005, 0.2, 0.03, 1, 0, 1, 0.14, 0.004],
    [2, 4100, -0.2, 0.001, 0.003, 0.12, 0.03, 1, 0, 1, 0.08, 0.004],
  ],
  // HARPOON_OPEN, timed on the unfolding (HARPOON_DRAW, 1.1 s, eased: slow, fast, slow): a catch
  // let go, then the slide and the stock grinding out over 0.85 s, the grit and a low motor-like saw
  // rising as they gather speed, six ratchet teeth along the way, and at 0.98 s the lock: a hard
  // double clack, a deep thud of the parts meeting their stops and a short ring of the tube.
  [
    [0, 2200, -1.5, 0.001, 0, 0.02, 0, 0.35, 0, 1, 0.3],
    [3, 4800, 0.6, 0.12, 0.6, 0.18, 0, 0.18, 0, 1, 0.3, 0.06],
    [1, 160, 1.1, 0.12, 0.6, 0.16, 0.08, 0.15, 0, 1, 0.26, 0.06],
    ...[0.22, 0.36, 0.48, 0.6, 0.71, 0.81].map((late): Voice => [
      0,
      1900,
      0,
      0.001,
      0,
      0.012,
      0,
      0.3,
      0,
      1,
      0.18,
      late,
    ]),
    [0, 2500, -2, 0.001, 0, 0.018, 0, 0.55, 0, 1, 0.42, 0.98],
    [0, 1700, -2, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.34, 1.02],
    [2, 110, -2.5, 0.001, 0.015, 0.14, 0, 1, 0, 1, 0.7, 0.98],
    [2, 2100, -0.2, 0.001, 0.02, 0.3, 0.03, 1, 0, 1, 0.12, 0.99],
    [2, 3350, -0.2, 0.001, 0.01, 0.2, 0.03, 1, 0, 1, 0.06, 0.99],
  ], // HUNTER_CLICKS: fourteen throat clicks speeding up then slowing, each a dry square tick with a
  // grain of noise, alternately higher and lower, over a gurgling 85 Hz saw that rises and falls.
  [
    ...[
      0, 0.07, 0.13, 0.18, 0.225, 0.265, 0.3, 0.335, 0.37, 0.41, 0.455, 0.505, 0.565, 0.635,
    ].flatMap((late, i): Voice[] => [
      [0, i % 2 ? 1250 : 1650, -1, 0.001, 0.004, 0.016, 0, 0.3, 0, 1, 0.34, late],
      [3, 6000, 0, 0.001, 0, 0.01, 0, 0.45, 0, 1, 0.18, late],
    ]),
    [1, 85, 0.4, 0.04, 0.45, 0.2, 0.3, 0.12, 0, 1, 0.3, 0.02],
    [3, 420, 0, 0.05, 0.4, 0.2, 0, 0.08, 0, 1, 0.2, 0.02],
  ],
];
