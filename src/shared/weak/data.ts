// The weak spots' numbers (docs/INFILTRATION.md, The weak spots; the user, 2026-12-28). Metres.
import { TEX } from '../types';
import type { Weak } from '../infiltration/types';
import { RELAY_BLOWS, RELAY_HEARD } from '../uprising/data';

type Kind = Weak['kind'];

/** The melee blows that open each: a wall takes a while beside a guard's round, a window one. */
export const BLOWS: Readonly<Record<Kind, number>> = {
  wall: 3,
  window: 1,
  grate: 2,
  // Health here, not blows: every weapon takes its own of it (room/caves/eggs.ts).
  egg: 7,
  relay: RELAY_BLOWS,
  // The rules alone open it (batter()).
  gate: Infinity,
};
/** How far a melee blow on each is heard: by one who keeps low, and by one who stands. Only the window is worth crouching for. */
export const BLOW_HEARD: Readonly<Record<Kind, readonly [low: number, up: number]>> = {
  wall: [14, 14],
  window: [4, 14],
  grate: [8, 8],
  // No guard in the caves.
  egg: [0, 0],
  relay: [RELAY_HEARD, RELAY_HEARD],
  gate: [0, 0],
};
/** What each is made of, for the sounds of what hits it: none is drawn as a brush. */
export const STUFF: Readonly<Record<Kind, number>> = {
  wall: TEX.BRICK,
  window: TEX.GLASS,
  grate: TEX.GRATE,
  egg: TEX.HIDE,
  relay: TEX.STEEL,
  gate: TEX.METAL,
};
/** How far over his head an arm swings: a crouched man reaches a window whose sill is over his head. */
export const ARM_UP = 0.6;
/** Metres round where a shot ends within which it hit the weak spot, past its own radius: a face it stops on, not the frame beside. */
export const SHOT_NEAR = 0.05;
/** Metres round a blast that open one: a grenade rolled to its foot, not one across the yard. */
export const BLAST_NEAR = 2.5;
