// The Dictator's lightning in his palace (src/client/boss/storm/, docs/BOSS.md "STORM"): the warnings
// on the floor, the bolts and his rise's shock wave, from a player's eye (1.7 m) on the floor, 6 m and 25 m off, looking
// north up the hall. The arena's middle is (0, 0, -3). `storm.falls` are the bolts, each [x, z,
// seconds after the reset it falls]; a still is `settle` sixtieths after it (past the 1.8 s an earlier
// camera's scorches last). Never move a camera: add one.
const HIGH = [0, 5, -3];
/** The rule's ring round the arena's middle (RING_N, RING_AT), all falling at `t`. */
const ring = t =>
  Array.from({ length: 10 }, (_, k) => {
    const a = (2 * Math.PI * k) / 10;
    return [7.5 * Math.cos(a), -3 + 7.5 * Math.sin(a), t];
  });
/** The rule's rake (RAKE_*), from the south, the slots `open` and the next left open, its first row falling at `t`. */
const rake = (t, open) =>
  Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 8 }, (__, k) => [
      (k - 3.5) * 3.6,
      -3 - (row - 2.5) * 4,
      t + row * 0.55,
      k,
    ]),
  )
    .flat()
    .filter(b => b[3] !== open && b[3] !== open + 1)
    .map(([x, z, at]) => [x, z, at]);

const near = { eye: [0, 1.7, 6], at: [0, 1, -3], fov: 75 };
// East of the cover, which hides the floor's middle from the south.
const far = { eye: [13, 1.7, 22], at: [10, 1.5, -3], fov: 75 };
/** One bolt 6 m or 25 m off, falling `left` seconds after the picture (before it when negative). */
const one = (cam, [x, z], left) => ({
  ...cam,
  storm: { him: HIGH, falls: [[x, z, 2.5 + left]] },
  settle: 150,
});
const [AT6, AT25] = [
  [0, 0],
  [11, -3],
];

export default {
  kind: 'map',
  // The first fighter is the Dictator, put where each camera has him (demo/shots-storm.ts).
  page: { map: 'palace', mode: 'boss', squad: [[0, 0, -3, 1, 180]] },
  cams: {
    // The warning just told, half run, about to fall.
    warn6a: one(near, AT6, 1),
    warn6b: one(near, AT6, 0.5),
    warn6c: one(near, AT6, 0.08),
    warn25a: one(far, AT25, 1),
    warn25b: one(far, AT25, 0.5),
    warn25c: one(far, AT25, 0.08),
    // The bolt a twentieth of a second after it fell, and what it leaves half a second later.
    bolt6: one(near, AT6, -0.05),
    bolt25: one(far, AT25, -0.05),
    after6: one(near, AT6, -0.4),
    // The ring's ten at once, at half their time and as they fall.
    ring25: { ...far, storm: { him: HIGH, falls: ring(3) }, settle: 150 },
    ringfall25: { ...far, storm: { him: HIGH, falls: ring(2.45) }, settle: 150 },
    // The rake from inside it: three rows told, the first about to fall.
    rake6: { ...near, storm: { him: HIGH, falls: rake(2.05, 3) }, settle: 150 },
    rake25: { ...far, storm: { him: HIGH, falls: rake(2.05, 3) }, settle: 150 },
    // His rise's shock wave a tenth and a quarter of a second after it left.
    wave6a: { ...near, storm: { him: [0, 0, -3], falls: [], rise: 2.4 }, settle: 150 },
    wave6b: { ...near, storm: { him: [0, 0, -3], falls: [], rise: 2.2 }, settle: 150 },
    wave25: { ...far, storm: { him: [0, 0, -3], falls: [], rise: 2.2 }, settle: 150 },
    // For a GIF (--frames 150 --warmup 1): the ring told, falling, its scorches.
    volley: {
      eye: [3, 1.7, 13],
      at: [0, 1.6, -3],
      fov: 75,
      storm: { him: HIGH, falls: ring(1.4) },
    },
  },
  defaults: ['warn6a', 'warn6b', 'warn6c', 'warn25a', 'warn25b', 'warn25c', 'bolt6', 'bolt25'],
};
