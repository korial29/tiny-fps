// The fog of war over the enemy's markers (lot 2, 2026-12-20): an enemy shows on the overview when
// a fighter of ours stands within FOG_R of him, or sees him (a clear line from eye to chest) within
// SIGHT_R; the holder of the radio relay (point A) sees them all. Pure, no DOM (fog.test.ts).
import type { Vec3 } from '../../src/shared/nav';
import type { World } from '../../src/shared/world';
import { EYE_UP, FOG_R, SIGHT_R } from './data';
import { blocked } from './cover';

/** A fighter as the fog sees him. */
export interface Seen {
  id: number;
  team: number;
  x: number;
  y: number;
  z: number;
  down: number;
}

/** The chest: what a look aims at, a metre over the feet. */
const CHEST = 1;

/** The enemies of `team` it sees: every one up with `relay`, else those near or in sight of its own. */
export const seenBy = (
  w: World,
  team: number,
  fighters: readonly Seen[],
  relay: boolean,
): Set<number> => {
  const theirs = fighters.filter(f => f.team !== team && !f.down);
  if (relay) {
    return new Set(theirs.map(f => f.id));
  }
  const ours = fighters.filter(f => f.team === team && !f.down);
  const seen = new Set<number>();
  for (const e of theirs) {
    const chest: Vec3 = [e.x, e.y + CHEST, e.z];
    const by = (o: Seen) => {
      const d = Math.hypot(e.x - o.x, e.y - o.y, e.z - o.z);
      return d <= FOG_R || (d <= SIGHT_R && !blocked(w, [o.x, o.y + EYE_UP, o.z], chest));
    };
    if (ours.some(by)) {
      seen.add(e.id);
    }
  }
  return seen;
};
