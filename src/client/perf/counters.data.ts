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
  // Pinned 2026-12-18 from the Linux CI runner (#901), the page 800 x 450, at the Fine grain (?art=1),
  // the game's reference render.
  // Every spot (2026-12-25): the Hunter's knee caps drawn apart, on the bent knee (+2 draws and +66 far
  // vertices a Hunter), his rounder near arms and shoulders (+8,859 vertices) and, close, his hung locks streamed (bytes).
  // highline.*: the banner and statue at each base (highline/crest.ts; up to +32,808 verts and +4 draws, 2026-12-23).
  // The ninja dressed after the archer (2026-12-25), on the maps with one: fewer draws and vertices
  // (his scale breastplate gone), some 65 KB more streamed where his cloth is.
  pixel: {
    'highline.base': { draws: 2308, verts: 1790664, programs: 48, bytes: 7442880, textures: 0 },
    'highline.busy': { draws: 2304, verts: 2815590, programs: 48, bytes: 8551920, textures: 0 },
    'highline.heavy': { draws: 2576, verts: 2560398, programs: 48, bytes: 8425680, textures: 0 },
    'highline.close': { draws: 2656, verts: 7706736, programs: 48, bytes: 18002880, textures: 0 },
    'tranquility.base': { draws: 1330, verts: 4566348, programs: 46, bytes: 8771568, textures: 0 },
    'tranquility.busy': { draws: 1389, verts: 4060924, programs: 45, bytes: 10230256, textures: 0 },
    'tranquility.heavy': { draws: 1286, verts: 3645524, programs: 54, bytes: 9901472, textures: 0 },
    'tranquility.close': {
      draws: 1900,
      verts: 11684844,
      programs: 44,
      bytes: 25048320,
      textures: 0,
    },
    'tranquility.hot': { draws: 1792, verts: 10900722, programs: 52, bytes: 25725840, textures: 0 },
    'landfall.base': { draws: 1245, verts: 2857492, programs: 61, bytes: 8352976, textures: 0 },
    'landfall.busy': { draws: 1281, verts: 4324708, programs: 61, bytes: 8353936, textures: 0 },
    'landfall.heavy': { draws: 1249, verts: 3139614, programs: 61, bytes: 8893080, textures: 0 },
    'landfall.close': { draws: 1636, verts: 8709318, programs: 60, bytes: 19074000, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    'landfall.hot': { draws: 1532, verts: 5986404, programs: 60, bytes: 8478560, textures: 0 },
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1364, verts: 5650008, programs: 48, bytes: 12744960, textures: 0 },
    'seraphfall.busy': { draws: 1200, verts: 4450893, programs: 48, bytes: 9544680, textures: 0 },
    'seraphfall.heavy': { draws: 1184, verts: 4336326, programs: 48, bytes: 9108960, textures: 0 },
    'seraphfall.close': {
      draws: 1724,
      verts: 10547664,
      programs: 48,
      bytes: 23325120,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1472, verts: 7331406, programs: 48, bytes: 8716080, textures: 0 },
  },
};
