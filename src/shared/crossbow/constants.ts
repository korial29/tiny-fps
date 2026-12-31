// The ninja's repeating crossbow's numbers (the user, 2026-12-31: a rapid-fire crossbow with a
// magazine, shooting bolts of energy that hurt a lot; its look after a reference video, a compound
// crossbow with a scope and a battery). Plain values: this file imports nothing, so that no cycle
// starts here.
//
// It sits in the rocket launcher's fields, which no other class with its own arsenal uses, so the
// wire is unchanged: `rockets` the bolts carried, those in the magazine included (5 bits less one:
// 30 at most), `tubes` the magazine (3 bits: 7 at most), `rocketed` in hand (KEY.BLADE with
// KEY.RAIL), the rocket launcher's rack. `volley` stays 0.

/** The bolts carried, four magazines, and those in one. */
export const CROSSBOW_MAX = 24;
export const CROSSBOW_MAG = 6;
/** Ticks between two bolts while FIRE is held: 5 a second. `cool` has 4 bits: 15 at most. */
export const CROSSBOW_COOL = 12;
/** Ticks to swap the magazine, at the last bolt or on KEY.RELOAD: 1.5 s. */
export const CROSSBOW_RELOAD = 90;
/**
 * What a bolt takes: half a fresh fighter's health (HP_MAX), twice a plain pistol shot; twice as much
 * on the head (HEADSHOT). An empty magazine is paid by the swap.
 */
export const CROSSBOW_HP = 4;
/** A bolt of energy flies straight, slower than the plasma: seen on its way, led at a distance. */
export const CROSSBOW_SPEED = 200;
export const CROSSBOW_RANGE = 150;
export const CROSSBOW_R = 0.08;
/** Ball.power of a bolt: past the bunkers' gun's (GUN_BOLT), under bit 6. */
export const QUARREL = 25;
