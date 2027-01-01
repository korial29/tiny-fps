// The Jarl before he fights (docs/JARL.md "The start and the end"): his cinematic, one performance from his back before
// the great fire to his order; the order alone; his watch while red fights his guards. The order is one gesture on one
// clock (Moment.order), whichever act it starts in: it is never played twice.
import { ACT } from '../../../shared/boss/data';
import { hash } from '../../../shared/maths/hash';
import { into } from '../../boss/clock';
import { BEATS as B } from '../../boss/intro/beats';
import { LASTS } from '../../boss/intro/data';
import { mixed, plus } from '../../dictator/acts/body';
import { bump, drift, eased, knock } from '../../dictator/acts/life';
import { ease, span } from '../../shape/ease';
import type { Stance } from './body';
import {
  GLANCES,
  HEARS,
  LEANT,
  LOOKS_LOW,
  LOOKS_UP,
  ROUNDS,
  SENDS,
  SHOULDERED,
  TAKEN,
  WINDS,
} from './command-stances';
import { COMMAND as C, HUNTING, ROUND, foot } from './data';
import { ahead, course, stepped, winded } from './moment';
import type { Moment, Scene } from './moment';

/** Seconds into his cinematic. */
export const filmAt = (m: Moment): number => into(m, LASTS);

/** The order's clock in his cinematic at `t` of it, slower wound there than alone; below 0 before it. */
export const orderAt = (t: number): number =>
  t < B.winds
    ? -1
    : t < B.throws
      ? (C.wound * (t - B.winds)) / (B.throws - B.winds)
      : C.wound + t - B.throws;

/** How far he is turned from red's way at `t` of his cinematic, radians to his left: his back to it, then round. */
export const roundAt = (t: number): number => {
  const [a, b] = B.turns;
  // Off slowly, a stop past it, and back.
  const u = span(t, a, b);
  return C.back * (1 - ease(u) - 0.02 * Math.sin(Math.PI * eased(t, [b - 0.25, b + 0.5])));
};
/** A foot of his on its way round at `t`: where it is over the floor and how it points, seen from him as he is turned. */
const tread = (t: number, side: 0 | 1): number[] => {
  const home = side ? HUNTING.legL : HUNTING.legR;
  // Put down each time where it stands under him turned so far.
  const at = [C.back, ...C.stops[side], 0].map(way => {
    const [c, s] = [Math.cos(way), Math.sin(way)];
    return [c * home[0] + s * home[2], c * home[2] - s * home[0], way + home[8]];
  });
  const downs = B.treads.filter((_, i) => i % 2 !== side);
  let [x, z, yaw] = at[0];
  let up = 0;
  let toe = 0;
  downs.forEach((down, i) => {
    const u = span(t, down - C.step, down);
    if (u > 0) {
      const w = ease(u);
      [x, z, yaw] = at[i].map((v, k) => v + (at[i + 1][k] - v) * w);
      up = u < 1 ? C.lift * Math.sin(Math.PI * u) ** 1.3 : 0;
      toe = u < 1 ? 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u) : 0;
    }
  });
  const now = roundAt(t);
  const [c, s] = [Math.cos(now), Math.sin(now)];
  const o = foot(c * x - s * z, c * z + s * x, yaw - now);
  o[1] += up;
  o[6] = toe;
  return o;
};

/** What each tread does to the rest of him: down on that leg, his trunk after it, his shoulders last. */
const heavy = (b: Stance, t: number): Stance => {
  let [down, side, late] = [0, 0, 0];
  B.treads.forEach((at, i) => {
    const sd = i % 2 ? -1 : 1;
    const by = 0.8 + 0.5 * hash(i, 5, 17);
    down += by * bump(t, at - 0.1, at + 0.34);
    side += sd * by * bump(t, at - 0.3, at + 0.36);
    late += sd * by * knock(t, at + 0.02, 0.6, 1.9);
  });
  return plus(b, {
    hips: [-0.05 * side, -0.035 * down, 0],
    pelvis: [0.03 * down, 0, 0.045 * side],
    spine: [0.02 * down, 0, -0.03 * side],
    chest: [0.03 * late, 0, -0.03 * side],
    neck: [0.02 * down, 0, 0],
    head: [0.03 * late, 0, 0.02 * side],
    clavR: [0.05 * late, 0],
    clavL: [-0.06 * late, 0],
    armL: [0.02 * side, 0.02 * late, 0.03 * side],
  });
};

