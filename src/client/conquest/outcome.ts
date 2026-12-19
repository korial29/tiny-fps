// Whether the player won a conquest match (the user, 2026-12-16), from TinyFps.result() on the
// 'end' event. A draw is no win: the territory is not taken.
import { winnerOf } from '../../shared/protocol/text';
import type { MatchResult } from '../play/types';

/** `id` and `team` are the player's own (TinyFps.you() and his PlayerInfo). */
export const won = (r: MatchResult, id: number, team: number): boolean => {
  if (r.top) {
    // Deathmatch: alone at the top.
    return r.top.length == 1 && r.top[0] == id;
  }
  if (r.lost !== undefined) {
    // Survival: held out to the end, whether by the clock or Rules.waves.
    return !r.lost;
  }
  // Capture the flag: more captures than the other team; assassination: the host's word.
  return winnerOf(r) == team;
};
