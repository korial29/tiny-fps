// The insurgent city's fixed cameras (docs/UPRISING.md, shared/revolt/): x east, z south, the square round
// the origin, the garrison to the south; y up. Never moved to flatter a result; add a camera under a new name
// instead. Eyes stand 1.6 m over the floor.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

const revolt = {
  kind: 'map',
  page: {
    map: 'revolt',
    mode: 'assassination',
    // Rebels at some of their posts: x, y, z, team, yaw in degrees.
    squad: [
      [-33, 2.4, 1.6, 1, 270],
      [-18, 5.2, -5.2, 1, 270],
      [-6, 0, -27, 1, 180],
      [-10, 4.8, -26.4, 1, 180],
      [34.5, 3.6, 5.5, 1, 180],
      [29, 7.2, -4.4, 1, 180],
      [0, 0, -2, 1, 180],
    ],
  },
  defaults: ['over', 'gate', 'west', 'north', 'east', 'square'],
  cams: {
    // From straight above, for the plan.
    plan: { eye: [0, 104, 0.01], at: [0, 0, 0], fov: 55 },
    over: free([-34, 52, 66], [0, 0, -2], 62),
    // What the player sees as he leaves the garrison.
    gate: free([0, 1.6, 29.6], [0, 6.5, 0], 90),
    // Each quarter as he comes to it by the street.
    west: free([-30, 4, 2.5], [-38, 4, -1], 85),
    north: free([-10.5, 1.6, -21.5], [1, 2.6, -33], 80),
    east: free([35, 1.6, 21.5], [29, 5, 0], 80),
    square: free([8, 1.6, 12], [-3, 2.6, -6], 80),
    // From the roofs: over the western court, the market's skylight, the site.
    westRoof: free([-29.5, 7.2, 14], [-37, 3, 0], 80),
    northRoof: free([-12, 6.4, -26], [1, 3.5, -33], 80),
    eastRoof: free([24.4, 6.8, 18.5], [31, 4.4, 0], 80),
    // The western relay close, whole, then broken.
    relay: { ...free([-34, 4, 4.2], [-36.8, 4.2, 1], 80), weak: {} },
    relayOpen: { ...free([-34, 4, 4.2], [-36.8, 4.2, 1], 80), weak: { open: [0] } },
    // The same with its mast to the top, from the roof over the lane: its light on, then out.
    relayMast: { ...free([-22, 6.1, 5.5], [-37, 10.5, 1], 68), weak: {} },
    relayMastOpen: { ...free([-22, 6.1, 5.5], [-37, 10.5, 1], 68), weak: { open: [0] } },
    lane: free([-26.4, 1.6, 15], [-26.6, 2.6, -10]),
    forecourt: free([0, 1.6, 27], [-9, 3, 18]),
    // The shopping street (the user, 2027-01-01): along it both ways at a man's height, from a roof, a shop's
    // front and a wreck close, and straight up between the towers, to set beside Highline's `wide`.
    // Also the demo's map card (720x405, --pixel).
    avenue: free([-31, 1.5, 24], [-32.5, 4, -6], 80),
    shops: free([-29.5, 1.5, -18.2], [-36, 3, 6], 80),
    shopRoof: free([-24, 6.8, 6], [-35, 4, 13], 85),
    detail: free([-30.8, 1.5, -5.6], [-36.6, 1.5, -10.4], 70),
    wreck: free([-31.2, 1.5, -10.6], [-28.2, 0.5, -14.6], 62),
    upward: free([-31.5, 1.6, 21], [-29, 22, -14], 95),
    // The bus that bars the avenue, the shop one runs through, the whole from between the towers.
    bus: free([-28.6, 1.6, 4.6], [-32.6, 1.7, 8.8], 80),
    shopInside: free([-24.2, 1.6, -3.1], [-12, 1.5, -3], 85),
    aerial: free([-10, 48, 24], [-20, 0, 0], 85),
    // A van's tail; the plaza's way out of the shop; a burnt carcass's side; the relay's street from the bus's roof.
    van: free([-32.2, 1.5, -8.6], [-34.6, 0.9, -10.6], 55),
    windows: free([-28.3, 1.6, -6], [-25, 1.4, -2.5], 80),
    plaza: free([-9.5, 1.6, 7], [-20, 2.2, -3], 85),
    busRoof: free([-28, 4.9, 9], [-38, 2.5, -8], 85),
    // The player's first view, from where he starts; the plaza's two sides; the hall's inside; the station from its
    // street and under its vault; the site from its yard, its first floor and from the roof of the east house.
    start: free([0, 1.6, 38], [0, 2.2, 20], 90),
    campWest: free([5, 1.6, 41], [-11, 1.5, 33], 85),
    campEast: free([-5, 1.6, 41], [11, 1.5, 33.5], 85),
    plazaWest: free([10.5, 1.6, 2], [-8, 2.5, -1], 85),
    plazaSouth: free([-4, 1.6, -4.6], [4, 1.5, 16], 85),
    northLane: free([-26, 1.6, -18.2], [-10, 2.6, -21.5], 85),
    eastLane: free([10.6, 1.6, 2.6], [12.6, 2.2, -14], 85),
    siteLane: free([20.4, 1.6, 10.6], [20.6, 2.4, -8], 85),
    siteYard: free([37.6, 1.6, 11.6], [37, 2.2, -4], 90),
    machines: free([38.2, 1.6, 0], [31, 0.9, -12], 85),
    digger: free([37.6, 1.6, 0.4], [40.6, 0.9, 3], 75),
    crane: free([20.6, 7.2, 14.5], [36, 17, -12], 80),
    backWest: free([-20, 7, -23], [-31, 8, -37], 90),
    backEast: free([22, 7.4, -22], [31, 8, -37], 90),
    streetEast: free([16, 1.6, 23.5], [34, 2.4, 27], 90),
    statue: free([8.6, 1.6, 6.6], [2, 1.3, 3.4], 75),
    hallCots: { ...free([-3.2, 1.7, -14.6], [-8, 0.6, -18], 80), weak: { open: [0, 1, 2] } },
    hallInside: { ...free([3, 1.6, -7.6], [-1.5, 2.6, -19], 90), weak: { open: [0, 1, 2] } },
    hallBack: { ...free([-6.5, 1.6, -18], [3, 2.6, -6], 90), weak: { open: [0, 1, 2] } },
    station: free([0, 1.6, -21.5], [0, 4, -40], 90),
    stalls: free([-12.5, 1.6, -31.8], [6, 1.5, -36.5], 85),
    stationRoof: free([-20, 7, -27], [4, 5, -33], 85),
    site: free([27, 1.6, 12.5], [34, 4.5, -4], 90),
    siteFloor: free([26, 5.2, 7], [34, 5, -10], 90),
    siteTop: free([24.5, 7.6, -22.5], [33, 6, -8], 85),
    yard: free([42.6, 1.6, 9], [30, 3.5, -2], 90),
    cars: free([-31.6, 2.2, -11.5], [-34, 0.5, -6], 70),
    // The ways up (the user, 2027-01-01: "improve the parkour side"): the fire escapes of the relay's court, of the
    // leader's lane, of the site's and of the back lane; the awnings; the tower under the skylight; the east roofs.
    upCourt: free([-36.6, 1.6, 1.2], [-39.6, 3.6, 6], 80),
    upLane: free([-9.9, 1.6, -20.4], [-12, 3.4, -14.6], 80),
    upSite: free([21, 1.6, -5], [18.6, 3.6, -9.6], 80),
    upBack: free([4.6, 1.6, 11.6], [8.2, 3.3, 13.4], 80),
    upAvenue: free([-35.6, 1.6, 22.6], [-37.6, 3, 17], 80),
    upStation: free([-3.4, 1.6, -34.6], [1.6, 3.2, -31], 80),
    upRoofs: free([16.6, 6.2, 7.6], [22.5, 4.4, -2], 85),
  },
};

