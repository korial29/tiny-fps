import type { Voice } from '../synth';

/**
 * LAYERS from FLAK_SHOT on: the flak shotgun's (the user, 2026-12-01), procedural as the rest. Its
 * shot a deep boomy blast, both barrels a heavier one; a shard's metallic ping off a brush; the
 * break open, the shells pushed home, the barrels snapped shut.
 */
export const FLAK: Voice[][] = [
  // FLAK_SHOT: the most powerful gun of the game (the user, 2026-12-01: louder, deeper): a crack
  // of bright noise falling fast, a deep boom sliding down held long, a sub-bass thump under it,
  // a punch over it, a long rumble of low noise rolling off, and a faint ring of the shards.
  [
    [3, 2600, -3.5, 0.001, 0.012, 0.25, 0, 0.35, 0, 1, 0.7],
    [2, 52, -1.2, 0.001, 0.06, 0.7, 0, 1, 0, 1, 1],
    [2, 32, -0.6, 0.002, 0.08, 0.8, 0, 1, 0, 1, 0.9],
    [2, 120, -3, 0.001, 0.02, 0.18, 0, 1, 0, 1, 0.6],
    [3, 300, -0.6, 0.003, 0.1, 1.1, 0, 0.05, 0, 1, 0.8],
    [2, 2300, -0.6, 0.001, 0, 0.12, 0.05, 1, 0, 1, 0.06, 0.01],
  ],
  // FLAK_BUCK: both barrels at once, heavier still: two cracks a hair apart, a deeper boom and a
  // second on its heels, a sub-bass held longer, and a longer rumble.
  [
    [3, 2400, -3, 0.001, 0.02, 0.3, 0, 0.45, 0, 1, 0.8],
    [3, 3200, -3.5, 0.001, 0.01, 0.22, 0, 0.4, 0, 1, 0.55, 0.009],
    [2, 44, -1, 0.001, 0.1, 0.9, 0, 1, 0, 1, 1],
    [2, 47, -1.1, 0.001, 0.06, 0.7, 0, 1, 0, 1, 0.6, 0.012],
    [2, 26, -0.4, 0.002, 0.12, 1.1, 0, 1, 0, 1, 1],
    [2, 100, -3, 0.001, 0.03, 0.22, 0, 1, 0, 1, 0.7],
    [3, 260, -0.5, 0.003, 0.15, 1.5, 0, 0.045, 0, 1, 0.9],
  ],
  // FLAK_PING: a shard off steel or stone: a tick of noise and two inharmonic partials ringing and
  // diving, a whine of it flying on.
  [
    [3, 8000, 0, 0.001, 0, 0.02, 0, 0.6, 0, 1, 0.3],
    [2, 3300, -1.4, 0.001, 0, 0.16, 0.08, 1, 0, 1, 0.3],
    [2, 5100, -1.4, 0.001, 0, 0.1, 0.08, 1, 0, 1, 0.14],
    [2, 2600, -2.5, 0.01, 0.02, 0.12, 0.2, 1, 0, 1, 0.08, 0.02],
  ],
  // FLAK_BREAK: the top lever's click, the barrels dropping open with a clunk, and the spent shells
  // kicked out, two hollow pops.
  [
    [0, 1800, -2, 0.001, 0.003, 0.02, 0, 0.4, 0, 1, 0.35],
    [3, 3000, -2, 0.001, 0, 0.03, 0, 0.5, 0, 1, 0.3],
    [2, 210, -2, 0.001, 0.01, 0.08, 0, 1, 0, 1, 0.5, 0.05],
    [3, 1200, -1, 0.001, 0.01, 0.06, 0, 0.3, 0, 1, 0.35, 0.05],
    [2, 820, 0.6, 0.001, 0, 0.05, 0, 1, 0, 1, 0.2, 0.11],
    [2, 900, 0.6, 0.001, 0, 0.05, 0, 1, 0, 1, 0.18, 0.13],
  ],
  // FLAK_SHELLS: the two shells pushed home, each a slide of plastic and a dull brass thunk.
  [
    [3, 2200, -2, 0.002, 0.02, 0.05, 0, 0.3, 0, 1, 0.3],
    [2, 330, -1.5, 0.001, 0.005, 0.05, 0, 1, 0, 1, 0.4, 0.03],
    [3, 2000, -2, 0.002, 0.02, 0.05, 0, 0.3, 0, 1, 0.28, 0.08],
    [2, 300, -1.5, 0.001, 0.005, 0.05, 0, 1, 0, 1, 0.38, 0.11],
  ],
  // FLAK_SNAP: the barrels snapped shut: a hard metallic clack over a low knock, and a short ring.
  [
    [0, 1400, -3, 0.001, 0.004, 0.03, 0, 0.5, 0, 1, 0.45],
    [3, 5000, -2, 0.001, 0, 0.04, 0, 0.6, 0, 1, 0.4],
    [2, 160, -2, 0.001, 0.01, 0.1, 0, 1, 0, 1, 0.65],
    [2, 2600, -0.3, 0.001, 0, 0.15, 0.03, 1, 0, 1, 0.08],
  ],
];
