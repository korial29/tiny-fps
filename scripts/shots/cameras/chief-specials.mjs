// The special attacks of the guards' chief (src/client/guards/specials/) in the caves' clearing, where he stands at its centre: one played whole
// from its start by each camera (Fly.duel), at a man 7 m west of him, or seen by that man. Motion: --frames 180 --fps 30 --warmup 0.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const [X, Y, Z] = [89, 35, 52];
const FOE = [X - 7, Z];
const his = free([FOE[0], Y + 1.6, FOE[1]], [X, Y + 0.9, Z]);
// A little aside of the whirl's way.
const aside = free([X - 14.5, Y + 1.6, Z + 3.5], [X - 5, Y + 0.9, Z]);
const side = free([X - 4, Y + 1.8, Z + 7.5], [X - 3, Y + 0.7, Z], 65);
const over = free([X - 9, Y + 7, Z + 5], [X - 2.5, Y, Z], 65);
const duel = (act, more) => ({ duel: { act, foe: FOE, ...more } });
const three = Object.fromEntries(
  [
    ['slam', 1, his],
    ['crescent', 2, his],
    ['whirl', 3, aside],
  ].flatMap(([name, act, eye]) => [
    [name, { ...eye, ...duel(act) }],
    [`${name}-low`, { ...eye, ...duel(act, { low: true }) }],
    [`${name}-side`, { ...side, ...duel(act) }],
    [`${name}-over`, { ...over, ...duel(act) }],
  ]),
);
export default {
  kind: 'map',
  page: { map: 'caves', mode: 'survival', lead: true, squad: [[X, Y + 1, Z, 1, 90]] },
  defaults: ['slam', 'crescent', 'whirl'],
  cams: {
    // The blade as it charges, 3 m off.
    charge: { ...free([X - 2.6, Y + 1.6, Z + 1.4], [X, Y + 1.2, Z], 60), ...duel(1) },
    'charge-crescent': { ...free([X - 2.6, Y + 1.6, Z + 1.4], [X, Y + 1.2, Z], 60), ...duel(2) },
    winded: {
      ...free([X - 14.5, Y + 1.6, Z + 1], [X - 11, Y + 1, Z], 60),
      ...duel(3, { from: 150 }),
    },
    ...three,
    // Sent back by a katana: from behind the man who parries, and from the side.
    parry: {
      ...free([FOE[0] - 0.4, Y + 1.7, FOE[1] + 1.2], [X, Y + 0.9, Z]),
      ...duel(2, { parry: true }),
    },
    // The whirl as the man who backs off before it has it, on his line: where he stops, he faces him.
    'whirl-met': {
      ...free([X - 15.2, Y + 1.6, Z + 0.4], [X - 9, Y + 0.95, Z], 70),
      ...duel(3),
    },
    // Put down in the middle of each: at the top of his leap, in his cut, as he turns.
    'slam-dies': { ...side, ...duel(1, { dies: 72 }) },
    'crescent-dies': { ...side, ...duel(2, { dies: 50 }) },
    'whirl-dies': { ...side, ...duel(3, { dies: 90 }) },
    'parry-side': { ...side, ...duel(2, { parry: true }) },
  },
};
