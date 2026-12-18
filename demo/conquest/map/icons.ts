// The map's small pixel signs: one per cause of a change (on a dark badge rimmed in the cause's
// colour) and the palace's lock. 'w' is the light, 'a' the cause's colour, 'k' the badge, '.' clear.
import type { Cause } from '../../../src/client/conquest/types';

export const ICONS: Readonly<Record<Cause | 'lock', readonly string[]>> = {
  // Two crossed blades: the player's attack.
  attack: ['w.....w', '.w...w.', '..w.w..', '...w...', '..w.w..', '.a...a.', 'a.....a'],
  // A flag planted: a rival takes neutral ground.
  expand: ['.waaa..', '.waaaa.', '.waaa..', '.w.....', '.w.....', '.w.....', 'www....'],
  // A bolt: the rivals fight each other.
  clash: ['...aw..', '..aw...', '.aw....', 'awwwww.', '....wa.', '...wa..', '..wa...'],
  // Claw marks: the xenomorphs raid.
  raid: ['a.a.a..', 'w.w.w..', '.w.w.w.', '.w.w.w.', '..w.w.w', '..w.w.w', '...a.a.'],
  // A torch raised: the people rise.
  uprising: ['...a...', '..aaa..', '..awa..', '...w...', '...w...', '..www..', '..www..'],
  // A shield: a rival's counter-attack, lost.
  defence: ['wwwwwww', 'waaaaaw', 'waaaaaw', 'waaaaaw', '.waaaw.', '..waw..', '...w...'],
  // A white flag: a rival whose capital fell surrenders its land.
  surrender: ['.awwww.', '.awwwww', '.awwww.', '.a.....', '.a.....', '.a.....', 'aaa....'],
  // The palace's lock, until every territory is held.
  lock: ['..www..', '.w...w.', '.w...w.', 'wwwwwww', 'wwwkwww', 'wwwkwww', 'wwwwwww'],
};

/** Each cause's colour, on its icon's rim. */
export const CAUSE_COLOURS: Readonly<Record<Cause | 'lock', string>> = {
  attack: '#ff7a2a',
  expand: '#8fdc6a',
  clash: '#ffd24a',
  raid: '#c07cff',
  uprising: '#ff5a4a',
  defence: '#6ab4ff',
  surrender: '#e8e2d0',
  lock: '#a8aeb8',
};
