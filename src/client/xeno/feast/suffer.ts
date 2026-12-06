// The executions' victim's own small motions, over his kneel (prey.ts): he winces as the blow comes,
// folds over it, his hips going down after his chest; he rocks on his knee, catches himself, his
// breath catches; he is pushed by the hand on his head and pulled by the blade as it comes out.
import { JOINT as J, axis, mul } from '../../rig';
import type { Pose } from '../../rig';
import { TAU } from '../../../shared/physics';
import { EXEC } from '../../../shared/constants/health';
import { EXECUTE } from './constants';
import { drift, ring, swell, tremble } from './flex';
import { clamp, ease, X } from './helpers';

/** The tick the blow lands on. */
const HIT = EXECUTE.KNEEL[0];

/**
 * Seconds of his breath on tick `e` of the lock: out on tick 50, where its sound is (gloryfx.ts), and
 * held, his chest at rest, as the last blow falls: his neck is where it is aimed.
 */
export const breathing = (e: number): number => {
  // Slowed to a stop over the last ticks, a breath and a half after tick 50.
  const rest = 50 + 90 / EXECUTE.PANT[1];
  const x = clamp((e - 2 * rest + EXEC.TICKS) / (2 * (EXEC.TICKS - rest)));
  return (
    (Math.min(e, 2 * rest - EXEC.TICKS) - 50 + 2 * (EXEC.TICKS - rest) * (x - (x * x) / 2)) / 60
  );
};

/** His chest as he pants at `t` seconds of his breath, 1 all out: deep and short breaths, one that catches. */
export const panting = (t: number, v: number): number => {
  const a = TAU * EXECUTE.PANT[1] * t;
  return (
    Math.sin(a + 0.5 * Math.sin(a)) * (0.8 + 0.35 * Math.sin(TAU * (0.9 * t + v))) +
    0.12 * Math.sin(3 * a)
  );
};

/** His head shaken no at `t` seconds of his breath, -1 to 1: never twice as far or as fast. */
export const shaking = (t: number, v: number): number => {
  const a = TAU * EXECUTE.NO[1] * t;
  return (
    Math.sin(a + 0.7 * Math.sin(0.43 * a + TAU * v)) * (0.85 + 0.2 * Math.sin(0.6 * a + 4 * v))
  );
};

/** His motions on tick `e` of the lock: shares of EXECUTE's kneel, radians and metres over it. */
export const suffering = (e: number, v: number, fist: boolean) => {
  // Rocking on his knee, once he is on it, and still again for the last blow.
  const free = swell(e, HIT + 10, HIT + 20, 76, 86);
  // The katana: its blade drawn out pulls him forward, then he looks up at it as it rises over him,
  // and bows again. The fists: the hand lands on his head, pushes it down and leans on it.
  const pull = fist ? 0 : swell(e, HIT + 5, HIT + 9, HIT + 10, HIT + 22);
  const plead = fist ? 0 : swell(e, 58, 66, 73, 83);
  const push = fist ? ring(e, 58, 16) : 0;
  const lean = fist ? ease(clamp((e - 57) / 4)) : 0;
  // His left hand off his belly: out to his own knee to hold him up, or up at the killer's wrist.
  const [from, to] = fist ? [63 + 2 * v, 71 + 2 * v] : [50 + 3 * v, 58 + 3 * v];
  const hand = swell(e, from, to, 73, 85);
  // It slips, he sags after it and gets hold again.
  const slip = fist ? 0 : swell(e, to + 1, to + 5, to + 5.5, to + 10);
  return {
    /** The blow seen coming: his trunk back, his shoulder up, his head aside. */
    wince: swell(e, 12, 25, 28, HIT),
    /** The bow of his trunk and of his neck, as shares of EXECUTE.BOW: folded over the blow, the head after it. */
    bow:
      1 +
      // Less over the fist: his head would go into the arm.
      (fist ? 0.3 : 0.7) * swell(e, HIT, HIT + 5, HIT + 7, HIT + 20) +
      0.25 * pull -
      0.22 * plead +
      0.2 * push +
      0.1 * free * drift(e, v, 1),
    nod:
      1 -
      2.4 * swell(e, HIT, HIT + 5, HIT + (fist ? 10 : 6), HIT + (fist ? 20 : 15)) +
      (fist ? 0 : 1.3) * swell(e, HIT + 7, HIT + 14, HIT + 15, HIT + 28) -
      2.4 * plead +
      0.9 * push +
      0.8 * free * drift(e, v, 2),
    /** His head pushed down, or lifted to the blade over him (under 0), radians. */
    press: 0.14 * lean + 0.3 * push + 0.02 * lean * tremble(e, v) - 0.45 * plead,
    tip:
      free * (0.07 * drift(e, v, 3) + (fist ? 0 : 0.07 * slip)) +
      0.1 * ring(e, HIT + 12, 16) * (v < 0.5 ? 1 : -1),
    twist: 0.22 * ring(e, HIT, 18) + free * 0.06 * drift(e, v, 4),
    /** How far he shakes his head: hardly, with a hand on it. */
    no: 1 - 0.55 * lean,
    /** His hips over the knee: across and ahead, metres. Driven back by the blow, then settling on it. */
    side: 0.035 * free * drift(e, v, 5) + 0.02 * ring(e, HIT + 12, 16),
    on:
      -0.045 * swell(e, HIT, HIT + 5, HIT + 6, HIT + 18) +
      0.05 * pull +
      0.03 * ring(e, HIT + 11, 14) +
      free * 0.03 * drift(e, v, 6) +
      0.02 * push,
    right: ease(clamp((e - HIT - 1) / 8)),
    left: ease(clamp((e - HIT - 3) / 12)),
    hand,
    slip,
    /** His hands squeezing the wound, metres. */
    clutch: 0.008 * free * tremble(e, v, 1),
  };
};

/** The standing `pose` drawn back from the blow he sees coming, the share `w` of it. */
export const wince = (pose: Pose, w: number): Pose => {
  const rot = pose.rot.slice();
  const bend = (j: number, a: number) => (rot[j] = mul(rot[j], axis(X, a * w)));
  bend(J.SPINE, 0.1);
  bend(J.CHEST, 0.08);
  bend(J.NECK, -0.12);
  rot[J.CHEST] = mul(rot[J.CHEST], axis([0, 1, 0], 0.16 * w));
  rot[J.HEAD] = mul(rot[J.HEAD], axis([0, 1, 0], 0.3 * w));
  // The left arm up before him, the right one less.
  rot[J.ARM_L] = mul(axis(X, 0.35 * w), rot[J.ARM_L]);
  rot[J.ARM_R] = mul(axis(X, 0.12 * w), rot[J.ARM_R]);
  return { ...pose, rot };
};
