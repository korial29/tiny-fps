// The Dreadnought's yard on Highline (docs/DREADNOUGHT.md, "The yard"; shared/yard/): fixed cameras, never
// moved to flatter a result; add a camera under a new name instead. The floor is x 26.5 to 68, z 100 to
// 139.5, at y 15; red comes in at (47, 137) facing -z, the robot waits at (47, 109.5). A ref from before the
// yard shows the plain Highline from the same places: the plaza and its dais.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'highline', mode: 'boss', den: 'dreadnought' },
  defaults: ['yard_entry', 'yard_its', 'yard_above', 'yard_blast', 'yard_stack'],
  cams: {
    // Red's first view: the hangar it came out of.
    yard_entry: free([47, 16.6, 136.8], [47, 18, 109.5]),
    // Its own, from its eye, 3.3 m up: the door red came by, Midtown and the Spire over it.
    yard_its: free([47, 18.3, 109.5], [47, 16.4, 137]),
    // The whole yard, from the air to the south-east.
    yard_above: free([84, 50, 160], [46, 14, 116], 60),
    // Covers from a sprint's end, at a man's eye: a blast wall, a stack of crates.
    yard_blast: free([33.4, 16.6, 113.6], [34.8, 16.6, 107], 75),
    yard_stack: free([49, 16.6, 121], [57, 16.4, 127.5], 65),
    // The open sides: the fence, the pad and the crane to the east; the plaza and the Spine to the west.
    yard_east: free([50, 16.6, 118], [70, 18.5, 114]),
    yard_west: free([44, 16.6, 122], [26, 18, 120]),
    // The bay and its gantry close; a corner a few metres off; the plant and the tracks.
    yard_bay: free([47, 16.6, 107], [47, 19, 94]),
    yard_corner: free([61.5, 16.6, 111.5], [67.5, 18.2, 101]),
    yard_tracks: free([41, 16.6, 118], [47, 15, 106]),
  },
};
