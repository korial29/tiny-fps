// The squads made from the room's players (moved out of tactics.ts, 2026-12-22): who is in which,
// his class and his arms, and who is in none, out of the match from the start. No DOM.
import { grant } from '../rank/index';
import type { Room } from '../room';
import { DROP_RANK } from './data';
import type { Kinds } from './data';
import type { Force, Shop } from './force';
import { squadsOf } from './squads';
import type { Squad } from './squads';

type Player = ReturnType<Room['players']>[number];

export const createMuster = (o: {
  room: Room;
  /** Each side's shop, its kinds and its force, by team. */
  shops: () => readonly Shop[];
  kinds: () => Kinds[];
  forces: readonly Force[];
  /** Each seat's hero, by team. */
  heroes: () => readonly (number | undefined)[];
  dead: Set<number>;
  /** TacticsSetup.heroRank. */
  heroRank?: number;
}) => {
  const { room, dead } = o;
  let squads: Squad[] = [];
  /** The fighters of the room in no squad (a side's force is smaller than the room's): out of the match from the start. */
  let benched = new Set<number>();

  /** The squads of the forces, from the players where they stand. */
  const enroll = () => {
    squads = squadsOf(
      room.players().map(p => ({ id: p.info.id, team: p.info.team, state: p.state })),
      o.heroes(),
      o.forces,
      o.kinds(),
    );
  };

  /**
   * Fighter `p` armed with his squad's kind's loadout (its rank, DROP_RANK by default, and its
   * weapons), as dropped in (rank/index.ts grant()); one in no squad with his class's at DROP_RANK.
   */
  const armOne = (p: Player) => {
    if (!p.bot && o.heroRank !== undefined) {
      grant(p.state, { ...room.kit(p), rank: o.heroRank });
      return;
    }
    const sq = squads.find(q => q.ids.includes(p.info.id));
    const kind = sq && o.shops()[sq.team].kinds[sq.type];
    grant(p.state, { ...room.kit(p), rank: kind?.rank ?? DROP_RANK }, kind?.weapons);
  };

  return {
    squads: (): Squad[] => squads,
    benched: () => benched,
    enroll,
    armOne,
    arm() {
      for (const p of room.players()) {
        armOne(p);
      }
    },
    /** Everyone in no squad is out of the match, and stays down (the draw hides him, view.ts). */
    bench() {
      const inSquad = new Set(squads.flatMap(s => s.ids));
      benched = new Set(room.players().flatMap(p => (inSquad.has(p.info.id) ? [] : [p.info.id])));
      for (const id of benched) {
        dead.add(id);
      }
    },
    /** The squads of the forces, each fighter given his squad's class. */
    dress() {
      enroll();
      for (const sq of squads) {
        for (const id of sq.ids) {
          const p = room.players().find(q => q.info.id === id)!;
          p.info = { ...p.info, role: sq.role };
        }
      }
    },
  };
};
