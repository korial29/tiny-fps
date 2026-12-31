// The landing under its storm with men in it (the user, 2026-12-31; src/client/weather/): does a foe still stand out
// through the rain at 30 and 60 m, on the sand and against the cliffs, and how a barge sits in the swell (its deck: the target `riders`).
/** Where the first rider of a first barge stands along x at the round's tick `tick` (docs/ASSAULT.md). */
const RIDE = tick => -26 - ((900 - tick) * 13) / 60 - 2.5;
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const firstRide = landing => ({
  ...free([RIDE(landing), 1.95, 59.2], [100, 22, 60], 75),
  landing,
  sail: true,
  first: true,
  ride: [1, 0],
});

export default {
  kind: 'map',
  page: {
    map: 'landfall',
    mode: 'assault',
    squad: [
      [36, 0, 57, 1, 90],
      [39, 0, 63, 0, 90, 1],
      [66, 0, 56, 1, 90],
      [68, 0, 61, 1, 90, 2],
      [67, 0, 66, 0, 90, 3],
      // On the crest's lip and behind it, dark under the sunbeam.
      [98, 0, 58, 1, 90],
      [101, 0, 61, 1, 90, 2],
      [104, 0, 64, 0, 90],
      [107, 0, 55, 1, 90],
    ],
  },
  cams: {
    // Up the beach from a runner's eye: men 30 and 60 m off, before the seawall.
    foes: free([6, 3.2, 60], [66, 3.5, 60], 60),
    // The 60 m ones alone, as down a rifle's sight.
    foesfar: free([6, 3.2, 60], [66, 3.6, 60], 18),
    // The beach from a bunker's slit: them from over it.
    foesdown: free([101.6, 31.6, 36], [60, 3, 60], 50),
    // The sea from high off the beach, the barges running in through it, and a barge's side from close.
    offing: { ...free([-150, 9, 30], [-60, 0, 62], 60), landing: 150 },
    hull: { ...free([-60, 2.2, 50], [-53, 0.6, 60], 65), landing: 250 },
    // Motion (--frames): over the stern of the middle lane's barge, down on its deck, and its first rider's own
    // eyes on the hill, both carried with it as it runs in from 150 ticks, the bow at x -71.5 then;
    // `inboundlit` as a strike lights it (weather/strikes.ts, slot 20: 223.52 s).
    aboard: {
      ...free([-80.5, 4.2, 62], [-73, 0.4, 60], 70),
      landing: 150,
      sail: true,
      ride: [1, 0],
    },
    inboundlit: {
      ...free([-74, 1.95, 59.2], [100, 22, 60], 75),
      landing: 150,
      sail: true,
      ride: [1, 0],
      clock: 222.5,
    },
    inboundahead: {
      ...free([-74, 1.95, 59.2], [100, 34, 60], 75),
      landing: 150,
      sail: true,
      ride: [1, 0],
      clock: 133,
    },
    // The same rider's eyes down on the deck, on its side, then aft to the helm: no rain through the hull.
    deckdown: { ...free([-74, 1.95, 59.2], [-71.5, 0.3, 60.4], 75), landing: 150, ride: [1, 0] },
    deckside: { ...free([-74, 1.95, 59.2], [-73.5, 1.2, 62], 75), landing: 150, ride: [1, 0] },
    deckaft: { ...free([-74, 1.95, 59.2], [-82, 1.4, 60], 75), landing: 150, ride: [1, 0] },
    // A man on the crest between the bunkers, from the sand, with the beam behind him.
    foecrest: free([12, 5, 60], [104, 34, 60], 16),
    inbound: {
      ...free([-74, 1.95, 59.2], [100, 22, 60], 75),
      landing: 150,
      sail: true,
      ride: [1, 0],
    },
    // The round's first crossing under the shells that fall in the sea (src/client/assault/approach/): the middle
    // barge's first rider's eyes on the hill, his view shaken as in the game, from just before the fourth bursts (tick
    // 504, 10 m ahead on the left); then the whole 15 s of it (--frames 300 --fps 20). The same burst from the south
    // barge's deck, from a bunker's slit, from the water by it and from over it.
    shelled: firstRide(498),
    crossing: firstRide(0),
    shelledby: {
      ...free([RIDE(498), 1.95, 30.8], [-104, 4, 52], 75),
      landing: 498,
      sail: true,
      first: true,
      ride: [0, 1],
    },
    shelledfrom: {
      ...free([101.6, 31.6, 36], [-90, 0, 58], 30),
      landing: 610,
      sail: true,
      first: true,
    },
    burst: { ...free([-104, 3, 76], [-104, 4.5, 52], 60), landing: 500, sail: true, first: true },
    foamover: { ...free([-112, 13, 62], [-102, 0, 52], 60), landing: 500, sail: true, first: true },
  },
};
