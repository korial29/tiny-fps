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
  pixel: {
    'highline.base': { draws: 2324, verts: 1796856, programs: 48, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2320, verts: 2821782, programs: 48, bytes: 8486640, textures: 0 },
    'highline.heavy': { draws: 2592, verts: 2566590, programs: 48, bytes: 8360400, textures: 0 },
    'highline.close': { draws: 2664, verts: 7874688, programs: 48, bytes: 18005760, textures: 0 },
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
    'landfall.base': { draws: 1259, verts: 2857972, programs: 61, bytes: 8283856, textures: 0 },
    'landfall.busy': { draws: 1297, verts: 4330516, programs: 61, bytes: 8280976, textures: 0 },
    'landfall.heavy': { draws: 1266, verts: 3146044, programs: 62, bytes: 8832856, textures: 0 },
    'landfall.close': { draws: 1644, verts: 8875212, programs: 60, bytes: 19025280, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    'landfall.hot': { draws: 1540, verts: 5989848, programs: 60, bytes: 8452880, textures: 0 },
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1380, verts: 5683800, programs: 48, bytes: 12797760, textures: 0 },
    'seraphfall.busy': { draws: 1216, verts: 4457085, programs: 48, bytes: 9479400, textures: 0 },
    'seraphfall.heavy': { draws: 1200, verts: 4342518, programs: 48, bytes: 9043680, textures: 0 },
    'seraphfall.close': {
      draws: 1732,
      verts: 10715616,
      programs: 48,
      bytes: 23328000,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1504, verts: 7838358, programs: 48, bytes: 8692080, textures: 0 },
  },
};
