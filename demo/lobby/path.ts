// The title page's steps. Solo goes mode, map, settings; multiplayer first lists the games on a
// server, and creating one then goes through the same three steps. Each step is a history entry.
export type Kind = 'solo' | 'multi';
export type StepId = 'play' | 'games' | 'mode' | 'map' | 'setup' | 'campaign';

/** The campaign's screens come after the mode step, as one step with its own history entries (campaign/index.ts). */
export const CAMPAIGN_PATH: StepId[] = ['play', 'mode', 'campaign'];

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
  campaign: 'Campaign',
};

export const TITLES: Record<StepId, string> = {
  play: 'How do you want to play?',
  games: 'Join a game or create one!',
  mode: 'Select your game mode!',
  map: 'Select the map!',
  setup: 'Set up your game!',
  campaign: 'Campaign',
};
