// The fog of war over the enemy's markers (lot 2, 2026-12-20): an enemy shows on the overview when
// a fighter of ours stands within FOG_R of him, or sees him (a clear line from eye to chest) within
// SIGHT_R; or within RADAR_R of a flank point (A or C) its side holds, the radar of the user's
// identical flanks (2026-12-21; lot 2's relay at A showed them all). A kind of squad may see further
// (Eyes; a conquest army's Scouts, the user, 2026-12-24). Pure, no DOM (fog.test.ts).
import type { Vec3 } from '../nav';
import type { World } from '../world';
import { EYE_UP, FOG_R, RADAR_R, SIGHT_R } from './data';
import type { Eyes } from './data';
import { blocked } from './cover';

/** A fighter as the fog sees him. */
export interface Seen {
  id: number;
  team: number;
  x: number;
  y: number;
  z: number;
  down: number;
  /** His squad's kind's sight; FOG_R and SIGHT_R when unset. */
  eyes?: Eyes;
  /** A plane's pilot (the user, 2026-12-22): he lifts the fog this far round him across the ground, whatever stands there. */
  over?: number;
}

/** A fighter's sight unless his squad's kind gives another. */
const EYES: Eyes = { near: FOG_R, far: SIGHT_R };

/** The chest: what a look aims at, a metre over the feet. */
const CHEST = 1;

/** Whether `e` stands within RADAR_R of one of `radars` (the flanks held), across the ground. */
export const onRadar = (radars: readonly Vec3[], e: { x: number; z: number }): boolean =>
  radars.some(r => Math.hypot(e.x - r[0], e.z - r[2]) <= RADAR_R);

/**
 * The enemies of `team` it sees: those up near or in sight of its own, or on the radar of one of
 * `radars`, the flank points it holds.
 */
export const seenBy = (
  w: World,
  team: number,
  fighters: readonly Seen[],
  radars: readonly Vec3[],
): Set<number> => {
  const theirs = fighters.filter(f => f.team !== team && !f.down);
  const ours = fighters.filter(f => f.team === team && !f.down);
  const seen = new Set<number>();
  for (const e of theirs) {
    const chest: Vec3 = [e.x, e.y + CHEST, e.z];
    const by = (o: Seen) => {
      if (o.over) {
        return Math.hypot(e.x - o.x, e.z - o.z) <= o.over;
      }
      const d = Math.hypot(e.x - o.x, e.y - o.y, e.z - o.z);
      const { near, far } = o.eyes ?? EYES;
      return d <= near || (d <= far && !blocked(w, [o.x, o.y + EYE_UP, o.z], chest));
    };
    if (onRadar(radars, e) || ours.some(by)) {
      seen.add(e.id);
    }
  }
  return seen;
};
