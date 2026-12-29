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
  pixel: {
    'highline.base': { draws: 2900, verts: 2069952, programs: 48, bytes: 7458240, textures: 0 },
    'highline.busy': { draws: 2436, verts: 2862312, programs: 48, bytes: 8567280, textures: 0 },
    'highline.heavy': { draws: 2848, verts: 2503734, programs: 48, bytes: 8425680, textures: 0 },
    'highline.close': { draws: 3576, verts: 8349228, programs: 48, bytes: 17999040, textures: 0 },
    'tranquility.base': { draws: 1346, verts: 5118180, programs: 46, bytes: 8779248, textures: 0 },
    'tranquility.busy': { draws: 1029, verts: 4208512, programs: 45, bytes: 10245616, textures: 0 },
    'tranquility.heavy': { draws: 851, verts: 3615492, programs: 55, bytes: 9893808, textures: 0 },
    'tranquility.close': {
      draws: 2288,
      verts: 13241028,
      programs: 52,
      bytes: 25040640,
      textures: 0,
    },
    'tranquility.hot': { draws: 1086, verts: 7875266, programs: 62, bytes: 25632752, textures: 0 },
    'landfall.base': { draws: 1101, verts: 3306220, programs: 61, bytes: 8364496, textures: 0 },
    'landfall.busy': { draws: 1001, verts: 4701532, programs: 61, bytes: 8363056, textures: 0 },
    'landfall.heavy': { draws: 853, verts: 3539418, programs: 61, bytes: 8889720, textures: 0 },
    'landfall.close': { draws: 1669, verts: 9139360, programs: 61, bytes: 19082896, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    // landfall.hot: its shots leave marks (src/client/marks/, 2026-12-28): one draw of 64,704 vertices
    // and two program changes in each of the 4 frames (1543 draws, 63 programs before).
    'landfall.hot': { draws: 1130, verts: 6617576, programs: 62, bytes: 8802848, textures: 0 },
    // landfall.hot, seraphfall.close and .hot: the bots play otherwise since the katana's guard and the
    // ninja's new pace (2026-12-27).
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1376, verts: 6795108, programs: 48, bytes: 12758400, textures: 0 },
    'seraphfall.busy': { draws: 856, verts: 5198265, programs: 48, bytes: 9557640, textures: 0 },
    'seraphfall.heavy': { draws: 764, verts: 4272588, programs: 48, bytes: 9115200, textures: 0 },
    'seraphfall.close': {
      draws: 2116,
      verts: 11688852,
      programs: 48,
      bytes: 23421120,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1596, verts: 7584456, programs: 48, bytes: 8706240, textures: 0 },
  },
};