export default revolt;

// The statue on the square, a fighter of the player's faction (the user, 2027-01-01): from the south street and the
// lane at a man's height, his face, where his shins broke, what broke off him, and the plaza from its west side.
const statue = {
  monumentStreet: free([1.8, 1.6, 20.5], [0, 1.8, 6], 62),
  monumentSouth: free([-0.8, 1.6, 17.5], [0, 1.7, 6], 62),
  monumentLane: free([11.2, 1.6, 2.4], [1.2, 1.4, 8.8], 62),
  monumentFace: free([3.9, 1.7, 12.6], [1.3, 0.9, 9.2], 58),
  monumentBreaks: free([-5, 1.6, 9.2], [-2.4, 0.6, 9], 62),
  monumentFeet: free([2.9, 3.3, 8.2], [0.1, 3.5, 4.5], 55),
  monumentPiece: free([-3.2, 1.6, 4.1], [-4.7, 0.2, 2], 60),
  monumentWest: free([-7.8, 1.6, 7.6], [0, 1.6, 7.6], 72),
};
const of = faction => ({
  ...revolt,
  page: { ...revolt.page, faction, squad: [] },
  defaults: Object.keys(statue),
  cams: { ...revolt.cams, ...statue },
});
// ROLE.MARINE, NINJA and HUNTER (src/shared/kit.ts).
export const [revoltTerran, revoltHyoko, revoltKrigare] = [of(0), of(1), of(4)];

// Capture the flag (the user, 2027-01-01): each base from where its side starts, from the ways in, and from over it.
const bases = {
  ctfRedSpawn: free([-42.5, 1.6, 7.6], [-39.6, 1.5, 0], 90),
  ctfRedBack: free([-42.9, 1.6, -3.4], [-38, 1.6, 2], 90),
  ctfRedIn: free([-29, 1.6, 2.4], [-41, 2.6, 0.6], 75),
  ctfRedRoof: free([-36.2, 7, 9.4], [-40.6, 0.6, 0], 85),
  ctfBlueSpawn: free([42.6, 1.6, 15.4], [40, 1.5, 6], 90),
  ctfBlueBack: free([43, 1.6, 3.4], [38.6, 1.6, 11], 90),
  ctfBlueIn: free([33.6, 1.6, 14.6], [42, 2.4, 8.6], 80),
  ctfBlueUnder: free([27.6, 1.6, 5.4], [42, 2, 7.4], 75),
  ctfBlueSite: free([35.8, 5.2, 3], [41, 0.6, 9], 85),
  ctfPlan: { eye: [0, 104, 0.01], at: [0, 0, 0], fov: 55 },
};
export const revoltCtf = {
  ...revolt,
  page: { ...revolt.page, mode: 'ctf', squad: [] },
  defaults: Object.keys(bases),
  cams: { ...revolt.cams, ...bases },
};
