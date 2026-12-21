// Tactics from the title page's Battle (the user, 2026-12-21): the tactics view's match
// (rts/mount.ts) on the map picked, mounted as the conquest's offensive mounts it
// (conquest/index.ts offend()), its chunk loaded on demand so that the title page carries none of
// it. The end screen counts down to the lobby; the pause menu's Quit goes back at once.
import { END_SCREEN } from '../../src/shared/constants/core';
import type { TacticsMatch, TacticsOptions } from '../rts/mount';

type Mount = (host: HTMLElement, opts: TacticsOptions) => TacticsMatch;

/** What the end screen says before its countdown. */
export const TACTICS_NEXT = 'Back to the lobby in';

/**
 * Mounts tactics on `map` in `host`; `leave` runs once, at the pause menu's Quit or END_SCREEN
 * seconds after the end. `load` is the chunk's import (a stand-in in the tests). Returns what takes
 * the match down, `leave` not told.
 */
export const playTactics = (
  host: HTMLElement,
  map: string,
  leave: () => void,
  load: () => Promise<{ mountTactics: Mount }> = () => import('../rts/mount'),
): (() => void) => {
  let match: TacticsMatch | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let gone = false;
  /**
   * Escape opens the game's pause menu: the tactics grant the game a lock that never lets go
   * (perf-probe.ts), so it is let go here, before the tactics' controls take the keys of their view.
   */
  const onKey = (e: KeyboardEvent) => {
    if (e.code == 'Escape' && match) {
      document.exitPointerLock();
    }
  };
  addEventListener('keydown', onKey, true);
  const stop = () => {
    if (gone) {
      return;
    }
    gone = true;
    clearTimeout(timer);
    removeEventListener('keydown', onKey, true);
    match?.destroy();
    match = undefined;
  };
  const quit = () => {
    if (!gone) {
      stop();
      leave();
    }
  };
  void load().then(({ mountTactics }) => {
    if (gone) {
      return;
    }
    match = mountTactics(host, { map, next: TACTICS_NEXT });
    match.on('end', () => (timer = setTimeout(quit, END_SCREEN * 1000)));
    match.on('quit', quit);
    if (import.meta.env.DEV) {
      // The headless checks read the camera and the squads (dev server only), as rts.html's.
      Object.assign(globalThis, { rts: match.debug });
    }
  });
  return stop;
};
