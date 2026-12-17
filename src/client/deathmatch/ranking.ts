// The deathmatch ranking: who leads, from the roster's colours and the frags the host told.
import type { PlayerInfo } from '../../shared/types';

/** One line of the ranking. */
export interface Row {
  id: number;
  name: string;
  /** His own colour (PlayerInfo.color). */
  color: string;
  frags: number;
  /** His rank (rank/data.ts), for his insignia: a ranked room's alone (conquest), absent elsewhere. */
  rank?: number;
  /** From 1; players on the same frags share no place, the lower id comes first. */
  place: number;
}

/** Lines of the HUD's ranking before the own one is added under them. */
export const TOP = 5;

/** Everyone by frags, the most first and the lowest id first among equals. */
export const rank = (
  players: readonly (Pick<PlayerInfo, 'id' | 'name' | 'color'> & { rank?: number })[],
  frags: ReadonlyMap<number, number>,
): Row[] =>
  players
    .map(p => ({
      id: p.id,
      name: p.name,
      color: p.color,
      frags: frags.get(p.id) ?? 0,
      ...(p.rank === undefined ? {} : { rank: p.rank }),
      place: 0,
    }))
    .sort((a, b) => b.frags - a.frags || a.id - b.id)
    .map((r, i) => ({ ...r, place: i + 1 }));

/** The lines to show: the first `TOP`, and the own player under them when he is further down. */
export const board = (rows: readonly Row[], me: number): Row[] => {
  const out = rows.slice(0, TOP);
  const own = rows.find(r => r.id === me);
  if (own && !out.includes(own)) {
    out.push(own);
  }
  return out;
};

/** The frags of the players of a deathmatch, as the host told them. */
export interface Frags {
  /** A new match, or a roster that carries the counts: they replace all. */
  set(list: readonly [id: number, n: number][] | undefined): void;
  /** A frag message: `by` has `n` now. */
  add(by: number, n: number): void;
  map: ReadonlyMap<number, number>;
}

export const createFrags = (): Frags => {
  const map = new Map<number, number>();
  return {
    map,
    set(list) {
      if (list) {
        map.clear();
        list.forEach(([id, n]) => map.set(id, n));
      }
    },
    add: (by, n) => void map.set(by, n),
  };
};
