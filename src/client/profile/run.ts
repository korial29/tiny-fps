// The XP a match earns the own player (the user, 2026-12-16): each deed adds its XP as it happens
// (XP, rank/data.ts), a line of the end screen's breakdown each. The end of the match settles what
// the live count may have missed (a return it could not see) from the host's own tally. No DOM.
import { XP } from '../../shared/rank/data';
import type { Result } from '../../shared/protocol/text';
import type { LiveProfile } from './store';

/** The deeds, in the order the end screen lists them. */
export const DEEDS = [
  'frag',
  'nemesis',
  'capture',
  'return',
  'wave',
  'match',
  'win',
  'dictator',
  'chief',
  'streak',
  'loss',
  'star1',
  'star2',
  'star3',
] as const;
export type Deed = (typeof DEEDS)[number];

const WORTH: Record<Deed, number> = {
  frag: XP.FRAG,
  nemesis: XP.NEMESIS,
  capture: XP.CAPTURE,
  return: XP.RETURN,
  wave: XP.WAVE,
  match: XP.MATCH,
  win: XP.WIN,
  dictator: XP.DICTATOR,
  // A capital's boss: its line only names him, his match pays the win and the stars.
  chief: 0,
  // The streak bonus is a share of the match's gain (createRun's `bonus`), not a fixed deed.
  streak: 0,
  loss: XP.LOSS,
  star1: XP.STAR,
  star2: XP.STAR,
  star3: XP.STAR,
};

/** How a match ended for the own player. */
export type Outcome = 'win' | 'loss' | 'draw';

export interface Gain {
  /** The XP the profile truly changed by. */
  gained: number;
  rankUp: boolean;
}

/** One match's XP: `deed` adds one, `end` settles the match; `count` and `xp` read the breakdown. */
export const createRun = (
  profile: LiveProfile,
  onGain?: (g: Gain, deed: Deed) => void,
  /** The conquest's win streak bonus (streakBonus()): a won match earns that share more, a fraction. */
  bonus = 0,
) => {
  const counts = Object.fromEntries(DEEDS.map(d => [d, 0])) as Record<Deed, number>;
  /** The XP each deed truly earned (a loss never goes under the rank's own threshold). */
  const earned: Record<Deed, number> = { ...counts };
  let ended = false;
  const deed = (d: Deed, times = 1) => {
    for (let i = 0; i < times; i++) {
      const g = profile.add(WORTH[d]);
      counts[d]++;
      earned[d] += g.gained;
      onGain?.(g, d);
    }
  };
  const total = () => DEEDS.reduce((n, d) => n + earned[d], 0);
  return {
    deed,
    count: (d: Deed) => counts[d],
    xp: (d: Deed) => earned[d],
    /** Everything this match changed the profile by. */
    total,
    /** A new match: the counts start again. */
    reset() {
      DEEDS.forEach(d => (counts[d] = earned[d] = 0));
      ended = false;
    },
    /**
     * The match is over, once: the host's tally `mine` tops up the captures, returns and frags the
     * live count missed, then the match, and the win or the loss. A draw gets the match alone.
     */
    end(outcome: Outcome, mine?: Pick<Result, 'caps' | 'returns' | 'frags'>) {
      if (ended) {
        return;
      }
      ended = true;
      if (mine) {
        deed('frag', Math.max(0, mine.frags - counts.frag));
        deed('capture', Math.max(0, mine.caps - counts.capture));
        deed('return', Math.max(0, mine.returns - counts.return));
      }
      deed('match');
      if (outcome != 'draw') {
        deed(outcome);
      }
      // A win in a row: the match's whole gain again, times the bonus, as one line of its own.
      const extra = outcome == 'win' ? Math.round(bonus * Math.max(0, total())) : 0;
      if (extra > 0) {
        const g = profile.add(extra);
        counts.streak++;
        earned.streak += g.gained;
        onGain?.(g, 'streak');
      }
    },
  };
};

export type Run = ReturnType<typeof createRun>;
