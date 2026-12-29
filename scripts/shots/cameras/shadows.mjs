// The sun's shadows up close (Renderer.shadows(), src/client/render/cascade/, 2026-12-28): a marine on
// sunlit ground at 3 m and at 10 m from an eye at a runner's height, his blade out, and what is
// thin on each map: `npm run shots -- --target shadows-<map> --pixel --dpr 2 --shadows fine`. Never move a
// camera: add one under a new name.
const free = (eye, at, fov = 70) => ({ eye, at, fov });
/** The same camera walking slowly aside and turning (metres and degrees a second), for a strip of frames: no edge crawls. */
const drift = cam => ({ ...cam, drift: [0.4, 0, 0.15, 2] });

const scene = (map, man, cams, more = {}) => {
  const all = { ...cams };
  for (const [name, cam] of Object.entries(cams)) {
    all[`${name}_drift`] = drift(cam);
  }
  // Rendered before man3 (--cams man6,man3), it has him built at the level under, as a match has at its
  // load: what he casts with close up.
  const { man3: a, man10: b } = cams;
  const mix = k => a[k].map((v, i) => v + (3 / 7) * (b[k][i] - v));
  all.man6 = free(mix('eye'), mix('at'));
  return {
    kind: 'map',
    page: { map, squad: [[...man, 0, 200]], ...more },
    cams: all,
    defaults: Object.keys(cams),
  };
};

// Red's spawn roof (y 26), the sun low in the east; the Spine's stacked air units on Midtown (y 19),
// their louvres facing it.
export const shadowsHighline = scene('highline', [16, 27, 217], {
  man3: free([14.8, 27.7, 219.8], [15, 26.5, 217]),
  man10: free([14.8, 27.7, 226.8], [15, 26.8, 217]),
  slats: free([31, 20.7, 84], [24, 22, 80]),
  slats_close: free([26.8, 20.7, 82.4], [23.6, 21, 80.4]),
});
// The crater's floor before red's dome; blue's east banner on its dome.
export const shadowsTranquility = scene(
  'tranquility',
  [70, 2, 265],
  {
    man3: free([68.6, 1.7, 268], [68.8, 0.5, 265]),
    man10: free([68.6, 1.7, 275], [68.8, 0.8, 265]),
    banner: free([86, 1.7, 73], [85.5, 2.9, 66]),
  },
  { park: true },
);
// The open sand before red's camp; its fish rack, tent and ropes; the forest's path under the palms.
export const shadowsLandfall = scene('landfall', [60, 6, 200], {
  man3: free([59.5, 3, 203], [59.6, 1.9, 200]),
  man10: free([59.5, 3.1, 210], [59.6, 2, 200]),
  ropes: free([48, 3, 212], [51, 1.7, 217]),
  forest: free([98, 4.4, 187.5], [110, 3.5, 187.5]),
});
// At a runner's pace down the path, turning: the near window's edge goes over the palms' shadows.
shadowsLandfall.cams.forest_walk = {
  ...shadowsLandfall.cams.forest,
  drift: [6, 0, 0, 20],
};
// Red's perch (y 16), the sun high behind the choir; the shadow of the chain that holds it.
export const shadowsSeraphfall = scene('seraphfall', [40, 18, 180], {
  man3: free([39.5, 17.7, 183], [39.6, 16.6, 180]),
  man10: free([39.5, 17.7, 190], [39.6, 16.8, 180]),
  chain: free([31.5, 17.7, 180], [27, 16, 183]),
});
// The caves (2026-12-29): a man in the pool of sun under the great shaft (y 20), another on the clearing's lawn (y 35),
// each from the side his shadow falls; and the nest, where no sun shows and the near window has no pass.
export const shadowsCaves = {
  kind: 'map',
  page: {
    map: 'caves',
    mode: 'survival',
    squad: [
      [15.6, 21, 28.4, 0, 200],
      [28, 36, 50, 0, 200],
    ],
  },
  cams: {
    shaft: free([17.6, 23, 30.4], [15.6, 20.4, 28.2]),
    shaft_high: free([15.9, 26, 30.4], [15.6, 20, 28.2]),
    glade: free([29.2, 38.6, 47.4], [28.3, 35.1, 49.6]),
    nest: free([7, 18.6, 3.2], [-10, 18, 1], 85),
  },
  defaults: ['shaft', 'shaft_high', 'glade', 'nest'],
};
// His own eyes on his spawn's floor, the katana then the gun out, looking ahead and down at himself:
// what falls on his body and weapon, and what they cast.
const eyes = set => ({
  kind: 'scene',
  page: { role: 'marine', body: 0, floor: true, set },
  cams: {
    ahead: { fp: { pitch: -0.15, fov: 70 } },
    down: { fp: { pitch: -0.9, fov: 70 } },
  },
  defaults: ['ahead', 'down'],
});
export const shadowsEyes = eyes({ blade: true, wield: true });
export const shadowsEyesGun = eyes({ ammo: 1, blade: false, wield: false });
