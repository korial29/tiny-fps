// The katana's held guard (the user, 2026-12-26: realistic kenjutsu), first and third person.
// `katana-ward`: up at 0.75 s, a cut parried at 0.87, one blocked at 1.6 (`smites` 5 and 4), let go
// at 2.3. `katana-duel`: a marine's guard met by a foe's two cuts, the first blocked (the guard long
// up), the second parried (just up), by the real rules (demo/shots-duel.ts). Motion:
// --frames 120 --warmup 40, the duel --frames 170 --warmup 30. Never move a camera: add one.
const orbit = (deg, away = 3.4, more = {}) => ({
  orbit: { away, fov: 40, deg, eye: 1.6, at: 1.05, ...more },
});
const cams = {
  guardfp: { fp: { pitch: -0.05, fov: 70, feel: true } },
  guardfront: orbit(20),
  guardside: orbit(-80),
  // The hands on the grip, near.
  guardhands: { orbit: { away: 1.5, fov: 40, deg: 25, eye: 1.55, at: 1.25 } },
};
const keys = [['GUARD', 0.75, 2.3]];
const page = { role: 'marine', body: 0, floor: true, set: { blade: true, wield: true }, keys };
const smites = [
  [0.87, 5],
  [1.6, 4],
];
export const katanaWard = {
  kind: 'scene',
  page: { ...page, smites },
  cams,
  defaults: ['guardfp', 'guardfront', 'guardhands'],
};
export const katanaWardNinja = {
  ...katanaWard,
  page: { role: 'ninja', body: 0, floor: true, keys, smites },
};
export const katanaDuel = {
  kind: 'scene',
  page: {
    ...page,
    keys: [
      ['GUARD', 0.6, 1.5],
      ['GUARD', 2.45, 3.2],
    ],
    duel: {
      apart: 2,
      role: 'marine',
      keys: [
        ['LEFT', 0.97, 1.05],
        ['FIRE', 1, 1.05],
        ['RIGHT', 2.37, 2.45],
        ['FIRE', 2.4, 2.45],
      ],
    },
  },
  cams: {
    duelside: { orbit: { away: 4.6, fov: 40, deg: -75, eye: 1.6, at: 1, aside: 0 } },
    duelover: { orbit: { away: 3.6, fov: 50, deg: 150, eye: 2, at: 1.15, aside: 0.5 } },
    duelfp: cams.guardfp,
  },
  defaults: ['duelside', 'duelfp'],
};
// The other side of it: the runner's own cut parried by the foe's fresh guard. --frames 90 --warmup 30.
export const katanaOpened = {
  ...katanaDuel,
  page: {
    ...katanaDuel.page,
    keys: katanaDuel.page.duel.keys.slice(0, 2),
    duel: { apart: 2, role: 'marine', keys: [['GUARD', 1.05, 1.8]] },
  },
  defaults: ['duelfp'],
};
// His own cut blocked, then the next one chained out of it (`katana-blocked`). --frames 90 --warmup 30.
export const katanaBlocked = {
  ...katanaDuel,
  page: {
    ...katanaDuel.page,
    keys: [
      ['LEFT', 0.97, 1.05],
      ['FIRE', 1, 1.05],
      ['LEFT', 2.17, 2.25],
      ['FIRE', 2.2, 2.25],
      ['FIRE', 2.4, 2.45],
    ],
    duel: { apart: 2, role: 'marine', keys: [['GUARD', 0.6, 3.6]] },
  },
  defaults: ['duelfp', 'duelside'],
};
// The pose report's moves by the real physics: the guard on a slow walk, a cut out of the guard.
// --warmup 1 --frames 120 (--move is the page's own).
const moved = move => ({
  kind: 'scene',
  page: { role: 'marine', body: 0, set: page.set, move },
  cams,
  defaults: ['guardfp', 'guardfront'],
});
export const katanaWalk = moved('guardwalk');
export const katanaFrom = moved('guardcut');
// His own eyes as a match draws them, the view turned and rolled by the cut (`fp.cuts`), a marine:
// the cut down alone (--frames 60 --warmup 40), the cuts chained left, right, down, left, then a thrust
// (--frames 210), the guard raised, a cut blocked, one parried, let go (--frames 160).
const eyes = {
  ownfp: { fp: { pitch: -0.05, fov: 70, feel: true, cuts: true } },
};
const own = more => ({
  kind: 'scene',
  page: { ...page, ...more },
  cams: eyes,
  defaults: ['ownfp'],
});
export const katanaOwnSlash = own({ keys: [['FIRE', 0.75, 0.8]] });
export const katanaOwnCuts = own({
  keys: [
    ['LEFT', 0.73, 0.8],
    ['FIRE', 0.75, 0.8],
    ['FIRE', 1, 1.05],
    ['FIRE', 1.5, 1.55],
    ['FIRE', 2, 2.05],
    ['FORWARD', 3.12, 3.2],
    ['FIRE', 3.15, 3.2],
  ],
});
export const katanaOwnGuard = own({
  keys: [['GUARD', 0.75, 2.75]],
  smites: [
    [1.3, 4],
    [1.95, 5],
  ],
});
// His own cut stopped by a held guard, one alone, then two chained: --frames 170 --warmup 40.
export const katanaOwnBlocked = own({ ...katanaBlocked.page });
