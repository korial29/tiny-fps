// What the host keeps of Kazehime beside her act (boss/match.ts Throne.kaze): her shrines, what she has thrown
// and blown, the eye of her cyclone, her dive. Pure: room/boss/kaze/ moves it.
import type { Draft, Eye, Gale, Gust, KazeState, Lane, Shrine } from '../../types';

export interface Kaze {
  /** The shrines raised so far (ROUNDS at most). */
  round: number;
  shrines: Shrine[];
  /** At the next tick the bodies of this round leave the room; 'raise', three priests and their shrines then come in (Throne.march()). */
  turn?: 'clear' | 'raise';
  /** The priests put at their shrine already, by id. */
  posted: Set<number>;
  gales: Gale[];
  gust?: Gust;
  eye?: Eye;
  /** Where the eye glides to, and the ticks it still rests before. */
  to: [x: number, z: number];
  still: number;
  /** It has closed in and rested once. */
  settled: boolean;
  drafts: Draft[];
  lane?: Lane;
  /** Her dive: where she drew back from, and whether it met somebody. */
  from: [x: number, y: number, z: number];
  met: boolean;
  /** Ticks before her next attack, the attacks done in this phase, and the last red she aimed at. */
  pause: number;
  done: number;
  /** Ticks each red has spent outside the eye, by id. */
  out: Map<number, number>;
  /** The hit now dealt comes from a red in the air (AIR). */
  aired: boolean;
}

export const kaze = (): Kaze => ({
  ...{ round: 0, shrines: [], posted: new Set() },
  ...{ gales: [], to: [0, 0], still: 0, settled: false, drafts: [], from: [0, 0, 0], met: false },
  ...{ pause: 0, done: 0, out: new Map(), aired: false },
});

/** Her act cut short (a knee, a stun, the last shrine): her blades, her gust and her lane die out; `all`, her storm too. */
export const lull = (k: Kaze, all: boolean): void => {
  [k.gales, k.gust, k.lane] = [[], undefined, undefined];
  if (all) {
    [k.eye, k.drafts] = [undefined, []];
    k.out.clear();
  }
};

/** The state as Snapshot.boss tells it. */
export const kazeWire = (k: Kaze): KazeState => ({
  round: k.round,
  shrines: k.shrines.map(s => ({ ...s })),
  gales: k.gales.map(g => ({ ...g })),
  drafts: k.drafts.map(d => ({ ...d })),
  ...(k.gust ? { gust: { ...k.gust } } : {}),
  ...(k.eye ? { eye: { ...k.eye } } : {}),
  ...(k.lane ? { lane: { ...k.lane } } : {}),
});
