import type { Voice } from '../synth';

/** LAYERS' first sounds, in SOUND order: the movement, the flag, the body and the guns, to EJECT. */
export const GAME: Voice[][] = [
  [
    [2, 130, -3, 0.001, 0.005, 0.06, 0, 1, 0, 1, 0.7],
    [3, 8000, -1, 0.001, 0, 0.035, 0, 0.4, 0, 1, 0.45],
  ],
  [
    [3, 12000, 0, 0.001, 0, 0.03, 0, 0.5, 0, 1, 0.4],
    [2, 190, -3, 0.001, 0, 0.04, 0, 1, 0, 1, 0.3],
  ],
  [
    [3, 14000, 0, 0.015, 0.02, 0.09, 0.3, 0.18, 0, 1, 0.5],
    [2, 70, -2, 0.003, 0, 0.07, 0, 1, 0, 1, 0.3],
  ],
  [
    [3, 4000, 3.5, 0.03, 0.03, 0.2, 0, 0.25, 0, 1, 0.5],
    [2, 350, 1.2, 0.03, 0.02, 0.18, 0.02, 1, 0, 1, 0.12],
  ],
  [
    [3, 14000, -2.5, 0.008, 0.07, 0.2, 0.25, 0.3, 0, 1, 0.8],
    [3, 3500, 0.5, 0.01, 0.06, 0.2, 0, 0.12, 0, 1, 0.5],
  ],
  [
    [2, 70, -2.5, 0.001, 0.01, 0.2, 0, 1, 0, 1, 0.9],
    [3, 7000, -1, 0.001, 0, 0.09, 0, 0.25, 0, 1, 0.5],
  ],
  [
    [3, 6000, -1, 0.001, 0, 0.05, 0, 0.5, 0, 1, 0.7],
    [2, 160, -4, 0.001, 0, 0.07, 0, 1, 0, 1, 0.5],
  ],
  [
    [3, 5000, 0, 0.01, 0.04, 0.14, 0.5, 0.3, 0, 1, 0.5],
    [3, 2500, 0, 0.03, 0, 0.1, 0.4, 0.2, 0, 1, 0.3, 0.08],
  ],
  [
    [3, 20000, 0, 0.001, 2.1, 0.001, 0.25, 0.06, 0, 1, 1.2],
    [3, 20000, 0, 0.001, 2.1, 0.001, 0.35, 0.3, 0, 1, 0.3],
  ],
  [
    [3, 9000, 0, 0.001, 2.1, 0.001, 0.5, 0.4, 0, 1, 0.5],
    [3, 3000, 0, 0.001, 2.1, 0.001, 0.4, 0.2, 0, 1, 0.5],
  ],
  // TAKE: a square note that jumps a fifth, over a sine an octave up that comes in late.
  [
    [0, 392, 0, 0.003, 0.05, 0.08, 0, 0.35, 0.07, 1.5, 0.5],
    [2, 784, 0, 0.003, 0.03, 0.1, 0.01, 1, 0, 1, 0.3, 0.05],
  ],
  // DROP: a saw sliding down, and a rattle.
  [
    [1, 330, -2.2, 0.003, 0.04, 0.22, 0.04, 0.25, 0, 1, 0.45],
    [3, 2500, -1, 0.001, 0, 0.12, 0, 0.3, 0, 1, 0.4],
  ],
  // RETURN: a chime, a sine that jumps a fifth and a bell over it.
  [
    [2, 659, 0, 0.003, 0.06, 0.25, 0.015, 1, 0.09, 1.5, 0.5],
    [2, 1318, 0, 0.003, 0.03, 0.2, 0, 1, 0, 1, 0.2, 0.09],
  ],
  // CAPTURE: C, E, G in squares and a long C an octave up over a sine.
  [
    [0, 523, 0, 0.004, 0.07, 0.1, 0, 0.3, 0, 1, 0.4],
    [0, 659, 0, 0.004, 0.07, 0.1, 0, 0.3, 0, 1, 0.4, 0.11],
    [0, 784, 0, 0.004, 0.07, 0.1, 0, 0.3, 0, 1, 0.4, 0.22],
    [0, 1047, 0, 0.004, 0.2, 0.35, 0.008, 0.3, 0, 1, 0.5, 0.33],
    [2, 262, 0, 0.004, 0.25, 0.3, 0, 1, 0, 1, 0.35, 0.33],
  ],
  // TACKLE: a body hit, a sine thump falling fast under a crack of noise and a rustle of cloth.
  [
    [2, 120, -3, 0.001, 0.01, 0.24, 0, 1, 0, 1, 1],
    [3, 5000, -1.5, 0.001, 0, 0.09, 0, 0.35, 0, 1, 0.7],
    [3, 2200, 0, 0.01, 0.03, 0.16, 0.3, 0.15, 0, 1, 0.4, 0.03],
  ],
  // GRUNT: breath pushed out, a low saw dropping with a wobble, with a hiss of air.
  [
    [1, 170, -0.9, 0.012, 0.05, 0.17, 0.06, 0.2, 0, 1, 0.5],
    [3, 3000, 0, 0.01, 0.04, 0.14, 0.4, 0.12, 0, 1, 0.5],
  ],
  // LASER, a plasma shot that falls from the treble to the bass: a square and a saw a few hertz
  // apart diving from 2.4 kHz to under 200 Hz, their beating a flanger's sweep. Since the user,
  // 2026-12-12 (a feeling of power): a dry crack on its attack, a punch that falls in the chest, a
  // sub under it, and a short breath of noise after. Under 0.11 s: ten a second do not blur.
  // Since the user, 2026-12-15 (the plasma pistol's redesign, after a reference video): a deeper
  // thump in the sub, a wobbling plasma gurgle diving through the middle (900 to 500 Hz), and a
  // sizzle round 5 kHz over the dive.
  [
    [3, 9000, -2, 0.001, 0.003, 0.024, 0, 0.85, 0, 1, 0.8],
    [0, 2200, -36, 0.001, 0.012, 0.09, 0.05, 0.35, 0, 1, 0.24],
    [1, 2270, -36, 0.001, 0.012, 0.09, 0.05, 0.3, 0, 1, 0.2],
    [2, 900, -9, 0.001, 0.01, 0.06, 0.18, 1, 0, 1, 0.22],
    [2, 290, -9, 0.001, 0.005, 0.08, 0, 1, 0, 1, 0.45],
    [2, 52, -1, 0.002, 0.025, 0.08, 0, 1, 0, 1, 0.45],
    [3, 5200, -1, 0.002, 0.015, 0.05, 0, 0.45, 0, 1, 0.16],
    [3, 1600, -4, 0.004, 0.01, 0.07, 0, 0.12, 0, 1, 0.3, 0.008],
  ],
  // HIT, as in Quake 3: a short metallic ping, a sine at 1.7 kHz with an inharmonic overtone, decaying fast.
  [
    [2, 1700, 0, 0.001, 0, 0.13, 0, 1, 0, 1, 0.6],
    [2, 4700, 0, 0.001, 0, 0.05, 0, 1, 0, 1, 0.3],
    [2, 1790, 0, 0.001, 0, 0.09, 0, 1, 0, 1, 0.3],
  ],
  // HURT: a low thud and a breath.
  [
    [2, 110, -2.5, 0.002, 0.01, 0.2, 0, 1, 0, 1, 0.9],
    [3, 2500, 0, 0.02, 0.03, 0.17, 0.3, 0.12, 0, 1, 0.5, 0.04],
  ],
  // DOWN: the body falling, knees then trunk: two thumps, the second deeper, and a rustle of
  // the gear. No tone: the death cry is the voice over it.
  [
    [2, 90, -1.2, 0.002, 0.03, 0.3, 0, 1, 0, 1, 0.8],
    [2, 65, -1.5, 0.002, 0.04, 0.35, 0, 1, 0, 1, 0.9, 0.16],
    [3, 3000, 0, 0.01, 0, 0.3, 0.3, 0.1, 0, 1, 0.4, 0.12],
  ],
  // GUN: a click, a square rising and a shimmer over it.
  [
    [3, 5000, 0, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.5],
    [0, 260, 1.5, 0.005, 0.06, 0.12, 0, 0.25, 0, 1, 0.4, 0.02],
    [2, 1040, 0.5, 0.003, 0.03, 0.18, 0.01, 1, 0, 1, 0.25, 0.1],
  ],
  // PACK: three sines up an arpeggio.
  [
    [2, 523, 0, 0.003, 0.03, 0.1, 0, 1, 0, 1, 0.4],
    [2, 659, 0, 0.003, 0.03, 0.1, 0, 1, 0, 1, 0.4, 0.07],
    [2, 880, 0, 0.003, 0.05, 0.2, 0.01, 1, 0, 1, 0.45, 0.14],
  ],
  // DRY: the hammer on nothing.
  [
    [0, 190, -3, 0.001, 0, 0.04, 0, 0.6, 0, 1, 0.6],
    [3, 6000, 0, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.5],
  ],
  // SHING: a steel scrape rising, and the ring of the blade over it, three inharmonic partials.
  [
    [3, 6000, 1.5, 0.002, 0.04, 0.07, 0.2, 0.6, 0, 1, 0.5],
    [2, 3300, 0.05, 0.004, 0.02, 0.32, 0.012, 1, 0, 1, 0.3, 0.04],
    [2, 5250, 0, 0.003, 0, 0.22, 0, 1, 0, 1, 0.18, 0.04],
    [2, 7900, 0, 0.003, 0, 0.12, 0, 1, 0, 1, 0.1, 0.04],
  ],
  // SWISH: a noise sweep that rises, and a falling tail of it.
  [
    [3, 1800, 7, 0.07, 0, 0.09, 0, 0.5, 0, 1, 0.6],
    [3, 5000, -6, 0.01, 0, 0.12, 0.2, 0.3, 0, 1, 0.4, 0.08],
  ],
  // ZAP: a crackle of held noise that tears upward, a warbling buzz under it, a short ping and a sizzle.
  [
    [3, 900, 1.5, 0.001, 0.05, 0.14, 0.9, 1, 0, 1, 0.55],
    [1, 95, 0.6, 0.001, 0.07, 0.12, 0.6, 0.5, 0.05, 2, 0.35],
    [2, 2600, -4, 0.001, 0, 0.1, 0.3, 1, 0, 1, 0.25],
    [3, 7000, 0, 0.001, 0, 0.04, 0, 0.6, 0, 1, 0.3, 0.1],
  ],
  // SPLASH: a hiss of held noise falling fast, a bubble that chirps up twice, and a crackle.
  [
    [3, 8000, -3, 0.001, 0.02, 0.15, 0, 0.5, 0, 1, 0.6],
    [2, 500, 8, 0.002, 0.01, 0.05, 0, 1, 0.03, 1.5, 0.45, 0.01],
    [3, 1500, -1, 0.001, 0.03, 0.1, 0.9, 1, 0, 1, 0.3, 0.01],
  ],
  // BLAST: a square and a saw a few hertz apart diving from 900 Hz to under 50 Hz over half a
  // second, a rumble of noise falling with them, and a sub thump under it all.
  [
    [0, 900, -7, 0.002, 0.05, 0.5, 0.04, 0.3, 0, 1, 0.32],
    [1, 930, -7, 0.002, 0.05, 0.5, 0.04, 0.25, 0, 1, 0.26],
    [3, 600, -3, 0.002, 0.08, 0.45, 0, 0.15, 0, 1, 0.4],
    [2, 120, -2.5, 0.001, 0.05, 0.4, 0, 1, 0, 1, 0.5],
  ],
  // RAIL: a crackle of held noise that wavers, a 110 Hz mains buzz under it, a sharp snap on top.
  [
    [3, 1400, 1, 0.001, 0.04, 0.07, 0.9, 1, 0, 1, 0.5],
    [1, 110, 0, 0.001, 0.09, 0.03, 0.3, 0.6, 0, 1, 0.35],
    [3, 9000, -3, 0.001, 0, 0.03, 0, 0.8, 0, 1, 0.35],
  ],
  // HUM: a 60 Hz mains buzz, a sine an octave up, a faint fizz of held noise; held, to loop.
  [
    [1, 60, 0, 0.001, 2.1, 0.001, 0, 0.15, 0, 1, 0.3],
    [2, 120, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.25],
    [3, 3000, 0, 0.001, 2.1, 0.001, 0.4, 0.2, 0, 1, 0.15],
  ],
  // BUZZ, the Tesla gun's bolt held (the user, 2026-12-12: powerful lightning, from 110 Hz): a deep
  // growl, a saw at 55 Hz and a square 1.5 Hz off it beating, tanh rounding their sum's tops,
  // its octave as a sine for small speakers, and a fizz of held noise; held, to loop. TESLA_SNARL
  // is faded in over it as the bolt grips and the gun heats.
  [
    [1, 55, 0, 0.001, 2.1, 0.001, 0.03, 0.45, 0, 1, 0.45],
    [0, 56.5, 0, 0.001, 2.1, 0.001, 0, 0.3, 0, 1, 0.28],
    [2, 110, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.2],
    [3, 4000, 0, 0.001, 2.1, 0.001, 0.6, 0.25, 0, 1, 0.2],
  ],
  // EJECT: the latch, a falling square chip; the cell's hiss sliding out; its light dying, a sine falling.
  [
    [0, 320, -4, 0.001, 0, 0.035, 0, 0.6, 0, 1, 0.5],
    [3, 3000, -2, 0.005, 0.03, 0.1, 0, 0.5, 0, 1, 0.35, 0.02],
    [2, 900, -4, 0.003, 0.02, 0.2, 0, 1, 0, 1, 0.3, 0.01],
  ],
];
