// The maps tactics are offered on in Battle and Multiplayer (the user, 2026-12-22): not Seraphfall,
// too intricate for squads to cross. The conquest's offensive picks its own (client/conquest/).
// No DOM, no Node API.
export const TACTICS_MAPS = ['highline', 'tranquility', 'landfall'] as const;

/** Whether tactics are offered on the map `key`. */
export const tacticsOn = (key: string): boolean => TACTICS_MAPS.some(m => m === key);

/** The map tactics play when `key` is asked: `key` where they are offered on it, else Highline. */
export const tacticsMap = (key?: string): string =>
  key !== undefined && tacticsOn(key) ? key : TACTICS_MAPS[0];
