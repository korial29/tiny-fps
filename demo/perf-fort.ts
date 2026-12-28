// The perf page's night infiltration (scripts/perf/ --maps fort, `&mode=assassination`): the match as
// conquest sets it up (rulesOf()), not the multiplayer assassination on the fort, which has no
// searchlight, no garrison, no weak spot and the Terran dress alone.
import type { TinyFpsOptions } from '../src/client/play/types';
import { roleKey } from '../src/client/catalog';
import { CAPITAL, FACTIONS, TERRITORIES } from '../src/client/conquest/data';
import { begin, rulesOf } from '../src/client/conquest/state';
import { ROLE } from '../src/shared/kit';
import { TICK_HZ } from '../src/shared/constants/core';
import { WALL } from '../src/shared/fort/data';
import { FORT_MAP, LIVES } from '../src/shared/infiltration/data';
import { rng } from '../src/shared/maths/rng';
import type { GameMode } from '../src/shared/mode';
import type { Room } from '../src/shared/room';
import type { PlayerState, Rules } from '../src/shared/types';

/** --holder's factions, as their classes (scripts/perf/args.mjs HOLDER_NAMES). */
export const HOLDERS = { terran: ROLE.MARINE, hyoko: ROLE.NINJA, krigare: ROLE.HUNTER } as const;

/** The bots' level, as the page's other matches. */
const SKILL = 4;

/**
 * The infiltration played on `map` in `mode`, or undefined elsewhere: the room's rules and the
 * client's options, from the same conquest. `holder` holds the fort, `role` is the player's class
 * (the xeno is no faction: his conquest is the marine's), `seed` draws the officer's post and rounds.
 */
export const infiltrationOf = (
  map: string,
  mode: GameMode,
  { holder, role, seed }: { holder: string | null; role: string | null; seed: number },
): { rules: Partial<Rules> & { map: string }; client: Partial<TinyFpsOptions> } | undefined => {
  if (map !== FORT_MAP || mode !== 'assassination') {
    return undefined;
  }
  const rival = HOLDERS[(holder ?? 'terran') as keyof typeof HOLDERS];
  if (rival === undefined) {
    throw new Error(`no holder ${holder}`);
  }
  const player = FACTIONS.find(f => roleKey(f) === role) ?? ROLE.MARINE;
  // An attack on a land of the holder's that is no capital: no champion, no boss.
  const land = TERRITORIES.find(t => !Object.values(CAPITAL).includes(t.id))!;
  const rules = rulesOf({
    ...begin(player, SKILL, seed),
    phase: 'fight',
    pending: { territory: land.id, mode: 'assassination', kind: 'attack', enemy: rival },
  }) as Partial<Rules> & { map: string };
  return {
    rules,
    client: {
      seed: rules.seed,
      ranked: true,
      factions: { player, rival },
    },
  };
};

/** The points of the garrison's rounds on the yard's floor, inside the walls. */
const yardOf = (room: Room): readonly (readonly number[])[] =>
  room.world.def
    .fort!.rounds.flatMap(r => r.points)
    .filter(([x, y, z]) => y === 0 && Math.abs(x) < WALL.half && Math.abs(z) < WALL.half);

/**
 * What the page does to the room at each snapshot, `man` the own player's state:
 *
 * - keeps the match going to the end of the play. An infiltration ends at the third death or at its
 *   clock, so the page gives the lives and the clock back (three deaths cannot fit between two
 *   snapshots).
 * - puts him in the yard, at a spot of the seed's choice, when he joins and each time he comes back:
 *   from his start outside, the monkey never got in (0 of 60 s, 2026-12-28) and met no guard.
 *
 * The rules themselves are untouched.
 */
export const keeper = (seed: number) => {
  const next = rng(seed);
  let out = true;
  return (room: Room, man: PlayerState | undefined): void => {
    const { sneak, over } = room.ctf;
    if (!sneak || over) {
      return;
    }
    sneak.lives = LIVES;
    (room.ctf as unknown as { clock: number }).clock = room.rules.timeLimit * TICK_HZ;
    if (man && out && !man.down) {
      const yard = yardOf(room);
      const [x, y, z] = yard[Math.floor(next() * yard.length)];
      Object.assign(man, { x, y, z, vx: 0, vy: 0, vz: 0 });
    }
    out = !man || !!man.down;
  };
};
