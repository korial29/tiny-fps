// The high-ground bonus of an ordered bot (bot/order.ts Order.high, the tactics page, demo/rts/):
// Ground Control-style height advantage, Claude's design 2026-12-20. Only under a commander's
// orders: capture the flag and every other mode never set Order.high, and play as before.

/** Metres a fighter must stand over the enemy he shoots at for the bonus (no malus below). */
export const HIGH_GROUND = 3;
/** Its aim's wander times HIGH_SPREAD (steadier), and how far it engages times HIGH_RANGE. */
export const [HIGH_SPREAD, HIGH_RANGE] = [0.75, 1.15];
