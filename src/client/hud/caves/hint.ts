// The caves' line: the part's objective, and under it the hint of the first gesture of the part he has not
// made yet. Pure but for what he has learnt, kept for the page's match. No DOM.
import { FOUND } from '../../../shared/caves/data';
import type { CavesWire } from '../../../shared/caves/state';
import { KEY, MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { ClassKey } from '../../../shared/rank';
import { CALLED, HELD, HINTS, OBJECTIVE, WEAPON_TEXT } from './data';
import type { Gesture, Hint } from './data';

const CLIMBS: readonly number[] = [MODE.HANG, MODE.CLIMB, MODE.VAULT, MODE.WALLRUN, MODE.AIR];
const FIRE = (_: PlayerState, keys: number) => !!(keys & KEY.FIRE);

const DONE: { readonly [G in Gesture]: (p: PlayerState, keys: number) => boolean } = {
  move: (_, keys) => !!(keys & (KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT)),
  strike: FIRE,
  fire: FIRE,
  climb: p => CLIMBS.includes(p.mode),
  second: FIRE,
  sprint: (_, keys) => !!(keys & KEY.SPRINT),
};

/** A key's name on the screen: 'KeyC' is C, 'ShiftLeft' SHIFT. */
const nameOf = (code: string): string => code.replace(/^Key|Left$/, '').toUpperCase();

const told = (h: Hint, cls: ClassKey): string =>
  h.gesture === 'fire'
    ? WEAPON_TEXT[cls].first
    : h.gesture === 'second'
      ? WEAPON_TEXT[cls].second
      : h.codes
        ? `${h.codes.map(nameOf).join(' ')}: ${h.text}`
        : h.text;

export const createCoach = () => {
  const learnt = new Set<Gesture>();
  return (
    { part, found, held, called }: CavesWire,
    p: PlayerState | undefined,
    keys: number,
    cls: ClassKey,
  ): string => {
    const line = called ? CALLED : held ? HELD : OBJECTIVE[part];
    if (!p || p.down) {
      return line;
    }
    const now = HINTS.filter(
      h =>
        h.part === part &&
        (!h.after || found & FOUND[h.after]) &&
        (!h.until || !(found & FOUND[h.until])),
    );
    now.filter(h => DONE[h.gesture](p, keys)).forEach(h => learnt.add(h.gesture));
    const next = now.find(h => !learnt.has(h.gesture));
    return next ? `${line}\n${told(next, cls)}` : line;
  };
};
