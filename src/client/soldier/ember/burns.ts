// The dead burning away in red (the user, 2026-12-31): each body's clock from when this client saw it
// fall (PlayerState.down is none: the host holds it in most modes), how far it has burnt
// (Runner.ember), and what its runner kept, let go of once nothing is left. No DOM.
import { EXEC } from '../../../shared/constants/health';
import { LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { isDictator } from '../../dictator/state';
import { holderOf } from '../../jarl/state';
import { createTrail } from '../../katana/trail';
import { shrineOf } from '../../kaze/state';
import { crawled } from '../../survival/crawler/kin';
import { FEAST } from '../../xeno/feast/constants';
import { fried } from '../grasp';
import type { Runner } from '../types';
import { EMBERS, STAGED } from './data';
import { settled } from './settled';

/** A player's burn: up, or the seconds since he fell, since his death's staging was over, he has lain still, and he has burnt for. */
interface Burn {
  up: boolean;
  since: number;
  free: number;
  still: number;
  t: number;
  /** Put down by a crawler on his face: his body rises as a zombie (survival/rise/), it does not burn. */
  rises: boolean;
}

/** Whether the death of `r`, `since` seconds ago, is still being played: his killer on him, or his own staged fall. */
export const staged = (r: Runner, p: PlayerState, since: number): boolean => {
  const g = r.glory;
  return (
    !!r.trophy ||
    !!holderOf(p.id) ||
    (!!g &&
      !g.killer &&
      g.cut === undefined &&
      g.e < Math.max(EXEC.TICKS + STAGED.GLORY, g.move.stay ?? 0)) ||
    (!!r.slain && r.slain.t < STAGED.SLAIN) ||
    // The xeno eats on after the kill.
    (p.lost === LIMB.EATEN && since < FEAST.FEED[0])
  );
};

/** A boss, whose end is his own (dictator/, jarl/, dread/, kaze/), or one of Kazehime's shrines. */
const boss = (r: Runner, id: number): boolean =>
  !!(r.giant || r.machine || r.goddess) || isDictator(id) || shrineOf(id) !== undefined;

/** Lets go of all a body kept: its ragdoll, its pieces, its poses, its trail. The meshes are the store's, shared with the living. */
export const release = (r: Runner): void => {
  r.limp = r.cut = r.rest = r.arm = r.loose = undefined;
  r.s = r.prev = r.drawn = r.laid = r.stood = r.knelt = r.corpse = r.felled = undefined;
  r.glory = r.trophy = r.slain = r.killer = r.held = r.halt = r.hair = r.skirt = undefined;
  r.bleed = r.gore = undefined;
  r.gilt = r.tip = undefined;
  r.trail = createTrail();
};

/** Whether the body of `p` catches fire this frame, `dt` seconds after the last. */
const lit = (b: Burn, r: Runner, p: PlayerState, dt: number): boolean => {
  const { WAIT, HELD, CAP, REST } = EMBERS;
  if (staged(r, p, b.since)) {
    b.free = b.still = 0;
    return false;
  }
  b.free += dt;
  b.still = settled(r, dt) ? b.still + dt : 0;
  return b.free >= CAP || (b.since >= WAIT && b.free >= REST && b.still >= HELD);
};

export const createBurns = () => {
  const burns = new Map<number, Burn>();

  /** The clock of `p`, `dt` seconds on: one never seen up (this client has just joined) fell long ago, but the own player, whom his own eyes left out. */
  const clocked = (p: PlayerState, dt: number, own: boolean): Burn => {
    let b = burns.get(p.id);
    if (!b) {
      b = { up: own, since: Infinity, free: 0, still: 0, t: Infinity, rises: false };
      burns.set(p.id, b);
    }
    if (!p.down) {
      b.up = true;
      b.rises = crawled(p);
    } else if (b.up) {
      b.up = false;
      b.since = b.free = b.still = b.t = 0;
    } else {
      b.since += dt;
    }
    return b;
  };

  return {
    /**
     * After animate() has moved the runners of `book`, the players `cast`, on by `dt` seconds: how
     * far each of the dead has burnt. `own` is the own player, among them or in his own eyes;
     * `lies` tells those whose body stays, whole on the floor.
     */
    step(
      book: ReadonlyMap<number, Runner>,
      cast: readonly PlayerState[],
      dt: number,
      own?: PlayerState,
      lies?: (id: number) => boolean,
    ): void {
      if (own && !cast.includes(own)) {
        clocked(own, dt, true);
      }
      for (const p of cast) {
        const b = clocked(p, dt, p === own);
        const r = book.get(p.id);
        if (!r) {
          continue;
        }
        if (!p.down) {
          r.ember = r.unsunk = undefined;
          continue;
        }
        if (b.rises || boss(r, p.id)) {
          continue;
        }
        r.unsunk = true;
        if (lies?.(p.id)) {
          continue;
        }
        // Lit, he burns to the end, whatever his body does.
        if (b.t > 0 || lit(b, r, p, dt)) {
          b.t += dt;
        }
        // The rail gun's bolt burns him its own way.
        const k = p.fried ? +(fried(p) >= 1) : Math.min(b.t / EMBERS.BURN, 1);
        if (k >= 1 && r.ember !== 1) {
          release(r);
        }
        r.ember = k || undefined;
      }
    },
  };
};
