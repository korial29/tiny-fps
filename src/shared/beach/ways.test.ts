import { describe, expect, it } from 'vitest';
import { EAST, NORTH, SOUTH, WEST } from '../../../test/pilot';
import { fly, go, leap } from '../../../test/routes';
import { DEPTH, HOLD, HULL, ZED, walked } from '../beach';
import { ground } from '../relief';
import { EV, KEY, MODE } from '../types';
import {
  world,
  MID,
  pieces,
  red,
  g,
  blue,
  across,
  GALLERY,
  HIGH,
  WING_UP,
} from '../../../test/beach';

/** The heap across each gap: its top. */
const W = { sprint: false };

const HEAP = pieces('heap', false).map(p => p.max[1]);
/** The ways across low down, each from red's spawn to the centre line: nothing is walked through (the user, 2026-11-26). */
const WAYS = {
  // Up the heap across the gap by the trees, from its red side: a jump and a pull up.
  east: [
    g(66, 224),
    g(66, 190),
    g(75, 153),
    g(78, 138),
    g(78, 130.5, false),
    leap([78, 127.7], [78, MID], HEAP[1], W),
  ],
  // Between the fallen engine and the wing, wading the flooded furrow, then up the heap across the gap at the waterline.
  west: [
    g(55, 224),
    g(47.5, 177),
    g(48.2, 159),
    g(43, 139),
    g(40, 131, false),
    leap([40, 127.7], [40, MID], HEAP[0], W),
  ],
  // Under the wing to the door, up onto its sill, and down into the hold.
  hold: [
    g(55, 224),
    g(47.5, 177),
    g(48.2, 159),
    g(59, 143),
    g(59, 134.5, false),
    leap([59, 131.6], [59, 130.1], 2.25, W),
    go(59, MID, HOLD.floor, false),
  ],
};
/** The same on a rail over each break: from the spawn to the centre line. */
const RAIL = [
  ...WING_UP.slice(0, 4),
  go(53.5, 161.8, 3),
  go(53.5, 160.1, 3.2, false),
  go(53.5, 149, 6.6),
  go(53.5, 147.4, 6.4, false),
  go(62, 137, 8.5),
  ...GALLERY,
];
/** Round the tail: wade to the first float, then jump by jump to the raft on the line; and on from the raft, the same jumps the other way. */
const LAGOON = {
  out: [
    g(55, 224),
    g(40, 175),
    g(26, 143),
    g(23.2, 142.5, false),
    leap([23, 142.5], [20, 142.5], 0.35, W),
    leap([16.4, 142.2], [12, 139.8], 0.5, W),
    leap([10.3, 139], [6, 137.5], 1.4, W),
    go(4, 133.8, 1.4, false),
    leap([3.5, 132.7], [3, 127], 0.4, W),
  ],
  in: [
    go(3, 122, 0.4),
    leap([3, 128.5], [3.5, 133.5], 1.4, W),
    leap([6.5, 137.5], [11, 139.5], 0.5, W),
    leap([12.6, 140], [17, 142.3], 0.35, W),
    go(21, 142.5, 0.35, false),
    g(26, 143),
  ],
};
/** Inside the middle section, from the hold up to the back: a crate and a pull up through a hole at each level. */
const CLIMB = [
  leap([53.9, MID], [55, MID], 2.25, W),
  go(54.5, MID, 2.25, false),
  leap([55.1, MID], [57.5, MID], 4.5, W),
  go(59.8, MID, 4.5, false),
  leap([60.3, MID], [61.5, MID], 5.9, W),
  go(62, MID, 5.9, false),
  leap([61.6, MID], [59, MID], 8.5, W),
  go(59.5, 126.5, 8.5, false),
  go(57, 126.8, 8.5, false),
  leap([57, 126.2], [57, MID], 10.5, W),
  go(56.6, MID, 10.5, false),
  leap([57.1, MID], [59.5, MID], 13.25, W),
];

