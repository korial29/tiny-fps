// The arcs crawling over the Tesla gun's coils while its bolt is out (crawl.ts, the user 2026-12-12).

/** How far ahead of the grip each copper coil is (railgun.ts), metres. */
export const COILS = [0.31, 0.355, 0.4];

/**
 * The arcs: new shapes a second, at most at once, stations along each, how far out from the axis
 * (the coils' rim is 0.03), how jagged, their half width, how far each runs along the barrel; the
 * strain past which one leaps to the glove, and where on the glove it lands (out to the side, up).
 */
export const CRAWL = {
  rate: 24,
  most: 3,
  steps: 6,
  rim: 0.034,
  jag: 0.004,
  wide: 0.0016,
  along: 0.05,
  jump: 1.4,
  glove: [0.028, 0.03],
};
