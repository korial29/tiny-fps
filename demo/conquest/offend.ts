// The offensive's match in the conquest's page (the user, 2026-12-20), apart from the room's matches (index.ts play()).
import { offensiveOf } from '../../src/client/conquest/offensive/army';
import { streakBonus } from '../../src/client/conquest/data';
import { perksOf } from '../../src/client/conquest/perks';
import type { Conquest } from '../../src/client/conquest/types';
import { loadProfile, standing } from '../../src/client/profile/store';
import { loadGenerators } from '../../src/shared/gen/load';
import { MAP_LOST } from '../../src/shared/tactics/open';
import { twice } from '../../src/shared/twice';
import { LOST_SHOWN, tellLost } from '../lobby/lost';
import type { TacticsMatch } from '../rts/mount';
import { quitNoteOf } from './briefing';
import { after, offensiveResult, offensiveXp } from './run';
import type { View } from './view';

/** A match under way, as the conquest's page follows it (index.ts engage()). */
export interface Fight {
  /** Its result, taken once. */
  settle(won: boolean, stars?: number): void;
  /** Leaves a match that could not start: nothing settled, its briefing again. */
  drop(): void;
  /** The end screen's time, then back to the map. */
  later(): void;
  /** Whether this match is still the one under way. */
  on(): boolean;
}

export interface OffendOptions {
  /** The box the tactics mount in (Page.stage()). */
  stage(): HTMLElement;
  engage(
    c: Conquest,
    result: (won: boolean, stars: number) => { c: Conquest; view: View },
    close: () => void,
  ): Fight;
  /** The match under way quit: a defeat. */
  quit(): void;
}

/**
 * The offensive (the user, 2026-12-20): the tactics layer (demo/rts/mount.ts) in the game's box,
 * its chunk loaded on demand, so the conquest's carries none of it. Its room plays the match's
 * XP as a ranked one; its end settles the stars (offensive/army.ts); a quit is a defeat. It is
 * played on an open map of the region (the user, 2026-12-23): where it or the chunk does not come,
 * the player is told so and finds his briefing again, no defeat counted.
 */
export const offend = (c: Conquest, { stage, engage, quit }: OffendOptions): void => {
  let tactics: TacticsMatch | undefined;
  let untell: (() => void) | undefined;
  /**
   * Escape opens the game's pause menu, whose Quit is the defeat: the tactics grant the game a lock
   * that never lets go (perf-probe.ts), so it is let go here. Listened to before the tactics'
   * controls, which take the keys of their view.
   */
  const onKey = (e: KeyboardEvent) => {
    if (e.code == 'Escape' && tactics) {
      document.exitPointerLock();
    }
  };
  addEventListener('keydown', onKey, true);
  const f = engage(
    c,
    (won, stars) => after(c, won, stars),
    () => {
      removeEventListener('keydown', onKey, true);
      tactics?.destroy();
      tactics = undefined;
      untell?.();
    },
  );
  const host = stage();
  const begin = async () => {
    const [{ mountTactics }] = await Promise.all([
      twice(() => import('../rts/mount')),
      loadGenerators(),
    ]);
    if (!f.on()) {
      return;
    }
    tactics = mountTactics(host, {
      ...offensiveOf(c, standing(loadProfile().xp).rank),
      next: 'Back to the map in',
      game: {
        ranked: true,
        perks: perksOf(c),
        xpBonus: streakBonus(c.streak),
        quitNote: quitNoteOf(c.pending!),
      },
    });
    tactics.on('end', r => {
      offensiveXp(r, c.streak);
      f.settle(...offensiveResult(r));
      f.later();
    });
    tactics.on('quit', quit);
    tactics.on('fail', f.drop);
    if (import.meta.env.DEV) {
      // The headless flow checks end an offensive without playing it (dev server only).
      Object.assign(globalThis, { offensive: tactics.debug });
    }
  };
  begin().catch((e: unknown) => {
    if (f.on()) {
      console.error(e);
      untell = tellLost(host, MAP_LOST);
      setTimeout(() => f.on() && f.drop(), LOST_SHOWN * 1000);
    }
  });
};
