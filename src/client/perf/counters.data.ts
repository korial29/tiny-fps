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
  // highline.close, landfall.close and .hot, seraphfall.close and .hot (2026-12-28): a player whose class a
  // spot changes keeps his former look for the first frames, his new one built a slice a frame (render/late/).
  // Pinned 2026-12-18 from the Linux CI runner (#901), the page 800 x 450, at the Fine grain (?art=1),
  // the game's reference render.
  // Every spot (2026-12-25): the Hunter's knee caps drawn apart, on the bent knee (+2 draws and +66 far
  // vertices a Hunter), his rounder near arms and shoulders (+8,859 vertices) and, close, his hung locks streamed (bytes).
  // highline.*: the banner and statue at each base (highline/crest.ts; up to +32,808 verts and +4 draws, 2026-12-23).
  // The ninja dressed after the archer (2026-12-25), on the maps with one: fewer draws and vertices
  // (his scale breastplate gone), some 65 KB more streamed where his cloth is.
  // The caves' feedback (2026-12-29): an assault rifle's round now bursts a xenomorph's limbs or head,
  // alive too, so the bots' fights in the hot spots play out otherwise (up to 969,430 vertices fewer
  // and 10 program changes more); elsewhere the moves are small (at most +8 draws, +258,432 vertices).
  // The sun's fine shadows, the default counted (2026-12-29): every spot draws the near window's pass
  // (up to +1,296,840 vertices and +920 draws); the wide window now leaves out the runners out of it
  // or whole in the near one (cascade/cull.ts: down to -2,056,968 vertices and -712 draws, more than
  // the pass adds at some spots). landfall.hot: the palms' copies sent again for the near passes
  // (+73,216 bytes).
  // Automatic display settings (2026-12-29): the harness's clock now waits for the match's own chunks
  // (demo/perf.ts), so its start moved and other frames are counted (tranquility.hot: +412,966 vertices,
  // not a cost). The one real change is the marks drawn by the places in use (tranquility.close: -258,240).
  pixel: {
    'highline.base': { draws: 2888, verts: 2068908, programs: 48, bytes: 7450560, textures: 0 },
    'highline.busy': { draws: 2436, verts: 2861106, programs: 48, bytes: 8551920, textures: 0 },
    'highline.heavy': { draws: 2848, verts: 2504310, programs: 48, bytes: 8433360, textures: 0 },
    'highline.close': { draws: 3576, verts: 8349804, programs: 48, bytes: 18006720, textures: 0 },
    'tranquility.base': { draws: 1345, verts: 5117572, programs: 45, bytes: 8771536, textures: 0 },
    'tranquility.busy': { draws: 1028, verts: 4207344, programs: 44, bytes: 10230240, textures: 0 },
    'tranquility.heavy': { draws: 850, verts: 3616052, programs: 54, bytes: 9901472, textures: 0 },
    'tranquility.close': {
      draws: 2284,
      verts: 12982788,
      programs: 44,
      bytes: 25048320,
      textures: 0,
    },
    'tranquility.hot': { draws: 1080, verts: 8288232, programs: 52, bytes: 25727040, textures: 0 },
    'landfall.base': { draws: 1097, verts: 3294892, programs: 61, bytes: 8360656, textures: 0 },
    'landfall.busy': { draws: 1001, verts: 4700848, programs: 61, bytes: 8353936, textures: 0 },
    'landfall.heavy': { draws: 854, verts: 3540130, programs: 62, bytes: 8900776, textures: 0 },
    'landfall.close': { draws: 1668, verts: 9137292, programs: 60, bytes: 19077600, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    // landfall.hot: its shots leave marks (src/client/marks/, 2026-12-28): one draw of 64,704 vertices
    // and two program changes in each of the 4 frames (1543 draws, 63 programs before).
    'landfall.hot': { draws: 1143, verts: 6621234, programs: 71, bytes: 8907264, textures: 0 },
    // landfall.hot, seraphfall.close and .hot: the bots play otherwise since the katana's guard and the
    // ninja's new pace (2026-12-27).
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1376, verts: 6794532, programs: 48, bytes: 12750720, textures: 0 },
    'seraphfall.busy': { draws: 856, verts: 5197293, programs: 48, bytes: 9544680, textures: 0 },
    'seraphfall.heavy': { draws: 764, verts: 4272696, programs: 48, bytes: 9116640, textures: 0 },
    'seraphfall.close': {
      draws: 2116,
      verts: 11691768,
      programs: 48,
      bytes: 23460000,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1570, verts: 7567932, programs: 48, bytes: 8748480, textures: 0 },
  },
};
