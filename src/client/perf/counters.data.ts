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
  // highline.*: the banner and statue at each base (highline/crest.ts; up to +32,808 verts and +4 draws, 2026-12-23).
  pixel: {
    'highline.base': { draws: 2292, verts: 1795800, programs: 48, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2288, verts: 2820726, programs: 48, bytes: 8486640, textures: 0 },
    'highline.heavy': { draws: 2560, verts: 2565534, programs: 48, bytes: 8360400, textures: 0 },
    'highline.close': { draws: 2616, verts: 7802760, programs: 48, bytes: 16973760, textures: 0 },
    'tranquility.base': { draws: 1298, verts: 4565292, programs: 46, bytes: 8771568, textures: 0 },
    'tranquility.busy': { draws: 1357, verts: 4059868, programs: 45, bytes: 10230256, textures: 0 },
    'tranquility.heavy': { draws: 1254, verts: 3644468, programs: 54, bytes: 9901472, textures: 0 },
    'tranquility.close': {
      draws: 1852,
      verts: 11542572,
      programs: 44,
      bytes: 22984320,
      textures: 0,
    },
    'tranquility.hot': { draws: 1744, verts: 10758450, programs: 52, bytes: 23661840, textures: 0 },
    'landfall.base': { draws: 1227, verts: 2856916, programs: 61, bytes: 8283856, textures: 0 },
    'landfall.busy': { draws: 1265, verts: 4329460, programs: 61, bytes: 8280976, textures: 0 },
    'landfall.heavy': { draws: 1234, verts: 3144988, programs: 62, bytes: 8832856, textures: 0 },
    'landfall.close': { draws: 1596, verts: 8803284, programs: 60, bytes: 17993280, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    'landfall.hot': { draws: 1492, verts: 5988264, programs: 60, bytes: 8452880, textures: 0 },
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1348, verts: 5612400, programs: 48, bytes: 11765760, textures: 0 },
    'seraphfall.busy': { draws: 1184, verts: 4456029, programs: 48, bytes: 9479400, textures: 0 },
    'seraphfall.heavy': { draws: 1168, verts: 4341462, programs: 48, bytes: 9043680, textures: 0 },
    'seraphfall.close': {
      draws: 1684,
      verts: 10573344,
      programs: 48,
      bytes: 21264000,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1456, verts: 7836774, programs: 48, bytes: 8692080, textures: 0 },
  },
};
