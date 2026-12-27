// The katana's held guard as drawn (the user, 2026-12-26; the rules: shared/gun/guard.ts): how far it
// is up, the cut it last met, and the cut a parry threw aside. Pure but for the state given.
import { guarding } from '../../../shared/gun/guard';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { sway } from '../../gait/spring';
import { FALL, FALL_OWN, FLUNG, KEPT, KEPT_OWN, RISE, RISE_OWN, WALKED } from './data';

/** What the guard does to a cut it meets: it takes it, or beats it aside. */
export type Fend = 'block' | 'parry';

export interface Ward {
  /** Whether it is drawn in his own eyes (data.ts HIT_OWN), not as the others see him. */
  own: boolean;
  /** How far up it is and its speed: the hips, the trunk, the hands, the head. */
  s: number[];
  /** How much he steps sideways, 0 to 1, eased. */
  aside: number;
  /** The clock of its small life, and the seed. */
  t: number;
  seed: number;
  /** Seconds since the last cut met (from below 0 when it is yet to be drawn), which way, and how many so far. */
  hit: number;
  kind: Fend;
  n: number;
  /** Seconds since his own cut was parried (Infinity: none under way), and that cut, where it was stopped. */
  open: number;
  cut: number;
  prog: number;
  /** Whether the katana stays in his hand through the stumble he is in: a parry's, not a shock's. */
  kept: boolean;
  /** The cut last drawn, -1 for none, and the stumble last seen. */
  last: number;
  stun: number;
}

/** The ward of player `id`, `up` for one first seen in his guard. */
export const createWard = (id = 0, up = false, own = false): Ward => ({
  own,
  ...{
    s: [0, 0, 0, 0, 0, 0, 0, 0].map((_, i) => +(up && !(i & 1))),
    t: 0,
    seed: id * 7 + 300,
    aside: 0,
  },
  ...{ hit: Infinity, kind: 'block', n: 0 },
  ...{ open: Infinity, kept: false, cut: 0, prog: -1, last: -1, stun: 0 },
});

/** Its parts in Ward.s. */
export const [PART_HIPS, PART_TRUNK, PART_HANDS, PART_HEAD] = [0, 2, 4, 6];
const FLUNG_FOR = FLUNG[FLUNG.length - 1][0];

/** A cut met by the guard, seen `late` seconds before it is drawn. */
export const fend = (w: Ward, kind: Fend, late = 0): void => {
  [w.hit, w.kind, w.n] = [-late, kind, w.n + 1];
};

/** The guard of `p` on `dt` seconds; `prog`: how far through his cut he is drawn this frame (progress()), -1 for none. */
export const wardOn = (w: Ward, p: PlayerState, prog: number, dt: number): void => {
  w.t += dt;
  const aside = Math.abs(p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw)) / WALKED;
  w.aside += (Math.min(aside, 1) - w.aside) * (1 - Math.exp(-8 * dt));
  w.hit += dt;
  w.open = w.open < FLUNG_FOR ? w.open + dt : Infinity;
  if (p.stun > w.stun) {
    w.kept = !!p.zap && !!p.wield && w.last >= 0 && prog < 0 && !p.down;
  }
  if (p.stun > w.stun && w.kept) {
    // His blade stopped in its cut and thrown aside: from where it was.
    [w.open, w.prog] = [0, w.last];
  }
  if (p.down || p.lock || prog >= 0) {
    w.open = Infinity;
  }
  w.stun = p.stun;
  if (prog >= 0) {
    w.cut = p.cut ?? 0;
  }
  w.last = prog;
  const met =
    w.hit >= 0 && w.hit < (w.own ? KEPT_OWN : KEPT) && !!p.wield && prog < 0 && !p.down && !p.stun;
  const up = guarding(p) || met;
  if (!up && still(w)) {
    w.s.fill(0);
    return;
  }
  const rate = w.own ? (up ? RISE_OWN : FALL_OWN) : up ? RISE : FALL;
  // His hips sink on his feet alone, not in a jump.
  for (let i = 0; i < rate.length; i++) {
    sway(w.s, 2 * i, +(up && (i > 0 || p.mode === MODE.GROUND)), rate[i][0], dt, rate[i][1]);
  }
};
const still = (w: Ward) => w.s.every(v => Math.abs(v) < 1e-3);
