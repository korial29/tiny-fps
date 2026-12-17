// The ranked marine's armour (the user, 2026-12-17: none at rank 1, the combat helmet from rank 2,
// the chest plate from 5, the shoulder pads from 9; armor/rank/): the same fixed views at each
// rank, his own eyes at the lowest and the highest, and the character screen's picture. Each
// camera's `rank` dresses him (demo/shots.ts); a tree from before draws the map's armour.
const RANKS = [1, 2, 5, 9];
// From ahead on his left and from behind on his right, three quarters, 4.5 m, the whole body.
const FRONT = { orbit: { away: 4.5, fov: 26, deg: 35, eye: 1.4, at: 1.0 } };
const BACK = { orbit: { away: 4.5, fov: 26, deg: -145, eye: 1.4, at: 1.0 } };
// The head and shoulders close, from ahead on his left and from behind on his left.
const HEAD = { orbit: { away: 1.6, fov: 30, deg: 35, eye: 1.6, at: 1.5 } };
const NAPE = { orbit: { away: 1.6, fov: 30, deg: 150, eye: 1.6, at: 1.5 } };

const cams = {};
for (const rank of RANKS) {
  cams[`front${rank}`] = { ...FRONT, rank };
  cams[`back${rank}`] = { ...BACK, rank };
}
for (const rank of [2, 9]) {
  cams[`head${rank}`] = { ...HEAD, rank };
  cams[`nape${rank}`] = { ...NAPE, rank };
}
for (const rank of [1, 9]) {
  cams[`fplevel${rank}`] = { fp: { pitch: 0, fov: 70 }, rank };
  cams[`fpdown${rank}`] = { fp: { pitch: -0.6, fov: 70 }, rank };
}
for (const rank of [1, 5, 9]) {
  cams[`menu${rank}`] = { portrait: true, rank };
}

export default {
  kind: 'model',
  page: { role: 'marine', body: 0 },
  cams,
  scenes: {
    // His own eyes at rank 1 and 9, the pistol in hand (model.mjs's fp scene).
    fp: { cams: 'fplevel1,fpdown1,fplevel9,fpdown9', set: 'ammo:30' },
  },
  defaults: [...RANKS.map(r => `front${r}`), ...RANKS.map(r => `back${r}`)],
};
