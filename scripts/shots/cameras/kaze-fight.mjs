// What Kazehime throws and blows (src/client/boss/kaze/) round her acts, in her nave, as a match's snapshots tell it
// (demo/shots-goddess.ts Fly.goddess.fight): `<move>20` from a red's eyes some 20 m before her, `<move>8` from 8 m,
// `<move>above` over the floor, `<move>out` from outside the storm. She faces the gate red comes by.
// Never move a camera: add one.
import acts from './kaze-acts.mjs';

const MID = [40, 25, 100];
const views = (move, fight, { high = 29.4, more = {} } = {}) => {
  const [x, , z] = MID;
  const goddess = { move, at: MID, yaw: 90, fight };
  return {
    [`${move}20`]: { eye: [x - 20, 26.6, z + 1.5], at: [x, 27.5, z], fov: 74, goddess },
    [`${move}8`]: { eye: [x - 8, 26.6, z + 2.6], at: [x, high - 1.4, z], fov: 74, goddess },
    [`${move}above`]: { eye: [x - 15, 38, z + 12], at: [x - 3, 25, z], fov: 74, goddess },
    ...Object.fromEntries(
      Object.entries(more).map(([k, c]) => [`${move}${k}`, { fov: 74, goddess, ...c }]),
    ),
  };
};
const SHRINES = {
  shrines: [
    [0.6, 2.6],
    [3, 4.6],
    [99, 100],
  ],
};
const COVER = { eye: [17.5, 26.6, 91.4], at: [30, 26.4, 93] };

export default {
  kind: 'map',
  page: acts.page,
  defaults: ['kazecrescents20', 'kazegust20'],
  cams: {
    ...views('kazeidle', SHRINES, {
      more: {
        shrine: { eye: [30.5, 26.6, 90.5], at: [35.6, 27, 86.9] },
        post: { eye: [30, 26.6, 112], at: [38, 28, 108] },
      },
    }),
    ...views('kazeflat', {}),
    ...views('kazeedge', {}),
    ...views('kazecrescents', {}),
    ...views('kazegust', {}, { more: { cover: COVER } }),
    ...views('kazefeathers', { drafts: [0.2] }),
    ...views('kazewheel', {}, { more: { door: { eye: [33, 26.6, 95], at: [40, 26.5, 100] } } }),
    ...views('kazedive', {}, { more: { side: { eye: [33, 26.6, 107], at: [35, 27, 100] } } }),
    ...views(
      'kazeeye',
      { closes: true, drafts: [3] },
      {
        more: {
          out: { eye: [22, 26.6, 104], at: [40, 28.5, 100] },
          in: { eye: [44, 26.6, 101], at: [30, 27, 98] },
          column: { eye: [36.2, 26.6, 100.6], at: [40.8, 28, 103.2] },
        },
      },
    ),
    ...views('kazefallen', {}),
    ...views('kazerise', {}),
    ...views('kazedeath', {}, { high: 27.4 }),
    ...views('kazesummon', {}),
    ...views('kazehit', {}, { high: 27.4 }),
  },
};
