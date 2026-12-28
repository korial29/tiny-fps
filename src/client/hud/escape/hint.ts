// The escape's line: the step's objective, and under it the hint of the first gesture of the step he has
// not made yet. Pure but for what he has learnt, kept for the page's match. No DOM.
import { FOUND } from '../../../shared/escape/data';
import type { EscapeWire } from '../../../shared/escape/state';
import type { EscapeDef } from '../../../shared/escape/types';
import { EXEC } from '../../../shared/constants/health';
import { KEY, MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { ClassKey } from '../../../shared/rank';
import { FIRE_TEXT, HINTS, OBJECTIVE } from './data';
import type { Gesture, Hint } from './data';

const CLIMBS: readonly number[] = [MODE.HANG, MODE.CLIMB, MODE.VAULT, MODE.WALLRUN];

const DONE: { readonly [G in Gesture]: (p: PlayerState, keys: number) => boolean } = {
  move: (_, keys) => !!(keys & (KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT)),
  crouch: (_, keys) => !!(keys & KEY.CROUCH),
  strike: (_, keys) => !!(keys & KEY.FIRE),
  kill: p => p.exec === EXEC.KILLER,
  fire: (_, keys) => !!(keys & KEY.FIRE),
  climb: p => CLIMBS.includes(p.mode),
  sprint: (_, keys) => !!(keys & KEY.SPRINT),
};

/** A key's name on the screen: 'KeyC' is C, 'ShiftLeft' SHIFT. */
const nameOf = (code: string): string => code.replace(/^Key|Left$/, '').toUpperCase();

const told = (h: Hint, cls: ClassKey): string =>
  h.gesture === 'fire'
    ? FIRE_TEXT[cls]
    : h.codes
      ? `${h.codes.map(nameOf).join(' ')}: ${h.text}`
      : h.text;

export const createCoach = (def: EscapeDef) => {
  const learnt = new Set<Gesture>();
  return (
    { step, found }: EscapeWire,
    p: PlayerState | undefined,
    keys: number,
    cls: ClassKey,
  ): string => {
    const line = OBJECTIVE[step];
    if (!p || p.down) {
      return line;
    }
    const [x, y, z] = def.steps[step].goal;
    const off = Math.hypot(p.x - x, p.y - y, p.z - z);
    const now = HINTS.filter(
      h => h.step === step && off <= (h.near ?? Infinity) && (!h.after || found & FOUND[h.after]),
    );
    now.filter(h => DONE[h.gesture](p, keys)).forEach(h => learnt.add(h.gesture));
    const next = now.find(h => !learnt.has(h.gesture));
    return next ? `${line}\n${told(next, cls)}` : line;
  };
};
