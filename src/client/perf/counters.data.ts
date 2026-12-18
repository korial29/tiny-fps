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
 * By render mode (pixel art, the game's default, then classic) and `<map>.<spot>`, the spots of
 * scripts/perf/spots.mjs mapSpots(); the page 800 x 450 (counters.mjs VIEWPORT).
 */
export const COUNTERS: Record<'pixel' | 'classic', Record<string, Counts>> = {
  // To pin: the next `npm run perf -- --counters` on the Linux runner (#891).
  pixel: {},
  // Measured 2026-12-18 at 9ab285c5 on macOS, Seraphfall re-pinned from the Linux CI runner
  // (c373a647), before the page's size was fixed at 800 x 450: to re-pin.
  classic: {
    'highline.base': { draws: 2124, verts: 1861788, programs: 40, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2112, verts: 2818518, programs: 40, bytes: 9017040, textures: 0 },
    'highline.heavy': { draws: 2388, verts: 2550351, programs: 40, bytes: 8905080, textures: 0 },
    'highline.close': { draws: 2384, verts: 7779492, programs: 40, bytes: 16055520, textures: 0 },
    'tranquility.base': { draws: 1122, verts: 4707612, programs: 38, bytes: 8771568, textures: 0 },
    'tranquility.busy': { draws: 1169, verts: 4176784, programs: 37, bytes: 10764016, textures: 0 },
    'tranquility.heavy': {
      draws: 1078,
      verts: 3738116,
      programs: 46,
      bytes: 10456352,
      textures: 0,
    },
    'tranquility.close': {
      draws: 1628,
      verts: 11614140,
      programs: 36,
      bytes: 21101760,
      textures: 0,
    },
    'landfall.base': { draws: 1051, verts: 2874760, programs: 53, bytes: 8052496, textures: 0 },
    'landfall.busy': { draws: 1085, verts: 4422700, programs: 53, bytes: 8049616, textures: 0 },
    'landfall.heavy': { draws: 1066, verts: 3237049, programs: 54, bytes: 9334816, textures: 0 },
    'landfall.close': { draws: 1364, verts: 8804412, programs: 52, bytes: 358711200, textures: 0 },
    'seraphfall.base': { draws: 1188, verts: 5472456, programs: 40, bytes: 10847520, textures: 0 },
    'seraphfall.busy': { draws: 1012, verts: 4413732, programs: 40, bytes: 10018080, textures: 0 },
    'seraphfall.heavy': { draws: 1000, verts: 4249824, programs: 40, bytes: 9595440, textures: 0 },
    'seraphfall.close': {
      draws: 1460,
      verts: 10416936,
      programs: 40,
      bytes: 19427520,
      textures: 0,
    },
  },
};
