// Who is a crawler and who a zombie (PlayerInfo.kind, survival/crawler/ in shared), as the last
// roster told it: the renderer draws the crawler (model.ts) and leaves out the body of a
// man whose zombie stands where he fell.
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerInfo } from '../../../shared/types';
import { setGuards } from '../../guards/state';

type Kin = readonly (Pick<PlayerInfo, 'id'> & Partial<PlayerInfo>)[];

/** The last roster, and the actors of the caves' scenes (caves/cast/), with ids no room gives, beside every one. */
let [told, cast]: [Kin, Kin] = [[], []];
let kinds = new Map<number, number>();
/** Each zombie's victim: his id to the zombie's. */
let risen = new Map<number, number>();

const tell = (players: Kin): void => {
  const guards = players.filter(p => p.kind === KIND.GUARD);
  setGuards(
    guards.map(p => p.id),
    guards.filter(p => p.chief).map(p => p.id),
  );
  kinds = new Map(players.flatMap(p => (p.kind ? [[p.id, p.kind] as [number, number]] : [])));
  risen = new Map(
    players.flatMap(p =>
      p.kind === KIND.ZOMBIE && p.of !== undefined ? [[p.of, p.id] as [number, number]] : [],
    ),
  );
};

/** The roster's kinds, kept until the next one. */
export const setKin = (roster: Kin): void => tell([...(told = roster), ...cast]);

/** The kinds of a scene's actors, kept through every roster from now on. */
export const castKin = (actors: Kin): void => tell([...told, ...(cast = actors)]);

/** KIND of the player `id`, 0 for none. */
export const kindOf = (id: number): number => kinds.get(id) ?? 0;

/**
 * Whether the player `id` prints its feet into the soil: not a crawler, whose long thin legs leave
 * no mark (the user, 2026-12-12: no footprints). It still treads with a xeno's soft steps.
 */
export const printsFeet = (id: number): boolean => kindOf(id) !== KIND.CRAWLER;

/** The id of the zombie the body of the player `id` rose as, if one is in the room. */
export const zombieOf = (id: number): number | undefined => risen.get(id);

/** The id of the man whose body the zombie `id` rose from, if it is one. */
export const victimOf = (id: number): number | undefined => {
  for (const [man, zombie] of risen) {
    if (zombie === id) {
      return man;
    }
  }
  return undefined;
};

/** Whether the player `p` has a crawler latched on his face (latch.ts in shared: locked with one). */
export const crawled = (p: { lock?: number; foe?: number }): boolean =>
  !!p.lock && p.foe !== undefined && kindOf(p.foe) === KIND.CRAWLER;
