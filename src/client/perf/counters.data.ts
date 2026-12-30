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
  // The first-person arms (2026-12-30), every spot: the marine's two own-view gloves are fitted, +1,476
  // vertices each (+11,808 vertices and +472,320 bytes over the 4 frames); and the Hunter's wrist blades
  // are their own piece (hunter/animation.ts `blades`), put away for the wrist laser: one more draw a
  // Hunter drawn and a pass (+8 to +28 draws, no further vertices).
  // The man's flattened wrist (2026-12-30): busy and heavy send 550 to 1,100 more vertices a frame, all
  // in the own body. The marine's forearm plate, cut out of the skin, stands farther off the wrist, so
  // the margin of the off-screen cull (cull(), armor/wear.ts) keeps a few more triangles just past the
  // screen's edge with a gun held; those on screen stay the same. close: the runners' armour, 24
  // vertices less each over 5 runners and 4 frames.
  // The sun's light shafts (2026-12-30), in Details High, the default: at Landfall, Seraphfall and
  // tranquility.base and .close, each frame has 4 more draws (+12 vertices) and 3 more program
  // changes, the shafts' own passes; no more bytes. Highline and the other spots do not move.
  // The guards and their chief (2026-12-31), Tranquility alone, every other map equal: a room of 9 bots
  // at the same seed gives the same players' states over 3,600 ticks as on master (ad3db5d22), there and
  // on Highline, so the bots play the same. Vertices move by under 0.02 %, and hot has 1 more draw and
  // program change over its 4 frames. Likely cause, not proven: the frozen page's start moved with the
  // branch's changed chunks, as in dba40e747.
  pixel: {
    'highline.base': { draws: 2904, verts: 2080716, programs: 48, bytes: 7922880, textures: 0 },
    'highline.busy': { draws: 2444, verts: 2875338, programs: 48, bytes: 9121200, textures: 0 },
    'highline.heavy': { draws: 2856, verts: 2520498, programs: 48, bytes: 9080880, textures: 0 },
    'highline.close': { draws: 3604, verts: 8361132, programs: 48, bytes: 18479040, textures: 0 },
    'tranquility.base': { draws: 1377, verts: 5129732, programs: 57, bytes: 9247712, textures: 0 },
    'tranquility.busy': { draws: 1036, verts: 4221720, programs: 44, bytes: 10789920, textures: 0 },
    'tranquility.heavy': { draws: 858, verts: 3630902, programs: 54, bytes: 10503152, textures: 0 },
    'tranquility.close': {
      draws: 2328,
      verts: 12993396,
      programs: 56,
      bytes: 25497600,
      textures: 0,
    },
    'tranquility.hot': { draws: 1093, verts: 8303596, programs: 53, bytes: 26367856, textures: 0 },
    // landfall.base, .busy and .hot: the living fauna in view (src/client/fauna/, 2026-12-30): per frame, up to
    // 4 draws, 16,050 vertices and 5 program changes more.
    'landfall.base': { draws: 1141, verts: 3340108, programs: 93, bytes: 8834768, textures: 0 },
    'landfall.busy': { draws: 1037, verts: 4776904, programs: 89, bytes: 8829840, textures: 0 },
    'landfall.heavy': { draws: 878, verts: 3554962, programs: 74, bytes: 9492136, textures: 0 },
    'landfall.close': { draws: 1704, verts: 9148668, programs: 72, bytes: 19549920, textures: 0 },
    // landfall.hot: its bots stand elsewhere since the ninjas' new balance (1501 draws before, 2026-12-24).
    // landfall.hot: its shots leave marks (src/client/marks/, 2026-12-28): one draw of 64,704 vertices
    // and two program changes in each of the 4 frames (1543 draws, 63 programs before).
    'landfall.hot': { draws: 1179, verts: 6642690, programs: 99, bytes: 9382144, textures: 0 },
    // landfall.hot, seraphfall.close and .hot: the bots play otherwise since the katana's guard and the
    // ninja's new pace (2026-12-27).
    // seraphfall.*: the banner and statue at each camp (seraph/crest/; up to +96,384 verts and +12 draws, 2026-12-23).
    'seraphfall.base': { draws: 1404, verts: 6806388, programs: 60, bytes: 13223040, textures: 0 },
    'seraphfall.busy': { draws: 880, verts: 5211726, programs: 60, bytes: 10120080, textures: 0 },
    'seraphfall.heavy': { draws: 788, verts: 4288065, programs: 60, bytes: 9729480, textures: 0 },
    'seraphfall.close': {
      draws: 2160,
      verts: 11703144,
      programs: 60,
      bytes: 23932320,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1606, verts: 7579788, programs: 60, bytes: 9220800, textures: 0 },
  },
};
