// Marketing pictures for the itch.io page (2026-12-21): one target a picture, each with its own
// runner placed by `set`, drawn with --pixel at 1280x720 (the cover 630x500). Never moved to flatter a
// result; add a camera under a new name instead. Pictures stay outside the repo.
// Fighters (shots-squad.ts): [x, y, z, team, yaw deg, role, speed m/s]; art 2 draws the pixel grain a 2x screen shows at High.
const M = 0,
  N = 1,
  A = 2,
  RED = 0,
  BLUE = 1;
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const fp = (pitch = -0.04, fov = 78) => ({ fp: { pitch, fov } });
const at = (x, y, z, yaw = 0, more = {}) => ({ x, y, z, yaw, ground: true, ammo: 30, ...more });

// Highline: a ninja leaping a gap on the Spine (red's side, roof 26 m), seen from high behind.
export const itchCover = {
  kind: 'map',
  page: {
    map: 'highline',
    art: 2,
    role: 'ninja',
    body: 0,
    set: at(10, 26.2, 200, 0, { vy: 6, ground: false }),
    squad: [[12, 26, 214, BLUE, 0, M, 7]],
  },
  cams: { 'itch-cover': { ...free([7, 28.2, 204.5], [10, 27.3, 199], 52), settle: 16 } },
  defaults: ['itch-cover'],
};
// Highline, first person on the Spine looking along the roofs to the plaza.
export const itchHighline = {
  kind: 'map',
  page: {
    map: 'highline',
    art: 2,
    role: 'marine',
    body: 0,
    set: at(10, 26, 214, 0),
    squad: [
      [12.5, 26, 205, RED, 0, N, 7],
      [8, 26, 196, BLUE, 180, M, 6],
      [11, 26, 187, BLUE, 180, A, 6],
      [9.5, 26, 209, RED, 0, M, 7],
    ],
  },
  cams: { 'itch-highline': fp(-0.05, 80) },
  defaults: ['itch-highline'],
};
// Tranquility: an astronaut on the crater floor before red's dome and ships, the starry sky.
export const itchTranquility = {
  kind: 'map',
  page: {
    map: 'tranquility',
    park: true,
    art: 2,
    role: 'astro',
    body: 0,
    set: at(80, 0, 266, 0),
    squad: [
      [68, 5, 258, RED, 0, A, 5],
      [95, 5, 256, RED, 10, M, 5],
      [60, 5, 250, BLUE, 200, M, 0],
      [100, 5, 246, BLUE, 170, A, 4],
    ],
  },
  cams: { 'itch-moon': fp(0.2, 85) },
  defaults: ['itch-moon'],
};
// Landfall: a marine on the sand, the wreck along the beach.
export const itchLandfall = {
  kind: 'map',
  page: {
    map: 'landfall',
    park: true,
    art: 2,
    role: 'marine',
    body: 0,
    set: at(40, 1.6, 190, 0.6),
    squad: [
      [44, 5, 180, RED, 40, M, 6],
      [37, 5, 183, RED, 30, N, 6],
      [49, 5, 168, BLUE, 220, M, 5],
      [43, 5, 160, BLUE, 215, A, 0],
    ],
  },
  cams: { 'itch-beach': fp(0.02, 80) },
  defaults: ['itch-beach'],
};
// Seraphfall: a ninja on red's perch, the ribs and the chained angel ahead.
export const itchSeraph = {
  kind: 'map',
  page: {
    map: 'seraphfall',
    art: 2,
    role: 'ninja',
    body: 0,
    set: at(40, 16, 186, 0),
    squad: [
      [44, 17, 183, RED, 0, M, 6],
      [37, 17, 180, RED, 350, N, 6],
      [41, 17, 172, RED, 0, M, 6],
    ],
  },
  cams: { 'itch-seraph': free([34, 24, 200], [48, 4, 100], 80) },
  defaults: ['itch-seraph'],
};
// The tactics view over Highline's control points A and B, from red's side, 55 m up.
export const itchTactics = {
  kind: 'map',
  page: {
    map: 'highline',
    rts: true,
    owners: [0, -1, 1],
    art: 2,
    squad: [
      [38, 24, 181, RED, 0, M, 0],
      [42, 24, 183, RED, 10, M, 0],
      [45, 24, 180, RED, 350, N, 0],
      [39, 24, 170, BLUE, 180, M, 0],
      [43, 24, 168, BLUE, 170, M, 0],
      [46, 24, 171, BLUE, 190, A, 0],
    ],
  },
  cams: { 'itch-tactics': free([48, 44, 205], [44, 21, 175], 50) },
  defaults: ['itch-tactics'],
};
// The social preview (1200x630): the cover's runner and framing, wider.
export const itchOg = {
  ...itchCover,
  cams: { 'itch-og': itchCover.cams['itch-cover'] },
  defaults: ['itch-og'],
};
