// What an embedding page can ask of a match: each player's frags and how the last match ended,
// read off the host's text messages (the public side of the HUD's ranking).
import type { ServerText } from '../../shared/protocol/text';
import type { MatchResult } from '../play/types';
import { createFrags } from './ranking';

export const createTally = () => {
  const frags = createFrags();
  let result: MatchResult | undefined;
  let you: number | undefined;
  return {
    /** The frags by player id (empty outside deathmatch), live. */
    frags: frags.map,
    /** How the last match ended, until the next one does. */
    result: (): MatchResult | undefined => result,
    /** The own player's id, from the host's last roster; undefined before the first. */
    you: (): number | undefined => you,
    /** Takes a message; returns the event it makes ('frag' or 'end'), if any. */
    take(m: ServerText | null): 'frag' | 'end' | undefined {
      if (m?.t == 'roster') {
        frags.set(m.frags);
        you = m.you;
      } else if (m?.t == 'frag') {
        frags.add(m.by, m.n);
        return 'frag';
      } else if (m?.t == 'end') {
        const { score, players, top, wave, lost } = m;
        result = {
          score,
          players,
          ...(top ? { top } : {}),
          ...(wave === undefined ? {} : { wave }),
          ...(lost === undefined ? {} : { lost }),
        };
        return 'end';
      }
      return undefined;
    },
  };
};
