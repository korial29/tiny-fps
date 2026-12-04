// The two of a saber lock drawn chest to chest: the rules bring them there over the lock's first third
// of a second (room/melee.ts close()), unless there is no floor, and this makes up the rest. Pure.
import { KITS, ROLE } from '../../shared/kit';
import { CUT } from '../../shared/types';
import type { Choice, PlayerState } from '../../shared/types';
import { CLOSE_IN, breaking, newClinch, smooth, struggle } from './clinch';
import type { Clinch } from './clinch';
import { shuffle } from './feet';

/** How far the one ahead walks the other back, metres. */
const GROUND = 0.3;

/**
 * The player `p` as he is drawn, facing his foe and CLOSE_IN from him: both come half the way, or he
 * comes all of it when the foe is the own player (`whole`), whose eyes stay where they are.
 */
export const closed = (c: Clinch, p: PlayerState, whole: boolean): PlayerState => {
  const e = smooth(c.w);
  const by =
    ((c.gap - CLOSE_IN * c.size) * (whole ? 1 : 0.5) + (whole ? 0 : GROUND * c.hips[0])) * e;
  const to = Math.atan2(-c.way[0], -c.way[1]);
  const off = Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw));
  return {
    ...p,
    x: p.x + c.way[0] * by,
    z: p.z + c.way[1] * by,
    yaw: p.yaw + off * e,
    pitch: p.pitch * (1 - e),
  };
};

/** How far his feet are behind where he is drawn, the blades held out before him, and further leaning over the foe, metres. */
const HIPS = [0.17, 0.24];

/** The mean size of `p` and the foe he is locked with, to a man's; `hunter`: which players are Hunters. */
export const sizeOf = (p: PlayerState, hunter: (id: number) => boolean): number =>
  1 + ((KITS[ROLE.HUNTER].size! - 1) / 2) * (+hunter(p.id) + +hunter(p.foe ?? -1));

/**
 * `p` as his runner `r` is drawn this frame: himself, unless he is in a saber lock or just out of
 * one. `own` is the own player when he is not one of the `others` (the view is from his eyes).
 */
export const locking = (
  r: { clinch?: Clinch },
  p: PlayerState,
  others: PlayerState[],
  own: PlayerState | undefined,
  dt: number,
  looks?: ReadonlyMap<number, Choice>,
): PlayerState => {
  if (!p.lock && !r.clinch) {
    return p;
  }
  const c = (r.clinch ??= newClinch());
  const mine = !!own && own.id === p.foe;
  const size = p.lock ? sizeOf(p, id => looks?.get(id)?.role === ROLE.HUNTER) : c.size;
  struggle(c, p, mine ? own : others.find(q => q.id === p.foe), dt, size);
  const through = breaking(c) >= 0;
  if (!c.w && !through) {
    r.clinch = undefined;
    return p;
  }
  // Out of the lock `foe` is cleared: he goes back the way he came.
  c.whole = c.on ? mine : c.whole;
  const q = closed(c, p, !!c.whole);
  const behind = HIPS[0] + HIPS[1] * c.hips[0];
  shuffle(c.feet, q.x - c.way[0] * behind, q.z - c.way[1] * behind, c.way, c.hips[0], c.t, dt);
  q.cut = through ? CUT.SLASH : q.cut;
  return q;
};
