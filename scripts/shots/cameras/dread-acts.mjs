// The Dreadnought's acts (src/client/dread/acts/) in its yard, each played by demo/shots-machine.ts from the
// reset on (--frames, --warmup 1): `<move>` from where it is read best, `<move>20` from a player's eyes some
// 20 m ahead of it, `<move>side` square on its left, `<move>back` behind it. Never move a camera: add one.
const MID = [47, 15, 109.5];
/** Where a move that goes somewhere starts: the camera goes along with it, `20` stays. */
const FAR = [47, 15, 103];
const views = (move, at = MID) => {
  const [x, , z] = at;
  const machine = { move, at, yaw: 180, follow: at === FAR };
  return {
    [move]: { eye: [x + 6.4, 16.9, z + 8.6], at: [x, 17, z], fov: at === FAR ? 42 : 37, machine },
    [`${move}20`]: {
      ...{ eye: [x + 1.5, 16.6, 129.5], at: [x, 17.2, z], fov: 70 },
      machine: { move, at, yaw: 180 },
    },
    [`${move}side`]: { eye: [x + 10.5, 16.8, z + 0.5], at: [x, 17, z], fov: 38, machine },
    [`${move}back`]: { eye: [x - 5, 17.1, z - 7.5], at: [x, 17, z], fov: 48, machine },
    [`${move}close`]: { eye: [x + 3.2, 16.9, z + 4.6], at: [x, 17.2, z], fov: 58, machine },
  };
};
const STILL = [
  ...['dreadorder', 'dreadwatch'],
  ...['dreadwake', 'dreadidle', 'dreadidlecore', 'dreadlook', 'dreadhit', 'dreadhitcore'],
  ...['dreadgun', 'dreadmissiles', 'dreadstomp', 'dreadvent', 'dreadventcore', 'dreadslam'],
  ...[
    'dreadbeam',
    'dreadbeams',
    'dreadkneel',
    'dreadbroken',
    'dreadrise',
    'dreadexec',
    'dreaddeath',
  ],
];
const GOES = ['dreadwalk', 'dreadwalkcore', 'dreadram', 'dreadwall'];

export default {
  kind: 'map',
  page: {
    ...{ map: 'highline', mode: 'boss', den: 'dreadnought', dread: true },
    // It, then its killer.
    squad: [
      [47, 20, 109.5, 1, 180],
      [47, 20, 113, 0, 0],
    ],
  },
  defaults: ['dreadgun', 'dreadstomp'],
  cams: Object.assign({}, ...STILL.map(m => views(m)), ...GOES.map(m => views(m, FAR))),
};
