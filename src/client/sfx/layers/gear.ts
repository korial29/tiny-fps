import type { Voice } from '../synth';

/** LAYERS from CLICK to DEATH: the reload, the katana, the vehicles and the cries. */
export const GEAR: Voice[][] = [
  // CLICK: the new cell slapped home (the user, 2026-11-09: a click): the palm's dull slap, a hard
  // sharp tick with a bright metal chip, a knock, then the latch's smaller tick.
  [
    [3, 900, -1, 0.001, 0.005, 0.05, 0, 0.3, 0, 1, 0.5],
    [3, 9000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.8],
    [0, 2400, -2, 0.001, 0, 0.012, 0, 0.6, 0, 1, 0.4],
    [0, 520, -3, 0.001, 0, 0.03, 0, 0.6, 0, 1, 0.5],
    [3, 7000, 0, 0.001, 0, 0.02, 0, 0.6, 0, 1, 0.55, 0.04],
  ],
  // POP: a thump that kicks up, the hiss of the seal let go, the ring of the spring, a fizz.
  [
    [2, 110, 3, 0.002, 0.02, 0.08, 0, 1, 0, 1, 0.6],
    [3, 2000, 4, 0.002, 0.05, 0.15, 0, 0.6, 0, 1, 0.45],
    [2, 1800, 0, 0.002, 0, 0.25, 0.02, 1, 0, 1, 0.25, 0.03],
    [3, 8000, -2, 0.001, 0.02, 0.1, 0.8, 0.8, 0, 1, 0.2, 0.05],
  ],
  // SCREW: a turn of the wrist, three ratchet ticks over the rub of the thread.
  [
    [3, 9000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.6],
    [3, 9000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.55, 0.05],
    [3, 9000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.5, 0.1],
    [3, 2500, 0, 0.02, 0.08, 0.05, 0, 0.3, 0, 1, 0.25],
  ],
  // BOOT: the click of the gun's button (combat.ts plays it at the press, PRESS, the first time),
  // then a whine that rises two octaves, a sine over it, and a soft beep once it is up.
  [
    [3, 5000, 0, 0.001, 0.004, 0.025, 0, 0.6, 0, 1, 0.4],
    [1, 180, 2.2, 0.05, 0.25, 0.2, 0.02, 0.25, 0, 1, 0.3],
    [2, 360, 2.2, 0.05, 0.25, 0.2, 0, 1, 0, 1, 0.22],
    [2, 1760, 0, 0.003, 0.04, 0.05, 0, 1, 0, 1, 0.35, 0.45],
  ],
  // LASE: deep in the bass (the user, 2026-11-08): a sub sine thump falling from 75 Hz, a muffled
  // square punch from 160 Hz, a saw an octave under it, and a dull thud of low-passed noise; 75 ms,
  // for 20 a second.
  [
    [2, 75, -3, 0.001, 0.015, 0.06, 0, 1, 0, 1, 0.8],
    [0, 160, -5, 0.001, 0.008, 0.05, 0, 0.2, 0, 1, 0.5],
    [1, 80, -3, 0.001, 0.01, 0.05, 0, 0.2, 0, 1, 0.4],
    [3, 500, -2, 0.001, 0, 0.025, 0, 0.15, 0, 1, 0.3],
  ],
  // HISS (the user, 2026-11-08): a pop of the valve, steam hissing out and dying within the second, a
  // kettle's whistle sliding down under it, wavering.
  [
    [3, 1500, -2, 0.001, 0, 0.05, 0, 0.7, 0, 1, 0.45],
    [3, 7000, -0.5, 0.02, 0.35, 0.55, 0, 0.7, 0, 1, 0.5],
    [2, 2900, -0.6, 0.05, 0.4, 0.4, 0.05, 1, 0, 1, 0.22, 0.03],
  ],
  // IGNITE (the user, 2026-11-09: the katana lights up, it is no light saber): the click of the
  // button on the hilt, then the edge's current: three crackles of bright noise and an electric
  // buzz rising a little, dying in half a second.
  [
    [3, 5000, 0, 0.001, 0.004, 0.025, 0, 0.6, 0, 1, 0.4],
    [3, 7000, -1, 0.001, 0.01, 0.04, 0, 0.6, 0, 1, 0.4, 0.01],
    [3, 6000, -1, 0.001, 0.01, 0.04, 0, 0.6, 0, 1, 0.35, 0.07],
    [3, 8000, -1, 0.001, 0.01, 0.05, 0, 0.6, 0, 1, 0.3, 0.15],
    [0, 110, 0.6, 0.01, 0.15, 0.3, 0.3, 0.3, 0, 1, 0.3, 0.01],
  ],
  // CHARGE (the user, 2026-11-09): a sine at 330 Hz with a quick vibrato, a soft saw an octave under
  // it, a fizz of held noise; held, to loop, its pitch raised with the charge.
  [
    [2, 330, 0, 0.001, 2.1, 0.001, 0.25, 1, 0, 1, 0.3],
    [1, 165, 0, 0.001, 2.1, 0.001, 0.1, 0.3, 0, 1, 0.2],
    [3, 5000, 0, 0.001, 2.1, 0.001, 0.5, 0.2, 0, 1, 0.1],
  ],
  // ENGINE: a muffled saw at 49 Hz, the motor; its whine two octaves up and a turbine's whistle a
  // twelfth over that, both wavering; a breath of held noise; held, to loop. Each tone is a quarter
  // turn late where seam() joins the end to the start, so the loop keeps its level through the join.
  [
    [1, 49.08, 0, 0.001, 2.1, 0.001, 0, 0.12, 0, 1, 0.36],
    [2, 195.93, 0, 0.001, 2.1, 0.001, 0.004, 1, 0, 1, 0.2],
    [2, 588.04, 0, 0.001, 2.1, 0.001, 0.003, 1, 0, 1, 0.07],
    [3, 6000, 0, 0.001, 2.1, 0.001, 0.3, 0.15, 0, 1, 0.25],
  ],
  // THUD: the body coming down on its springs, a deep sine thump; the dampers bottoming, a muffled
  // square knock; the dust thrown up; and the springs' creak as they push back, late.
  [
    [2, 85, -2.2, 0.001, 0.02, 0.3, 0, 1, 0, 1, 1],
    [0, 130, -3, 0.001, 0.01, 0.11, 0, 0.2, 0, 1, 0.6],
    [3, 3500, -1.5, 0.001, 0.01, 0.18, 0, 0.3, 0, 1, 0.45],
    [2, 300, -0.9, 0.01, 0.03, 0.2, 0.08, 1, 0, 1, 0.12, 0.07],
  ],
  // SKID: grit under the tyres, two bands of held noise that waver, the lower one the louder; held, to loop.
  [
    [3, 2600, 0, 0.001, 2.1, 0.001, 0.6, 0.35, 0, 1, 0.4],
    [3, 700, 0, 0.001, 2.1, 0.001, 0.45, 0.25, 0, 1, 0.5],
  ],
  // INHALE: air drawn in through a mask, a soft band of noise swelling and rising a little, the
  // regulator's thin hiss over it; under a second.
  [
    [3, 1600, 0.5, 0.32, 0.12, 0.38, 0.2, 0.16, 0, 1, 0.6],
    [3, 6500, 0.3, 0.3, 0.1, 0.4, 0.3, 0.45, 0, 1, 0.16],
  ],
  // EXHALE: the breath let out, lower and quicker to start, falling; the valve's hiss, and a faint
  // rasp of the throat under it.
  [
    [3, 1100, -0.5, 0.07, 0.18, 0.55, 0.25, 0.14, 0, 1, 0.65],
    [3, 4500, -0.4, 0.07, 0.14, 0.55, 0.3, 0.4, 0, 1, 0.2],
    [0, 95, -0.3, 0.05, 0.12, 0.4, 0.1, 0.06, 0, 1, 0.1],
  ],
  // DOOR: the seals' hiss, a bright noise falling, and the servo, a muffled saw rising over 0.3 s.
  [
    [3, 6500, -1.2, 0.01, 0.1, 0.28, 0, 0.5, 0, 1, 0.5],
    [1, 140, 1.6, 0.02, 0.22, 0.1, 0.05, 0.15, 0, 1, 0.3],
  ],
  // SHUT: the servo falling, a softer hiss, and the panels' thump at the end, a low sine.
  [
    [1, 300, -1.8, 0.02, 0.32, 0.1, 0.05, 0.15, 0, 1, 0.3],
    [3, 5000, -0.8, 0.02, 0.2, 0.25, 0, 0.35, 0, 1, 0.3],
    [2, 90, -2, 0.001, 0.02, 0.16, 0, 1, 0, 1, 0.8, 0.42],
  ],
  // HULL: a shot on plate: a crack of bright noise, the plate's ring (two squares a fifth apart,
  // falling a little) and a dull knock under it.
  [
    [3, 6000, -2, 0.001, 0.005, 0.04, 0, 0.7, 0, 1, 0.45],
    [0, 520, -0.4, 0.001, 0.02, 0.16, 0, 0.25, 0, 1, 0.3],
    [0, 780, -0.4, 0.001, 0.01, 0.12, 0, 0.2, 0, 1, 0.2],
    [2, 140, -2.5, 0.001, 0.01, 0.09, 0, 1, 0, 1, 0.6],
  ],
  // ARC: a spit of current: three snaps of bright held noise that waver, over a short mains buzz.
  [
    [3, 7000, -1, 0.001, 0.008, 0.02, 0.9, 0.8, 0, 1, 0.4],
    [3, 9000, -2, 0.001, 0.006, 0.02, 0.9, 0.8, 0, 1, 0.35, 0.04],
    [3, 5000, 1, 0.001, 0.01, 0.03, 0.9, 0.7, 0, 1, 0.35, 0.085],
    [1, 100, 0, 0.001, 0.1, 0.03, 0.4, 0.5, 0, 1, 0.22],
  ],
  // WRECK: the vehicle blowing up: a crack, a long rumble of low noise falling, a sub thump that
  // dives, and torn metal, a saw falling through two octaves.
  [
    [3, 9000, -4, 0.001, 0.01, 0.07, 0, 0.9, 0, 1, 0.6],
    [3, 500, -2, 0.003, 0.2, 0.7, 0, 0.12, 0, 1, 0.9],
    [2, 95, -1.6, 0.001, 0.1, 0.75, 0, 1, 0, 1, 0.9],
    [1, 420, -2.4, 0.004, 0.1, 0.5, 0.06, 0.2, 0, 1, 0.3, 0.03],
  ],
  // CRUMBLE: the wreck falling apart: a fizz of bright noise swelling then dying, grit under it,
  // and a thin tone sliding down as it goes.
  [
    [3, 8000, -0.6, 0.15, 0.3, 0.5, 0.5, 0.5, 0, 1, 0.4],
    [3, 1800, -1, 0.05, 0.3, 0.55, 0.7, 0.3, 0, 1, 0.4],
    [2, 1400, -2, 0.1, 0.2, 0.6, 0.05, 1, 0, 1, 0.1],
  ],
  // BLASTER: the sound of a struck guy wire, a chirp that falls fast: a square and a saw a few
  // tens of hertz apart diving three octaves from 1.9 kHz with a little vibrato, their beating
  // its shimmer; a thin sine zing diving from 5 kHz over the start; a click of noise as it leaves.
  [
    [0, 1900, -9, 0.001, 0.02, 0.2, 0.05, 0.25, 0, 1, 0.34],
    [1, 1960, -9.5, 0.001, 0.02, 0.18, 0.04, 0.2, 0, 1, 0.3],
    [2, 5200, -16, 0.001, 0.005, 0.08, 0, 1, 0, 1, 0.3],
    [3, 9000, -3, 0.001, 0.004, 0.025, 0, 0.6, 0, 1, 0.25],
  ],
  // JET: a jet's roar, two bands of held noise, the lower the louder; a turbine's whine and its
  // shaft's hum, tones a quarter turn late where seam() joins the end to the start (as the
  // engine's), so the loop keeps its level; held, to loop.
  [
    [3, 420, 0, 0.001, 2.1, 0.001, 0.4, 0.12, 0, 1, 0.6],
    [3, 3200, 0, 0.001, 2.1, 0.001, 0.5, 0.3, 0, 1, 0.22],
    [2, 879.74, 0, 0.001, 2.1, 0.001, 0, 1, 0, 1, 0.1],
    [1, 55.07, 0, 0.001, 2.1, 0.001, 0, 0.1, 0, 1, 0.3],
  ],
  // CRASH: a deep thump that dives, a crunch of noise falling, torn plate (two squares a tritone
  // apart, falling) and a rattle of debris, late.
  [
    [2, 75, -2, 0.001, 0.04, 0.4, 0, 1, 0, 1, 1],
    [3, 1500, -2, 0.002, 0.08, 0.35, 0.3, 0.3, 0, 1, 0.7],
    [0, 340, -1.5, 0.002, 0.05, 0.3, 0.08, 0.2, 0, 1, 0.3],
    [0, 480, -1.5, 0.002, 0.04, 0.25, 0.08, 0.2, 0, 1, 0.22],
    [3, 5000, -1, 0.01, 0.1, 0.3, 0.8, 0.5, 0, 1, 0.3, 0.12],
  ],
  // PAIN: an "ugh" pushed out, 210 Hz falling, the 3rd and 5th harmonics making an "uh", a puff of breath.
  [
    [1, 210, -1.4, 0.006, 0.05, 0.2, 0.025, 0.22, 0, 1, 0.42],
    [2, 630, -1.4, 0.006, 0.05, 0.2, 0.025, 1, 0, 1, 0.3],
    [2, 1050, -1.4, 0.006, 0.04, 0.16, 0.025, 1, 0, 1, 0.14],
    [3, 2500, 0, 0.004, 0.02, 0.12, 0.4, 0.15, 0, 1, 0.4],
  ],
  // DEATH: a voice of its own, scream(); render() never reads this.
  [],
];
