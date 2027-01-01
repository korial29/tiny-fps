// Breaking the weak spots (docs/INFILTRATION.md): opening and closing them in a world, and which one a
// melee blow, a shot or a blast meets. Pure but for the world they change, the same on the host and in
// the client's prediction. No DOM, no Node API.
import { PUNCHES, TAILS } from '../constants/health';
import { swingOf } from '../blade';
import type { Kit } from '../kit';
import { clamp } from '../maths/clamp';
import { REAP } from '../ninja/constants';
import { forward } from '../physics';
import { heightOf } from '../physics/state';
import { CUT } from '../types';
import type { PlayerState } from '../types';
import { hidden, setSolid } from '../world';
import type { World } from '../world';
import { ARM_UP, BLAST_NEAR, BLOWS, SHOT_NEAR } from './data';
import type { WeakWire } from './state';

type Vec3 = [number, number, number];

/** The first of the weak spots' brushes: they come last (withWeak()). */
const first = (w: World): number => w.def.brushes.length - (w.weak?.length ?? 0);

/** The weak spot `k` of `w` with `blows` taken, open or not. */
export const setWeak = (w: World, k: number, blows: number, open: boolean): void => {
  const s = w.weak![k];
  s.blows = blows;
  if (s.open !== open) {
    s.open = open;
    setSolid(w, first(w) + k, !open);
  }
};

/** Every weak spot of `w` as a snapshot has them; closed and whole where it says nothing. */
export const takeWeak = (w: World, all?: readonly WeakWire[]): void => {
  for (let k = 0; k < (w.weak?.length ?? 0); k++) {
    const s = all?.[k];
    setWeak(w, k, s?.blows ?? 0, s?.open ?? false);
  }
};

/** What `make` gives with every weak spot of `w` open: the bots' mesh, which bars the closed ones itself (nav/). */
export const whileOpen = <T>(w: World, make: () => T): T => {
  const was = w.weak?.map(({ blows, open }) => ({ blows, open }));
  was?.forEach((s, k) => setWeak(w, k, s.blows, true));
  try {
    return make();
  } finally {
    takeWeak(w, was);
  }
};

/** A blow on the weak spot `k`, never a gate: whether it opened. */
export const batter = (w: World, k: number): boolean => {
  const { weak, blows } = w.weak![k];
  const n = blows + 1;
  setWeak(w, k, n, n >= BLOWS[weak.kind]);
  // The gate of an uprising's leader (uprising/): open once nothing else is left shut, here and at the page alike.
  w.weak!.forEach((s, g) => {
    if (s.weak.kind === 'gate' && !s.open && w.weak!.every((o, i) => i === g || o.open)) {
      setWeak(w, g, 0, true);
    }
  });
  return w.weak![k].open;
};

/** The reach and the half arc of the swing `p` struck with, whatever is in his hands; undefined for one that flies. */
const swung = (
  p: PlayerState,
  kit: Pick<Kit, 'xeno'>,
): { reach: number; arc: number } | undefined =>
  p.railed
    ? REAP
    : p.wield || (p.blade && !p.fists)
      ? p.cut === CUT.ARC_L || p.cut === CUT.ARC_R
        ? undefined
        : swingOf(p)
      : kit.xeno
        ? swingOf(p, TAILS)
        : (PUNCHES[p.cut ?? 0] ?? PUNCHES[0]);

/** The point of the box of the weak spot `k` nearest `v`. */
const nearest = (w: World, k: number, v: Vec3): Vec3 => {
  const { min, max } = w.weak![k].weak;
  return [0, 1, 2].map(a => clamp(v[a], min[a], max[a])) as Vec3;
};

const apart = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Metres between two looks along a swing for a wide wall he faces askew: under any weak spot's thickness. */
const PROBE = 0.1;
/** Metres inside the opening's edges an arm goes through, clear of its frame. */
const INSET = 0.05;

/**
 * The closed weak spot the swing `p` has just struck with meets, or -1: the nearest on the floor plane, within
 * its reach, at the height of his body and his arms, and with no wall before it: its nearest point inside the
 * swing's arc, or what his look meets of it. One a swing; never a gate.
 */
export const swingAt = (w: World, p: PlayerState, kit: Pick<Kit, 'xeno'>): number => {
  if (!w.weak?.some(s => !s.open)) {
    return -1;
  }
  const s = swung(p, kit);
  if (!s) {
    return -1;
  }
  const h = heightOf(p);
  const [fx, fz] = forward(p.yaw);
  let [best, least] = [-1, s.reach];
  w.weak.forEach(({ weak: { kind, min, max }, open }, k) => {
    const [foot, top] = [Math.max(min[1] + INSET, p.y), Math.min(max[1] - INSET, p.y + h + ARM_UP)];
    if (open || kind === 'gate' || foot > top) {
      return;
    }
    // The blow goes level, at his chest or as near it as the opening is.
    const arm: Vec3 = [p.x, clamp(p.y + 0.7 * h, foot, top), p.z];
    const reached = (to: Vec3): number => {
      const d = Math.hypot(to[0] - p.x, to[2] - p.z);
      return d <= least && !hidden(w, arm, to) ? d : Infinity;
    };
    const to = nearest(w, k, arm);
    const [dx, dz] = [to[0] - p.x, to[2] - p.z];
    const off = Math.abs(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz));
    let d = off <= s.arc ? reached(to) : Infinity;
    for (let r = PROBE; r <= s.reach && d === Infinity; r += PROBE) {
      const on: Vec3 = [p.x + fx * r, arm[1], p.z + fz * r];
      if (on[0] >= min[0] && on[0] <= max[0] && on[2] >= min[2] && on[2] <= max[2]) {
        // Its face, a probe back at most: hidden() stops there and not at what is behind it.
        d = reached(nearest(w, k, [on[0] - fx * PROBE, on[1], on[2] - fz * PROBE]));
        break;
      }
    }
    if (d <= least) {
      [best, least] = [k, d];
    }
  });
  return best;
};

/** Metres from `at` to the weak spot `k`; Infinity with a wall between. */
export const gapTo = (w: World, at: Vec3, k: number): number => {
  const to = nearest(w, k, at);
  return hidden(w, at, to) ? Infinity : apart(to, at);
};

/** The closed weak spot a shot of radius `r` that ended at `end` stopped on, or -1. */
export const shotAt = (w: World, end: Vec3, r = 0): number =>
  w.weak?.findIndex((s, k) => !s.open && apart(nearest(w, k, end), end) <= r + SHOT_NEAR) ?? -1;

/** Those a blast at `at` opens: near it, with no wall between. */
export const blastAt = (w: World, at: Vec3): number[] =>
  (w.weak ?? []).flatMap((s, k) => (!s.open && gapTo(w, at, k) <= BLAST_NEAR ? [k] : []));
