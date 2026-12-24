// The hero's takeover (the main session, 2026-12-20): a hero down is not brought back; past the
// death view the player takes a fighter of his army who is up, his own squad's first, then the
// nearest. The player keeps his id (the room's and the game's: his connection, his prediction): the
// two fighters' bodies and classes change places, so his id stands where the fighter stood and the
// fighter's id lies where the hero fell, each in the other's squad. No DOM (takeover.test.ts).
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { dressed } from './dress';
import type { Squad } from './squads';

type Player = ReturnType<Room['players']>[number];

/**
 * The fighter the hero `hero` of `team`, down where he lies (`at`), takes over: of his team's squads,
 * a fighter up of his own squad first while it has any (it is off the field once lost, roll.ts), else of the others; the nearest each time. Undefined: none up.
 */
export const heirOf = (
  squads: readonly Squad[],
  hero: number,
  team: number,
  alive: (id: number) => PlayerState | undefined,
  at: { x: number; z: number },
): number | undefined => {
  const mine = squads.find(s => s.ids.includes(hero));
  const nearest = (ids: readonly number[]) => {
    let best: { id: number; d: number } | undefined;
    for (const id of ids) {
      const p = id === hero ? undefined : alive(id);
      const d = p && Math.hypot(p.x - at.x, p.z - at.z);
      if (d !== undefined && (!best || d < best.d)) {
        best = { id, d };
      }
    }
    return best?.id;
  };
  return (
    nearest(mine?.ids ?? []) ??
    nearest(squads.filter(s => s.team === team && s !== mine).flatMap(s => s.ids))
  );
};

/** `a` and `b` change bodies (every state field but the id), classes and traits, and squads. */
export const swapBodies = (a: Player, b: Player, squads: readonly Squad[]): void => {
  const was = { ...a.state };
  Object.assign(a.state, b.state, { id: a.state.id });
  Object.assign(b.state, was, { id: b.state.id });
  [a.info, b.info] = [
    dressed(a.info, b.info.role, b.info.trait),
    dressed(b.info, a.info.role, a.info.trait),
  ];
  for (const sq of squads) {
    sq.ids = sq.ids.map(id => (id === a.info.id ? b.info.id : id === b.info.id ? a.info.id : id));
  }
};
