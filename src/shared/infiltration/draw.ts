// What the match's seed draws of an infiltration: the officer's post and the rounds walked. The walls
// never change (docs/INFILTRATION.md).
import { rng } from '../maths/rng';
import type { Spawn } from '../world';
import { GUARDS } from './data';
import type { FortDef, Round } from './types';

export interface Draw {
  post: Spawn;
  /** One a guard, all different while the fort has enough. */
  rounds: Round[];
}

export const drawOf = (fort: FortDef, seed = 0): Draw => {
  const next = rng(seed);
  const post = fort.posts[Math.floor(next() * fort.posts.length)];
  const left = fort.rounds.filter(r => !r.always);
  const rounds = fort.rounds.filter(r => r.always);
  // The searchlights' sentries walk none.
  const walked = GUARDS - (fort.searchlights?.length ?? 0);
  while (rounds.length < walked && left.length) {
    rounds.push(...left.splice(Math.floor(next() * left.length), 1));
  }
  return { post, rounds };
};
