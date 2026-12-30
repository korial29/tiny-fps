// The own body's drawing as numbers (draw.ts draws it): colours, and the shares of a hold or a
// grasp past which what the hand holds is drawn.
import type { Vec3 } from '../../mesh';

/** The body's grey when the caller gives no colour. */
export const GREY: Vec3 = [0.7, 0.7, 0.7];
/** The Hunter's clothes, his skin, his upper body's leather and his belt. */
export const HUNTER_CLOTH: Vec3 = [0.34, 0.25, 0.17];
export const HUNTER_TONE: Vec3 = [0.42, 0.29, 0.19];
export const HUNTER_UPPER: Vec3 = [0.38, 0.27, 0.17];
export const HUNTER_BELT: Vec3 = [0.19, 0.15, 0.11];
/** The share of a reload's swap over which the flak shotgun's top lever is thrown. */
export const LEVER = 0.09;
/** A hold or a grasp past which the gun or the katana is in hand, and past which the hook is. */
export const IN_HAND = 0.2;
export const HOOK_IN = 0.5;
/** The harpoon's scale in the own view. */
export const HARPOON_VIEW = 0.82;
/** A hold or a grasp grows the held thing: this fast (of it), from this much past none. */
export const GROW = 1.5;
export const GROW_LATE = 0.5;
/** A swap's share over which the old gun's light and screen go dark. */
export const DARK_FROM = 0.1;
export const DARK_TO = 0.2;
/** The share of a press past which its button shows pressed. */
export const PRESSED = 0.8;
/** The wrist blades are drawn past this much out. */
export const BLADES_OUT = 0.01;
/**
 * The Hunter choosing his wrist laser with the blades out (the user, 2026-12-30: "ranger la griffe"):
 * seconds they take to slide into the bracer, those his arm stays up for it, and how fast it then
 * goes down (1/s); a shot takes the arm at once.
 */
export const SHEATHE = { slide: 0.22, stay: 0.15, down: 7 };
/** Seconds the katana's blade takes to light up, the thumb on its button. */
export const BLADE_LIGHT = 0.3;
/** A grasp past which the katana's blade leaves a streak. */
export const STREAK = 0.5;
