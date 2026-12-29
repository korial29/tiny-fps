// One of the Dictator's guards (the caves' way out, src/client/guards/): a marine in the outfit, the
// assault rifle in his hands. Fixed cameras: never move one, add one. The running strip is `run`
// (--move run or sprint), the dead one the target `guard-dead`.
const orbit = (away, fov, deg, eye = 1.15, at = 0.86) => ({ orbit: { away, fov, deg, eye, at } });
const cams = {
  gfront: orbit(6, 20, 0),
  gback: orbit(6, 20, 180),
  gside: orbit(6, 20, 90),
  gthreeq: orbit(6, 20, 38),
  gbackq: orbit(6, 20, -145),
  // As a player sees him 15 m off, the game's own field; and the same distance through a scope.
  g15: orbit(15, 60, 25, 1.6, 1),
  g15zoom: orbit(15, 9, 25, 1.6, 1),
  ghelm: orbit(1.3, 30, 28, 1.6, 1.56),
  ghelmside: orbit(1.3, 30, 90, 1.6, 1.56),
  // The hands on the rifle and the butt at the shoulder: from ahead on his left, on his right, over it.
  gripsl: orbit(1.7, 36, 42, 1.5, 1.28),
  gripsr: orbit(1.7, 36, -42, 1.5, 1.28),
  butt: orbit(1.1, 40, -35, 2.05, 1.42),
  // The hands and butt from behind on his right: what the pauldron does to the aim.
  aimback: orbit(1.6, 38, -140, 1.8, 1.35),
  // Going with him as he runs: from his left and behind on his left.
  grun: orbit(6, 24, 90, 1.1, 0.95),
  grunback: orbit(6, 24, 145, 1.3, 0.95),
  // His own body from above, lying.
  glying: { orbit: { ...orbit(3.4, 45, 90, 2.4, 0.2).orbit, aside: 2 } },
  glyingahead: { orbit: { ...orbit(5, 24, 180, 2.4, 0.5).orbit, aside: 2.8 } },
};
const RIFLE = { ammo: -1, rifle: 60, clip: 30, rifled: true };
export const guard = {
  kind: 'scene',
  page: { role: 'marine', body: 0, guard: true, color: '#ffffff', set: RIFLE },
  cams,
  scenes: {
    look: { cams: 'gfront,gthreeq,gside,gback,g15,g15zoom' },
    close: { cams: 'ghelm,ghelmside,gripsl,gripsr,butt,aimback' },
    run: { cams: 'grun,grunback', move: 'sprint' },
  },
  defaults: ['gfront', 'gthreeq', 'gside', 'gback'],
};
/** Shot dead where he stands, on the floor of a map. */
export const guardDead = {
  ...guard,
  page: { ...guard.page, floor: true },
  cams: Object.fromEntries(
    ['glying', 'glyingahead'].map(name => [
      name,
      { ...cams[name], then: [0.3, { hp: 0, down: 240 }], settle: 300 },
    ]),
  ),
  scenes: {},
  defaults: ['glying', 'glyingahead'],
};
