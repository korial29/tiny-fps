// One of the Dictator's guards fighting with his halberd (src/client/guards/move.ts), by --move: poleidle, polerun, poleset,
// poleback, poleside, polethrust, poleswing, poleparry, polestopped and polefall (src/client/pose/report/guard.ts).
// Fixed cameras: never move one, add one.
import { guard } from './guard.mjs';

const orbit = (away, fov, deg, eye, at) => ({ orbit: { away, fov, deg, eye, at } });
const cams = {
  // As the man he strikes at sees him, 4 m off, at a player's eye height, the game's own field; and nearer in.
  hface: orbit(4, 60, 0, 1.6, 1.15),
  hfacein: orbit(4, 34, 0, 1.6, 1.05),
  // From each side, far enough for the halberd's point all the way; and from ahead on his right.
  hside: orbit(8, 34, 90, 1.3, 1),
  hother: orbit(8, 34, -90, 1.3, 1),
  hthreeq: orbit(7, 34, -40, 1.5, 1.05),
  hback: orbit(6.5, 34, 160, 1.7, 1.05),
  // His cape under his shoulders' plates, from behind on each side.
  hcape: orbit(3, 36, 150, 1.9, 1.2),
  hcaper: orbit(3, 36, -150, 1.9, 1.2),
  // From over him: how far it goes round.
  hover: orbit(3, 50, 0, 7, 0.6),
  // His hands on the shaft, from ahead on each side.
  hhands: orbit(2.2, 34, 25, 1.45, 1.1),
  hhandsr: orbit(2.2, 34, -50, 1.45, 1.1),
  // Their chief's hair against his scarf and his shoulders' plates, from behind on each side and from his left.
  chair: orbit(2.2, 24, 180, 1.95, 1.55),
  chairl: orbit(2.2, 24, 130, 1.95, 1.55),
  chairr: orbit(2.2, 24, -130, 1.95, 1.55),
  chface: orbit(2.2, 24, 25, 1.6, 1.55),
  chover: orbit(1.1, 32, 60, 2.7, 1.5),
  choverb: orbit(1.1, 32, 150, 2.7, 1.5),
};
export const guardFight = {
  kind: 'scene',
  page: { ...guard.page, floor: true, set: { ammo: -1, halberd: true, blade: true, wield: true } },
  cams,
  scenes: {},
  defaults: ['hface', 'hside', 'hthreeq'],
};
/** Their chief, the same cameras. */
export const chiefFight = { ...guardFight, page: { ...guardFight.page, chief: true } };
