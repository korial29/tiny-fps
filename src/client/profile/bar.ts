// The XP bar's entry side (the user, 2026-12-16): the drawing (hud.ts) comes in a chunk of its own,
// while the accounting (run.ts, events.ts) and the profile's save stay in the entry. A gain that
// happens before the chunk has loaded is already counted and saved; it is only kept here to be
// drawn (floater, banner) once the bar exists, so no XP is lost for want of a bar.
import type { Gain } from './run';
import type { XpHud } from './hud';
import type { LiveProfile } from './store';

/** Gains kept for the bar while its chunk loads: a burst never needs more floaters than that. */
const KEPT = 8;

export const createXpBar = (screen: HTMLElement, profile: LiveProfile) => {
  let bar: XpHud | undefined;
  let gone = false;
  const early: Gain[] = [];
  const ready = import('./hud').then(({ createXpHud }) => {
    if (gone) {
      return;
    }
    bar = createXpHud(screen, profile);
    bar.show(true);
    for (const g of early) {
      bar.gain(g);
    }
    early.length = 0;
  });
  return {
    /** The bar is there. */
    ready,
    /** What a run (run.ts) tells on each deed. */
    gain(g: Gain) {
      if (bar) {
        bar.gain(g);
      } else if (early.length < KEPT) {
        early.push(g);
      }
    },
    destroy() {
      gone = true;
      bar?.destroy();
    },
  };
};
