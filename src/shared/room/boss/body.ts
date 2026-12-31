// What the bosses' acts share in the room: who sees whom, whom a blow meets, a blow on a red, a body
// thrown off, and the hunt: the choice of a mark, and what ends it.
import { HUNT_REST, LOOK } from '../../boss/acts';
import { ACT } from '../../boss/data';
import { candidates, mark, puller } from '../../boss/hunt';
import type { Turn } from '../../boss/hunt';
import type { Throne } from '../../boss/match';
import { duelFoe, nemesisOn } from '../../bot/boss';
import { toward, turn } from '../../bot/geometry';
import { PLAYER_R } from '../../constants/core';
import { felled } from '../../gun';
import { eyeHeight, stumble } from '../../physics';
import { aimedAt } from '../../survival/crawler/body';
import { FALL } from '../../types';
import type { PlayerState } from '../../types';
import { hidden } from '../../world';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** Whether nothing stands between the eyes of `p` and the chest of `q`. */
export const sees = (room: Room, p: PlayerState, q: PlayerState): boolean =>
  !hidden(
    room.world,
    [p.x, p.y + eyeHeight(p), p.z],
    [q.x, q.y + aimedAt(q, eyeHeight(q) * 0.75), q.z],
  );

/** Metres between two bodies on the floor plane. */
export const apart = (p: PlayerState, q: PlayerState): number => Math.hypot(q.x - p.x, q.z - p.z);

/** Whether a blow of `p` toward `aim` meets `q`: within `reach` and `arc` radians either side, `level` over or under his feet, and nothing between them. */
export const meets = (
  room: Room,
  p: PlayerState,
  q: PlayerState,
  aim: number,
  reach: number,
  arc: number,
  level: number,
): boolean => {
  const d = apart(p, q);
  return (
    d <= reach &&
    Math.abs(q.y - p.y) < level &&
    (d < PLAYER_R || Math.abs(turn(aim, toward(p.x, p.z, q.x, q.z))) <= arc) &&
    sees(room, p, q)
  );
};

/**
 * The stumble a boss's blow leaves on `foe`, thrown (dx, dz). It is the boss's (`by`): the banner names
 * who tackled (beats.ts), and a `by` left at 0 told the player he had tackled himself.
 */
export const knock = (
  boss: Player,
  foe: Player,
  dx: number,
  dz: number,
  ticks: number,
  push?: number,
): void => {
  stumble(foe.state, dx, dz, ticks, push);
  foe.by = boss.info.id;
};

/** `foe` stumbles for `ticks`, thrown away from `boss`, or along `way`, at `push` m/s; not one in a lock nor lying. */
export const throwOff = (
  boss: Player,
  foe: Player,
  ticks: number,
  push: number,
  way?: readonly [number, number],
): void => {
  const [p, q] = [boss.state, foe.state];
  if (q.down || q.lock) {
    return;
  }
  const d = apart(p, q);
  const [dx, dz] = way ?? (d > 1e-3 ? [(q.x - p.x) / d, (q.z - p.z) / d] : [0, 1]);
  knock(boss, foe, dx, dz, ticks, push);
  q.zap = false;
};

/** `hp` of a blow of his on the red `foe`, thrown (dx, dz) as he falls; true when it landed and left him up. */
export const wound = (
  room: Room,
  boss: Player,
  foe: Player,
  hp: number,
  how: number,
  dx: number,
  dz: number,
  arm?: number,
): boolean => {
  const before = room.ctf.boss?.landed.get(foe.info.id);
  const down = room.harm(foe, hp, boss, how, felled(FALL.STRUCK, dx, dz), arm);
  return !down && room.ctf.boss?.landed.get(foe.info.id) !== before;
};

/** His next mark among the reds up: the one duelFoe() picks, not the last unless he is alone. */
export const choose = (throne: Throne, boss: Player, up: readonly Player[]): Player | undefined => {
  const was = throne.foe >= 0 ? throne.foe : throne.hunt.last;
  const seen = candidates(
    up.map(p => ({ id: p.info.id, team: p.info.team, state: p.state, bot: !!p.bot })),
    was,
  );
  const me = { id: boss.info.id, team: boss.info.team, state: boss.state };
  const id = duelFoe(me, seen, nemesisOn(throne.seed, throne.now))?.id;
  return up.find(p => p.info.id === id);
};

/** He hunts red `id` from now on (-1: nobody). */
export const take = (throne: Throne, id: number): void => {
  mark(throne.hunt, throne.foe);
  throne.foe = id;
};

/** Out of breath, nobody hunted: he looks round, longer before a lone player. */
const letGo = (throne: Throne, alone: boolean): void => {
  take(throne, -1);
  throne.hunt.cuts = 0;
  throne.go(ACT.REST, alone ? HUNT_REST : LOOK);
};

/**
 * A tick of the hunt of `foe` among the reds `up`, `step` what it came to (follow()): true while it goes
 * on; false when he turned on another, lost him, or his time was up. `busy`: a string of his runs,
 * which his time waits for.
 */
export const stalk = (
  throne: Throne,
  boss: Player,
  up: readonly Player[],
  foe: Player | undefined,
  step: Turn | undefined,
  busy: boolean,
): boolean => {
  const h = throne.hunt;
  const pulled = up.find(r => r.info.id === puller(h, throne.foe, throne.now));
  const alone = up.length === 1;
  if (pulled && foe) {
    h.hits = [];
    take(throne, pulled.info.id);
  } else if (!foe) {
    take(throne, choose(throne, boss, up)?.info.id ?? -1);
  } else if (step === 'lost') {
    letGo(throne, alone);
  } else if (step !== 'over' || busy) {
    return true;
  } else if (alone) {
    letGo(throne, true);
  } else {
    take(throne, choose(throne, boss, up)?.info.id ?? -1);
  }
  return false;
};
