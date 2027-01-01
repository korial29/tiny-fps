// The Jarl's den on Landfall (docs/JARL.md, "The den"; shared/den/): fixed cameras, never moved to
// flatter a result; add a camera under a new name instead. The floor is x 40 to 82, z 15 to 57, at
// y 1.25 or so; red comes in at (61, 54) facing -z, the Jarl waits at (61, 26.5). A ref from before
// the den shows the plain Landfall from the same places: blue's camp.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'landfall', mode: 'boss', den: 'jarl' },
  defaults: ['den_entry', 'den_his', 'den_above', 'den_totem', 'den_boulder'],
  cams: {
    // Red's first view: the great fire and the horned helm behind him.
    den_entry: free([61, 2.75, 54], [61, 3.6, 26.5]),
    // His, from his own eyes, 2.4 m up: the gate, the wreck over it.
    den_his: free([61, 3.6, 26.5], [61, 3, 54]),
    // The whole den, from over the wreck.
    den_above: free([61, 34, 78], [61, 0, 34], 65),
    // Two covers from a sprint's end: a totem, a boulder, at a man's eye.
    den_totem: free([57, 2.85, 32], [51.6, 3.6, 25.2], 65),
    den_boulder: free([67.5, 2.85, 41], [73.8, 2.6, 36.4], 65),
    // The two pieces of the wreck, from the middle.
    den_scrap: free([61, 2.85, 39], [57, 2.4, 48], 85),
    // The barricade and the sea over it; the forest's side with its hides and the volcano.
    den_sea: free([56, 2.85, 36], [39, 2.2, 38]),
    den_forest: free([60, 2.85, 36], [82, 4.5, 34]),
    // The great fire and the skulls close.
    den_pyre: free([62, 2.85, 21], [66.5, 3, 12]),
    // A palisade a body's width off, as one who backs into it sees it.
    den_wall: free([78, 2.85, 30], [82, 3.2, 27], 75),
    // The gate from a few steps, its war mask; the sea's barrier, its beams, a body's width off.
    den_gate: free([61, 2.85, 49], [61, 4.6, 57], 75),
    den_barrier: free([42.5, 2.85, 37], [39, 1.9, 34], 75),
    // The north wall behind him, its plates and the niche of the generator; a pylon's mask close.
    den_plates: free([57, 2.85, 20], [55, 3.2, 15], 75),
    den_mask: free([54.2, 2.85, 28.2], [51.6, 4.6, 25.2], 65),
    // The south wall west of the gate, from its racks.
    den_south: free([50, 2.85, 51], [50.5, 3, 57], 80),
  },
};
