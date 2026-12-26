// Kazehime's nave on Seraphfall (docs/KAZEHIME.md, "The nave"; shared/altar/): fixed cameras, never moved to flatter a
// result; add a camera under a new name instead. The floor is x 12 to 54, z 79.5 to 120.5, at y 25; red comes in at
// (14, 100) facing +x, the altar is at (40, 100), the shrines at (35, 86.5), (35, 113.5) and (49, 100). A ref from before
// the nave shows the placeholder's grey room, 100 m off: use the plain map's own sheet for the seraph.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'seraphfall', mode: 'boss', den: 'kazehime' },
  defaults: ['nave_entry', 'nave_hers', 'nave_above', 'nave_north', 'nave_pier'],
  cams: {
    // Red's first view: the altar, the great gate, the skull and the halo.
    nave_entry: free([14, 26.6, 100], [40, 28.6, 100]),
    // Hers, from over the altar: the west arch red came by.
    nave_hers: free([40, 30.6, 100], [12, 26.5, 100]),
    // The whole nave from the air, to the south-west.
    nave_above: free([-6, 60, 142], [34, 23, 100], 60),
    // The open sides from the axis: the void past the ropes of charms.
    nave_north: free([33, 26.6, 95], [27, 27.6, 79]),
    nave_south: free([33, 26.6, 106], [35, 28, 121]),
    nave_east: free([44, 26.6, 100], [56, 29.5, 97]),
    // Close, at a man's eye: a pier's stump and its rope, a fallen wall, a balustrade, the altar's disc.
    nave_pier: free([39, 26.6, 94], [43.5, 27.4, 90], 70),
    nave_wall: free([25.5, 26.6, 92], [30, 26, 87], 70),
    nave_rail: free([42.5, 26.6, 83.2], [45, 26.6, 79], 65),
    nave_altar: free([34, 26.8, 97], [40, 25, 100], 70),
    // A corner a few metres off, red's racks and its banner.
    nave_corner: free([19, 26.6, 89], [11.5, 28.2, 81]),
    // From an updraft, 5 m up in the middle.
    nave_draft: free([30, 31.6, 100], [48, 27, 108]),
  },
};
