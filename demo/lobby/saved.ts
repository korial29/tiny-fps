// The last choices of each way to play, so a return to the page starts where it was left. Solo
// and multiplayer keep their own: the bots differ.
import type { Kind } from './path';

export type Setup = {
  name: string;
  map: string;
  bots: string;
  skill: string;
  game: string;
  /** Multiplayer's server address. */
  server: string;
};

const KEYS: Record<Kind, string> = { solo: 'tiny-fps-setup', multi: 'tiny-fps-multi' };

export const load = (kind: Kind): Partial<Setup> => {
  try {
    return JSON.parse(localStorage.getItem(KEYS[kind]) ?? '{}') as Partial<Setup>;
  } catch {
    return {};
  }
};

export const save = (kind: Kind, setup: Setup) => {
  try {
    localStorage.setItem(KEYS[kind], JSON.stringify(setup));
  } catch {
    // No storage (a private window): the page still works, it just forgets.
  }
};
