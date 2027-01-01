// The Jarl's cinematic before his fight (docs/JARL.md, src/client/boss/intro/), in his den: the page's first fighter is he,
// then a red at the gate and his four guards where the room has them (shared/den/data.ts GUARDS_AT). `own` is its own
// camera; the others are fixed, to judge the acting: never move one, add it under a new name. A still is so many seconds in;
// for a GIF of it whole: --cams film --frames 225 --fps 25 --warmup 1.
const INTRO = 48;
const LASTS = 9;
const HIM = [61, 1.25, 26.5];
// His cinematic, then his guards set off (WATCH).
const acts = [
  [0, INTRO, LASTS],
  [LASTS, 50, 30],
];
const own = { eye: [64, 3.4, 43.5], at: [61, 3, 26.5], fov: 75 };
const still = (cam, t, film = false) => ({
  ...cam,
  settle: Math.round(t * 60),
  raid: { him: HIM, yaw: 180, acts, film },
});
const front = { eye: [61, 2.95, 36], at: [61, 2.6, 26.5], fov: 60 };
const side = { eye: [51, 3.2, 31], at: [61, 2.6, 26.5], fov: 60 };

export default {
  kind: 'map',
  page: {
    ...{ map: 'landfall', mode: 'boss', den: 'jarl', jarl: true },
    squad: [
      [61, 6, 26.5, 1, 180, 4],
      [61, 6, 54, 0, 0],
      [57.6, 6, 25.2, 1, 180, 4],
      [64.4, 6, 25.2, 1, 180, 4],
      [55, 6, 27.4, 1, 180, 4],
      [67, 6, 27.4, 1, 180, 4],
    ],
  },
  defaults: ['own0', 'own3', 'own6', 'own8'],
  cams: {
    own0: still(own, 0.1, true),
    own3: still(own, 3, true),
    own6: still(own, 6, true),
    own8: still(own, 8.9, true),
    front3: still(front, 3),
    side3: still(side, 3),
    // For GIFs (--frames, --warmup 1).
    film: { ...own, raid: { him: HIM, yaw: 180, acts, film: true } },
    filmfront: { ...front, raid: { him: HIM, yaw: 180, acts } },
    // His watch, 40 s of it and more: from where red fights, and close.
    watch: { ...front, raid: { him: HIM, yaw: 180, acts: [[0, 50, 60]] } },
    watchnear: {
      ...{ eye: [63.4, 2.9, 31.6], at: [61, 2.5, 26.5], fov: 58 },
      raid: { him: HIM, yaw: 180, acts: [[0, 50, 60]] },
    },
    filmside: { ...side, raid: { him: HIM, yaw: 180, acts } },
  },
};
