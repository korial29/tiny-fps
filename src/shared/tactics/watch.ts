// What each side sees through the fog (fog.ts; moved out of tactics.ts, 2026-12-22), looked at
// every FOG_EVERY seconds. No DOM.
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import type { SquadKind } from './data';
import { onRadar, seenBy } from './fog';
import type { Point } from './points';
import { flanksOf } from './reinforce';

type Player = ReturnType<Room['players']>[number];

export const createWatch = (o: {
  room: Room;
  points: () => Point[];
  byId: () => ReadonlyMap<number, Player>;
  /** Whether body `id` flies, and how far round it he lifts the fog (vehicles/garage.ts). */
  over: (id: number) => { over?: number };
  /** The kind of fighter `id`'s squad, whose sight he has (SquadKind.eyes); none in no squad. */
  kindOf: (id: number) => SquadKind | undefined;
}) => {
  const { room } = o;
  /** The enemies each side sees through the fog (fog.ts), looked at every FOG_EVERY seconds. */
  let fog: Set<number>[] = [new Set(), new Set()];
  /** The flank points `team` holds, each a radar (fog.ts onRadar(), the user's identical flanks). */
  const radarsOf = (team: number) => flanksOf(o.points(), team).map(p => p.at);

  return {
    look() {
      const fighters = room.players().map(p => {
        const eyes = o.kindOf(p.info.id)?.eyes;
        return {
          team: p.info.team,
          ...p.state,
          ...o.over(p.info.id),
          ...(eyes ? { eyes } : {}),
        };
      });
      fog = [0, 1].map(t => seenBy(room.world, t, fighters, radarsOf(t)));
    },
    /** Whether `team` sees fighter `id`: its own, or an enemy out of the fog (fog.ts). */
    sees: (team: number, id: number) => o.byId().get(id)?.info.team === team || fog[team].has(id),
    /** Whether `at` lies under the radar of a flank `team` holds (fog.ts onRadar()). */
    onRadar: (team: number, at: Vec3) => onRadar(radarsOf(team), { x: at[0], z: at[2] }),
  };
};
