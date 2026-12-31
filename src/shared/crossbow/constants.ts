// The ninja's repeating crossbow's numbers (the user, 2026-12-31: a rapid-fire crossbow with a
// magazine, shooting bolts of energy that hurt a lot; its look after a reference video, a compound
// crossbow with a scope and a battery). Plain values: this file imports nothing, so that no cycle
// starts here.
//
// It sits in fields the ninja has no other use for, so the wire is unchanged: `rockets` the bolts in
// its MAGAZINE (5 bits less one: 30 at most), -1 without the crossbow; `flak` the bolts CARRIED, those
// in the magazine included (8 bits less one), -1 without it; `rocketed` in hand (KEY.BLADE with
// KEY.RAIL); the rocket launcher's rack. `tubes`, `shells` and `volley` stay 0. A ninja's `flak` is
// never a shotgun: code that reads it asks for the class first.

/** The bolts carried, three magazines, and those in one, as an AK-47's (the user, 2026-12-31; 24 and 6 at first). */
export const CROSSBOW_MAX = 90;
export const CROSSBOW_MAG = 30;
/** Ticks between two bolts while FIRE is held: 5 a second. `cool` has 4 bits: 15 at most. */
export const CROSSBOW_COOL = 12;
/** Ticks to swap the magazine, at the last bolt or on KEY.RELOAD: 1.5 s. */
export const CROSSBOW_RELOAD = 90;
/**
 * What a bolt takes: half a fresh fighter's health (HP_MAX), twice a plain pistol shot; twice as much
 * on the head (HEADSHOT).
 */
export const CROSSBOW_HP = 4;
/**
 * A bolt of energy flies straight and lands as fast as the marine's pistol's plasma, as far (the user,
 * 2026-12-31; 200 m/s and 150 m at first): PLASMA_SPEED and GUN_RANGE, tied by crossbow.test.ts.
 */
export const CROSSBOW_SPEED = 1000;
export const CROSSBOW_RANGE = 200;
export const CROSSBOW_R = 0.08;
/** Ball.power of a bolt: past the bunkers' gun's (GUN_BOLT), under bit 6. */
export const QUARREL = 25;
