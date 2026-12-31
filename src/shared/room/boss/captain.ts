// The guards' chief in the Dictator's palace (docs/BOSS.md "The waves"; the user, 2026-12-31): he got away at the end of the caves, and is met
// again at the head of the last wave, where he dies for good. While one of his men is up he hangs back on the great stair, under the
// throne, and nothing hurts him; alone, he comes down and fights with his halberd and his three special attacks, the caves' own
// (room/chief/specials.ts). He has no ground to keep to here. Who he is told and how he fights between them: bot/halberd/chief.ts.
import { lairOf } from '../../boss';
import { ATTACKERS, CAPTAIN } from '../../boss/data';
import type { Lair } from '../../boss/data';
import type { Throne } from '../../boss/match';
import type { Sight } from '../../bot/types';
import { RING } from '../../caves/chief/data';
import type { Room } from '../../room';
import { hangsBack } from '../caves/ward';
import { due, fights } from '../chief/specials';
import { byHand } from '../shared';
import type { Player } from '../shared';
import { apart } from './body';

/** Metres over the hall's floor he may be and still be on it: a special attack is for the flat floor, not the stair, the steps nor a gallery. */
const FLAT = 0.1;

/** The places of this fight. */
const lair = (room: Room, throne: Throne): Lair =>
  lairOf(room.mapName, room.world.def, throne.kind);

/** Whom he goes for: the nearest red up, a person counted nearer, the one he is after kept till another is well nearer. */
const markOf = (p: Player, reds: readonly Player[], was: number): Player | undefined => {
  const far = (r: Player) =>
    apart(p.state, r.state) -
    (byHand(r) ? CAPTAIN.person : 0) -
    (r.info.id === was ? CAPTAIN.keep : 0);
  return reds
    .filter(r => !r.state.down)
    .reduce<Player | undefined>((a, r) => (!a || far(r) < far(a) ? r : a), undefined);
};

/** What he is told as he thinks: his place while he hangs back, with nobody up, and while he gets his breath back; else his man. Nothing for anyone else. */
export const captainSight = (room: Room, p: Player): Pick<Sight, 'chief' | 'order'> => {
  const throne = room.ctf.boss;
  if (!throne || !p.info.chief) {
    return {};
  }
  const { arena, captain: post = arena } = lair(room, throne);
  const held = hangsBack(room, p);
  const { mark } = throne.captain.plan;
  const [x, y, z] = held ? post : arena;
  return {
    chief: { held },
    order: { to: [x, y, z], ...(!held && mark >= 0 && !p.bot?.spent && { foe: mark }) },
  };
};

/** One tick of his fight alone, his men down: none before, nor once he is dead or nobody is up. */
export const captain = (room: Room, throne: Throne, players: readonly Player[]): void => {
  const his = throne.captain;
  const p = players.find(o => o.info.chief && !o.state.down);
  const reds = players.filter(r => r.info.team === ATTACKERS);
  const man = p && !hangsBack(room, p) ? markOf(p, reds, his.plan.mark) : undefined;
  if (!p || !man) {
    [his.duel, his.plan.mark] = [undefined, -1];
    return;
  }
  // In a special he keeps to whom he started it at.
  const kept = his.duel?.act
    ? reds.find(r => r.info.id === his.plan.mark && !r.state.down)
    : undefined;
  const on = kept ?? man;
  const [, floor] = lair(room, throne).arena;
  fights(
    room,
    p,
    reds,
    on,
    late =>
      (late || due(room)) &&
      Math.abs(p.state.y - floor) < FLAT &&
      on.state.y - p.state.y < RING.level,
  );
  his.plan.mark = on.info.id;
};
