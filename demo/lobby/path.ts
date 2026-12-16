// The title page's steps (the first one offers Conquest, Battle = 'solo', and Multiplayer). Battle goes mode, map, settings; multiplayer first lists the games on a
// server, and creating one then goes through the same three steps. Each step is a history entry.
export type Kind = 'solo' | 'multi';
export type StepId = 'play' | 'games' | 'mode' | 'map' | 'setup' | 'conquest';

/** The conquest's screens come straight after the first step's Conquest card, as one step with its own history entries (conquest/index.ts). */
export const CONQUEST_PATH: StepId[] = ['play', 'conquest'];

export const PATHS: Record<Kind, StepId[]> = {
  solo: ['play', 'mode', 'map', 'setup'],
  multi: ['play', 'games', 'mode', 'map', 'setup'],
};

/** Multiplayer's last step creates the game; solo's sets it up. */
export const labelOf = (kind: Kind, id: StepId): string =>
  id == 'setup' && kind == 'multi' ? 'Create game' : LABELS[id];

export const titleOf = (kind: Kind, id: StepId): string =>
  id == 'setup' && kind == 'multi' ? 'Create your game!' : TITLES[id];

export const LABELS: Record<StepId, string> = {
  play: 'Play',
  games: 'Games',
  mode: 'Game mode',
  map: 'Map',
  setup: 'Settings',
  conquest: 'Conquest',
};

export const TITLES: Record<StepId, string> = {
  play: 'How do you want to play?',
  games: 'Join a game or create one!',
  mode: 'Select your game mode!',
  map: 'Select the map!',
  setup: 'Set up your game!',
  conquest: 'Conquest',
};
