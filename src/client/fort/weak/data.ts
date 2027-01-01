// The numbers of the fort's weak spots as they are drawn (docs/INFILTRATION.md, The weak spots; the user,
// 2026-12-28: "a fragile wall to knock down, a window to break silently"; "the base's weak points can blink
// lightly in yellow"). Where they are is shared/fort/places.ts. Metres and seconds.
import type { Weak } from '../../../shared/infiltration/types';
import type { Vec3 } from '../../mesh';

export type Kind = Exclude<Weak['kind'], 'egg' | 'relay' | 'gate'>;

/** The blink: a slow soft pulse, `far` its reach, gone over the last `fade` metres of it. Faint enough to be missed at a run. */
export const BLINK = { period: 2.5, far: 18, fade: 5 } as const;
/** What gleams at the pulse's top, linear, and what it fades down to: the night's dark in a crack. */
export const GLEAM: Vec3 = [0.5, 0.39, 0.11];
export const DARK: Vec3 = [0.035, 0.035, 0.035];
/** Half the width of the window's gleam on its bars, twice that round its pane: as plain as the wall's (the user, 2026-12-28). */
export const PANE = 0.02;
/** Under this share of the pulse nothing is drawn of it. */
export const LEAST = 0.06;
/** The light that falls on a closed one with it: how far before its face it hangs, its range, its colour at the top. */
export const LIGHT_OF: Readonly<Record<Kind, { off: number; range: number; color: Vec3 }>> = {
  wall: { off: 0.9, range: 2.4, color: [0.4, 0.3, 0.08] },
  window: { off: 0.9, range: 2.6, color: [0.8, 0.6, 0.16] },
  grate: { off: 0.8, range: 2.2, color: [0.34, 0.25, 0.07] },
};

/** The debris of a break and of a blow that does not break: how many, how fast (m/s), how big, how long they fly. */
export const BURST = { open: 26, blow: 7, speed: 3.2, size: 0.09, life: 0.9, most: 64 } as const;
/** Their colour by kind, matt; `egg`: what runs out of the caves' (caves/eggs/). */
export const CHIP: Readonly<Record<Weak['kind'], Vec3>> = {
  wall: [0.27, 0.26, 0.24],
  window: [0.42, 0.52, 0.58],
  grate: [0.26, 0.13, 0.07],
  egg: [0.62, 0.66, 0.1],
  // An uprising's (uprising/relays.ts).
  relay: [0.3, 0.31, 0.33],
  gate: [0.2, 0.2, 0.22],
};
