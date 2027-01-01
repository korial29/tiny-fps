// Kazehime's acts (src/client/kaze/acts/) in her nave, each played by demo/shots-goddess.ts from the reset on
// (--frames, --warmup 1): `<move>` from where it is read best, `<move>20` from a red's eyes some 20 m before her,
// `<move>side` square on her left, `<move>back` behind her, `<move>close` near. She faces the gate red comes by.
// Never move a camera: add one.
const MID = [40, 25, 100];
/** Over her altar, 4 m up; in the eye, 5; on the floor. */
const HIGH = 29.9;
const views = (move, y, { wide = 0, follow, low } = {}) => {
  const [x, , z] = MID;
  const goddess = { move, at: MID, yaw: 90, follow, low };
  const look = [x, y, z];
  const eye = Math.max(26.4, y - 1.4);
  return {
    [move]: { eye: [x - 7.4, eye, z + 4.4], at: look, fov: 40 + wide, goddess },
    [`${move}front`]: { eye: [x - 9, eye, z + 0.4], at: look, fov: 40 + wide, goddess },
    [`${move}20`]: {
      ...{ eye: [x - 20, 26.6, z + 1.5], at: [x, y - 0.4, z], fov: 40 },
      goddess: { ...goddess, follow: undefined },
    },
    [`${move}side`]: { eye: [x - 0.5, y, z + 9], at: look, fov: 40 + wide, goddess },
    [`${move}back`]: { eye: [x + 6.5, y + 1, z - 5], at: look, fov: 42 + wide, goddess },
    [`${move}close`]: { eye: [x - 3.6, y + 0.4, z + 1.9], at: [x, y + 0.4, z], fov: 46, goddess },
  };
};
const ALOFT = [
  ...['kazeidle', 'kazesummon', 'kazecrescents', 'kazeflat', 'kazeedge', 'kazegust'],
  ...['kazeeye', 'kazefeathers', 'kazewheel', 'kazehiteye'],
];
const FLOOR = ['kazebroken', 'kazeexec', 'kazedeath'];

export default {
  kind: 'map',
  page: {
    ...{ map: 'seraphfall', mode: 'boss', den: 'kazehime', kaze: true },
    // Her, then her killer.
    squad: [
      [40, 29, 100, 1, 90],
      [36, 25, 100, 0, 270],
    ],
  },
  defaults: ['kazecrescents', 'kazegust'],
  cams: Object.assign(
    {},
    ...ALOFT.map(m => views(m, HIGH + 0.8)),
    ...FLOOR.map(m => views(m, 26.5, { low: true })),
    ...['kazeorder', 'kazewatch', 'kazelow', 'kazekneel', 'kazehit', 'kazecrescentslow'].map(m =>
      views(m, 27, { follow: 1, low: true }),
    ),
    // Both high and low: the camera takes in the whole way, or goes with her.
    views('kazefallen', 28.4, { wide: 14 }),
    views('kazerise', 29.3, { wide: 24 }),
    views('kazefly', 31, { follow: 1, wide: 6 }),
    views('kazedive', 31, { follow: 2, wide: 6 }),
    // A red carried by one of her updrafts.
    views('updraft', 30.8),
  ),
};
