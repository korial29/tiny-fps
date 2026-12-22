// The xeno's charged swipe in its own view (data.ts): the striking hand drawn back and trembling,
// driven far ahead, lingering, raking back with weight. Writes into rows the caller keeps.
import { TAU } from '../../../../shared/physics';
import { noise } from '../../../../shared/maths/noise';
import type { Vec3 } from '../../../mesh';
import { ease, span } from '../../../shape/ease';
import {
  GUARD_SKEW,
  RAKE_BACK,
  RAKE_EASE,
  RAKE_END,
  RAKE_JITTER,
  RAKE_LET,
  RAKE_LINGER,
  RAKE_RISE,
  RAKE_SEED,
  RAKE_SKEW,
  RAKE_STRIKE,
  VIEW_GUARD,
  VIEW_TENSE,
} from '../data';
import type { Swiping } from '../swipe';
import { rakeAt, rakeHands } from '../view';
import { STAGE, folded, fullOf, powerOf, strain, sway, thrownBack, tremble } from './charge';
import type { Charge } from './charge';
import {
  COIL_DRIFT,
  COIL_END,
  COIL_SKEW,
  COIL_START,
  FOLD_AT,
  FOLD_CLOSE,
  FOLD_CURL,
  FOLD_SHOULDER,
  FOLD_SKEW,
  FOLD_WRIST,
  FULL_PULL,
  HAND_COIL,
  HAND_FULL,
  HAND_HELD,
  HAND_HIT,
  HAND_RAKE,
  LINGER,
  LOOSED,
  LOOSE_BOW,
  LOOSE_CREEP,
  LOOSE_EASE,
  LOOSE_END,
  LOOSE_THRU,
  RAKE_IN,
  RETURN,
  SHOULDER,
  TAP_EASE,
  TENSE,
  TENSE_AT,
  TENSE_HZ,
  THROW_AT,
  THROW_ON,
  TOP,
  VIEW_SWAY,
  VIEW_TREMBLE,
  WRIST_TREMBLE,
} from './data';

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const arc = (a: number, b: number, c: number, u: number) =>
  (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * c;

/** A charged release's times in the own view, seconds from it: the linger's end, and the guard again. */
export const lingerOf = (c: Charge) => lerp(LINGER[0], LINGER[1], powerOf(c));
export const looseEnd = (c: Charge) =>
  LOOSED + lingerOf(c) + lerp(RETURN[0], RETURN[1], powerOf(c));

/** Whether the stroke `c`, `t` seconds in, is posed here: held, tapped until it strikes, dropped or let go charged. */
const live = (c: Charge, t: number) =>
  c.stage === STAGE.LOOSED
    ? c.loose < looseEnd(c)
    : c.stage === STAGE.TAPPED
      ? t < RAKE_STRIKE
      : c.stage !== STAGE.PLAIN;

/** Whether the own view's swipe has a charge in it, the one before included: chargeHand() poses it. */
export const loaded = (s: Swiping): boolean => live(s.now, s.t) || live(s.old, s.was);

/** Whether neither stroke is still being played out in the own view. */
export const spent = (s: Swiping): boolean => Math.min(s.t, s.was) >= RAKE_BACK && !loaded(s);

/** The digits' own tension in a row of chargeHand(), after the hands' five channels and the hand's share. */
const DIGIT = 6;
const BLADE = 11;
const ELBOW = 12;
const FROM: Vec3 = [0, 0, 0];

/**
 * The hand of side `sd` held (or tapped, or dropped) at `t` into its swipe: `h`, where it would be, moved
 * to it, and `row`. Its wind-up is the plain swipe's, stalled at its top (RAKE_RISE) while held.
 */
const heldHand = (c: Charge, t: number, sd: number, clock: number, h: Vec3, row: number[]) => {
  const side = sd < 0 ? 1 : 0;
  let v = Math.min(t, RAKE_RISE);
  let coil = c.coil;
  if (c.stage === STAGE.TAPPED) {
    v = lerp(RAKE_STRIKE, RAKE_RISE, (1 - span(t, TOP, RAKE_STRIKE)) ** (TAP_EASE / RAKE_EASE));
    coil *= 1 - ease(span(t, TOP, RAKE_STRIKE));
  }
  const k = powerOf(c);
  const full = fullOf(c);
  const shake = strain(c);
  rakeAt(v, h, FROM, sd);
  for (let i = 0; i < 3; i++) {
    const to =
      lerp(COIL_START[i], COIL_END[i], k) +
      COIL_SKEW[i] * side +
      FULL_PULL[i] * full +
      COIL_DRIFT * (h[i] - VIEW_GUARD[i] - GUARD_SKEW[i] * side) +
      VIEW_SWAY[i] * k * sway(clock, i + 4 * side) +
      VIEW_TREMBLE[i] * shake * tremble(clock, i + 4 * side);
    h[i] = lerp(h[i], lerp(FROM[i], to, coil), c.share);
  }
  rakeHands(v, row, sd);
  for (let i = 0; i < 5; i++) {
    row[i] = lerp(row[i], lerp(HAND_COIL[i], HAND_FULL[i], k), coil) * c.share;
  }
  row[0] += WRIST_TREMBLE * shake * tremble(clock, 3 + 4 * side) * c.share;
  row[5] = ease(v / RAKE_RISE) * c.share;
  row[BLADE] = SHOULDER[0] * coil * c.share;
  for (let d = 0; d < 5; d++) {
    // One after the other, the wave uneven: squared, so that each closes and lets go longer.
    const w = 0.5 + 0.5 * Math.sin(TAU * (TENSE_HZ * clock - TENSE_AT[d] + 0.37 * side));
    row[DIGIT + d] =
      TENSE[d] * coil * c.share * (0.25 + 0.75 * k) * w * w * (1 + 0.3 * sway(clock, 9 + d));
  }
};

const START = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const AT: Vec3 = [0, 0, 0];

/** The hand of side `sd` let go of charged, `e` seconds ago: `h` moved to it, and `row`. */
const looseHand = (c: Charge, e: number, sd: number, clock: number, h: Vec3, row: number[]) => {
  const side = sd < 0 ? 1 : 0;
  const k = powerOf(c);
  const linger = LOOSED + lingerOf(c);
  const end = looseEnd(c);
  if (e >= end) {
    row.fill(0);
    return;
  }
  // From where it was held, its tremble going on under the blend: no step as it is let go.
  AT[0] = h[0];
  AT[1] = h[1];
  AT[2] = h[2];
  heldHand(c, TOP, sd, clock, AT, START);
  const burst = clock - c.loose;
  const u = 1 - (1 - span(e, 0, LOOSED)) ** LOOSE_EASE;
  const creep = ease(span(e, LOOSED, linger));
  const back = 1 - ease(span(e, linger, end));
  for (let i = 0; i < 3; i++) {
    const sk = RAKE_SKEW[i] * side;
    const hit =
      lerp(RAKE_END[i], LOOSE_END[i], k) +
      sk +
      RAKE_JITTER[i] * (2 * noise(burst, i * 13.7, RAKE_SEED) - 1);
    const held = hit + LOOSE_CREEP[i] * (1 + 0.3 * sd);
    h[i] =
      e < LOOSED
        ? arc(AT[i], LOOSE_BOW[i] + sk, hit, u)
        : e < linger
          ? lerp(hit, held, creep)
          : arc(held, LOOSE_THRU[i] + sk * 0.5, h[i], 1 - back * back);
  }
  const raked = linger + RAKE_IN;
  for (let i = 0; i < 5; i++) {
    row[i] =
      e < LOOSED
        ? lerp(START[i], HAND_HIT[i], u)
        : e < linger
          ? lerp(HAND_HIT[i], HAND_HELD[i], creep)
          : e < raked
            ? lerp(HAND_HELD[i], HAND_RAKE[i], ease(span(e, linger, raked)))
            : HAND_RAKE[i] * (1 - ease(span(e, raked, end)));
  }
  row[BLADE] =
    lerp(START[BLADE], SHOULDER[1] * (0.4 + 0.6 * k), u) * (1 - ease(span(e, linger, end - 0.05)));
  row[5] = e < linger ? 1 : 1 - ease(span(e, linger + 0.02, end));
  for (let d = 0; d < 5; d++) {
    row[DIGIT + d] = START[DIGIT + d] * (1 - u);
  }
};

/** A stroke `t` seconds in on its hand `sd`, whichever it is, `lag` seconds behind the host's (the own hit's hold). */
const stroke = (
  c: Charge,
  t: number,
  lag: number,
  sd: number,
  clock: number,
  h: Vec3,
  row: number[],
) => {
  if (c.stage === STAGE.LOOSED) {
    // The linger plays inside the hit's hold, never after it.
    looseHand(c, c.loose - Math.max(lag - lingerOf(c), 0), sd, clock, h, row);
  } else if (live(c, t)) {
    heldHand(c, t, sd, clock, h, row);
  } else {
    const at = t - Math.max(lag - RAKE_LINGER, 0);
    if (at >= RAKE_BACK) {
      row.fill(0);
      return;
    }
    rakeAt(at, h, h, sd, clock - t);
    rakeHands(at, row, sd);
    row[5] = ease(Math.min(at / RAKE_RISE, (RAKE_BACK - at) / (RAKE_BACK - RAKE_LET), 1));
    row.fill(0, DIGIT);
  }
};

const OLD = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const NEW = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const ELSEWHERE: Vec3 = [0, 0, 0];

const NONE = [0, 0];
/** The hand `h` of the side `sd` folded and thrown back, that much each. */
const counter = (h: Vec3, fold: number, thrown: number, sd: number, clock: number) => {
  const side = sd < 0 ? 1 : 0;
  for (let i = 0; i < 3 && (fold || thrown); i++) {
    const live = VIEW_SWAY[i] * sway(clock - 0.17, 8 + i + 4 * side);
    h[i] = lerp(h[i], FOLD_AT[i] + FOLD_SKEW[i] * side + live, fold);
    // Thrown back it does not stop dead: it swings on out and up a little as it comes round.
    h[i] = lerp(
      h[i],
      THROW_AT[i] + FOLD_SKEW[i] * side + live + THROW_ON[i] * (1 - thrown),
      thrown,
    );
  }
};

/**
 * The hand of side `sd` through a swipe with a charge in it (loaded()), `lag` seconds behind the
 * host's: `h`, where it would be, moved to it, and into `row` the wrist's bend, the spread, the hook,
 * the other hand's tension, the strike's set, how much of the hand is the swipe's, what each digit
 * closes by, and how far its shoulder is thrust ahead (radians). The swipe before goes on under the new one, whichever hands they are.
 */
export const chargeHand = (
  s: Swiping,
  lag: number,
  clock: number,
  sd: number,
  h: Vec3,
  row: number[],
): number[] => {
  const [mine, was] = [sd == s.side, sd == s.wasSide];
  // This hand folded and thrown back for the other's stroke: what is left of the one before, then
  // this one's, over which its own goes.
  const [gone, back] = was ? NONE : [folded(s.old, s.was), thrownBack(s.old)];
  const [fold, thrown] = mine ? NONE : [folded(s.now, s.t), thrownBack(s.now)];
  counter(h, gone, back, sd, clock);
  if (was) {
    stroke(s.old, s.was, 0, sd, clock, h, OLD);
  } else {
    OLD.fill(0);
  }
  if (mine) {
    stroke(s.now, s.t, lag, sd, clock, h, NEW);
  } else {
    // The other hand braces: only what the stroke says of it is read.
    ELSEWHERE.fill(0);
    stroke(s.now, s.t, lag, s.side, clock, ELSEWHERE, NEW);
    for (let i = 0; i < 3; i++) {
      h[i] += VIEW_TENSE[i] * NEW[3];
    }
    counter(h, fold, thrown, sd, clock);
  }
  const kept = mine ? 1 - NEW[5] : 1;
  for (let i = 0; i < row.length; i++) {
    row[i] = (mine ? NEW[i] : 0) + OLD[i] * kept;
  }
  // Both hands' claws spread with a stroke, as the plain swipe's.
  row[1] = Math.max(NEW[1], OLD[1] * kept);
  const bent = Math.max(gone * kept, fold);
  row[0] += FOLD_WRIST * bent;
  row[1] *= 1 - FOLD_CLOSE * bent;
  row[BLADE] += FOLD_SHOULDER[0] * bent + FOLD_SHOULDER[1] * Math.max(back * kept, thrown);
  row[ELBOW] = bent;
  for (let d = 0; d < 5; d++) {
    // The claws close one after the other as it tightens.
    row[DIGIT + d] += FOLD_CURL[d] * bent * (1 + 0.25 * sway(0.7 * clock, 40 + d));
  }
  return row;
};
