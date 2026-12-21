// Tactics from the title page's Battle (the user, 2026-12-21): the tactics view's match
// (rts/mount.ts) on the map picked, mounted as the conquest's offensive mounts it
// (conquest/index.ts offend()), its chunk loaded on demand so that the title page carries none of
// it. The end screen counts down to the lobby; the pause menu's Quit goes back at once.
// Multiplayer's (lot 7, 2026-12-21): the same match on a server's tactics room, commander against
// commander, through the chunk's socketLink().
import { END_SCREEN } from '../../src/shared/constants/core';
import type { RemoteOptions, TacticsMatch, TacticsOptions } from '../rts/mount';
import type { TacticsLink } from '../rts/link/types';

/** What the chunk lends the lobby (rts/mount.ts). */
export interface TacticsChunk {
  mountTactics: (host: HTMLElement, opts: TacticsOptions, link?: TacticsLink) => TacticsMatch;
  socketLink: (o: RemoteOptions) => TacticsLink;
}

export interface PlayOptions {
  /** A server's room to play (rooms.ts createUrl() or joinUrl()): the tab's own room when unset. */
  url?: string;
  /** The player's name in the room. */
  name?: string;
  /** The AI commander's level, 0 to 7 (match.ts foeSkill); a server's room has none. */
  skill?: number;
  /** The chunk's import (a stand-in in the tests). */
  load?: () => Promise<TacticsChunk>;
}

/** What the end screen says before its countdown. */
export const TACTICS_NEXT = 'Back to the lobby in';

/**
 * Mounts tactics on `map` in `host`, on the server's room at `o.url` when given; `leave` runs once,
 * at the pause menu's Quit, the room's refusal or END_SCREEN seconds after the end. Returns what
 * takes the match down, `leave` not told.
 */
export const playTactics = (
  host: HTMLElement,
  map: string,
  leave: () => void,
  o: PlayOptions = {},
): (() => void) => {
  const load = o.load ?? (() => import('../rts/mount'));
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
  void load().then(({ mountTactics, socketLink }) => {
    if (gone) {
      return;
    }
    const opts: TacticsOptions = {
      map,
      next: TACTICS_NEXT,
      ...(o.name ? { name: o.name } : {}),
      ...(o.skill === undefined ? {} : { foeSkill: o.skill }),
    };
    match = o.url
      ? mountTactics(host, opts, socketLink({ url: o.url, map }))
      : mountTactics(host, opts);
    match.on('end', () => (timer = setTimeout(quit, END_SCREEN * 1000)));
    match.on('quit', quit);
    if (import.meta.env.DEV) {
      // The headless checks read the camera and the squads (dev server only), as rts.html's.
      Object.assign(globalThis, { rts: match.debug });
    }
  });
  return stop;
};
