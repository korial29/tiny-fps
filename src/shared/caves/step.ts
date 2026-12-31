// The exile's own steps (docs/CAVES.md): what he walks onto and the part he comes to, one call a step of his
// in gun.ts, the same on the host and in his page's prediction; and what he comes back with.
import { within } from '../gun/maths';
import type { Kit } from '../kit';
import { arm, classOf, refill } from '../rank';
import type { PlayerState } from '../types';
import {
  BACK_IN,
  FIND_ARMS,
  FIND_R,
  FOUND,
  FOUND_RANK,
  HEAL,
  SUPPLY_HEAL,
  isWeapon,
} from './data';
import type { WeaponFind } from './data';
import { has, inZone, plus, shut } from './state';
import type { CavesState } from './state';
import type { Find, Part } from './types';

const give = (p: PlayerState, kit: Kit, kind: WeaponFind): void =>
  arm(p, kit, FIND_ARMS[classOf(kit)][kind]);

/** A pack's worth, when he lacks it: whether it was taken. */
const pack = (p: PlayerState, kit: Kit, kind: Find['kind'], heal = HEAL): boolean => {
  if (kind === 'ammo') {
    return refill(p, { ...kit, rank: FOUND_RANK });
  }
  if (p.hp >= kit.hp) {
    return false;
  }
  p.hp = Math.min(kit.hp, p.hp + heal);
  return true;
};

/** The supplies within his reach are his when he lacks them, and each taken is a step nearer to being back. */
const restock = (p: PlayerState, s: CavesState, kit: Kit): void => {
  s.def.supplies?.forEach(({ kind, at }, i) => {
    if (s.gone[i] > 0) {
      s.gone[i]--;
    } else if (within(p, at, FIND_R) && pack(p, kit, kind, SUPPLY_HEAL)) {
      s.gone[i] = BACK_IN[kind];
    }
  });
};

/**
 * The finds within his reach are his, a weapon full, a pack once a life and when he lacks it; and the
 * furthest part whose zone he is in is the current one, never one behind nor one still shut.
 */
export const progress = (p: PlayerState, s: CavesState, kit: Kit): void => {
  s.def.finds.forEach(({ kind, at }, i) => {
    if (!within(p, at, FIND_R)) {
      return;
    }
    if (isWeapon(kind)) {
      if (!(s.found & FOUND[kind]) && (kind !== 'third' || s.offered)) {
        s.found |= FOUND[kind];
        give(p, kit, kind);
      }
    } else if (!has(s.taken, i) && pack(p, kit, kind)) {
      s.taken = plus(s.taken, i);
    }
  });
  restock(p, s, kit);
  for (let k = s.def.parts.length - 1; k > s.part; k--) {
    const { enter } = s.def.parts[k];
    if (enter && inZone(enter, p) && !shut(s, k)) {
      s.part = k as Part;
    }
  }
};

/** What he has found by now in his hands again, full, and the packs back: a spawn's (physics/state.ts). */
export const rearm = (p: PlayerState, s: CavesState, kit: Kit): void => {
  // As grant() (rank/index.ts): no charge held at the death fires on the first release.
  p.charge = 0;
  s.taken = 0;
  s.gone.fill(0);
  s.returns++;
  for (const kind of ['first', 'second', 'third'] as const) {
    if (s.found & FOUND[kind]) {
      give(p, kit, kind);
    }
  }
  p.wield = !!p.blade;
};
