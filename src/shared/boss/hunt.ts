// The Dictator's hunt (docs/BOSS.md "Escaping him"; the user, 2026-12-24: there must be a way to
// escape when he takes us for his target): one red at a time, for a while, lost out of sight or
// far off, another pulling him away. Pure: room/boss/saber.ts feeds it and acts on it.
import { FAR, HUNT, LOST, PULL, PULL_IN } from './acts';

/** What he keeps of his hunt. */
export interface Hunt {
  /** Ticks on this mark, those in a row without seeing him, and whether he has had him within FAR. */
  on: number;
  unseen: number;
  near: boolean;
  /** His mark before, -1 for none. */
  last: number;
  /** The damage reds did him lately, each with its tick. */
  hits: { id: number; n: number; at: number }[];
  /** The light cuts of his string, the ticks since the last, and his swing at the last tick. */
  cuts: number;
  idle: number;
  swing: number;
  /** Whether his heavy blow met someone. */
  hit: boolean;
  /** The tick of his last charge, and its start: where from, and the metres it runs. */
  charged: number;
  from: [x: number, z: number, run: number];
}

export const hunt = (): Hunt => ({
  on: 0,
  unseen: 0,
  near: false,
  last: -1,
  hits: [],
  cuts: 0,
  idle: 0,
  swing: 0,
  hit: false,
  charged: -Infinity,
  from: [0, 0, 0],
});

/** Starts on a new mark, `was` the one before (-1: none since the last). */
export const mark = (h: Hunt, was: number): void => {
  [h.on, h.unseen, h.near] = [0, 0, false];
  h.last = was < 0 ? h.last : was;
};

/** What a tick of the hunt comes to: it goes on, its time is up, or the mark got away. */
export type Turn = 'on' | 'over' | 'lost';

/** One tick on a mark `d` metres off, `seen` when nothing hides him. */
export const follow = (h: Hunt, d: number, seen: boolean): Turn => {
  h.on++;
  h.unseen = seen ? 0 : h.unseen + 1;
  h.near ||= d <= FAR;
  if (h.unseen >= LOST || (h.near && d > FAR)) {
    return 'lost';
  }
  return h.on >= HUNT ? 'over' : 'on';
};

/**
 * Whom he may take next, of the reds up `ids`: not the mark he had, unless there is no other (so the
 * person is never hunted twice in a row while a mate stands).
 */
export const candidates = <T extends { id: number }>(
  up: readonly T[],
  last: number,
): readonly T[] => {
  const others = up.filter(o => o.id !== last);
  return others.length ? others : up;
};

/** Red `id` did him `n` points of damage at the tick `now`. */
export const struck = (h: Hunt, id: number, n: number, now: number): void => {
  h.hits = h.hits.filter(o => now - o.at < PULL_IN);
  h.hits.push({ id, n, at: now });
};

/** The red who pulls him off his mark `foe`: PULL damage within PULL_IN; undefined with none. */
export const puller = (h: Hunt, foe: number, now: number): number | undefined => {
  const sums = new Map<number, number>();
  for (const { id, n, at } of h.hits) {
    if (id !== foe && now - at < PULL_IN) {
      sums.set(id, (sums.get(id) ?? 0) + n);
    }
  }
  return [...sums].filter(([, n]) => n >= PULL).sort((a, b) => b[1] - a[1])[0]?.[0];
};
