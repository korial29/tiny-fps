// The Hunter's wrist laser's numbers: a rapid-fire laser on his right forearm, in the flak
// shotgun's fields (`flak` its rounds, `flaked` in hand). Plain values: this file imports nothing.

/** The rounds the rocket launcher's rack gives him; no reload, no recharge. `flak` goes as a u8 less one: 254 at most. */
export const REPEATER_ROUNDS = 120;
/** The shots of a salvo: one press fires it whole. What is left of it goes as `burst`, 2 bits: 4 at most. */
export const REPEATER_SALVO = 4;
/** Ticks between two shots of a salvo (20 a second). */
export const REPEATER_COOL = 3;
/** Ticks from a salvo's last shot to the next one's first while FIRE is held: 15 shots a second in all. `cool` has 4 bits: 15 at most. */
export const REPEATER_REST = 7;
/**
 * Its rockets (SPECIAL), the rocket launcher's, full at the same rack: in `shells`, 2 bits, 3 at most.
 * Ticks to the next one, in `loading`, 63 at most, and from one to the next round, in `cool`.
 */
export const REPEATER_ROCKETS = 3;
export const REPEATER_RELOAD = 60;
export const REPEATER_HOLD = 12;
