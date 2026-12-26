// The katana's plain cuts (the user, 2026-12-26: realistic kenjutsu, one flowing into the next).
// `katana-chain`: the ninja's cut from the left, then two presses during the cuts, which chain into
// the right and the one down (a ref from before the chain plays what it takes of the same presses).
// `katana-slash`: one cut down by a marine. `katana-arc`: the ninja's special from the left, then a
// parry (`smites` 3) as it is back in the guard. Motion: --frames 75
// --warmup 40 (the blade is first drawn into the guard). Never move a camera: add one.
const cams = {
  // His own eyes.
  cutfp: { fp: { pitch: -0.05, fov: 70, feel: true } },
  // A runner seen from ahead on his left, as a foe has him, then nearer, and from his right side.
  cutfront: { orbit: { away: 4.2, fov: 40, deg: 35, eye: 1.6, at: 1.05 } },
  cutside: { orbit: { away: 4.2, fov: 40, deg: -80, eye: 1.5, at: 1.05 } },
};
export const katanaChain = {
  kind: 'scene',
  page: {
    role: 'ninja',
    body: 0,
    floor: true,
    keys: [
      ['LEFT', 0.73, 0.8],
      ['FIRE', 0.75, 0.8],
      ['FIRE', 0.9, 0.95],
      ['FIRE', 1.15, 1.2],
    ],
  },
  cams,
  defaults: ['cutfp', 'cutfront'],
};
export const katanaSlash = {
  kind: 'scene',
  page: {
    role: 'marine',
    body: 0,
    floor: true,
    set: { blade: true, wield: true },
    keys: [['FIRE', 0.75, 0.8]],
  },
  cams,
  defaults: ['cutfront'],
};
export const katanaArc = {
  kind: 'scene',
  page: {
    role: 'ninja',
    body: 0,
    floor: true,
    keys: [
      ['LEFT', 0.73, 0.8],
      ['SPECIAL', 0.75, 0.8],
    ],
    smites: [[1.45, 3]],
  },
  cams,
  defaults: ['cutfp'],
};
