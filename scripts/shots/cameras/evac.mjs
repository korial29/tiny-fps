// The ships that evacuate the player out of the caves (src/client/caves/ship/, docs/CAVES.md, The way out), one a
// faction, in the report's bare yard under Highline's sun, a marine by the ramp for the scale. Each ship from the same
// cameras: `34` three-quarter front, `side`, `rear` with its ramp, `in` from the ramp's foot, `far` from 40 m on foot,
// `top` from above, `close` by its flank at arm's length, `shut` with its ramp up. `trio*`: the three side by side.
// Fixed: never move one, add one.
const AT = [0, 0, -60];
/** The nose toward +z and the sun, as the player finds it is the level's: here to see its face lit. */
const YAW = Math.PI;
const ROLES = { terran: 0, krigare: 4, hyoko: 1 };

/** A camera in the ship's own space: x its right, y up, z toward its stern. */
const from = (eye, at, fov, more = {}) => ({ eye, at, fov, ...more });
const VIEWS = {
  34: from([-10, 4.2, -13], [0, 2.1, -0.5], 44),
  side: from([-19, 2.6, 0], [0, 2.1, 0], 40),
  rear: from([-6.5, 3.2, 14.5], [0, 2, 2.5], 46),
  in: from([0.35, 2.3, 8.6], [0, 2.15, 3], 62),
  far: from([-17, 1.6, 36], [0, 2.2, 0], 70),
  far34: from([-22, 1.6, -33], [0, 2.2, 0], 70),
  top: from([-7, 14, -9], [0, 1.8, 0], 46),
  close: from([-4.4, 1.6, -8], [-0.6, 2.9, -4], 70),
  flank: from([-5.6, 1.6, 1.4], [-1.2, 2.3, 0.4], 70),
  shut: from([-6.5, 3.2, 14.5], [0, 2, 2.5], 46, { ramp: 0 }),
};
/** The yaw turns the ship round: its x and z go to the other way. */
const world = ([x, y, z], [ox, oy, oz] = AT) => [ox - x, oy + y, oz - z];
const cams = {};
for (const [name, role] of Object.entries(ROLES)) {
  for (const [view, { eye, at, fov, ramp }] of Object.entries(VIEWS)) {
    cams[`${name}-${view}`] = {
      eye: world(eye),
      at: world(at),
      fov,
      evac: [{ role, at: AT, yaw: YAW, ramp }],
    };
  }
}
/** As the tactics draw them, `near` and `far`, from the views that show it whole and from the commander's height. */
for (const [name, role] of Object.entries(ROLES)) {
  for (const [level, lod] of [
    ['near', 2],
    ['far', 0],
  ]) {
    for (const view of ['34', 'rear', 'top']) {
      const { eye, at, fov } = VIEWS[view];
      const evac = [{ role, at: AT, yaw: YAW, lod, team: 0 }];
      cams[`${name}-${level}-${view}`] = { eye: world(eye), at: world(at), fov, evac };
    }
  }
}
/** The three of them 12 m apart. */
const row = Object.values(ROLES).map((role, i) => ({ role, at: [12 - 12 * i, 0, -60], yaw: YAW }));
for (const [view, eye, at, fov] of [
  ['trio', [-10, 6.5, -24], [0, 1.6, 0], 60],
  ['trio-rear', [-9, 6.5, 26], [0, 1.6, 0], 60],
]) {
  cams[view] = { eye: world(eye), at: world(at), fov, evac: row };
}

export default {
  kind: 'map',
  page: { yard: true, evac: true, squad: [[4.4, 1, -66.6, 0, 0]] },
  cams,
  defaults: Object.keys(ROLES).flatMap(n => [
    `${n}-34`,
    `${n}-side`,
    `${n}-rear`,
    `${n}-in`,
    `${n}-far`,
  ]),
};
