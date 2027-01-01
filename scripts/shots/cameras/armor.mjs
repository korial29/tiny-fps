// The ranked marine's armour (the user, 2026-12-17: none at rank 1, the combat helmet from rank 2,
// the chest plate from 5, the shoulder pads from 9; armor/rank/): the same fixed views at each
// rank, his own eyes at the lowest and the highest, and the character screen's picture. Each
// camera's `rank` dresses him (demo/shots/main.ts); a tree from before draws the map's armour.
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

// The woman marine's helmet (her hair under it), and the ninja's and the Hunter's pieces in their
// own styles, each camera dressing the runner as that character (demo/shots/main.ts Fly.as).
const WOMAN = { role: 'marine', body: 1 };
for (const rank of [1, 2]) {
  cams[`fhead${rank}`] = { ...HEAD, rank, as: WOMAN };
  cams[`fnape${rank}`] = { ...NAPE, rank, as: WOMAN };
}
// The uniform he wears without armour (2026-12-21): the woman's, and each team's man at 14 m.
cams.ffront1 = { ...FRONT, rank: 1, as: WOMAN };
cams.fback1 = { ...BACK, rank: 1, as: WOMAN };
cams.fplow1 = { fp: { pitch: -1.35, fov: 70 }, rank: 1 };
// The collar and the yoke close.
cams.yoke1 = { ...HEAD, rank: 1 };
cams.yokeback1 = { ...NAPE, rank: 1 };
// The man's four haircuts (HAIR_NAMES[0], 2026-12-31): close from ahead and behind, on the character
// screen, and under the helmet.
for (const hair of [0, 1, 2, 3]) {
  cams[`cut${hair}`] = { ...HEAD, rank: 1, hair };
  cams[`cutback${hair}`] = { ...NAPE, rank: 1, hair };
  cams[`cutmenu${hair}`] = { portrait: true, rank: 1, hair };
  // The levels under the close one: near at 7 m, far at 14 m, the head alone.
  cams[`cutnear${hair}`] = { orbit: { ...HEAD.orbit, away: 7, fov: 7 }, rank: 1, hair };
  cams[`cutfar${hair}`] = { orbit: { ...HEAD.orbit, away: 14, fov: 3.5 }, rank: 1, hair };
  cams[`cuthead${hair}`] = { ...HEAD, rank: 2, hair };
}
// The jaw and the neck close, a head turned by the pins lookl, lookr, looklup... (demo/shots-pins.ts, 2027-01-01): from
// ahead and from his left, the man bald, the woman, the man helmeted, and the ninja in his mask.
const JAW = { away: 1.3, fov: 20, eye: 1.5, at: 1.58 };
for (const [name, deg] of [
  ['jaw', 10],
  ['jawside', 65],
  // Straight ahead and a pure profile, the head unturned (pin ahead).
  ['jawfront', 0],
  ['jawprofile', 90],
]) {
  const orbit = { orbit: { ...JAW, deg } };
  cams[`${name}1`] = { ...orbit, rank: 1, hair: 0 };
  cams[`f${name}1`] = { ...orbit, rank: 1, as: WOMAN };
  cams[`${name}2`] = { ...orbit, rank: 2 };
  cams[`n${name}1`] = { ...orbit, rank: 1, as: { role: 'ninja', body: 0 } };
}
// The mouth close (2027-01-01: the lips), the pin ahead: a light man, a dark one and the woman, from ahead and three
// quarters; `mouthfar` the light man's from 4 m, a player's distance.
const MOUTH = { away: 1.1, fov: 5 };
for (const [n, more] of [
  ['light', { tone: 0, hair: 0 }],
  ['dark', { tone: 5, hair: 0 }],
  ['her', { as: WOMAN }],
]) {
  const [eye, at] = n == 'her' ? [1.52, 1.495] : [1.55, 1.53];
  cams[`mouth-${n}`] = { orbit: { ...MOUTH, eye, at, deg: 0 }, rank: 1, ...more };
  cams[`mouthside-${n}`] = { orbit: { ...MOUTH, eye, at, deg: 40 }, rank: 1, ...more };
  cams[`mouthfar-${n}`] = {
    orbit: { ...MOUTH, eye, at, away: 4, deg: 15, fov: 7 },
    rank: 1,
    ...more,
  };
}
// Her cheek and her mouth close as she speaks (`says`, 2027-01-01: the line across the man's), and shut, with the pin ahead.
for (const says of ['open', 'shut']) {
  const her = { rank: 1, as: WOMAN, says };
  cams[`fcheek-${says}`] = { orbit: { away: 1.1, fov: 11, eye: 1.52, at: 1.515, deg: 40 }, ...her };
  cams[`fmouth-${says}`] = { orbit: { ...MOUTH, eye: 1.52, at: 1.49, deg: 40 }, ...her };
}
cams.fyoke1 = { ...HEAD, rank: 1, as: WOMAN };
cams.distant1 = { orbit: { away: 14, fov: 14, deg: 35, eye: 1.4, at: 1.0 }, rank: 1 };
// Her fists' wrists close, in the uniform and in armour, as model.mjs's wristr (2026-12-30).
const FIST = { orbit: { away: 1.5, fov: 17, deg: -50, eye: 1.4, at: 1.05, aside: -0.5 } };
cams.fwristr1 = { ...FIST, rank: 1, as: WOMAN };
cams.fwristr9 = { ...FIST, rank: 9, as: WOMAN };
cams.ffront9 = { ...FRONT, rank: 9, as: WOMAN };
// The Hunter stands 2.2 m: the same views moved up and back to hold him whole.
const TALL = { orbit: { ...FRONT.orbit, away: 5.6, eye: 1.6, at: 1.15 } };
const TALL_BACK = { orbit: { ...BACK.orbit, away: 5.6, eye: 1.6, at: 1.15 } };
const TALL_HEAD = { orbit: { ...HEAD.orbit, away: 2.2, eye: 1.95, at: 1.75 } };
for (const role of ['ninja', 'hunter']) {
  const as = { role, body: 0 };
  const n = role[0];
  const [front, back, head] = role == 'hunter' ? [TALL, TALL_BACK, TALL_HEAD] : [FRONT, BACK, HEAD];
  for (const rank of RANKS) {
    cams[`${n}front${rank}`] = { ...front, rank, as };
    cams[`${n}back${rank}`] = { ...back, rank, as };
  }
  for (const rank of [1, 2]) {
    cams[`${n}head${rank}`] = { ...head, rank, as };
  }
  cams[`${n}fplevel1`] = { fp: { pitch: 0, fov: 70 }, rank: 1, as };
  cams[`${n}fplevel9`] = { fp: { pitch: 0, fov: 70 }, rank: 9, as };
  cams[`${n}fpdown1`] = { fp: { pitch: -0.6, fov: 70 }, rank: 1, as };
  cams[`${n}fpdown9`] = { fp: { pitch: -0.6, fov: 70 }, rank: 9, as };
  cams[`${n}menu1`] = { portrait: true, rank: 1, as };
  cams[`${n}menu9`] = { portrait: true, rank: 9, as };
}

