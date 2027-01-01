// The gold of an uprising's leader (gold.ts), apart from ../data.ts: that one comes with the relays' chunk.
/**
 * The leader in gold (the user, 2027-01-01: no one saw who led): his cloth and his plates themselves. The
 * square at night leaves a suit dark, so they are over 1, and what little light falls there still
 * shows him from across it.
 */
export const LEADER_GOLD: readonly number[] = [3.2, 1.8, 0.3];
/** The shares of it that his parts take: the plates, the jacket, its trim and stripes, the trousers, the belt and the boots. */
export const LEADER_PARTS = {
  ...{ plate: 0.85, coat: 1, trim: 0.55, legs: 0.8, belt: 0.3, boots: 0.45 },
} as const;
/**
 * The ninja's plates, which keep a champion's gilt (Draw.g) as his pads and his band have no colour to
 * dye: less, or that gilt, which follows their brightness, turns them white.
 */
export const LEADER_GILT: readonly number[] = [1.35, 0.85, 0.2];
