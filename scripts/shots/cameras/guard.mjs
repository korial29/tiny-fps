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
  // The helmet's shape alone, on the halberd's targets: from his right, the arm that hangs, over the pauldron.
  hfront: orbit(1.3, 24, 0, 1.6, 1.6),
  hthreeq: orbit(1.3, 24, -40, 1.62, 1.6),
  hside: orbit(1.3, 24, -90, 1.8, 1.6),
  hbackq: orbit(1.3, 24, -140, 1.8, 1.6),
  hback: orbit(1.3, 24, -180, 1.8, 1.6),
  h6: orbit(6, 7, -30, 1.65, 1.6),
  // Their chief's bare head: the scar is on his left.
  cfront: orbit(1.2, 18, 0, 1.56, 1.565),
  cscar: orbit(1.2, 18, 38, 1.58, 1.565),
  cside: orbit(1.2, 18, 90, 1.72, 1.565),
  cbackq: orbit(1.2, 18, 145, 1.72, 1.565),
  cback: orbit(1.2, 18, 180, 1.72, 1.565),
  ceye: { orbit: { ...orbit(0.8, 11, 28, 1.56, 1.55).orbit, aside: 0.085 } },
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
  // Where he lies, whole, from over his head.
  gfallen: { orbit: { ...orbit(6, 17, 180, 3.6, 0.9).orbit, aside: -0.1 } },
  // His suit from near: the trunk, the knees and the shoes, the shoulders from behind, the hands on the halberd.
  gtrunk: orbit(2, 30, 22, 1.45, 1.25),
  gfeet: orbit(1.9, 30, 32, 0.75, 0.3),
  gnape: orbit(2, 32, 125, 1.9, 1.35),
  ghandl: { orbit: { ...orbit(1.3, 22, 20, 1.35, 1.19).orbit, aside: -0.36 } },
  ghandlin: { orbit: { ...orbit(1.3, 22, -50, 1.35, 1.19).orbit, aside: -0.36 } },
  ghandr: { orbit: { ...orbit(1.2, 26, -60, 1.2, 0.98).orbit, aside: 0.25 } },
  // Far enough for the halberd's point.
  gwhole: orbit(7, 24, 25, 1.4, 1.15),
  gwholefront: orbit(7, 24, 0, 1.4, 1.15),
  // The halberd's head, stood in his left hand: from ahead, from outside, from behind.
  lhead: { orbit: { ...orbit(2.4, 26, 15, 1.9, 1.85).orbit, aside: -0.45 } },
  lheadside: { orbit: { ...orbit(2.4, 26, 65, 1.9, 1.85).orbit, aside: -0.2 } },
  lheadback: { orbit: { ...orbit(2.4, 26, 165, 1.9, 1.85).orbit, aside: 0.45 } },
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
  cams: {
    ...Object.fromEntries(
      ['glying', 'glyingahead', 'gfallen'].map(name => [
        name,
        { ...cams[name], then: [0.3, { hp: 0, down: 240 }], settle: 300 },
      ]),
    ),
    // His head cut off (LIMB.HEAD), as it flies and as it lies, and burst (LIMB.BURST).
    glost: {
      ...orbit(4, 40, 30, 1.6, 0.9),
      then: [0.3, { hp: 0, down: 240, lost: 1 }],
      settle: 25,
    },
    glostlies: {
      ...orbit(5, 14, 30, 2.6, 0.75),
      then: [0.3, { hp: 0, down: 240, lost: 1 }],
      settle: 150,
    },
    // The same, low by the floor; and his body from over where it lies.
    glostlow: {
      ...orbit(5, 14, 30, 0.5, 0.2),
      then: [0.3, { hp: 0, down: 240, lost: 1 }],
      settle: 200,
    },
    glieshead: {
      ...orbit(3.4, 50, 30, 2.4, 0.2),
      then: [0.3, { hp: 0, down: 240 }],
      settle: 150,
    },
    gburst: {
      ...orbit(4, 40, 30, 1.6, 0.9),
      then: [0.3, { hp: 0, down: 240, lost: 7 }],
      settle: 25,
    },
  },
  scenes: {},
  defaults: ['gfallen'],
};
/** Their chief, the same cameras. */
export const chief = { ...guard, page: { ...guard.page, chief: true } };
/**
 * One of the night fort's, shot dead on his round in the yard, 1, 3, 6 and 15 s after: he stays whole on the
 * floor for good (soldier/ember/). His count is at its last tick, where the host holds it.
 */
const shot = [0.3, { hp: 0, down: 1, fell: 48 }];
export const guardFort = {
  ...guard,
  page: {
    ...guard.page,
    map: 'fort',
    mode: 'assassination',
    pixel: true,
    set: { ...RIFLE, x: 2.4, y: 0, z: -1.6, ground: true },
  },
  cams: Object.fromEntries(
    [1, 3, 6, 15].map(t => [
      `dead${t}`,
      { ...orbit(4.5, 50, 60, 1.6, 0.3), then: shot, settle: Math.round((0.3 + t) * 60) },
    ]),
  ),
  scenes: {},
  defaults: ['dead1', 'dead3', 'dead6', 'dead15'],
};
export const chiefDead = { ...guardDead, page: { ...guardDead.page, chief: true } };
/** The halberd in one hand, its butt on the floor, and in both: a prop, posed on him (src/client/guards/hold.ts). */
const POLE = { ammo: -1 };
export const halberd = {
  ...guard,
  page: { ...guard.page, halberd: 1, set: POLE },
  scenes: {},
  defaults: ['gwholefront', 'gwhole', 'ghandl', 'ghandlin'],
};
export const halberdTwo = {
  ...halberd,
  page: { ...halberd.page, halberd: 2 },
  defaults: ['gwholefront', 'gwhole', 'ghandl', 'ghandr'],
};
export const chiefHalberd = { ...halberd, page: { ...halberd.page, chief: true } };
