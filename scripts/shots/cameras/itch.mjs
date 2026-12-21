// Marketing pictures for the itch.io page (2026-12-21): one target a picture, each with its own
// runner placed by `set`, drawn with --pixel at 1280x720 (the cover 630x500). Never moved to flatter a
// result; add a camera under a new name instead. Pictures stay outside the repo.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const fp = (pitch = -0.04, fov = 78) => ({ fp: { pitch, fov } });
const at = (x, y, z, yaw = 0, more = {}) => ({ x, y, z, yaw, ground: true, ammo: 30, ...more });

// Highline: a ninja leaping a gap on the Spine (red's side, roof 26 m), seen from high behind.
export const itchCover = {
  kind: 'map',
  page: { map: 'highline', role: 'ninja', body: 0, set: at(10, 26.2, 200, 0, { vy: 5.5, ground: false }) },
  cams: { 'itch-cover': { ...free([3, 30.5, 211], [10, 25, 170], 66), settle: 14 } },
  defaults: ['itch-cover'],
};
// Highline, first person on the Spine looking along the roofs to the plaza.
export const itchHighline = {
  kind: 'map',
  page: { map: 'highline', role: 'marine', body: 0, set: at(10, 26, 214, 0) },
  cams: { 'itch-highline': fp(-0.05, 80) },
  defaults: ['itch-highline'],
};
// Tranquility: an astronaut on the crater floor before red's dome and ships, the starry sky.
export const itchTranquility = {
  kind: 'map',
  page: { map: 'tranquility', park: true, role: 'astro', body: 0, set: at(80, 0, 266, 0) },
  cams: { 'itch-moon': fp(0.2, 85) },
  defaults: ['itch-moon'],
};
// Landfall: a marine on the sand, the wreck along the beach.
export const itchLandfall = {
  kind: 'map',
  page: { map: 'landfall', park: true, role: 'marine', body: 0, set: at(40, 1.6, 190, 0.6) },
  cams: { 'itch-beach': fp(0.02, 80) },
  defaults: ['itch-beach'],
};
// Seraphfall: a ninja on red's perch, the ribs and the chained angel ahead.
export const itchSeraph = {
  kind: 'map',
  page: { map: 'seraphfall', role: 'ninja', body: 0, set: at(40, 16, 186, 0) },
  cams: { 'itch-seraph': fp(-0.05, 80) },
  defaults: ['itch-seraph'],
};
// The tactics view over Highline's control points A and B, from red's side, 55 m up.
export const itchTactics = {
  kind: 'map',
  page: { map: 'highline', rts: true, owners: [0, -1, 1] },
  cams: { 'itch-tactics': free([50, 75, 215], [50, 19, 150], 50) },
  defaults: ['itch-tactics'],
};
