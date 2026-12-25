// The Dictator in his shell of stones (docs/BOSS.md "SHELL"; the user, 2026-12-25), seen through its
// seams, then more and more of him as it breaks: throwing, gathering his light, and blown out of it.
import { GATHER, GATHER_WARN } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, plus } from './body';
import type { Body } from './body';
import { bump, drift, eased, knock, panting, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';
import { BASKING, BLOWN, BRIMMING, CLENCHED, EMPTIED, POISED } from './shell-stances';
import { adrift, sway } from './storm';
import { throwing } from './throws';
import { BURSTS, GATHERS } from './timings';

/** Between his throws: he hangs, his hands working, his head going from one of them to another. */
export const poised = (t: number, k: number): Body => {
  const look = (late: number) =>
    0.24 * drift(t - late, 270, 0.55) + 0.1 * drift(t - late, 271, 1.3);
  const b = plus(POISED, {
    pelvis: [0, 0.25 * look(0.4), 0],
    chest: [0, 0.3 * look(0.25), 0],
    neck: [0, 0.6 * look(0.1), 0],
    head: [0.05 * drift(t, 272, 0.9), look(0), 0],
    armL: [0.03 * drift(t, 273, 0.8), 0.06 * drift(t, 274, 0.7), 0.05 * drift(t, 275, 0.9)],
    armR: [0.03 * drift(t, 276, 0.9), 0.07 * drift(t, 277, 0.8), 0.05 * drift(t, 278, 0.7)],
  });
  return adrift(b, t, k);
};

/** ACT.ORBS: a gesture for each burst, over that. */
export const orbs = ({ t, throws }: Moment): Body =>
  alive(throwing(poised(t, 0.8), t, throws), t, 1.5);

/** ACT.GATHER: let go, the arms drawn in and open, the head back, the chest filling with the light; then shut on it. */
export const gather = ({ t, left, throws }: Moment): Body => {
  const all = GATHER / TICK_HZ;
  const own = Number.isFinite(left) ? Math.max(0, all - Math.max(0, left)) : Math.min(t, all);
  /** Seconds into the warning. */
  const w = own - (GATHER - GATHER_WARN) / TICK_HZ;
  const empty = (late: number) => eased(t, GATHERS.empty, late);
  const bask = (late: number, over = 0) => eased(own, GATHERS.bask, late, over);
  const brim = (late: number) => eased(own, GATHERS.brim, late);
  let b = mixed(POISED, EMPTIED, empty(0), {
    head: empty(-0.06),
    neck: empty(-0.03),
    armL: empty(0.1),
    armR: empty(0.04),
    legL: empty(0.14),
    legR: empty(0.2),
  });
  b = mixed(b, BASKING, bask(0, 3), {
    pelvis: bask(-0.12),
    spine: bask(-0.05, 3),
    chest: bask(0.04, 4),
    clavL: bask(0.02, 5),
    clavR: bask(-0.06, 5),
    armR: bask(-0.05, 4),
    armL: bask(0.12, 4),
    neck: bask(0.2),
    head: bask(0.3, 3),
    legL: bask(0.25),
    legR: bask(0.12),
  });
  b = mixed(b, BRIMMING, brim(0), {
    armR: brim(0.15),
    armL: brim(0.4),
    neck: brim(-0.1),
    head: brim(0.2),
    legR: brim(0.5),
    legL: brim(0.25),
  });
  const shut = (late: number, over = 6) => eased(w, GATHERS.snap, late, over);
  const ready = (late: number) => eased(w, GATHERS.ready, late);
  b = mixed(b, CLENCHED, shut(0), {
    pelvis: shut(-0.02),
    chest: shut(0.02),
    neck: shut(0.02, 7),
    head: shut(0.05, 8),
    armR: shut(0, 7),
    armL: shut(0.045, 7),
    clavL: shut(0.03),
    legL: shut(0.08, 4),
    legR: shut(0.05, 4),
  });
  b = mixed(b, POISED, ready(0), { armR: ready(0.02), armL: ready(-0.06), head: ready(0.05) });
  b = adrift(b, t, 0.8 - 0.25 * brim(0) * (1 - shut(0, 0)));
  // Deep uneven draughts, deeper as he fills; each lifts the ribs, then the shoulders, then the hands.
  const [rate, swell] = GATHERS.breath;
  const deep = bask(0) * (1 - shut(-0.05, 0)) * (0.7 + 0.6 * brim(0));
  const air = (late: number) => panting(own - late, rate) * deep * swell;
  // The hands go out for it and draw it in, one behind the other, the shoulders with them.
  const [often, reach] = GATHERS.draws;
  const draw = (late: number) =>
    reach * bask(0) * (1 - shut(-0.05, 0)) * panting(1.7 * (own - late) + 9, often / 1.7);
  // A shudder runs through him as it fills him, by fits.
  const fits = brim(0.6) * (1 - shut(0.1, 0)) * Math.max(0, 0.35 + drift(t, 280, 1.1));
  const S = (k: number, by: number) => by * fits * shake(t, k);
  const jolt = (late: number, hz = 2.4) => knock(w - late, 0.1, 0.5, hz);
  b = plus(b, {
    hips: [0, 0.3 * air(0) + 0.03 * jolt(0), S(50, 0.004)],
    pelvis: [0.3 * air(-0.1), 0.05 * bask(0) * sway(t, 50, 0.5), 0],
    spine: [-0.7 * air(0) + S(51, 0.012), 0.04 * bask(0) * sway(t, 51, 0.45), 0],
    chest: [-air(0.12) + S(52, 0.014) + 0.06 * jolt(0.05), 0, 0.03 * bask(0) * sway(t, 52, 0.55)],
    neck: [-0.4 * air(0.25) + 0.05 * jolt(0.08), 0, 0.06 * bask(0) * sway(t, 53, 0.4)],
    head: [
      -0.8 * air(0.35) + S(53, 0.016) + 0.09 * jolt(0.11, 2.8),
      0.12 * bask(0) * sway(t, 54, 0.4),
      0.05 * bask(0) * sway(t, 55, 0.5),
    ],
    clavL: [1.2 * air(0.2) + S(54, 0.015), -0.6 * air(0.2)],
    clavR: [1.4 * air(0.14) + S(55, 0.015), -0.7 * air(0.1)],
    armL: [
      ...[
        -0.25 * air(0.3) - draw(0.35) + S(56, 0.006),
        0.5 * air(0.32) - 0.5 * draw(0.6) + S(57, 0.007),
        -0.7 * draw(0.45) + S(58, 0.006),
        0,
        0,
        0,
        0,
      ],
      ...[-0.12 * sway(t, 56, 0.7) * bask(0), 0.14 * sway(t, 57, 0.6) * bask(0), 0],
    ],
    armR: [
      ...[
        0.3 * air(0.22) + 1.1 * draw(0) + S(59, 0.006),
        0.6 * air(0.24) - 0.6 * draw(0.25) + S(60, 0.007),
        -0.8 * draw(0.1) + S(61, 0.006),
        0,
        0,
        0,
        0,
      ],
      ...[0.13 * sway(t, 58, 0.6) * bask(0), 0.15 * sway(t, 59, 0.75) * bask(0), 0],
    ],
    legL: [0, 0.2 * air(0.4), 0.35 * air(0.5), 0, 0, 0, 1.2 * air(0.55) + S(62, 0.03)],
    legR: [0, 0.3 * air(0.45), 0.4 * air(0.6), 0, 0, 0, 1.4 * air(0.7) + S(63, 0.03)],
  });
  // A red at the stones is shoved off them now too.
  return alive(throwing(b, t, throws), t, 1.5);
};

/** The shell bursting off him as he drops: thrown open `t` seconds, his shins folding under him. */
export const blown = (t: number): Body => {
  const w = (late: number, over = 5) => eased(t, BURSTS.open, late, over);
  const b = mixed(POISED, BLOWN, w(0), {
    chest: w(-0.02),
    clavL: w(0.01),
    armR: w(0),
    armL: w(0.025),
    neck: w(0.02),
    head: w(0.035),
    legL: w(0, 0),
    legR: w(0.02, 0),
  });
  return alive(
    plus(b, { pelvis: [0, 0, 0.08 * bump(t, 0, 0.5)], legR: [0, 0.02 * bump(t, 0, 0.3)] }),
    t,
  );
};
