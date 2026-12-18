// The GPU work of a frame at each spot of `npm run perf`'s sweep, counted on the perf page frozen
// (a fixed seed, a stepped clock: demo/perf-freeze.ts) in headless Chrome on SwiftShader by
// `npm run perf -- --counters` (scripts/perf/counters.mjs), and pinned by counters.test.ts, which
// CI runs on every pull request (.github/workflows/ci.yml, job `counters`). A change that moves one
// fails, up or down, so a gain is recorded too. To change a number on purpose: run
// `npm run perf -- --counters`, read the new value in the failure (`<mode> <map.spot> <counter>:
// old -> new`), check it is intended (say why in the PR), and edit it here by hand, or paste the table the
// run prints. Never edit a number to get CI green without knowing why it moved.

/** What one spot costs over FRAMES frames (scripts/perf/counters.mjs), summed. */
export interface Counts {
  /** Draw calls. */
  draws: number;
  /** Vertices they submit (instances counted). */
  verts: number;
  /** useProgram calls. */
  programs: number;
  /** Bytes handed to bufferData and bufferSubData. */
  bytes: number;
  /** Texture uploads (tex(Sub)Image2D/3D, compressed or not). */
  textures: number;
}

/**
 * By render mode (pixel art at the Fine grain only, the game's reference render, the user 2026-12-18) and `<map>.<spot>`, the spots of
 * scripts/perf/spots.mjs mapSpots(); the page 800 x 450 (counters.mjs VIEWPORT).
 */
export const COUNTERS: Record<'pixel', Record<string, Counts>> = {
  // Pinned 2026-12-18 from the Linux CI runner (#891), the page 800 x 450, at the Coarse grain: to
  // re-pin from the runner at Fine (?art=1) when CI says so.
  pixel: {
    'highline.base': { draws: 2132, verts: 1745568, programs: 48, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2108, verts: 2732205, programs: 48, bytes: 8487720, textures: 0 },
    'highline.heavy': { draws: 2396, verts: 2534940, programs: 48, bytes: 8363520, textures: 0 },
    'highline.close': { draws: 2359, verts: 3846708, programs: 48, bytes: 10764240, textures: 0 },
    'tranquility.base': { draws: 1138, verts: 4644948, programs: 46, bytes: 8353008, textures: 0 },
    'tranquility.busy': { draws: 1197, verts: 4032664, programs: 45, bytes: 9828496, textures: 0 },
    'tranquility.heavy': { draws: 1094, verts: 3662105, programs: 54, bytes: 9316712, textures: 0 },
    'tranquility.close': {
      draws: 1484,
      verts: 6879732,
      programs: 44,
      bytes: 11754720,
      textures: 0,
    },
    'tranquility.hot': { draws: 1536, verts: 7895700, programs: 52, bytes: 15305760, textures: 0 },
    'landfall.base': { draws: 1059, verts: 2799880, programs: 61, bytes: 7762576, textures: 0 },
    'landfall.busy': { draws: 1097, verts: 4264420, programs: 61, bytes: 7759696, textures: 0 },
    'landfall.heavy': { draws: 1074, verts: 3134383, programs: 62, bytes: 8855056, textures: 0 },
    'landfall.close': { draws: 1372, verts: 5341704, programs: 60, bytes: 11256480, textures: 0 },
    'landfall.hot': { draws: 1257, verts: 5963878, programs: 61, bytes: 8343696, textures: 0 },
    'seraphfall.base': { draws: 1036, verts: 4890432, programs: 48, bytes: 8097600, textures: 0 },
    'seraphfall.busy': { draws: 1020, verts: 4401282, programs: 48, bytes: 9519120, textures: 0 },
    'seraphfall.heavy': { draws: 1008, verts: 4236240, programs: 48, bytes: 9051120, textures: 0 },
    'seraphfall.close': { draws: 1468, verts: 6989064, programs: 48, bytes: 14130240, textures: 0 },
    'seraphfall.hot': { draws: 1204, verts: 5550726, programs: 48, bytes: 8559600, textures: 0 },
  },
};
