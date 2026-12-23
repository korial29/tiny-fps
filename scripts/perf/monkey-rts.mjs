// The tactics' monkey (`npm run perf -- --monkey --game tactics`; the user, 2026-12-23): the RTS
// view, not the first-person one that perf.html draws in any mode. The page is demo/perf-rts.html
// (demo/perf-rts.ts): the commander match the title page's Battle opens, played by the seeded plan
// of demo/perf-rts-plan.ts through the window's mouse and keys. monkey.mjs plays and reports it
// as it does the FPS page: the same probe, drop detector, replays and report.

/** The game mode that plays in the tactics page. */
export const TACTICS = 'tactics';

/** Whether `game` is played in the commander's view. */
export const isRts = game => game === TACTICS;

/**
 * The tactics page of a play: the map, the seed (the enemy commander's draws and the monkey's
 * inputs), the look (pixel art, its grain) and the game's pacing (vsync, as players play).
 */
export const rtsUrl = ({ url, map, pixel, art, seed, uncapped }) =>
  `${url}/perf-rts.html?map=${map}&pixel=${pixel ? 1 : 0}&art=${art}&seed=${seed}&pacing=${uncapped ? 0 : 1}`;
