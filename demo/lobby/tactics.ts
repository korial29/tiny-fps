// Tactics from the title page's Battle (the user, 2026-12-21): the tactics view's match
// (rts/mount.ts) on the map picked, mounted as the conquest's offensive mounts it
// (conquest/index.ts offend()), its chunk loaded on demand so that the title page carries none of
// it. The end screen counts down to the lobby; the pause menu's Quit goes back at once.
// Multiplayer's (lot 7, 2026-12-21): the same match on a server's tactics room, commander against
// commander, through the chunk's meetRoom() and socketLink().
// Each match is on an open map (gen/open/, the user, 2026-12-23), a new seed each time: drawn here
// for this tab's room, by the server for its own. Without it there is no match: the player is told
// why and goes back to the lobby, never onto another map.
import { END_SCREEN } from '../../src/shared/constants/core';
import { loadGenerators } from '../../src/shared/gen/load';
import { tacticsMap } from '../../src/shared/tactics/maps';
import { MAP_LOST, OTHER_WORLD, drawSeed } from '../../src/shared/tactics/open';
import { twice } from '../../src/shared/twice';
import type { Met, RemoteOptions, TacticsMatch, TacticsOptions } from '../rts/mount';
import { NO_SERVER } from '../rts/link/words';
import type { TacticsLink } from '../rts/link/types';
import { LOST_SHOWN, tellLost, wordOf } from './lost';

/** What the chunk lends the lobby (rts/mount.ts). */
export interface TacticsChunk {
  mountTactics: (host: HTMLElement, opts: TacticsOptions, link?: TacticsLink) => TacticsMatch;
  meetRoom: (o: RemoteOptions) => Promise<Met>;
  socketLink: (met: Met) => TacticsLink;
}

export interface PlayOptions {
  /** A server's room to play (rooms.ts createUrl() or joinUrl()): the tab's own room when unset. */
  url?: string;
  /** The player's name in the room. */
  name?: string;
  /** The AI commander's level, 0 to 7 (match.ts foeSkill); a server's room has none. */
  skill?: number;
  /** The map generators' chunk (a stand-in in the tests), for the open map. */
  generators?: () => Promise<void>;
  /** The chunk's import (a stand-in in the tests). */
  load?: () => Promise<TacticsChunk>;
  /** Tells the player why no match starts (a stand-in in the tests); returns what takes the word away. */
  tell?: (host: HTMLElement, why: string) => () => void;
}

/** What the end screen says before its countdown. */
export const TACTICS_NEXT = 'Back to the lobby in';

/**
 * Mounts tactics on `map` in `host`, on the server's room at `o.url` when given; `leave` runs once,
 * at the pause menu's Quit, the room's refusal, END_SCREEN seconds after the end or LOST_SHOWN
 * after the word of a match that could not start. Returns what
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
  let untell: (() => void) | undefined;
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
    untell?.();
  };
  const quit = () => {
    if (!gone) {
      stop();
      leave();
    }
  };
  /** Mounts the match on its open map; rejects without one. */
  const begin = async () => {
    const generators = o.generators ?? loadGenerators;
    const [{ mountTactics, meetRoom, socketLink }] = await Promise.all([twice(load), generators()]);
    if (gone) {
      return;
    }
    const opts: TacticsOptions = {
      next: TACTICS_NEXT,
      ...(o.name ? { name: o.name } : {}),
      ...(o.skill === undefined ? {} : { foeSkill: o.skill }),
    };
    if (o.url) {
      const met = await meetRoom({ url: o.url });
      const link = socketLink(met);
      if (gone) {
        link.destroy();
        return;
      }
      match = mountTactics(host, { ...opts, map: met.map }, link);
    } else {
      const at = tacticsMap(map);
      match = mountTactics(host, { ...opts, map: at, open: drawSeed(at) });
    }
    match.on('end', () => (timer = setTimeout(quit, END_SCREEN * 1000)));
    match.on('quit', quit);
    match.on('fail', quit);
    if (import.meta.env.DEV) {
      // The headless checks read the camera and the squads (dev server only), as rts.html's.
      Object.assign(globalThis, { rts: match.debug });
    }
  };
  begin().catch((e: unknown) => {
    if (!gone) {
      console.error(e);
      untell = (o.tell ?? tellLost)(host, wordOf(e, [MAP_LOST, OTHER_WORLD, NO_SERVER], MAP_LOST));
      timer = setTimeout(quit, LOST_SHOWN * 1000);
    }
  });
  return stop;
};