/** His cinematic. */
export const intro: Scene = m => {
  const t = filmAt(m);
  const u = orderAt(t);
  const from = looked(m, t);
  return u < 0 ? from : sends(m, u, from);
};
const looked = (m: Moment, t: number): Stance => {
  const [off, shut] = B.hefts;
  const [low, seen] = B.looks;
  const b = course(
    [
      [0, SHOULDERED],
      [B.hears, SHOULDERED],
      [B.hears + 0.28, HEARS],
      [B.glances[0], plus(HEARS, { head: [0, -0.05, 0] })],
      [B.glances[1], GLANCES],
      [B.turns[0], plus(GLANCES, { chest: [0.02, 0.06, 0], hips: [0.03, -0.02, 0] })],
      [3.5, ROUNDS],
      [off, plus(ROUNDS, { chest: [0, -0.1, 0], neck: [0, -0.1, 0], head: [0, -0.16, 0] })],
      [off + 0.5, C.swings],
      [shut, TAKEN],
      [low + 0.45, LOOKS_LOW],
      [low + 0.75, plus(LOOKS_LOW, { head: [0.01, 0.05, 0.01] })],
      [seen - 0.2, LOOKS_UP],
      [LASTS, LOOKS_UP],
    ],
    t,
    0.05,
  );
  // His feet are his turn's.
  const own = ahead(b, ROUND.takes, bump(t, off + 0.5, shut));
  const round = heavy({ ...own, legR: tread(t, 0), legL: tread(t, 1) }, t);
  // Slow before the fire; held as he listens; then deeper, his blood up.
  const held = eased(t, [B.hears, B.hears + 0.2]) * (1 - eased(t, [B.turns[0], B.turns[0] + 0.8]));
  const k = (0.62 + 0.25 * eased(t, [low, low + 1])) * (1 - 0.85 * held);
  return plus(winded(round, m.T, k, 0.4), {
    hips: [0.02 * drift(m.T, 521, 0.35) * (1 - held), 0, 0],
    // The left hand that hangs works: it is never still.
    armL: [0, 0.02 * drift(m.T, 522, 1.1), 0.05 * drift(m.T, 523, 0.9)],
    head: [0, 0.03 * drift(m.T, 524, 0.8) * (1 - held), 0.02 * drift(m.T, 525, 0.5)],
    // The haft struck by his left hand as it shuts.
    chest: [0.03 * knock(t, shut, 0.5, 2.2), 0.02 * knock(t, shut + 0.04, 0.5, 2), 0],
  });
};

/** The order, `u` seconds into it, out of the stance `from` and into his watch. */
const sends = (m: Moment, u: number, from: Stance): Stance => {
  const on = eased(u, C.lowers);
  const wound = C.wound;
  const out = plus(SENDS, { hips: [0, 0.02, 0.04], chest: [-0.02, -0.03, 0] });
  const b = course(
    [
      [0, from],
      [wound - 0.06, WINDS],
      [wound, plus(WINDS, { chest: [0.02, -0.03, 0], hips: [0, -0.015, 0.015] })],
      [C.sent, SENDS],
      [C.sent + 0.3, out],
      [C.lowers[1], out],
    ],
    u,
    0.022,
    0.035,
  );
  const hit = knock(u, C.sent, 0.55, 2.3);
  const k = bump(u, wound, C.lowers[0] + 0.5);
  const late = bump(u, C.sent + 0.12, C.sent + 0.75) + 0.3 * k * drift(m.T, 549, 1.1);
  const o = plus(winded(ahead(b, ROUND.winds, bump(u, 0, wound)), m.T, 0.5, 0.5), {
    // It stops dead at its end, and the rest of him takes it.
    chest: [0.03 * hit, 0.03 * knock(u, C.sent + 0.05, 0.5, 2), 0],
    head: [0.07 * hit, 0.02 * k * drift(m.T, 526, 1.3), 0],
    armL: [0.02 * hit, -0.05 * hit + 0.02 * k * drift(m.T, 527, 1.6), 0.02 * hit],
    armR: [0, 0.03 * knock(u, C.sent + 0.03, 0.6, 1.8), 0],
    // His heel behind him gives after the rest.
    legR: [0, 0.012 * late, 0, 0, 0, 0, -0.1 * late],
  });
  return on ? lowered(o, watched(m), on, u) : o;
};
/** From the order to his watch: his arm down first, then his feet, his axe last. */
const lowered = (a: Stance, b: Stance, w: number, u: number): Stance => {
  const at = (late: number) => eased(u, C.lowers, late);
  const o = mixed(a, b, w, {
    armL: at(0),
    chest: at(0.1),
    head: at(0.05),
    axe: at(0.3),
    armR: at(0.3),
    grip: at(0.3),
  });
  for (const [leg, late] of [
    ['legL', 0.05],
    ['legR', 0.35],
  ] as const) {
    const v = at(late);
    o[leg] = a[leg].map((x, i) => x + (b[leg][i] - x) * v);
    o[leg][1] += stepped(a[leg], b[leg], v);
  }
  return o;
};
export const order: Scene = m => sends(m, m.order, m.stand);

