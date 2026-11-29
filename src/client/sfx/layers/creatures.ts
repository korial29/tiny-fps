import type { Voice } from '../synth';

/** LAYERS from AMMO to HER_GROAN: the pickups, the strike and the xenomorph. */
export const CREATURES: Voice[][] = [
  // AMMO: two clacks of metal, and a square blip that steps up a fifth.
  [
    [3, 7000, 0, 0.001, 0, 0.025, 0, 0.6, 0, 1, 0.55],
    [3, 4500, 0, 0.001, 0, 0.03, 0, 0.5, 0, 1, 0.5, 0.07],
    [0, 392, 0, 0.003, 0.05, 0.07, 0, 0.3, 0.06, 1.5, 0.35, 0.03],
  ],
  // ARMOR: a low saw rising through a filter, a fifth ringing over it, a high shimmer.
  [
    [1, 110, 2, 0.01, 0.15, 0.25, 0, 0.25, 0, 1, 0.45],
    [2, 660, 0, 0.02, 0.12, 0.35, 0.02, 1, 0.12, 1.5, 0.3, 0.05],
    [2, 1320, 0.3, 0.02, 0.1, 0.4, 0.015, 1, 0, 1, 0.18, 0.1],
  ],
  // ALARM: a klaxon, two tones down a fourth, twice.
  [
    [0, 880, 0, 0.01, 0.16, 0.04, 0, 0.35, 0.2, 0.75, 0.45],
    [0, 880, 0, 0.01, 0.16, 0.04, 0, 0.35, 0.2, 0.75, 0.45, 0.42],
  ],
  // STRIKE: saws diving out of the sky, a roar of noise and a deep boom under them.
  [
    [1, 2400, -2.5, 0.01, 0.3, 0.5, 0.04, 0.5, 0, 1, 0.3],
    [1, 1800, -2, 0.02, 0.25, 0.55, 0.05, 0.4, 0, 1, 0.25, 0.08],
    [3, 3000, -1.5, 0.01, 0.3, 0.5, 0, 0.3, 0, 1, 0.45, 0.1],
    [2, 70, -1, 0.005, 0.15, 0.6, 0, 1, 0, 1, 0.7, 0.15],
  ],
  // XENO_HISS: breath forced through teeth, bright then dull, over a wobbling growl in the chest.
  [
    [3, 9000, 0, 0.08, 0.35, 0.35, 0, 0.5, 0, 1, 0.45],
    [3, 3000, 0, 0.1, 0.3, 0.35, 0.3, 0.15, 0, 1, 0.3],
    [1, 85, 0, 0.1, 0.3, 0.3, 0.12, 0.08, 0, 1, 0.35],
  ],
  // SHRIEK: a scream rising then torn off, a saw and a square a fifth up shaking over a rasp.
  [
    [1, 900, 0.7, 0.01, 0.14, 0.3, 0.06, 0.35, 0, 1, 0.35],
    [0, 1350, 0.7, 0.01, 0.12, 0.28, 0.07, 0.2, 0, 1, 0.14],
    [3, 6000, 0.3, 0.005, 0.12, 0.25, 0.4, 0.4, 0, 1, 0.35],
    [2, 1800, 0.7, 0.01, 0.1, 0.25, 0.08, 1, 0, 1, 0.12],
  ],
  // CLAW: a swipe that cuts the air high and fast, then the claws' tips clicking together.
  [
    [3, 16000, -2, 0.004, 0.02, 0.1, 0, 0.6, 0, 1, 0.45],
    [3, 9000, 0, 0.001, 0, 0.02, 0, 0.9, 0, 1, 0.35, 0.05],
    [3, 7000, 0, 0.001, 0, 0.02, 0, 0.9, 0, 1, 0.25, 0.08],
  ],
  // STING: the tail whipping through the air and cracking at the end, a dull thump in it.
  [
    [3, 14000, -3, 0.002, 0.01, 0.12, 0, 0.7, 0, 1, 0.55],
    [2, 500, -4, 0.002, 0, 0.1, 0, 1, 0, 1, 0.3],
    [3, 4000, 0, 0.001, 0, 0.05, 0, 0.8, 0, 1, 0.45, 0.1],
  ],
  // XENO_PAIN: a short screech dropping away, a saw and a square shaking over a hiss.
  [
    [1, 700, -1, 0.005, 0.05, 0.18, 0.1, 0.3, 0, 1, 0.35],
    [0, 1050, -1, 0.005, 0.04, 0.16, 0.1, 0.2, 0, 1, 0.12],
    [3, 5000, 0, 0.005, 0.05, 0.15, 0.4, 0.3, 0, 1, 0.35],
  ],
  // XENO_DEATH (the user, 2026-11-16: a big roar): a deep growl swelling over a sub's rumble, a
  // rasp of breath all through it, and a screech torn out of it and falling away.
  [
    [1, 90, 0.5, 0.06, 0.42, 0.45, 0.15, 0.12, 0, 1, 0.4],
    [1, 270, 0.5, 0.06, 0.42, 0.45, 0.15, 0.2, 0, 1, 0.2],
    [2, 50, 0.3, 0.03, 0.4, 0.5, 0, 1, 0, 1, 0.35],
    [3, 2200, 0, 0.08, 0.42, 0.42, 0.5, 0.25, 0, 1, 0.35],
    [1, 640, -0.9, 0.05, 0.22, 0.35, 0.1, 0.3, 0, 1, 0.25, 0.28],
  ],
  // CHITIN (the user, 2026-11-16: dry chitin clicks, wet organic friction, heavy impacts on stone):
  // the claws' tips clicking down one after another, a dull thump of the weight into the stone with
  // its grit, then the wet pad sliding and sucking off the floor.
  [
    [0, 3800, 0, 0.001, 0, 0.006, 0, 0.5, 0, 1, 0.22],
    [0, 3100, 0, 0.001, 0, 0.005, 0, 0.5, 0, 1, 0.16, 0.017],
    [3, 9000, 0, 0.001, 0, 0.004, 0, 0.9, 0, 1, 0.18, 0.031],
    [2, 85, -3, 0.002, 0.01, 0.12, 0, 1, 0, 1, 0.6, 0.004],
    [3, 5000, -1, 0.001, 0, 0.04, 0, 0.35, 0, 1, 0.28, 0.004],
    [3, 2200, 1.5, 0.015, 0.02, 0.08, 0.6, 0.25, 0, 1, 0.3, 0.02],
    [2, 380, 3, 0.002, 0, 0.03, 0, 1, 0, 1, 0.1, 0.06],
  ],
  // ACID: a fizz crackling bright and wavering, over a dull sizzle that dies away.
  [
    [3, 18000, 0, 0.01, 0.3, 0.5, 0.6, 0.7, 0, 1, 0.3],
    [3, 3000, 0, 0.02, 0.2, 0.4, 0.3, 0.12, 0, 1, 0.3],
  ],
  // ROAR: a growl swelling up from the chest into a screech, a rasp of breath all through it.
  [
    [1, 110, 0.9, 0.08, 0.32, 0.42, 0.15, 0.12, 0, 1, 0.45],
    [1, 330, 0.9, 0.08, 0.32, 0.42, 0.15, 0.2, 0, 1, 0.2],
    [3, 2500, 0, 0.1, 0.3, 0.42, 0.5, 0.2, 0, 1, 0.4],
    [1, 700, 0.5, 0.05, 0.18, 0.35, 0.08, 0.3, 0, 1, 0.25, 0.2],
  ],
  // XENO_LAND: the whole weight hitting the stone, deeper and longer than a step, its plates
  // clattering against each other, and a wet slap of the pads spreading out.
  [
    [2, 60, -2.5, 0.002, 0.02, 0.22, 0, 1, 0, 1, 0.9],
    [3, 4500, -1, 0.001, 0, 0.08, 0, 0.3, 0, 1, 0.45],
    [0, 3600, 0, 0.001, 0, 0.006, 0, 0.5, 0, 1, 0.2, 0.012],
    [0, 2900, 0, 0.001, 0, 0.006, 0, 0.5, 0, 1, 0.18, 0.026],
    [0, 4200, 0, 0.001, 0, 0.005, 0, 0.5, 0, 1, 0.14, 0.041],
    [3, 1800, 1, 0.01, 0.04, 0.12, 0.6, 0.2, 0, 1, 0.35, 0.015],
  ],
  // SMASH: the fist's weight, a sine thump diving, a sharp crack and the skull giving in three
  // clicks of bright noise, then a wet splatter of wavering noise and a low squelch under it.
  [
    [2, 95, -3, 0.001, 0.01, 0.22, 0, 1, 0, 1, 1],
    [3, 7000, -2, 0.001, 0, 0.05, 0, 0.6, 0, 1, 0.7],
    [3, 9000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.4, 0.018],
    [3, 7500, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.32, 0.041],
    [3, 8500, 0, 0.001, 0, 0.01, 0, 0.8, 0, 1, 0.25, 0.066],
    [3, 1400, 1, 0.01, 0.06, 0.28, 0.7, 0.2, 0, 1, 0.6, 0.03],
    [1, 230, -2, 0.005, 0.03, 0.14, 0.3, 0.25, 0, 1, 0.3, 0.025],
  ],
];
