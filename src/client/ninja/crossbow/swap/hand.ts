// The left hand swapping the crossbow's magazine (the user, 2026-12-31: as an AK's, taken by its
// side), in the own view and seen by others: off the fore stock it comes round onto the magazine's
// left flank, rocks it out by its foot, takes it down past the hip and lets it go, brings a new one
// from the belt held by the same flank, hooks its front edge, rocks it home with a push, and goes
// back to the fore stock. No DOM.
import { add, mix, sub } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { keyed } from '../../../body/keyed';
import { frame } from '../../../gait/maths';
import { axis, mul, slerp, turn } from '../../../rig';
import type { Quat } from '../../../rig';
import { ease, span } from '../../../shape/ease';
import { along } from '../../../shape/vec';
import {
  CROSSBOW_FLANK,
  CROSSBOW_FORE,
  CROSSBOW_HINGE,
  CROSSBOW_OPEN,
  FLANK_FINGERS,
  FLANK_THUMB,
} from '../hold';
import { CURLS, HAND, ROCK, STEPS, WRIST_KEYS } from './data';

/** The magazine: the point of its left flank under the palm, then its axes [right, up, ahead]. */
type Frame = [Vec3, Vec3[]];

/** `v` of the crossbow's space along `ax` [right, up, ahead]. */
const out = ([r, u, f]: Vec3[], v: Vec3): Vec3 =>
  [0, 1, 2].map(i => r[i] * v[0] + u[i] * v[1] - f[i] * v[2]) as Vec3;

/** How far the magazine's foot is swung ahead at `s` (radians), and how far down its own line it is out of the hinge. */
const rocked = (s: number): [swing: number, slip: number] => {
  const { slide, pulled, release, brought, home } = STEPS;
  if (s < release) {
    return [
      CROSSBOW_OPEN * ease(span(s, slide, pulled - ROCK.clear / 2)),
      ROCK.slip * span(s, pulled - ROCK.clear, pulled) ** 2,
    ];
  }
  // Rocked back but for `short`, which a push of the whole arm shuts.
  const u = ease(span(s, brought, ROCK.shut));
  const last = ROCK.short * (1 - span(s, ROCK.shut, home) ** 2);
  return [last + (CROSSBOW_OPEN - ROCK.short) * (1 - u), 0];
};

/** The magazine in the crossbow held at `at` along `ax`, `k` times its size, at `s` of the reload. */
export const magazineIn = (at: Vec3, ax: Vec3[], s: number, k = 1): Frame => {
  const [swing, slip] = rocked(s);
  const q = axis([1, 0, 0], swing);
  const own = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ].map(v => out(ax, turn(q, v as Vec3)));
  const p = add(CROSSBOW_HINGE, turn(q, sub(CROSSBOW_FLANK, CROSSBOW_HINGE)));
  return [along(along(at, out(ax, p), k), own[1], -k * slip), own];
};

/** `q` with the wrist's own give at `s`: bent to the palm's side, and rolled about the fingers (data.ts WRIST_KEYS). */
const loose = (q: Quat, s: number): Quat => {
  const [flex, roll] = keyed(WRIST_KEYS, s).map(d => (d * Math.PI) / 180);
  return mul(q, mul(axis(THUMB, flex), axis(FINGERS, roll)));
};

