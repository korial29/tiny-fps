// The words of the escape in the conquest (docs/ESCAPE.md, 2026-12-28): the page before it and the
// promotion after it. Typed, with no voice yet.
import { ROLE } from '../../../src/shared/kit';

/** The page before the escape, by faction (its class). */
export const JAIL_TEXT: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    'Until the games begin, the Dictator keeps his players in the jails under his palace. The guards took your weapons, your armour and your rank.',
    'The grate of your cell is rusted through, and a shuttle stands on the terrace above. A Terran does not wait for the show: get out.',
  ],
  [ROLE.NINJA]: [
    'Until the games begin, the Dictator keeps his players in the jails under his palace. The guards took your blades, and believe that a Hyōkō without a blade is harmless.',
    'Water runs behind the rusted grate of your cell, and water always finds the way out. A shuttle stands on the terrace above.',
  ],
  [ROLE.HUNTER]: [
    'Until the games begin, the Dictator keeps his players in the jails under his palace. The guards took your blades and your trophies, and they laughed.',
    'The grate of your cell is rusted through, and a shuttle stands on the terrace above. Tonight the Krigare hunt again.',
  ],
};

/** The way on's words: before the jails, in them, and out of them. */
export const GO = {
  jails: 'To the jails →',
  escape: 'Break out',
  again: 'Start over',
  welcome: 'Meet your mentor →',
} as const;

/** The promotion: the first line of a man raised to rank 2, and of one who was there already. */
export const PROMOTED = (rank: string): string =>
  `The shuttle clears the ramparts. Nobody had ever left these jails, and your people need someone to follow: you are promoted to ${rank}.`;
export const VETERAN =
  'The shuttle clears the ramparts. Nobody had ever left these jails. Your rank and your weapons are yours again.';
/** What he brings back with him, told under the promotion's first line. */
export const KEPT = (what: string): string =>
  `From now on you start each fight of the conquest with ${what}. Fight on to rise in rank and earn the rest.`;
