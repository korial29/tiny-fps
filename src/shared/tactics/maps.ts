// The maps tactics are offered on in Battle and Multiplayer (the user, 2026-12-22): not the
// hand-made Seraphfall, too intricate for squads to cross. The solo Battle has it back on its open map
// (gen/open/seraph/, the user, 2026-12-22), which a server's room does not draw yet. The conquest's offensive picks its own (client/conquest/).
// No DOM, no Node API.
export const TACTICS_MAPS = ['highline', 'tranquility', 'landfall'] as const;

/** The maps of the solo Battle alone: only ever their open map, never the hand-made one (demo/lobby/tactics.ts). */
export const SOLO_MAPS = ['seraphfall'] as const;

/** Whether tactics are offered on the map `key`, in the solo Battle when `solo`. */
export const tacticsOn = (key: string, solo = false): boolean =>
  [...TACTICS_MAPS, ...(solo ? SOLO_MAPS : [])].some(m => m === key);

/** The map tactics play when `key` is asked: `key` where they are offered on it, else Highline. */
export const tacticsMap = (key?: string, solo = false): string =>
  key !== undefined && tacticsOn(key, solo) ? key : TACTICS_MAPS[0];
