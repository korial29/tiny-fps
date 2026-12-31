// The left hand swapping the crossbow's magazine (the user, 2026-12-31), in the own view and seen
// by others: off the fore stock it slides back onto the battery under it, pulls it down and away,
// takes a new one at the belt, pushes it up into the well, slaps it home with the palm and goes
// back to the fore stock. It holds the battery as it holds the stock, so it never lets go of a
// hold it has to take again. No DOM.
import { cross, dot, mix, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { keyed } from '../../../body/keyed';
import { loadFrame } from '../../../gun/reload';
import { ease, span } from '../../../shape/ease';
import { along } from '../../../shape/vec';
import { CROSSBOW_FORE, CROSSBOW_WELL } from '../hold';
import { CURLS, HAND, SLIDE, STEPS } from './data';

/** A frame: a point, then its axes [right, up, ahead] (of the battery: as it lies in the crossbow). */
type Frame = [Vec3, Vec3[]];

/** How far down out of its seat the battery is at `s` of the reload (-1 none), metres. */
const slid = (s: number): number => {
  const { slide, pulled, release, brought, home } = STEPS;
  const { out, short, pushed, jump } = SLIDE;
  if (s < release) {
    return out * span(s, slide, pulled) ** 2;
  }
  const u = span(s, brought, pushed);
  return short * (1 - span(s, home - jump, home)) + (out - short) * (1 - u * (2 - u));
};

/** The battery's foot and axes in the crossbow held at `at` along `ax`, `k` times its size, at `s` of the reload. */
export const batteryAt = (at: Vec3, ax: Vec3[], s: number, k = 1): Frame => {
  const [foot, [r, back, up]] = loadFrame(at, ax, 3, -1, k, 0, 0, undefined, CROSSBOW_WELL);
  return [along(foot, up, -k * slid(s)), [r, up, back.map(v => -v) as Vec3]];
};

/** `a` turned `k` of the way to `b`: the ahead first, the right squared to it. */
const turned = (a: Vec3[], b: Vec3[], k: number): Vec3[] => {
  const f = unit(mix(a[2], b[2], k));
  const r = mix(a[0], b[0], k);
  const x = unit(along(r, f, -dot(r, f)));
  return [x, cross(x, f), f];
};

/** A cubic curve at `k`. */
const curve = ([a, b, c, d]: Vec3[], k: number): Vec3 => {
  const n = 1 - k;
  return [0, 1, 2].map(
    i => n * n * n * a[i] + 3 * n * n * k * b[i] + 3 * n * k * k * c[i] + k * k * k * d[i],
  ) as Vec3;
};

export interface Swapping {
  /** The middle of the hand's hold, the way its thumb points and its fingers cross under it. */
  at: Vec3;
  thumb: Vec3;
  fingers: Vec3;
  /** How far it is turned from the hold under the crossbow (0) to the reach at the belt (1), palm to the hip. */
  belt: number;
  /** The battery in the hand, as gun/reload.ts loadFrame() has it: none while it is in its well or gone. */
  carry?: [Vec3, Vec3[]];
}

/** How much the hand is off the fore stock at `s` of the reload, 0 to 1. */
export const handled = (s: number): number =>
  s < 0
    ? 0
    : ease(span(s, HAND.off[0], HAND.off[0] + HAND.over)) *
      (1 - ease(span(s, HAND.gone[1] - HAND.over, HAND.gone[1])));

/** How closed it is at `s`. */
export const curled = (s: number): number => Math.min(Math.max(keyed(CURLS, s)[0], 0), 1);

/**
 * The hand at `s` of the reload, the crossbow at `at` along `ax`, and the pouch (soldier/pouch.ts
 * pouchAt(): its mouth, then out of the hip, ahead and down).
 */
export const swapping = (
  s: number,
  at: Vec3,
  ax: Vec3[],
  [mouth, [left, ahead, down]]: [Vec3, Vec3[]],
): Swapping => {
  const { slide, pulled, release, atPouch, taken, brought, home } = STEPS;
  const over = down.map(v => -v) as Vec3;
  // At the hip the palm faces it: the fingers down, the thumb ahead.
  const hip = [down, left.map(v => -v) as Vec3, ahead];
  const [seat, on] = batteryAt(at, ax, s < release ? Math.min(s, pulled) : Math.max(s, brought));
  /** The battery held at `foot`, turned `k` of the way to the belt, in the hand's own terms and the gun's. */
  const fist = (foot: Vec3, k: number, held: boolean, tap = 0): Swapping => {
    const lies = turned(on, hip, k);
    return {
      at: along(foot, lies[1], HAND.hold - tap),
      thumb: lies[2],
      fingers: lies[0],
      belt: k,
      carry: held ? [foot, [lies[0], lies[2].map(v => -v) as Vec3, lies[1]]] : undefined,
    };
  };
  /** The hand on the fore stock, as it holds it (hold.ts). */
  const stock = [0, 1, 2].map(
    i =>
      at[i] +
      ax[0][i] * CROSSBOW_FORE[0] +
      ax[1][i] * CROSSBOW_FORE[1] -
      ax[2][i] * CROSSBOW_FORE[2],
  ) as Vec3;
  /** `u` of the way between it and the battery, dipping under the crossbow on the way, turned as on both. */
  const slides = (h: Swapping, u: number): Swapping => {
    const dip = Math.sin(Math.PI * u) * HAND.sink;
    return { ...h, at: along(along(mix(stock, h.at, u), on[1], -dip), left, 0.5 * dip) };
  };
  if (s < pulled) {
    return slides(fist(seat, 0, false), ease(span(s, HAND.off[0], HAND.off[1])));
  }
  const thrown = along(
    along(along(mouth, left, HAND.away[0]), over, HAND.away[1]),
    ahead,
    HAND.away[2],
  );
  if (s < release) {
    // On out of the well at the pace the pull had, then down and back.
    const u = span(s, pulled, release);
    const rate = (6 * SLIDE.out * (release - pulled)) / (pulled - slide) / 9;
    const from = along(seat, on[1], -Math.min(rate, HAND.on));
    const k = u * (1 + u * (1 - u) * 0.5);
    return fist(
      curve([seat, from, along(along(thrown, over, 0.1), ahead, HAND.ahead), thrown], k),
      HAND.thrown * ease(u),
      true,
    );
  }
  const dip = span(s, atPouch, atPouch + 0.02);
  const inside = along(mouth, over, HAND.inside - HAND.dip * dip);
  const belt = turned(on, hip, HAND.hip);
  if (s < taken) {
    const u = ease(span(s, release, atPouch));
    const k = HAND.thrown + (HAND.hip - HAND.thrown) * u;
    const axes = turned(on, hip, k);
    const start = along(thrown, turned(on, hip, HAND.thrown)[1], HAND.hold);
    const bow = Math.sin(Math.PI * u) * 0.03;
    return {
      at: along(along(mix(start, inside, u), over, bow), left, bow),
      thumb: axes[2],
      fingers: axes[0],
      belt: k,
    };
  }
  if (s < brought) {
    const u = span(s, taken, brought);
    // From rest, still rising as it reaches the well.
    const k = u * u * (2.5 - 1.5 * u);
    const from = along(inside, belt[1], -HAND.hold);
    return fist(
      curve(
        [
          from,
          along(along(along(from, over, HAND.rise), left, HAND.out), ahead, HAND.ahead),
          along(seat, on[1], -HAND.under),
          seat,
        ],
        k,
      ),
      HAND.hip * (1 - ease(span(u, 0.08, 0.8))),
      true,
    );
  }
  const { draw, strike, tap } = HAND;
  const off =
    tap * ease(span(s, draw[0], draw[1])) * (1 - span(s, home - strike, home) ** HAND.sharp);
  return slides(fist(seat, 0, false, off), 1 - ease(span(s, HAND.gone[0], HAND.gone[1])));
};
