// The Hunter's wrist laser's numbers: a rapid-fire laser on his right forearm, in the flak
// shotgun's fields (`flak` its rounds, `flaked` in hand). Plain values: this file imports nothing.

/** The rounds the rocket launcher's rack gives him; no reload, no recharge. `flak` goes as a u8 less one: 254 at most. */
export const REPEATER_ROUNDS = 120;
/** Ticks between two shots while FIRE is held (15 a second); `cool` has 4 bits on the wire: 15 at most. */
export const REPEATER_COOL = 4;
/** Health a shot takes: a multiple of a half, the halves kept on the foe (Room.shot()). */
export const REPEATER_HP = 0.5;
