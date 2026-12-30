import { chained, swingOf } from '../../shared/blade';
import { CUTS } from '../../shared/constants/blade';
import { ATTACKS } from '../../shared/halberd/data';
import { TICK_HZ } from '../../shared/constants/core';
import { CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { stroke, strikeAt } from './keys';
import { GUARD, PARRY_IN } from './poses';
import { clamp } from '../../shared/maths/clamp';
import { trunk } from './trunk';
import { ease } from '../shape/ease';
import { lerp } from '../shape/vec';
import { flowOn, leftover, outOf, vary } from './flow';
import type { Flow } from './flow';
import { EASY, HEAVIER, RIBBON, STRAY, isOwn } from './own/data';
import { ownLunge, ownRoll, ownStroke, ownTrunk } from './own/track';
import { through } from './stop';

/** The share of the trunk's twist the view turns with in the first person, and the runner's whole body. */
export const SWAY = 0.2;

/**
 * How far through its cut a player is, 0 to 1, or -1 when it is not cutting. `swing` counts down
 * in ticks, and the snapshots of the others come every second tick: the answer runs on with the
 * time, never more than two ticks ahead of the count, never behind it. `was` is the last answer.
 */
export const progress = (
  was: number,
  p: Pick<PlayerState, 'swing' | 'cut' | 'heavy' | 'charge' | 'halberd'>,
  dt: number,
) => {
  const n = p.swing ?? 0;
  if (!n) {
    return -1;
  }
  const { ticks: t, hold } = (p.halberd ? ATTACKS : CUTS)[p.cut ?? 0];
  // A heavy release runs the rest of the cut from the top of its wind-up on its own, longer timer.
  const h = swingOf(p).ticks;
  const [at, rate] = p.heavy
    ? [(hold + (1 - n / h) * (t - hold)) / t, (t - hold) / (h * t)]
    : [1 - n / t, 1 / t];
  // Held at the top, charging: it waits there.
  if (!p.heavy && p.charge) {
    return at;
  }
  // A new cut straight after another starts at its own first tick, not two ahead.
  return was < 0 || at < was - 0.5
    ? at
    : Math.min(Math.max(was + dt * TICK_HZ * rate, at), at + 2 * rate, 1);
};

/** How far through its cut `p` goes a second (progress()'s share of the cut a second). */
export const rateOf = (p: Pick<PlayerState, 'cut' | 'heavy' | 'swing'>) => {
  const { ticks: t, hold } = CUTS[p.cut ?? 0];
  return (TICK_HZ * (p.heavy ? (t - hold) / (swingOf(p).ticks * t) : 1)) / (p.heavy ? 1 : t);
};

/** How much wider a heavy release swings than its cut: the hands round the guard, and the trunk. */
export const [AMPLE, AMPLE_TRUNK] = [1.3, 1.5];
/**
 * How much wider the cuts across and down swing than their keys, the hands round the guard and the
 * trunk (the user, 2026-11-28: ampler moves); a heavy release is AMPLE times wider again. Not the
 * thrusts, the arcs and the leap: their arms are straight or wide already. The width comes on out
 * of the guard and goes back into it (BROAD_EASE of the swing each way), so neither jumps.
 */
export const [BROAD, BROAD_TRUNK] = [1.15, 1.3];
const BROAD_EASE = [0.15, 0.3];
/** How much wider cut `c` swings than its keys at `prog`: up to `k` for the wide cuts, else none. */
const broad = (c: number, prog: number, k: number) =>
  c == CUT.LEFT || c == CUT.RIGHT || c == CUT.SLASH
    ? 1 + (k - 1) * ease(prog / BROAD_EASE[0]) * ease((1 - prog) / BROAD_EASE[1])
    : 1;

/**
 * The grip and the blade (see stroke()) of the cut `p` swings at `prog`, as drawn: a heavy
 * release goes AMPLE times as far from the guard, across and up; held at the top, charging, the hands tremble
 * with the clock `t` (s).
 */
export const poised = (
  p: Pick<PlayerState, 'cut' | 'heavy' | 'charge'>,
  prog: number,
  t: number,
  f?: Flow,
) => through(f, prog, at => poise(p, at, t, f));
const poise = (
  p: Pick<PlayerState, 'cut' | 'heavy' | 'charge'>,
  prog: number,
  t: number,
  f?: Flow,
) => {
  const own = owned(p.cut ?? 0, f);
  const k = own ? ownStroke(p.cut ?? 0, prog, f) : stroke(p.cut ?? 0, prog, f);
  // Across and up only, and from the strike on: nearer the eye, or wider in the wind-up over the
  // shoulder, the arms would fill the view.
  const big =
    (own ? 1 : broad(p.cut ?? 0, prog, BROAD)) *
    (p.heavy ? 1 + ((own ? HEAVIER : AMPLE) - 1) * ample(p.cut ?? 0, prog) : 1);
  for (let j = 0; j < 2; j++) {
    k[j] = GUARD[j] + (k[j] - GUARD[j]) * big;
  }
  if (!p.heavy && p.charge) {
    k[0] += 0.004 * Math.sin(t * 47);
    k[1] += 0.004 * Math.sin(t * 53 + 1);
  }
  if (f && !f.exec) {
    // No two cuts alike: the hands a little higher or further as they wind up and where they stop,
    // never at the strike nor at the ends.
    const s = strikeAt(p.cut ?? 0);
    const [up, low] = [swell(prog, 0, s - 0.03), swell(prog, s + 0.03, 1)];
    for (let j = 0; j < 3; j++) {
      k[j] += (own ? STRAY[0] : OWN) * (up * vary(f, j) + low * vary(f, j + 3));
      k[j + 3] += own ? STRAY[1] * (up * vary(f, j + 6) + low * vary(f, j + 9)) : 0;
    }
    k[5] += outOf(f) ? EASY.ahead * swell(prog, 0, EASY.worn) : 0;
    for (let j = 0; j < 6; j++) {
      k[j] += leftover(f, prog, j);
    }
  }
  return k;
};

/** Whether cut `c` is drawn as his own eyes see it (own/): not an execution's. */
const owned = (c: number, f?: Flow) => !!f?.own && !f.exec && isOwn(c);

/** The roll of his own view through the cut `p`, radians to the left. */
export const rolled = (p: Pick<PlayerState, 'cut'>, prog: number, f: Flow): number =>
  prog >= 0 && owned(p.cut ?? 0, f) ? through(f, prog, at => [ownRoll(p.cut ?? 0, at, f)])[0] : 0;

/** How far his own trunk goes forward under his eye through the cut `p`, metres. */
export const lunged = (p: Pick<PlayerState, 'cut'>, prog: number, f: Flow): number =>
  prog >= 0 && owned(p.cut ?? 0, f) ? through(f, prog, at => [ownLunge(p.cut ?? 0, at, f)])[0] : 0;

/** How far the hands of one cut stray from another's, metres. */
const OWN = 0.012;
/** 0 at `a` and before, 1 halfway, 0 at `b` and after. */
const swell = (x: number, a: number, b: number) => {
  const u = clamp((x - a) / (b - a));
  return 16 * u * u * (1 - u) * (1 - u);
};

/** The trunk's twist, bend and lean (see trunk()) for the cut `p` swings at `prog`: AMPLE_TRUNK times a heavy release's, from its strike on. */
export const bent = (p: Pick<PlayerState, 'cut' | 'heavy'>, prog: number, f?: Flow) =>
  through(f, prog, at => bend(p, at, f));
const bend = (p: Pick<PlayerState, 'cut' | 'heavy'>, prog: number, f?: Flow) => {
  const c = p.cut ?? 0;
  const own = owned(c, f);
  const k =
    (own ? 1 : broad(c, prog, BROAD_TRUNK)) *
    (p.heavy ? 1 + (AMPLE_TRUNK - 1) * ample(c, prog) : 1);
  return (own ? ownTrunk(c, prog, f) : trunk(c, prog, f)).map(
    (v, i) => v * k + leftover(f, prog, 6 + i),
  );
};

/**
 * The trunk of the cut `p` as his own eyes see it: coiled to the right, for the cut from there and in
 * the chain into it, it brings the left shoulder and its sleeve in front of them, and carries the
 * blade out of the view, so that twist levels off at OWN_RIGHT (radians; the user, 2026-12-26). The
 * rest, and all of it seen by the others, is bent()'s.
 */
export const bentOwn = (p: Pick<PlayerState, 'cut' | 'heavy'>, prog: number, f?: Flow) =>
  through(f, prog, at => bendOwn(p, at, f));
const bendOwn = (p: Pick<PlayerState, 'cut' | 'heavy'>, prog: number, f?: Flow) => {
  const v = bend(p, prog, f);
  const c = p.cut ?? 0;
  if (owned(c, f)) {
    return v;
  }
  const k =
    c === CUT.RIGHT
      ? 1
      : f && chained(c) === CUT.RIGHT
        ? f.to * ease((prog - COILS[0]) / (COILS[1] - COILS[0]))
        : 0;
  if (k > 0 && v[0] < 0) {
    v[0] += (OWN_RIGHT * Math.tanh(v[0] / OWN_RIGHT) - v[0]) * k;
  }
  if (c === CUT.RIGHT) {
    v[0] += OPENING[0] * Math.exp(-(((prog - OPENING[1]) / OPENING[2]) ** 2));
  }
  return v;
};
const OWN_RIGHT = 0.15;
/** As that cut comes down the chest opens to the left under it, which takes the left arm down out of the view: radians, about which share of the swing and how wide. */
const OPENING = [0.3, 0.36, 0.07];
/** Where a chain goes from the last cut's follow-through into the coil, shares of its swing. */
const COILS = [0.6, 0.9];

/** How much of a heavy release's width is on at `prog` of cut `cut`: none in the wind-up, all from just before the strike, none at the end. */
const ample = (cut: number, prog: number) =>
  clamp((prog - strikeAt(cut) + 0.08) / 0.08) * ease((1 - prog) / 0.25);

/** How much of the cut a runner's arms are in at `prog`, 0 in his own carry: out of it over the first sixth and back over the last fifth, unless it is chained there (`f`). */
export const engaged = (prog: number, f?: Flow) => through(f, prog, at => [engage(at, f)])[0];
const engage = (prog: number, f?: Flow) =>
  prog < 0
    ? 0
    : clamp(
        lerp(ease(prog * 6), 1, f?.from ?? 0) * lerp(ease((1 - prog) * 5), 1, f?.to ?? 0) +
          leftover(f, prog, 9),
      );

/** The cut `p` is in as drawn at `prog`, told to its flow `f`: once a frame, before it is posed. */
export const flowing = (
  f: Flow,
  p: Pick<PlayerState, 'cut' | 'heavy' | 'charge' | 'chain' | 'exec'>,
  prog: number,
) =>
  flowOn(f, p, prog, (cut, at, g) => {
    const q = { cut, heavy: g.heavy };
    // The trunk as it was drawn: a heavy one's twist levels off in his own eyes (bentOwn()).
    const turned = g.own ? bentOwn(q, at, g) : bent(q, at, g);
    return [...poised(q, at, 0, g), ...turned, engaged(at, g)];
  });

/**
 * The part of each cut, by CUT, that leaves a ribbon of light (trail.ts), shares of the swing off its
 * strike: from the top of the wind-up, its turn left out, to where the blade stops (the user,
 * 2026-12-26: one clean arc, no corner where the blade turns round).
 */
const SWEEP = [
  [-0.045, 0.05],
  [-0.08, 0.05],
  [-0.065, 0.05],
  [-0.08, 0.05],
  [-0.1, 0.05],
  [-0.1, 0.13],
  [-0.1, 0.13],
  [-0.08, 0.11],
].map(([a, b], c) => [strikeAt(c) + a, strikeAt(c) + b] as const);
const TRAILS = RIBBON.map(([a, b], c) => [strikeAt(c) + a, strikeAt(c) + b] as const);
const PARRIED = [0, 2 * PARRY_IN] as const;

/** The stroke a blade is in for its ribbon (Trail.mark()): the parry's sweep, `parry` seconds old, or cut `cut` at `prog`; none out of both, nor once `f` has it blocked. */
export const stroking = (
  cut: number,
  prog: number,
  parry: number,
  f?: Flow,
): [at: number, span?: readonly [number, number]] =>
  parry >= 0 && parry < 2 * PARRY_IN
    ? [parry, PARRIED]
    : prog < 0 || (f?.stop && f.stop.from <= prog)
      ? [0]
      : [prog, owned(cut, f) ? TRAILS[cut] : SWEEP[cut]];
