// Two blades locked (src/client/duel/), the runner pressing even, then ahead, and through his foe: his own eyes, both from each
// side, over his shoulder and over the foe's. --frames 205 --warmup 1 --fps 60. Never move a camera: add one.
const orbit = (deg, more = {}) => ({
  orbit: { away: 3, fov: 46, deg, eye: 1.6, at: 1.12, aside: 0, ...more },
});
const cams = {
  lockfp: { fp: { pitch: 0, fov: 70, feel: true } },
  lockleft: orbit(75),
  lockright: orbit(-75),
  lockover: orbit(150, { away: 2.8 }),
  lockfoe: orbit(28, { away: 2.8 }),
};
const lock = (role, foe, body = 0) => ({
  kind: 'scene',
  page: {
    role,
    body,
    floor: true,
    set: { ammo: -1, blade: true, wield: true },
    keys: [],
    duel: {
      apart: 2,
      role: foe,
      keys: [],
      lock: {
        from: 1,
        beats: [
          [0.21, 0.13],
          [0.19, 0.3],
        ],
      },
    },
  },
  cams,
  defaults: ['lockfp', 'lockleft'],
});
export const saberLocks = {
  'saber-lock': lock('marine', 'ninja'),
  'saber-lock-marines': lock('marine', 'marine'),
  'saber-lock-hunter': lock('marine', 'hunter'),
  'saber-lock-woman': lock('marine', 'ninja', 1),
  'saber-lock-ninjas': lock('ninja', 'ninja'),
};