// Each class's pieces close, one by one, in full armour (2026-12-31): what the character screen's
// icons (hud/inventory/) are drawn from.
for (const [n, role, helmet, chest, shoulder] of [
  ['m', 'marine', 1.53, 1.12, 1.27],
  ['n', 'ninja', 1.48, 1.12, 1.24],
  ['h', 'hunter', 1.86, 1.48, 1.62],
]) {
  const as = { role, body: 0 };
  const at = (y, deg, fov) => ({ orbit: { away: 1.9, fov, deg, eye: y + 0.1, at: y } });
  cams[`${n}iconhelmet`] = { ...at(helmet, 35, 15), rank: 9, as };
  cams[`${n}iconchest`] = { ...at(chest, 0, 22), rank: 9, as };
  cams[`${n}iconchestl`] = { ...at(chest, -40, 22), rank: 9, as };
  cams[`${n}iconshoulder`] = { ...at(shoulder, 60, 17), rank: 9, as };
}

export default {
  kind: 'scene',
  page: { role: 'marine', body: 0 },
  cams,
  scenes: {
    // The uniform bent: at a run, and crouched with his weapon up.
    run: { cams: 'front1,back1', move: 'run' },
    // His own eyes at rank 1 and 9, the pistol in hand (model.mjs's fp scene).
    fp: { cams: 'fplevel1,fpdown1,fplevel9,fpdown9', set: 'ammo:30' },
  },
  defaults: [...RANKS.map(r => `front${r}`), ...RANKS.map(r => `back${r}`)],
};
