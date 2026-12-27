// A marine as a xeno's vision shows him, far to near (the user, 2026-12-27: he glows from afar, and
// up close only a yellow contour is left, src/client/render/prey/). On Highline, on the roof along
// the long wall (x 14 to 15): he stands west of it and faces south, to the eye at a xeno's height,
// that many metres off. Never move a camera: add one.
import { glory } from './glory.mjs';

const AT = [12.6, 26, 172];
const see = 'xeno';
const cam = (eye, at, fov = 70) => ({ eye, at, fov, see, settle: 40 });
const off = d => cam([AT[0], 27.6, AT[2] + d], [AT[0], 27.1, AT[2]]);

export const prey = {
  kind: 'scene',
  page: {
    map: 'highline',
    role: 'marine',
    body: 0,
    set: { x: AT[0], y: AT[1], z: AT[2], yaw: Math.PI, ground: true },
  },
  cams: {
    m15: off(15),
    m12: off(12),
    m8: off(8),
    m5: off(5),
    m3: off(3),
    m1: off(1),
    // His face at the glory kill's lens, 0.3 m off it.
    lens: cam([AT[0] + 0.05, 27.65, AT[2] + 0.45], [AT[0], 27.6, AT[2]]),
    // From over him, his feet and the roof round them; from under, against the sky.
    down: cam([AT[0] - 1, 28.6, AT[2] + 1.6], [AT[0], 26.6, AT[2]]),
    up: cam([AT[0] - 0.4, 26.2, AT[2] + 2], [AT[0], 27.4, AT[2]]),
    // The wall between them, 3 m apart.
    wall: cam([15.6, 27.6, AT[2]], [AT[0], 27.1, AT[2]]),
    // The other classes 2 m off: a tail, a hood, dreads, a helmet, each with its weapon in hand.
    ninja: { ...off(2), as: { role: 'ninja' } },
    hunter: { ...off(2), as: { role: 'hunter' } },
    xeno: { ...off(2), as: { role: 'xeno' } },
    astro: { ...off(2), as: { role: 'astro' } },
    // Without the vision: the same picture before and after.
    plain: { ...off(3), see: undefined },
  },
  defaults: ['m15', 'm8', 'm5', 'm3', 'm1', 'wall'],
};

// The Hunter's two visions on a foe 5 m ahead of the marine (`prey` has none for them to show).
export const preyHunter = {
  kind: 'scene',
  page: { ...prey.page, set: { ...prey.page.set, yaw: Math.PI, z: 166 }, zap: { foe: 5 } },
  cams: {
    thermal: { fp: { pitch: 0, fov: 70, sway: false }, see: 1, settle: 30 },
    amber: { fp: { pitch: 0, fov: 70, sway: false }, see: 2, settle: 30 },
  },
  defaults: ['thermal', 'amber'],
};

// The xeno runs at him from 15 m to 1 m, its own eyes: --frames 84 --fps 30 --speed 5 --warmup 1.
export const preyRun = {
  kind: 'scene',
  page: {
    map: 'highline',
    role: 'xeno',
    body: 0,
    set: { x: AT[0], y: AT[1], z: AT[2] + 15, yaw: 0, ground: true },
    zap: { foe: 15 },
  },
  cams: { fp: { fp: { pitch: -0.05, fov: 70 }, see } },
  defaults: ['fp'],
};

// The own claws land on him (clawhit.mjs): his blood in the vision. --frames 40 --warmup 30 --fps 60.
export const preyClaw = {
  kind: 'scene',
  page: {
    role: 'xeno',
    body: 0,
    move: 'claw',
    zap: { foe: 1.4 },
    smites: [
      [0.6, 0],
      [0.834, 1],
    ],
  },
  cams: { clawfp: { fp: { pitch: -0.05, fov: 70, feel: true }, see } },
  defaults: ['clawfp'],
};

// A glory kill at the lens (glory.mjs's `kick`, by a marine: the page's only one in his eyes) in the
// xeno's vision: the victim's own colours, his blood, then his corpse. --frames 25 --fps 10
// --warmup 1 --speed 0, or --frames 150 --fps 60.
export const preyGlory = {
  kind: 'standin',
  page: { ...glory.page, pixel: false },
  cams: { eyes: { ...glory.cams.eyes, see } },
  defaults: ['eyes'],
};
