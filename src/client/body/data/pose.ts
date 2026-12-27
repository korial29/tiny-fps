// The own body's pose in first person as numbers (pose.ts poses it): metres in the camera's space
// (right, up, forward) for the right hand, mirrored for the left, and radians unless said.
import type { Vec3 } from '../../mesh';

/** A saber lock leans the trunk into the foe: its bend, and what the foe's chest adds. */
export const LOCK_BEND = 0.14;
export const LOCK_CHEST = 0.12;
/** How much of the trunk's twist, bend and lean the spine and the chest take. */
export const SPINE_SHARE = 0.4;
export const CHEST_SHARE = 0.6;
/** How far the trunk bows with the look's pitch (of it), and the pitch it follows at most. */
export const LOOK_BOW = 0.12;
/** The look down, radians, at which a lunge (katana/own/) no longer brings the chest under the eye. */
export const LUNGE_LOOK = 0.7;
export const LOOK_MOST = 1.3;
/** The nose from the head joint (up, ahead): what the eye's camera is put on. */
export const NOSE: Vec3 = [0, 0.02, -0.08];
/** The pistol's top of its counter, which lies toward the chest, in its own space. */
export const COUNTER: Vec3 = [0, 0.146, 0.038];
/** Looking down past this pitch, the flak shotgun's stock is kept out of the chest too, fully over the next. */
export const STOCK_FROM = 0.6;
export const STOCK_OVER = 0.5;
/** The harpoon's fore-grip as it is drawn, from its grip: along the gun and up. */
export const DRAW_FORE = 0.19;
export const DRAW_UP = 0.091;
/**
 * The katana in the guard 6 cm toward the middle of the body and 5 cm up, back in a cut: the left
 * arm crosses less before the chest, the right fist stays in sight (the user, 2026-11-09).
 */
export const GUARD_IN: Vec3 = [-0.05, 0.05, 0];
/** The elbows' way round the katana's grip (clasp()), right then left, and how far apart the fists are, less when braced. */
export const SWORD_POLES: Vec3[] = [
  [0.5, -1, -0.35],
  [-0.5, -1, -0.35],
];
export const FISTS_APART = 0.1;
export const BRACED = 0.98;
/** How fast the arms swing with the pace (of a run's), and what a sprint adds. */
export const SWING_PACE = 1.8;
export const SWING_SPRINT = 0.2;
/**
 * The right hand hanging at a stride: across (and how much nearer the swing brings it), down at the
 * bottom of the swing and up at its top (and how sharp), ahead at rest and its swing either way.
 */
export const HANG_X = 0.24;
export const HANG_IN = 0.05;
export const HANG_Y = -0.66;
export const HANG_UP = 0.46;
export const HANG_SHARP = 1.2;
export const HANG_Z = 0.1;
export const HANG_SWING = 0.26;
/** The right hand in the air, rising, in a dash, on a wall, in a slide (the right, then the left). */
export const AIR: Vec3 = [0.38, -0.2, 0.34];
export const RISE: Vec3 = [0.3, 0.02, 0.45];
export const DASH: Vec3 = [0.14, -0.1, 0.5];
export const WALL: Vec3 = [0.42, -0.16, 0.42];
/**
 * The hand on a wall brushes it once a stride (gait/wallrun.ts brushOf()): off it between, in
 * and down by these, and along it ahead and back by the last over its reach (BRUSH[1]).
 */
export const WALL_OFF: Vec3 = [0.1, 0.07, 0.4];
export const SLIDE_R: Vec3 = [0.36, -0.26, 0.38];
/** The left hand down on the floor by the hip, out of the view, (2026-12-08). */
export const SLIDE_L: Vec3 = [0.4, -0.6, 0.15];
/** Reeling from a tackle: how fast the hands flail (radians a second). */
export const FLAIL_HZ = 12;
/** A punch's fist: a hook's (out, and how far it swings round), a lunge's, a jab's; the other hand drawn back. */
export const HOOK_X = 0.04;
export const HOOK_SWING = 0.5;
export const HOOK_Y = -0.06;
export const HOOK_Z = 0.52;
export const LUNGE: Vec3 = [0.02, -0.12, 0.78];
export const JAB: Vec3 = [0.02, -0.13, 0.66];
export const DRAWN: Vec3 = [0.26, -0.36, 0.26];
/** Reeling: the hands out and up, and how far they flail up and ahead. */
export const REEL_X = 0.46;
export const REEL_Y = 0.05;
export const REEL_FLAIL_Y = 0.2;
export const REEL_Z = 0.4;
export const REEL_FLAIL_Z = 0.1;
/** A glory kill's claws holding the prey, and how the bite tears them apart: out, down, back. */
export const FEAST_X = 0.17;
export const FEAST_Y = -0.02;
export const FEAST_Z = 0.46;
export const BITE_X = 0.16;
export const BITE_Y = 0.1;
export const BITE_Z = 0.06;
/** On a ledge: the wrist this far short of the lip (the palm on the top), and over the top. */
export const LIP_SHORT = -0.06;
export const LIP_OVER = 0.03;
/** How much the Hunter's guard hand bobs with the stride. */
export const GUARD_BOB = 0.012;
/** A loose fist, tighter as the pace goes up; how open in the air, rising, in a dash, flat on a ledge, a wall or the floor, reeling, at a feast. */
export const CURL = 0.75;
export const CURL_SPRINT = 0.25;
export const OPEN_AIR = 0.25;
export const OPEN_FLAT = 0.1;
export const OPEN_DASH = 1;
export const OPEN_REEL = 0.2;
export const OPEN_FEAST = 0.5;
/** A raking hand's claws hooked in past the strike. */
export const RAKE_HOOK = 0.45;
/** The Hunter's right hand off his disc, the other hands' round a grip, the guard hand's tuck, the hand reading the computer. */
export const DISC_OFF = 0.3;
export const GRIP_CURL = 0.9;
export const TUCK_CURL = 0.5;
export const READ_CURL = 0.55;
/** The other fingers loosely bent under the index on the fire key. */
export const KEY_CURL = 0.45;
/**
 * The right hand over the wrist computer, its fingers on the fire key: pressed in the first 4
 * ticks of the cannon's 15 between shots (`cool`), let go over the next 6, else hovering 3 cm off it.
 */
export const PRESS_COOL = 5;
export const PRESS_OVER = 6;
export const HOVER = 0.03;
export const PRESS_IN = 0.004;
/** The index's length, from the wrist to its tip on the key. */
export const INDEX = 0.165;
/** The palm turned down a radian: what a ledge, a slide or the floor adds. */
export const PALM_FLAT = 0.5;
/** The bracer's back faces up toward the eye halfway (the user, 2026-11-23: less turned to the view): how far down past the look. */
export const BRACER_DOWN = -2;
/**
 * The own melee hit's hold (Body.halt(), melee/ HOLD; the user, 2026-12-22): after it, how many
 * seconds of the held lag the own view's play head makes up each second (1: its rest plays at
 * twice the speed until it is back on the host's), and the held hand's tremble, metres at most,
 * at two rates that never divide each other (Hz).
 */
export const HALT_CATCH = 1;
export const HALT_TREMBLE = 0.0025;
export const HALT_HZ = [23, 37];
