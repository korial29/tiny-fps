// What an embedding page can ask of a match: each player's frags and how the last match ended,
// read off the host's text messages (the public side of the HUD's ranking).
import type { ServerText } from '../../shared/protocol/text';
import type { MatchResult } from '../play/types';
import { pickNemesis } from '../conquest/nemesis';
import type { NemesisReport } from '../conquest/nemesis';
import { createFrags } from './ranking';

export const createTally = () => {
  const frags = createFrags();
  let result: MatchResult | undefined;
  let you: number | undefined;
  let players: Extract<ServerText, { t: 'roster' }>['players'] = [];
  /** Who downed the own player this match, one id a death; and whether he put the nemesis down. */
  let killers: number[] = [];
  let slain = false;
  return {
    /** The frags by player id (empty outside deathmatch), live. */
    frags: frags.map,
    /** How the last match ended, until the next one does. */
    result: (): MatchResult | undefined => result,
    /** The own player's id, from the host's last roster; undefined before the first. */
    you: (): number | undefined => you,
    /** The conquest's grudge, read off this match's frags (conquest/nemesis.ts): the foe that downed the own player most, and the nemesis slain. */
    nemesis(): NemesisReport {
      const foes = killers.filter(id => {
        const p = players.find(q => q.id == id);
        return p?.bot && p.team != players.find(q => q.id == you)?.team;
      });
      const p = players.find(q => q.id == pickNemesis(foes));
      return {
        ...(p?.role === undefined
          ? {}
          : { foe: { name: p.name, role: p.role, rank: p.rank ?? 1 } }),
        slain,
      };
    },
    /** Takes a message; returns the event it makes ('frag', 'aboard' or 'end'), if any. */
    take(m: ServerText | null): 'frag' | 'aboard' | 'end' | undefined {
      if (m?.t == 'roster') {
        frags.set(m.frags);
        you = m.you;
        players = m.players;
      } else if (m?.t == 'frag') {
        frags.add(m.by, m.n);
        if (m.first) {
          [killers, slain] = [[], false];
        }
        if (m.who === you) {
          killers.push(m.by);
        }
        slain ||= m.by === you && !!players.find(p => p.id == m.who)?.nemesis;
        return 'frag';
      } else if (m?.t == 'aboard') {
        return 'aboard';
      } else if (m?.t == 'end') {
        const { score, players, top, wave, lost, win } = m;
        result = {
          score,
          players,
          ...(top ? { top } : {}),
          ...(wave === undefined ? {} : { wave }),
          ...(lost === undefined ? {} : { lost }),
          ...(win === undefined ? {} : { win }),
        };
        return 'end';
      }
      return undefined;
    },
  };
};