/** The hand's turn: its palm to `palm`, its fingers along `fingers`. */
const lying = (palm: Vec3, fingers: Vec3): Quat => frame(palm, fingers);
/** The hand's own axes, as wield() has them (body/wield.ts). */
const [PALM, FINGERS, THUMB]: Vec3[] = [
  [1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
];

/** The magazine's axes in the hand turned `q`: its flank to the palm, as MAG_HOLD has it, swung about it by `swing`. */
const heldBy = (hand: Quat, swing: number): Vec3[] => {
  const q = mul(axis(turn(hand, PALM), swing), hand);
  const [p, g, t] = [PALM, FINGERS, THUMB].map(v => turn(q, v));
  const [[, gy, gz], [, ty, tz]] = [FLANK_FINGERS, FLANK_THUMB];
  return [
    p,
    [0, 1, 2].map(i => g[i] * gy + t[i] * ty) as Vec3,
    [0, 1, 2].map(i => -g[i] * gz - t[i] * tz) as Vec3,
  ];
};

/** A cubic curve at `k`. */
const curve = ([a, b, c, d]: Vec3[], k: number): Vec3 => {
  const n = 1 - k;
  return [0, 1, 2].map(
    i => n * n * n * a[i] + 3 * n * n * k * b[i] + 3 * n * k * k * c[i] + k * k * k * d[i],
  ) as Vec3;
};

export interface Swapping {
  /** The middle of the hand's hold (gun/rifle.ts RIFLE_HOLD), the way its thumb points and its fingers. */
  at: Vec3;
  thumb: Vec3;
  fingers: Vec3;
  /** How far it is turned from the hold under the fore stock (0) onto the magazine's flank (1). */
  flank: number;
  /** How far it is from the well (0) to the reach at the belt (1). */
  belt: number;
  /** The share of the reload. */
  share: number;
  /** The magazine in the hand (Frame): none while it is in its well or gone. */
  carry?: Frame;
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
  const { pulled, release, atPouch, taken, brought } = STEPS;
  const over = down.map(v => -v) as Vec3;
  const [seat, own] = magazineIn(at, ax, s < release ? Math.min(s, pulled) : Math.max(s, brought));
  /** Its palm on the flank in the well, which swings under it: the wrist stays; at the hip facing it, the fingers down. */
  const well = lying(ax[0], out(ax, FLANK_FINGERS));
  const hip = lying(left.map(v => -v) as Vec3, mix(down, ahead, HAND.reach));
  /** The palm on the flank's point `on`, turned `k` of the way to the hip. */
  const palm = (on: Vec3, k: number, held: boolean, swing = 0): Swapping => {
    const q = loose(slerp(well, hip, k), s);
    return {
      at: along(along(on, turn(q, PALM), HAND.hold), turn(q, THUMB), -HAND.low),
      thumb: turn(q, THUMB),
      fingers: turn(q, FINGERS),
      flank: 1,
      belt: k,
      share: s,
      carry: held ? [on, heldBy(q, swing)] : undefined,
    };
  };
  /** `u` of the way from the fore stock (hold.ts) to the flank: out to the left and down round the magazine. */
  const comes = (u: number): Swapping => {
    const h = palm(seat, 0, false);
    const stock = add(at, out(ax, CROSSBOW_FORE));
    // `u` is eased already: turned evenly along it, or the forearm swings round in two frames.
    const way = span(u, HAND.turns[0], HAND.turns[1]);
    const bow = Math.sin(Math.PI * u);
    const [aside, sink] = HAND.round;
    // The fingers swept round on the way: straight through, the elbow's side flips in one frame.
    const [about, over] = HAND.sweep;
    const swept = mul(axis(PALM, about * bow), axis(THUMB, over * bow));
    const q = loose(mul(slerp(lying(ax[1], ax[0]), well, way), swept), s);
    return {
      at: along(along(mix(stock, h.at, u), ax[0], -aside * bow), ax[1], -sink * bow),
      thumb: turn(q, THUMB),
      fingers: turn(q, FINGERS),
      flank: u,
      belt: 0,
      share: s,
    };
  };
  if (s < pulled) {
    return comes(ease(span(s, HAND.off[0], HAND.off[1])));
  }
  const by = (from: Vec3, [l, u, f]: number[]) =>
    along(along(along(from, left, l), over, u), ahead, f);
  const thrown = by(mouth, HAND.away);
  /** Turned to the hip in one go, from the well to the pouch, past the throw. */
  const drops = HAND.taken * ease(span(s, pulled, atPouch));
  if (s < release) {
    // On out of the well at the pace the pull had, then down and back, and out.
    const u = span(s, pulled, release);
    const from = along(along(seat, own[1], -HAND.on), ax[0], -HAND.on);
    return palm(
      curve([seat, from, by(thrown, HAND.falls), thrown], u * (0.8 + 0.2 * u)),
      drops,
      true,
      CROSSBOW_OPEN * (1 - ease(u)),
    );
  }
  const inside = by(mouth, HAND.inside);
  if (s < taken) {
    const u = ease(span(s, release, atPouch));
    const dip = Math.sin(Math.PI * span(s, atPouch - 0.02, taken + 0.01)) * HAND.dip;
    return palm(along(mix(thrown, inside, u), over, -dip), drops, false);
  }
  if (s < brought) {
    const u = span(s, taken, brought);
    // From rest, slowing as its front edge finds the hinge.
    const k = u * u * (2.6 - 1.6 * u);
    const under = along(along(seat, own[1], -HAND.under), ax[0], -HAND.beside);
    return palm(
      curve([inside, by(inside, HAND.rises), under, seat], k),
      HAND.taken * (1 - ease(span(u, 0, 0.92))),
      true,
      CROSSBOW_OPEN * ease(span(u, 0.4, 1)),
    );
  }
  return s < HAND.gone[0]
    ? palm(seat, 0, false)
    : comes(1 - ease(span(s, HAND.gone[0], HAND.gone[1])));
};