/** His ways of standing as he looks on, and the one he is in at `n`: never the same twice in a row. */
const WAYS: readonly Stance[] = [LEANT, SHOULDERED, HUNTING];
const wayOf = (n: number): number => {
  let k = 0;
  for (let i = 1; i <= ((n % 24) + 24) % 24; i++) {
    k = (k + 1 + Math.floor(hash(i, 29, 7) * (WAYS.length - 1))) % WAYS.length;
  }
  return k;
};
/** He looks on: his weight from one foot to the other, his axe one way then another, his head on the fight. */
const watched = (m: Moment): Stance => {
  const { T, look } = m;
  const at = m.watch / C.every;
  const n = Math.floor(at);
  const go = (0.25 + 0.5 * hash(n, 31, 7)) * C.every;
  const s = m.watch - n * C.every - go;
  const [a, b] = [WAYS[wayOf(n)], WAYS[wayOf(n + 1)]];
  const b0 =
    s <= 0
      ? a
      : course(
          [
            [0, a],
            [C.turn * 0.45, mixed(mixed(a, b, 0.5), C.swings, 0.35)],
            [C.turn, b],
          ],
          s,
          0.07,
          0.1,
        );
  // From one leg to the other when he feels like it, then he stays on it a while.
  const over = (late: number) => {
    const v = 2.6 * drift(T - late, 530, 0.19) + 0.5 * drift(T - late, 531, 0.5);
    return v / Math.sqrt(1 + v * v);
  };
  const [sway, mid, late] = [over(0), over(0.25), over(0.55)];
  const [[hl, hu], [nl], [tl, tu]] = look;
  // Now and then his chin thrown up at what he sees, or his shoulders rolled.
  const now = (k: number, every: number, long: number) => {
    const i = Math.floor(T / every);
    const t0 = (i + 0.1 + 0.6 * hash(i, k, 7)) * every;
    return bump(T, t0, t0 + long) * (0.5 + 0.7 * hash(i, k + 1, 7));
  };
  const [chin, roll] = [now(40, 5.3, 0.75), now(44, 8.9, 1.5)];
  const rollL = now(44, 8.9, 1.9);
  // The heel of the leg he rests comes off the sand.
  const light = (k: number) => 0.9 * Math.max(0, k) + 0.12 * (1 + drift(T, 548, 0.45));
  const rested = (k: number) => [0, 0.02 * k, 0, 0, 0, 0, -0.13 * k];
  return plus(winded(b0, T, 0.55 + 0.15 * drift(T, 532, 0.1), 0.36), {
    legL: rested(light(mid)),
    legR: rested(light(-mid)),
    hips: [0.05 * sway, -0.016 * Math.abs(sway), 0.02 * drift(T, 533, 0.3)],
    pelvis: [0, 0.14 * tl + 0.03 * drift(T, 534, 0.3), -0.045 * sway],
    spine: [0.02 * drift(T, 535, 0.4) - 0.06 * tu, 0.14 * tl, 0.03 * mid],
    chest: [0.025 * drift(T, 536, 0.5) - 0.05 * roll, 0.2 * tl + 0.02 * late, 0.028 * mid],
    neck: [-0.35 * hu + 0.05 * roll, 0.3 * nl - 0.1 * tl, 0.02 * drift(T, 537, 0.7)],
    head: [
      -0.55 * hu - 0.2 * chin + 0.03 * drift(T, 538, 0.6),
      0.5 * hl - 0.12 * tl + 0.05 * drift(T, 539, 0.5),
      0.05 * late + 0.04 * drift(T, 540, 0.33) - 0.05 * hl,
    ],
    clavL: [0.05 * drift(T, 541, 0.7) + 0.16 * rollL, 0.05 * late - 0.14 * roll],
    clavR: [0.04 * drift(T, 542, 0.6) + 0.13 * roll, -0.03 * late - 0.1 * rollL],
    armL: [
      0.03 * drift(T, 543, 0.6) - 0.02 * late,
      0.03 * drift(T, 544, 0.5),
      0.05 * drift(T, 545, 0.4),
    ],
    armR: [0.012 * late, 0.012 * drift(T, 546, 0.5), 0.02 * drift(T, 547, 0.4)],
  });
};
export const watch: Scene = m => (m.order < C.lowers[1] ? sends(m, m.order, m.stand) : watched(m));

/** The clocks of his order and his watch, `dt` seconds on, as the act `act` begins (`first`) or goes on; `film`: where his cinematic was left. True: nothing leads from what was to what is, the picture is cut there. */
export const commands = (
  m: Moment,
  act: number,
  first: boolean,
  dt: number,
  film: number,
): boolean => {
  if (act !== ACT.INTRO && act !== ACT.ORDER && act !== ACT.WATCH) {
    return false;
  }
  if (act === ACT.INTRO) {
    [m.order, m.watch] = [orderAt(filmAt(m)), 0];
    return first;
  }
  let cut = false;
  if (!first) {
    m.order += dt;
  } else if (act === ACT.ORDER) {
    m.order = 0;
  } else if (m.after === ACT.INTRO) {
    // Skipped before it, his order is given now.
    cut = orderAt(film) < 0;
    m.order = cut ? 0 : orderAt(film) + dt;
  } else {
    // Met while he watches: it is given.
    m.order = m.after === ACT.ORDER ? m.order + dt : Infinity;
  }
  m.watch += dt;
  return cut;
};
