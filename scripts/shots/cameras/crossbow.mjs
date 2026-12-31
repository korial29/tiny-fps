// The ninja's repeating crossbow in his hands (the user, 2026-12-31): held as a long gun, its string
// back and a bolt of energy on it. Never move a camera: add one.
import reload from './reload.mjs';

const HELD = { rockets: 30, flak: 90, rocketed: true, wield: false, blade: true, ammo: 12, mag: 1 };
export const crossbow = {
  kind: 'scene',
  page: { role: 'ninja', body: 0, move: 'idle', set: HELD },
  cams: {
    // His own eyes, level, and down on his hands.
    xbowfp: { fp: { pitch: 0, fov: 70 }, settle: 90 },
    xbowdown: { fp: { pitch: -0.5, fov: 70 }, settle: 90 },
    // Another player's view: from ahead, from his left and his right, three quarters on.
    xbowfront: { orbit: { away: 2.4, fov: 40, deg: 0, eye: 1.4, at: 1.1 }, settle: 90 },
    xbowside: { orbit: { away: 2.4, fov: 40, deg: 90, eye: 1.4, at: 1.1 }, settle: 90 },
    xbowright: { orbit: { away: 2.4, fov: 40, deg: -90, eye: 1.4, at: 1.1 }, settle: 90 },
    xbowquarter: { orbit: { away: 2.4, fov: 40, deg: 40, eye: 1.5, at: 1.1 }, settle: 90 },
    // Close on both hands, from his left ahead, from his right, and from under his left palm,
    // between the battery and the cables.
    xbowhands: { eye: [-1.05, 1.3, 38.75], at: [0.02, 1.1, 39.2], fov: 32, settle: 90 },
    xbowgrip: { eye: [1.1, 1.35, 38.9], at: [0.05, 1.1, 39.25], fov: 32, settle: 90 },
    xbowunder: { eye: [-0.75, 0.55, 38.7], at: [0.02, 1.1, 39.15], fov: 32, settle: 90 },
  },
  defaults: [
    ...['xbowfp', 'xbowdown', 'xbowfront', 'xbowside', 'xbowright', 'xbowquarter'],
    ...['xbowhands', 'xbowgrip', 'xbowunder'],
  ],
};

/**
 * The trigger held, a magazine emptied from a second after the reset, its bolts in flight (demo/shots-bolts.ts).
 * Motion: --frames 100 --warmup 57.
 */
export const crossbowBurst = {
  ...reload,
  page: {
    ...reload.page,
    role: 'ninja',
    keys: [
      ['BLADE', 0, 9],
      ['RAIL', 0, 9],
      ['FIRE', 1, 2.15],
    ],
    set: { ...reload.page.set, ...HELD },
  },
  cams: {
    // His own eyes, the camera's feel on, as a match has them; then drawing the scope and through it (play/input.ts: 70 to 18).
    burstfp: { fp: { pitch: -0.05, fov: 70, feel: true, bolts: true }, settle: 100 },
    burstzoomin: { fp: { pitch: -0.05, fov: 46, feel: true, bolts: true }, settle: 100 },
    burstzoom: { fp: { pitch: -0.05, fov: 18, feel: true, bolts: true, bare: true }, settle: 100 },
    // Another player's view, from ahead on his left.
    burstside: { orbit: { away: 2.2, fov: 45, deg: 35, eye: 1.5, at: 1.2 }, settle: 100 },
  },
  defaults: ['burstfp', 'burstzoom', 'burstside'],
};

/** Its magazine swapped: the pistol's scene and cameras (reload.mjs). Motion: --frames 100 --warmup 57. */
export const crossbowReload = {
  ...reload,
  page: {
    ...reload.page,
    role: 'ninja',
    keys: [['BLADE', 0, 9], ['RAIL', 0, 9], ...reload.page.keys],
    set: { ...reload.page.set, ...HELD, rockets: 1, flak: 61 },
  },
  cams: {
    ...reload.cams,
    // His own eyes turned onto the magazine and close: the hand on its flank.
    reloadnear: { fp: { pitch: -0.05, fov: 40, feel: true, aim: [-7, -13] }, settle: 100 },
  },
};
