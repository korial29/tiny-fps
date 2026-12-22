// A landing barge heard (docs/ASSAULT.md "The barges"; the user, 2026-12-22: "a motor noise and a
// ramp that opens brutally"): each sound's voices (synth.ts Voice), and how the landing's chunk
// plays them (assault/barge/wake.ts). Synthesised like the game's other sounds, no recording.
import type { Voice } from '../synth';

/** A tone's pitch that turns a quarter more than whole turns over the engine's loop (seam(): 2.002 s), as the rover's (layers/gear.ts). */
const turn = (k: number) => Math.round(((k + 0.25) / 2.002) * 100) / 100;

/**
 * BARGE_ENGINE: a big marine diesel, held, to loop: its firing, a muffled square at about 37 Hz
 * with a saw an octave up; two saws a 3 Hz beat apart round 110 Hz, the throb of its cylinders;
 * a rumble of low held noise, the wash along the hull over it, and a turbocharger's thin whine.
 */
export const ENGINE: Voice[] = [
  [0, turn(73), 0, 0.001, 2.1, 0.001, 0, 0.05, 0, 1, 0.26],
  [1, turn(146), 0, 0.001, 2.1, 0.001, 0, 0.15, 0, 1, 0.16],
  [1, turn(219), 0, 0.001, 2.1, 0.001, 0, 0.2, 0, 1, 0.11],
  [1, turn(225), 0, 0.001, 2.1, 0.001, 0, 0.2, 0, 1, 0.11],
  [3, 400, 0, 0.001, 2.1, 0.001, 0, 0.08, 0, 1, 0.32],
  [3, 3000, 0, 0.001, 2.1, 0.001, 0.4, 0.25, 0, 1, 0.06],
  [2, turn(1500), 0, 0.001, 2.1, 0.001, 0.003, 1, 0, 1, 0.025],
];

/**
 * The seconds from the ramp's release to its crash on the sand: when the drawn ramp first reaches
 * it (assault/barge/motion.ts rampAt(), back() over DROP at 1). A number here, not worked out from
 * the barge's data, which would split the barge's model out of Landfall's chunk into one it shares
 * with this one; the test (barge.test.ts) holds it to the motion.
 */
export const SLAM = 0.797;

/** A link of a chain paying out through its hawse, `late` s after the release. */
const link = (late: number, vol: number): Voice => [
  3,
  6000,
  0,
  0.001,
  0.004,
  0.03,
  0,
  0.55,
  0,
  1,
  vol,
  late,
];

/**
 * BARGE_RAMP: the bow ramp dropped open, brutal: the latch knocked off with a ping of the steel,
 * the chains rattling out faster as it falls, the hinge groaning; then at SLAM the crash, a crack,
 * a boom diving into the sub-bass, the ramp's steel ringing, the sand's thud and the surf thrown
 * up; and the clunk of its rebound settling.
 */
export const RAMP: Voice[] = [
  // The release.
  [3, 3500, 0, 0.001, 0.01, 0.07, 0, 0.6, 0, 1, 0.6],
  [0, 620, -2, 0.001, 0.01, 0.12, 0, 0.3, 0, 1, 0.35],
  [2, 1330, 0, 0.001, 0.005, 0.35, 0.002, 1, 0, 1, 0.16],
  [2, 2071, 0, 0.001, 0.005, 0.25, 0.002, 1, 0, 1, 0.08],
  // The chains, each link sooner than the last, and the hinge's groan.
  ...[0.08, 0.2, 0.3, 0.39, 0.46, 0.52, 0.57, 0.61, 0.65, 0.69, 0.72, 0.75].map((t, i) =>
    link(t, 0.18 + 0.025 * i),
  ),
  [1, 95, 0.7, 0.12, 0.45, 0.15, 0.01, 0.08, 0, 1, 0.22, 0.05],
  // The crash.
  [3, 5000, 0, 0.001, 0.01, 0.12, 0, 0.7, 0, 1, 0.9, SLAM],
  [2, 62, -1.2, 0.001, 0.08, 0.7, 0, 1, 0, 1, 1, SLAM],
  [2, 38, -0.4, 0.003, 0.1, 0.9, 0, 1, 0, 1, 0.7, SLAM],
  [1, 147, -0.1, 0.001, 0.02, 0.9, 0.004, 0.2, 0, 1, 0.35, SLAM],
  [2, 431, -0.05, 0.001, 0.01, 0.95, 0.003, 1, 0, 1, 0.18, SLAM],
  [2, 1093, 0, 0.001, 0.01, 0.7, 0.002, 1, 0, 1, 0.1, SLAM],
  [3, 500, -1, 0.002, 0.05, 0.5, 0, 0.12, 0, 1, 0.9, SLAM],
  [3, 2200, -0.3, 0.03, 0.15, 0.75, 0.5, 0.35, 0, 1, 0.4, SLAM + 0.02],
  // The rebound.
  [0, 180, -1, 0.001, 0.01, 0.15, 0, 0.2, 0, 1, 0.25, SLAM + 0.17],
];

/**
 * The engine as the landing's chunk plays it: full while the barge runs in, spun down over `spin`
 * s from its grounding (its pitch falling to `low` of its own), silent on the sand, revved up again
 * over `rev` s from `start` s after the grounding (the ramp raised, it backs off: AWAY in
 * assault/barge/data.ts) and full on its way off.
 */
export const THROTTLE = { spin: 1.4, low: 0.55, start: 2.6, rev: 1 };

/**
 * The engine's fall with distance: full within `near` m (a rider on the deck, its stack a few
 * metres aft), 6 dB less each time the distance doubles past it, fading out from `fade` to `far`
 * m: a diesel carries over the water further than a placed sound's 80 m (audio.ts RANGE).
 */
export const HEARD = { near: 8, fade: 120, far: 160 };

/** Where on a barge each is heard, metres from its turning point (PIVOT): the stack aft and up, the ramp's foot ahead. */
export const STACK_AT = { aft: 7.7, up: 1.2 };
export const RAMP_AT = { ahead: 4.3, up: 0.3 };
