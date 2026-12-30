// The reload's numbers (reload.ts plays it from them): where the battery seats, the hand's path and its timings.
import { GUN_RELOAD } from '../../../shared/constants/guns';
import type { Vec3 } from '../../mesh';

/** Where the battery's foot sits seated, forward and up of the grip, and the way it goes up the grip (unit, forward and up). */
export const SEAT = [-0.0434, -0.0868];
export const UP_GRIP = [0.447, 0.894];
/** The rifle's cell: its foot under the body behind the grip, and the way it goes up into it. */
export const WELL = [-0.13, -0.075];
export const UP_WELL = [-0.1, 0.995];
/** The gun's boot `t` seconds after its button is pressed (PRESS): its light up by `lit`, its counter fading in from `from` to `up`, with the BOOT sound's whine, full at its last tone (the user, 2026-11-09); the rifle's digits show at `digits`. */
export const GUN_ON = { lit: 0.95, from: 0.05, up: 0.45, digits: 1.05 };
/**
 * Seconds after a weapon comes to hand, or a swap puts its new battery in, that its button is
 * pressed, by the left index on a gun's left flank, by the right thumb on the katana's grip: it
 * powers on then, light and sound (the user, 2026-11-09). The rail gun's press comes 1.4 times as
 * soon (pressAt()), its boot's sound a little less faster (RAIL_BOOT, combat/constants.ts).
 */
export const PRESS = 0.45;
/** The right thumb's middle joint in a weapon's model space, the hand round its grip. */
export const KNUCKLE: Vec3 = [-0.0148, 0.0463, -0.0198];
export const [TS, TC] = [Math.sin(0.55), Math.cos(0.55)];
/** When, in the swap of the gun or the rifle, the palm slaps the new battery home: it clicks then. */
export const TAP = 0.76;
/**
 * The swap's moments (the user, 2026-11-09: let the battery fall to the floor, take a new one out
 * of a pouch on the belt and put it in): the old battery or cell let go and thrown out (the rail
 * gun's capsule, off its socket); the left hand at the pouch, holding the new one, and with it
 * under the grip, where it goes in.
 */
export const [RELEASE, RAIL_RELEASE, AT_POUCH, TAKEN, BROUGHT] = [0.18, 0.28, 0.28, 0.34, 0.5];
/** A swap of a battery from the pouch, as shares of it. */
export interface Steps {
  /** The old one starts out of the grip; let go, it falls. */
  slide: number;
  /** Pulled out by the left hand, all of it out then and carried off, rather than let fall by itself. */
  pulled?: number;
  release: number;
  /** The left hand sets off; is at the pouch; out of it with the new one; has it at the grip's mouth. */
  off: number;
  atPouch: number;
  taken: number;
  brought: number;
  /** It goes home: the click. */
  home: number;
}
/** A cell as every weapon's went until 2026-12-12: the Hunter's harpoon seen by others, the ninja's sounds. */
export const CELL_STEPS: Steps = {
  slide: 0.1,
  release: RELEASE,
  off: 0.14,
  atPouch: AT_POUCH,
  taken: TAKEN,
  brought: BROUGHT,
  home: TAP,
};
/**
 * The pistol's (the user, 2026-12-12, after the reference video): the old battery slides out by
 * itself as the gun comes up, a beat with the gun empty, then the new one in from the lower left,
 * pushed in but for its last 12 mm and slapped home by the palm (PISTOL_SLAP).
 */
export const PISTOL_STEPS: Steps = {
  slide: 6.3 / GUN_RELOAD,
  release: 14.4 / GUN_RELOAD,
  off: 7.2 / GUN_RELOAD,
  atPouch: 16.2 / GUN_RELOAD,
  taken: 20.7 / GUN_RELOAD,
  brought: 46.8 / GUN_RELOAD,
  home: 64 / GUN_RELOAD,
};
/**
 * The rifle's (the user, 2026-12-12, after the reference video, its lever left out): the left hand
 * pulls the old cell out to the left, carries it down out of the view and throws it down, takes a
 * new one, pushes it into the well and slaps it home.
 */
export const RIFLE_STEPS: Steps = {
  slide: 0.145,
  pulled: 0.21,
  release: 0.31,
  off: 0.31,
  atPouch: 0.36,
  taken: 0.39,
  brought: 0.53,
  home: 0.6875,
};
/** How far out of the well the rifle's cell is as the hand has pulled it and as it brings it to the mouth, metres. */
export const RIFLE_OUT = [0.1, 0.1];
/** The rifle's old cell thrown down: its speed down and to the rifle's underside (metres a second) and its spin. */
export const RIFLE_DROP = [1.8, 0.4, 4];
/** A palm's slap on a battery (PISTOL_SLAP). */
export interface Slap {
  short: number;
  pushed: number;
  flat: number[];
  off: number;
  drop: number[];
  strike: number;
  sharp: number;
  jump: number;
}
/**
 * The slap on the pistol's battery (the user, 2026-12-12: keep it): the battery
 * is in but for `short` metres at `pushed`; the fist lets go and opens flat over `flat`; the palm
 * drops `off` metres down the battery's line over `drop`, waits there until `strike` before the seat, and
 * comes up faster and faster (by `sharp`), the battery going home with it in the last `jump`.
 */
export const PISTOL_SLAP: Slap = {
  short: 0.012,
  pushed: 52 / GUN_RELOAD,
  flat: [52 / GUN_RELOAD, 57 / GUN_RELOAD],
  off: 0.12,
  drop: [53 / GUN_RELOAD, 60.5 / GUN_RELOAD],
  strike: 3 / GUN_RELOAD,
  sharp: 3,
  jump: 1 / GUN_RELOAD,
};
/** The rifle's, the same palm: shares of its own reload. */
export const RIFLE_SLAP: Slap = {
  short: 0.012,
  pushed: 0.58,
  flat: [0.58, 0.63],
  off: 0.12,
  drop: [0.59, 0.66],
  strike: 0.03125,
  sharp: 3,
  jump: 0.0104,
};
/** How far down the grip's line the pistol's battery is as it is let go and as the hand brings it to the mouth, metres: all of it out. */
export const PISTOL_OUT = [0.11, 0.1];
/** The pistol's old battery let go: its speed down the grip's line (metres a second) and its spin. */
export const PISTOL_DROP = [1.4, 2];
/** The marine's reloads heard (combat/gunfire.ts): the magazine leaves, the new one is at the mouth, the palm slaps it home. */
export const GUN_CUES = {
  pistol: [PISTOL_STEPS.slide, PISTOL_STEPS.brought, PISTOL_STEPS.home],
  rifle: [RIFLE_STEPS.slide, RIFLE_STEPS.brought, RIFLE_STEPS.home],
};
/** The sixth of a turn of each of the three turns of the wrist that screw the capsule in. */
export const STROKE = Math.PI / 3;
/** The moments of a swap that sound, as shares of it: the battery let go and clicked home; the capsule jumping off and each turn of the screw; the pistol's battery; the rifle's cell. The first are the ninja's. */
export const CUES = [
  [CELL_STEPS.slide, CELL_STEPS.home],
  [0.28, 0.58, 0.68, 0.78],
  [PISTOL_STEPS.slide, PISTOL_STEPS.home],
  [RIFLE_STEPS.slide, RIFLE_STEPS.home],
];
