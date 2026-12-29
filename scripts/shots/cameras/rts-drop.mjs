// The tactics demo's dropship (src/client/dropship/, flown by demo/rts/dropship/, lot 3, 2026-12-20): one setting down on red's
// landing zone on Highline (reinforce.ts landingOf(): 6 m from red's base toward blue's), seen as
// the tactics camera sees it (28 m up pitched 50°, its nearest 15 m at 40°, its far 60 m at 56°)
// and close for the model. The page's `t` is the seconds from its landing at the first frame:
// 0 sits it on the ground, ramp down; --frames runs the flight on (dropship/flight.ts). Never moved
// to flatter a result; add a camera under a new name instead.
import rts from './rts.mjs';

const free = (eye, at, fov = 50) => ({ eye, at, fov });
const over = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] + h / Math.tan((deg * Math.PI) / 180)], at);
/**
 * Red's ship, set down as dropship/land.ts places it for red's landing zone (32, 26, 218): 10 m
 * west of it, nose to -x, ramp toward the spot. Blue's sets down on the pad's (C) deck, nose to -z,
 * its ramp onto the deck's north steps where the squad comes out (land.ts dropLanding()).
 */
const RED = [22, 26, 218];
const MID = [27, 26, 218];
const PAD = [51, 22.1, 65];

export const dropCams = {
  'rts-lz': over(MID, 28),
  'rts-lz-low': over(MID, 15, 40),
  'rts-lz-far': over(MID, 60, 56),
  'ship-3q': free([RED[0] - 12, RED[1] + 7, RED[2] - 14], [RED[0], RED[1] + 2, RED[2]], 45),
  'ship-rear': free([RED[0] + 17, RED[1] + 4, RED[2] + 6], [RED[0] + 2, RED[1] + 1.8, RED[2]], 45),
  'ship-side': free([RED[0], RED[1] + 2.5, RED[2] - 20], [RED[0], RED[1] + 2.2, RED[2]], 40),
};

// The same two views of the other factions' ships (#1221): `fleet` is the class (ROLE) they serve.
for (const [name, fleet] of [
  ['krigare', 4],
  ['hyoko', 1],
]) {
  dropCams[`${name}-3q`] = { ...dropCams['ship-3q'], fleet };
  dropCams[`${name}-lz`] = { ...dropCams['rts-lz'], fleet };
}

const page = t => ({
  ...rts.page,
  ships: [
    { at: RED, team: 0, yaw: Math.PI / 2, t },
    { at: PAD, team: 1, yaw: 0, t },
  ],
});

/** The same from 9 s before red's landing: with --frames --fps 1 the whole flight, in, down, out. */
export const rtsDropFlight = {
  kind: 'map',
  page: page(-9),
  cams: { ...rts.cams, ...dropCams },
  defaults: ['rts-lz'],
};

export default {
  kind: 'map',
  page: page(0),
  cams: { ...rts.cams, ...dropCams },
  defaults: ['rts-lz', 'ship-3q', 'ship-rear', 'ship-side'],
};
