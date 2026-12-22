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
  pixel: {
    'highline.base': { draws: 2292, verts: 1763184, programs: 48, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2284, verts: 2798898, programs: 48, bytes: 8486640, textures: 0 },
    'highline.heavy': { draws: 2556, verts: 2544078, programs: 48, bytes: 8360400, textures: 0 },
    'highline.close': { draws: 2616, verts: 7735728, programs: 48, bytes: 16055520, textures: 0 },
    'tranquility.base': { draws: 1298, verts: 4675068, programs: 46, bytes: 8771568, textures: 0 },
    'tranquility.busy': { draws: 1357, verts: 4063276, programs: 45, bytes: 10230256, textures: 0 },
    'tranquility.heavy': { draws: 1254, verts: 3701060, programs: 54, bytes: 9901472, textures: 0 },
    'tranquility.close': {
      draws: 1852,
      verts: 11583420,
      programs: 44,
      bytes: 21147840,
      textures: 0,
    },
    'tranquility.hot': { draws: 1744, verts: 10746114, programs: 52, bytes: 21825360, textures: 0 },
    'landfall.base': { draws: 1219, verts: 2835160, programs: 61, bytes: 8283856, textures: 0 },
    'landfall.busy': { draws: 1257, verts: 4297900, programs: 61, bytes: 8280976, textures: 0 },
    'landfall.heavy': { draws: 1235, verts: 3145196, programs: 63, bytes: 8832872, textures: 0 },
    'landfall.close': { draws: 1596, verts: 8769060, programs: 60, bytes: 17075040, textures: 0 },
    'landfall.hot': { draws: 1497, verts: 5999158, programs: 61, bytes: 8864976, textures: 0 },
    'seraphfall.base': { draws: 1340, verts: 5481696, programs: 48, bytes: 10847520, textures: 0 },
    'seraphfall.busy': { draws: 1180, verts: 4409505, programs: 48, bytes: 9479400, textures: 0 },
    'seraphfall.heavy': { draws: 1168, verts: 4245270, programs: 48, bytes: 9043680, textures: 0 },
    'seraphfall.close': {
      draws: 1676,
      verts: 10408224,
      programs: 48,
      bytes: 19427520,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1444, verts: 7769694, programs: 48, bytes: 8692080, textures: 0 },
  },
};
