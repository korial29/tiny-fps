// Landfall's buggy (src/client/buggy/), parked on the hand-made map as a match starts: red's at
// (79, 222) on its camp's sand (y 1.25), its nose toward -z, its body's centre about 0.75 m over
// the sand. Eyes on foot stand 1.7 m over the sand, a few metres off. Never moved to flatter a
// result; add a camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const C = [79, 1.95, 222];

export default {
  kind: 'map',
  page: { map: 'landfall', park: true },
  cams: {
    // On foot 6 m ahead of its nose, looking at it.
    front: free([79, 2.95, 216], C, 55),
    // On foot 6 m off its right side (+x), level with its middle.
    side: free([85, 2.95, 222], C, 55),
    // On foot 6 m behind its tail.
    back: free([79, 2.95, 228], C, 55),
    // On foot off its right front corner, the player's usual first look.
    threeq: free([83.5, 2.95, 217.5], [79, 1.85, 222.2], 60),
    // Close on the nose from its right front: bonnet, humps, scoop, bumper, grille.
    nose: free([80.9, 2.75, 218.3], [79, 1.75, 220.3], 50),
    // From over its left rear corner (a player on the crates or a dune): deck, cabin and bonnet tops.
    high: free([75, 4.6, 226.5], [79, 1.7, 221.8], 60),
  },
  defaults: ['front', 'side', 'back', 'threeq', 'nose', 'high'],
};
