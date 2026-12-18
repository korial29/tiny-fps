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
  // Pinned 2026-12-18 from the Linux CI runner (#891), the page 800 x 450.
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
  classic: {
    'highline.base': { draws: 2124, verts: 1753944, programs: 40, bytes: 7377600, textures: 0 },
    'highline.busy': { draws: 2112, verts: 2785410, programs: 40, bytes: 8454960, textures: 0 },
    'highline.heavy': { draws: 2388, verts: 2534052, programs: 40, bytes: 8328960, textures: 0 },
    'highline.close': { draws: 2384, verts: 7726488, programs: 40, bytes: 16055520, textures: 0 },
    'tranquility.base': { draws: 1130, verts: 4665828, programs: 38, bytes: 8771568, textures: 0 },
    'tranquility.busy': { draws: 1189, verts: 4053256, programs: 37, bytes: 10202896, textures: 0 },
    'tranquility.heavy': { draws: 1086, verts: 3690860, programs: 46, bytes: 9863072, textures: 0 },
    'tranquility.close': {
      draws: 1636,
      verts: 11573028,
      programs: 36,
      bytes: 21101760,
      textures: 0,
    },
    'tranquility.hot': { draws: 1528, verts: 10735836, programs: 44, bytes: 21783840, textures: 0 },
    'landfall.base': { draws: 1051, verts: 2814352, programs: 53, bytes: 8052496, textures: 0 },
    'landfall.busy': { draws: 1089, verts: 4277092, programs: 53, bytes: 8049616, textures: 0 },
    'landfall.heavy': { draws: 1066, verts: 3132718, programs: 54, bytes: 8789416, textures: 0 },
    'landfall.close': { draws: 1364, verts: 8747820, programs: 52, bytes: 358711200, textures: 0 },
    'landfall.hot': { draws: 1249, verts: 5975110, programs: 53, bytes: 8504016, textures: 0 },
    'seraphfall.base': { draws: 1188, verts: 5472456, programs: 40, bytes: 10847520, textures: 0 },
    'seraphfall.busy': { draws: 1012, verts: 4399572, programs: 40, bytes: 9451680, textures: 0 },
    'seraphfall.heavy': { draws: 1000, verts: 4234992, programs: 40, bytes: 9002160, textures: 0 },
    'seraphfall.close': {
      draws: 1460,
      verts: 10398984,
      programs: 40,
      bytes: 19427520,
      textures: 0,
    },
    'seraphfall.hot': { draws: 1196, verts: 7760454, programs: 40, bytes: 8692080, textures: 0 },
  },
};