describe('LANDFALL, the ways across, flown with the real physics', () => {
  it('climbs over each gap by the heap across it, a jump and a pull up from either side: no gap is walked', () => {
    for (const way of [WAYS.east, WAYS.west]) {
      const s = red();
      const f = fly(s, across(way));
      expect(f.failed).toBeUndefined();
      expect(s.p.z).toBeLessThan(30);
      expect(s.ev & EV.RESPAWN).toBe(0);
      expect(s.modes.has(MODE.HANG)).toBe(true);
      expect(f.seconds).toBeGreaterThan(22);
      expect(f.seconds).toBeLessThan(31);
    }
    // Each gap is 8 m of furrow with a heap across it, end to end; a frame against one end.
    for (const [n, [x0, x1]] of [
      [36, 44],
      [74, 82],
    ].entries()) {
      expect(HULL.sections[n + 1][0] - HULL.sections[n][1]).toBe(8);
      expect([pieces('heap', false)[n].min[0], pieces('heap', false)[n].max[0]]).toEqual([x0, x1]);
    }
    expect(pieces('frame', false)).toHaveLength(4);
    // Run at, the heap stops a runner.
    for (const x of [40, 78]) {
      const s = red().put(x, ground(world, x, 131), 131, NORTH);
      s.run(120, KEY.FORWARD | KEY.SPRINT, NORTH);
      expect(s.p.z).toBeGreaterThan(MID + 1.5);
    }
    // Nor is it gone round inside the hull: each broken end's lowest floor is jammed shut.
    expect(pieces('jam', false)).toHaveLength(4);
    for (const [x, yaw, end] of [
      [37, WEST, 36],
      [43, EAST, 44],
      [75, WEST, 74],
      [81, EAST, 82],
    ]) {
      const s = red().put(x, ground(world, x, 127.5), 127.5, yaw);
      s.run(120, KEY.FORWARD | KEY.SPRINT, yaw);
      expect((s.p.x - end) * (x - end)).toBeGreaterThan(0);
    }
  });

  it('climbs into the hold: up onto the sill of the red door under the wing, out by the blue one', () => {
    const s = red();
    // Out by the blue door the run vaults the sill (2026-12-08): a run leg, not a leap.
    const out = blue(WAYS.hold.slice(0, -1).reverse());
    const f = fly(s, [...WAYS.hold, go(59, 118.4, ground(world, 59, 118.4)), ...out.slice(1)]);
    expect(f.failed).toBeUndefined();
    expect(s.p.z).toBeLessThan(30);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.modes.has(MODE.HANG)).toBe(true);
    expect(f.seconds).toBeLessThan(37);
    // Walked at, the door stops a runner: its sill is out of a step's reach.
    const w = red().put(59, ground(world, 59, 134), 134, NORTH);
    w.run(120, KEY.FORWARD | KEY.SPRINT, NORTH);
    expect(w.p.z).toBeGreaterThan(130.75);
  });

  it('takes the high road: up the wing with a stride over each break, along the ledge, through the gallery and down the other wing', () => {
    const s = red();
    const f = fly(s, HIGH);
    expect(f.failed).toBeUndefined();
    expect(s.p.z).toBeLessThan(70);
    expect(s.p.y).toBeCloseTo(walked(62, ZED - 185), 1);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.modes).toEqual(new Set([MODE.GROUND, MODE.AIR]));
    expect(f.seconds).toBeLessThan(30);
    expect(s.hard).toBeLessThan(12);
  });

  it('crosses each break of the wing on a rail with no jump, both ways; off a lip beside them, a runner strides onto the next piece', () => {
    const s = red();
    const f = fly(s, across(RAIL));
    expect(f.failed).toBeUndefined();
    expect(s.p.z).toBeLessThan(30);
    expect(s.ev & (EV.JUMP | EV.RESPAWN)).toBe(0);
    expect(s.modes).toEqual(new Set([MODE.GROUND]));
    expect(f.seconds).toBeLessThan(30);
    // Sprinting off each lip between the rails, up the wing and down it: onto the next piece on his
    // feet, the breaks a stride wide (the user, 2026-11-27).
    for (const [z, y, yaw, z1] of [
      [164, 2.6, NORTH, 158],
      [152, 5.6, NORTH, 145],
      [144, 6.7, SOUTH, 151],
      [157, 4, SOUTH, 164],
    ]) {
      const t = red()
        .put(55.75, y + 0.5, z, yaw)
        .settle();
      t.until(p => (yaw == NORTH ? p.z < z1 : p.z > z1), KEY.FORWARD | KEY.SPRINT, yaw, 200);
      expect(t.p.y - ground(world, t.p.x, t.p.z), `from ${z}`).toBeGreaterThan(1);
      expect(t.modes.has(MODE.HANG), `from ${z}`).toBe(false);
    }
  });

  it("climbs from the gallery onto the hull's back by a crate and a hole, and drops from the back into the gallery by the same hole", () => {
    const s = red().put(67.5, 8.5, MID);
    // Round the gallery's hole to the crate under the back's.
    const f = fly(s, [
      go(66.5, 129.5, 8.5, false),
      go(59.5, 129.5, 8.5, false),
      ...CLIMB.slice(-5),
    ]);
    expect(f.failed).toBeUndefined();
    expect(s.modes.has(MODE.CLIMB)).toBe(true);
    // Along the back and back: off the hole's east edge, onto the crate or the gallery's floor, unhurt.
    expect(fly(s, [go(64, MID, 13.25)]).failed).toBeUndefined();
    s.goTo(57, MID);
    s.until(p => p.ground, 0, WEST);
    expect([8.5, 10.5]).toContain(s.p.y);
    expect(s.p.x).toBeGreaterThan(53);
    // And off its west edge at a crouch: 4.75 m down onto the floor.
    const t = red().put(50, 13.25, MID, EAST);
    t.until(p => !p.ground, KEY.FORWARD | KEY.CROUCH, EAST, 300);
    t.until(p => p.ground, 0, EAST);
    expect(t.p.y).toBe(8.5);
    expect(t.hard).toBeLessThan(15);
    expect(t.hard).toBeGreaterThan(12);
    // From there out by the blue tear, onto blue's ledge.
    expect(
      fly(t, blue([go(62, MID + 4, 8.5), go(67.5, 133.5, 8.5), go(62, 136, 8.5)])).failed,
    ).toBeUndefined();
  });

  it('zigzags through the middle section: from the hold up to the back by the three holes, and down by them', () => {
    const s = red().put(52.5, HOLD.floor, MID);
    const f = fly(s, CLIMB);
    expect(f.failed).toBeUndefined();
    expect(s.p.y).toBe(13.25);
    expect(f.seconds).toBeLessThan(9);
    // Down: the back's hole, the gallery's, the deck's, each further along than the last.
    const t = red().put(62, 13.25, MID);
    const d = fly(t, [
      go(56.5, MID, 8.5, false),
      go(55, 127, 8.5, false),
      go(59.5, 127, 8.5, false),
      go(61, 127, 4.5, false),
      go(57, 127, 4.5, false),
      // Past the lip: a point on it is left on a walk's step or the next (2026-12-08, the landings).
      go(55.2, 127, HOLD.floor, false),
      go(59, MID, HOLD.floor),
    ]);
    expect(d.failed).toBeUndefined();
    expect(t.ev & (EV.JUMP | EV.RESPAWN)).toBe(0);
    expect(t.hard).toBeLessThan(15);
  });

  it('crosses on the lower deck of the middle section: up a container and in by the red tear, out by the blue one', () => {
    const [box] = pieces('container').filter(p => p.min[2] < MID + 8);
    const s = red();
    const f = fly(s, [
      ...WAYS.hold.slice(0, 3),
      g(51, 138),
      leap([51, 136], [51, 134], box.max[1], W),
      leap([51, 133.6], [51, 130.5], 4.5, W),
      go(49.5, MID, 4.5),
      go(49.5, 119, 4.5),
      go(51, 116.4, box.max[1], false),
      g(48.5, 113),
      ...blue(WAYS.hold.slice(0, 3).reverse()),
    ]);
    expect(f.failed).toBeUndefined();
    expect(s.p.z).toBeLessThan(30);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(f.seconds).toBeLessThan(31);
    expect(s.hard).toBeLessThan(12);
  });

  it('crosses on the lower deck of the nose and of the tail, tear to tear, and climbs each from the heap across its gap to its back', () => {
    // The nose: a pull up from the sand, across west of the hole, and down.
    const n = red().put(85.8, ground(world, 85.8, 137), 137);
    expect(
      fly(n, [leap([85.8, 133.8], [85.8, 130], 5.75, W), go(85.8, 119, 5.75)]).failed,
    ).toBeUndefined();
    n.goTo(85.8, 88, { sprint: true });
    n.settle();
    expect(n.p.z).toBeLessThan(89);
    expect(n.p.y).toBeLessThan(4.5);
    expect(n.hard).toBeLessThan(10);
    // From the heap across the east gap: a pull up onto the lower deck over its jammed floor, then a crate and a hole at each level.
    const up = red().put(79.5, HEAP[1], 126.8);
    const f = fly(up, [
      leap([81.5, 126.8], [83.2, 126.8], 5.75, W),
      go(85.5, 127.6, 5.75, false),
      go(84, 126.8, 5.75, false),
      leap([84, 126.2], [84, MID], 7.15, W),
      go(83.5, MID, 7.15, false),
      leap([84.1, MID], [87, MID], 9.75, W),
      go(88.4, 126.6, 9.75, false),
      leap([88.4, 126.2], [88.4, MID], 11.75, W),
      go(89, MID, 11.75, false),
      leap([88.4, MID], [86, MID], 14.5, W),
    ]);
    expect(f.failed).toBeUndefined();
    expect(f.seconds).toBeLessThan(12);
    // The tail: from the float under its tear, across the deck, and down into the lagoon, in his depth.
    const [float] = pieces('float').filter(p => p.min[2] < MID + 8);
    const t = red().put(24.5, float.max[1], 134);
    expect(
      fly(t, [leap([24.5, 133.4], [24.5, 130], 2.25, W), go(22.5, 119.5, 2.25)]).failed,
    ).toBeUndefined();
    t.goTo(22.5, 90);
    t.settle();
    expect(t.ev & EV.RESPAWN).toBe(0);
    expect(t.p.y).toBeLessThan(0);
    // From the heap across the west gap: up onto the lower deck over the jammed floor, then a crate and a hole at each level.
    const w = red().put(38, HEAP[0], 126.8);
    const c = fly(w, [
      go(34, 126.8, 2.25, false),
      go(24, 127, 2.25, false),
      go(27, 126.8, 2.25, false),
      go(27, MID, 2.25, false),
      leap([26.2, MID], [25, MID], 3.65, W),
      go(25.5, MID, 3.65, false),
      leap([24.9, MID], [22, MID], 6.25, W),
      go(20, 126.5, 6.25, false),
      go(17.5, 126.6, 6.25, false),
      leap([17.5, 126.2], [17.5, MID], 8.25, W),
      go(17.1, MID, 8.25, false),
      leap([17.6, MID], [20, MID], 11, W),
    ]);
    expect(c.failed).toBeUndefined();
    expect(w.ev & EV.RESPAWN).toBe(0);
    expect(w.low).toBeGreaterThan(DEPTH + 0.4);
  });

  it('goes round the tail through the lagoon: three jumps from float to engine to raft, and three more', () => {
    const s = red();
    const f = fly(s, [...LAGOON.out, ...blue(LAGOON.in)]);
    expect(f.failed).toBeUndefined();
    expect(s.p.z).toBeLessThan(MID - 15);
    expect(s.p.x).toBeGreaterThan(24);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.low).toBeGreaterThan(DEPTH + 0.5);
    expect(f.seconds).toBeLessThan(24);
    // The gaps: 3 m of water from the first float to the second, 3 m on to the engine and 0.9 m
    // up, 3.5 m from the engine down to the raft; the bed under all of it out of depth.
    const [f0, f1] = pieces('float').filter(p => p.min[2] > MID + 8);
    const [engine] = pieces('engine');
    const [raft] = pieces('raft', false);
    expect(f0.min[0] - f1.max[0]).toBe(3);
    expect(f1.min[0] - engine.max[0]).toBe(3);
    expect(engine.max[1] - f1.max[1]).toBeCloseTo(0.9, 9);
    expect(engine.min[2] - raft.max[2]).toBe(3.5);
    for (const p of [f1, engine, raft]) {
      expect(ground(world, p.max[0], p.max[2])).toBeLessThan(DEPTH);
    }
    // The first float is aground in the shallows: reached on foot, past the fallen engine's tail.
    expect(ground(world, f0.max[0], f0.max[2])).toBeGreaterThan(-1);
  });

  it('is not walked: off a float without a jump, a runner is in the lagoon, swimming', () => {
    for (const [x, z, yaw] of [
      [17, 142.5, WEST],
      [11, 139.5, WEST],
      [4, 135, NORTH],
    ]) {
      const s = red().put(x, 0.5, z, yaw);
      s.settle();
      const n = s.until(p => p.mode === MODE.SWIM, KEY.FORWARD, yaw, 200);
      expect(n, `from ${x}, ${z}`).toBeGreaterThan(0);
      expect(s.ev & (EV.JUMP | EV.RESPAWN)).toBe(0);
    }
  });

  it('has a line of debris to run from the camp to the wing: a panel, a container, the landing gear, a second container, each a jump from the last', () => {
    const [panel] = pieces('panel').filter(p => p.min[0] === 67);
    const [last, container] = pieces('container')
      .filter(p => p.min[0] > 60 && p.max[0] < 72)
      .sort((a, b) => a.min[2] - b.min[2]);
    const [gear] = pieces('gear');
    const tops = [panel, container, gear, last].map(p => p.max[1]);
    // The first three about a metre over the last, 2 to 3 m on; then level, toward the wing.
    for (let k = 1; k < 3; k++) {
      expect(tops[k] - tops[k - 1]).toBeGreaterThan(0.8);
      expect(tops[k] - tops[k - 1]).toBeLessThan(1.3);
    }
    expect(Math.abs(tops[3] - tops[2])).toBeLessThan(0.5);
    expect(panel.min[2] - container.max[2]).toBeCloseTo(2.5, 9);
    expect(container.min[2] - gear.max[2]).toBeCloseTo(3, 9);
    expect(gear.min[2] - last.max[2]).toBeCloseTo(2.6, 9);
    const s = red();
    const f = fly(s, [
      g(66, 224),
      g(68.75, 191, false),
      leap([68.75, 189], [68.75, 186.3], tops[0], W),
      leap([69.6, 184.9], [69.8, 180.5], tops[1], W),
      leap([69.8, 176.4], [69.8, 171.8], tops[2], W),
      leap([69, 171], [66, 167], tops[3], W),
      go(65.5, 166.5, tops[3], false),
      // And off it onto the wing's last piece.
      leap([64.6, 166.5], [59, 166.5], 2.44, W),
    ]);
    expect(f.failed).toBeUndefined();
    // On the wing, over the sand.
    expect(s.p.y - ground(world, s.p.x, s.p.z)).toBeGreaterThan(0.9);
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.hard).toBeLessThan(12);
  });
});
