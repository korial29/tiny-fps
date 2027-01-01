// The insurgent city (docs/UPRISING.md): its boxes, its places, the streets and the roofs to each relay with
// the real physics, the rebels' mesh, and what is seen from the garrison's gate. The map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { fly, go, leap } from '../../../test/routes';
import type { Leg } from '../../../test/routes';
import { KITS, ROLE } from '../kit';
import { cracks, overlaps } from '../mapcheck/geometry';
import { mapOf } from '../maps';
import { navOf, path } from '../nav';
import { canStand, floorAt } from '../physics/collision';
import { EV, KEY } from '../types';
import type { PlayerState } from '../types';
import { REBELS_EACH, RELAYS } from '../uprising/data';
import { setWeak } from '../weak';
import { build, hidden } from '../world';
import { ROAD_LOW, SITE } from './data';
import type { Vec3 } from './data';
import { REVOLT, REVOLT_KEY } from './level';
import { AMMO, PACKS, PLACES, SOLDIERS } from './places';
import { HOPS, LOOP, RUNS, SPURS, across, back, hop } from './routes';

const w = build(REVOLT);
const { start, relays, gate, leader, square } = PLACES;
const xyz = ([x, y, z]: readonly number[]): Vec3 => [x, y, z];
const CLASSES = { marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER };
const NAMES = ['west', 'north', 'east'];
/** Where one strikes each relay from, before it. */
const FEET: Vec3[] = [
  [-39.8, 0, 1],
  [0, 0, -35.5],
  [31, 3.6, -0.6],
];
/** Eyes in the garrison's gateway. */
const GATE_EYE: Vec3 = [0, 1.6, 30];

const POINTS: [string, Vec3][] = [
  ...SOLDIERS.map((p, i): [string, Vec3] => [`soldier ${i}`, xyz(p)]),
  ...relays.flatMap(({ spawns, posts }, k) => [
    ...spawns.map((p, i): [string, Vec3] => [`${NAMES[k]} spawn ${i}`, xyz(p)]),
    ...posts.map((p, i): [string, Vec3] => [`${NAMES[k]} post ${i}`, xyz(p)]),
    [`${NAMES[k]} relay`, FEET[k]] as [string, Vec3],
  ]),
  ['square', square],
  ...PACKS.map((p, i): [string, Vec3] => [`pack ${i}`, p]),
  ...AMMO.map((p, i): [string, Vec3] => [`ammo ${i}`, p]),
];

const near = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((v, i) => v - b[i]));
const lead = (a: Vec3, b: Vec3) => path(navOf(w), w, a, b);
/** Whether the bots' mesh, leaps and all, leads from `a` to `b`. */
const joined = (a: Vec3, b: Vec3) => near(lead(a, b).at(-1)!.to, b) < 0.6;
const at = (v: Vec3, role: number = ROLE.MARINE) => {
  const s = Sim.at(w);
  s.kit = KITS[role];
  return s.put(...v, 0);
};

describe('the insurgent city: the map', () => {
  it('is an arena of its own, with its places', () => {
    expect(mapOf(REVOLT_KEY, 'assassination')).toBe(REVOLT);
    expect(REVOLT.revolt).toBe(PLACES);
    expect(relays).toHaveLength(RELAYS);
    for (const r of relays) {
      expect(r.spawns.length).toBeGreaterThanOrEqual(REBELS_EACH);
      expect(r.posts.length).toBeGreaterThanOrEqual(REBELS_EACH);
      expect(
        new Set(r.posts.map(p => p[1])).size,
        'posts on the floor and on the roofs',
      ).toBeGreaterThan(1);
    }
  });

  it('has no box through another, no slot a body would be held in', () => {
    expect(overlaps(REVOLT.brushes)).toEqual([]);
    expect(cracks(REVOLT.brushes, 'all', 0.01)).toEqual([]);
  });

  it('keeps the relays’ boxes and the hall’s gate free of brushes', () => {
    const boxes = [...relays.map(r => r.box), gate].map(({ min, max }) => ({
      min,
      max,
      top: 0,
      side: 0,
    }));
    for (const b of boxes) {
      expect(overlaps([b, ...REVOLT.brushes]).filter(p => p.i === 0)).toEqual([]);
    }
  });

  it('stands every place on a floor, with room for a man', () => {
    const bad = POINTS.filter(
      ([, [x, y, z]]) =>
        Math.abs(floorAt(w, x, z, y + 0.5) - y) > 1e-6 || !canStand({ x, y, z } as PlayerState, w),
    );
    expect(bad).toEqual([]);
  });

  it.each(Object.entries(CLASSES))('keeps a %s in the city', (_, role) => {
    const from: Vec3[] = [
      [0, 0, 24],
      [-9.9, 4, 17],
      [-41, 5.4, 18],
      [-41, 5.4, -8],
      [-37, 4.1, -12],
      [-32, 3.2, 8.85],
      [-35.5, 5, 16.1],
      [-28, 5.4, -28],
      [-22, 5.4, -36],
      [0, 6.2, -38],
      [22, 5.8, -36],
      [29, 5.8, -28],
      [34, 7.2, -10],
      [34, 3.6, 6],
      [42, 3.2, -5],
      [40, 3.2, 17],
      [25, 5.2, 18.4],
      [42, 0, -12],
    ];
    for (const p of from) {
      for (let k = 0; k < 8; k++) {
        const s = at(p, role);
        const yaw = (k * Math.PI) / 4;
        for (let t = 0; t < 240; t++) {
          s.step(KEY.FORWARD | KEY.SPRINT | (t % 14 < 5 ? KEY.JUMP : 0), yaw);
          const { x, y, z } = s.p;
          expect(
            Math.abs(x) < 44 && z > -41 && z < 44 && y > ROAD_LOW - 0.1,
            `${p} yaw ${k} tick ${t}: ${x}, ${y}, ${z}`,
          ).toBe(true);
        }
      }
    }
  });
});

describe('the insurgent city: the streets', () => {
  it.each(NAMES)('lead to the %s relay on foot, no leap needed', name => {
    const to = FEET[NAMES.indexOf(name)];
    const way = lead(xyz(start), to);
    expect(near(way.at(-1)!.to, to)).toBeLessThan(0.6);
    expect(way.every(s => !s.leg)).toBe(true);
    for (const role of Object.values(CLASSES)) {
      const s = at(xyz(start), role);
      const legs: Leg[] = way.map(p => go(p.to[0], p.to[2], p.to[1], false));
      for (const l of legs) {
        expect(
          s.goTo(...(l.to as [number, number]), { r: 0.25 }),
          `${l.to}`,
        ).toBeGreaterThanOrEqual(0);
      }
      expect(near([s.p.x, s.p.y, s.p.z], to)).toBeLessThan(0.7);
    }
  });
});

describe('the insurgent city: the roofs', () => {
  const gaps = [...LOOP, ...SPURS];
  const ways = gaps.flatMap(g => [
    [`${g.name}, out`, across(g)] as const,
    [`${g.name}, back`, across(back(g))] as const,
  ]);
  const hops = Object.entries(HOPS).flatMap(([n, l]) =>
    l.map((h, i) => [`${n} ${i}`, hop(h)] as const),
  );

  it('have nothing to stand on over the scaffolding’s top deck', () => {
    const over = REVOLT.brushes.filter(({ min, max, sheer }) => {
      const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
      return (
        !sheer &&
        max[1] > SITE.second &&
        max[1] < 12 &&
        canStand({ x, y: max[1], z } as PlayerState, w)
      );
    });
    expect(over).toEqual([]);
  });

  it.each(Object.entries(CLASSES))('let a %s run along the leader’s tower', (_, role) => {
    for (const { from, legs } of Object.values(RUNS)) {
      const s = at(from, role);
      expect(fly(s, legs).ok).toBe(true);
      expect(s.ev & EV.WALLRUN_START).toBeTruthy();
    }
  });

  it.each(Object.entries(CLASSES))(
    'let a %s over every gap, both ways, and up every step',
    (_, role) => {
      const failed = [...ways, ...hops].flatMap(([name, { from, legs }]) => {
        const f = fly(at(from, role), legs);
        return f.ok ? [] : [`${name}: ${f.failed!.at}`];
      });
      expect(failed).toEqual([]);
    },
  );

  /** The roofs all the way round, leap after leap, in one run from the forecourt; on the way each relay is dropped to. */
  const [sw, toW, onBus, offBus, l1, l2, toN, onM, offM, toE, offE, se] = LOOP.map(
    g => across(g).legs[0],
  );
  const hopLeg = (n: string, i: number) => hop(HOPS[n][i]).legs[0];
  const [c1, c2, c3] = HOPS.forecourt.map(h => hop(h).legs[0]);
  // A step back from each edge, on his feet, before the next jump.
  const up = [c1, go(-6.6, 21.2, 1.5, false), c2, go(-10.6, 21.6, 2.6, false), c3];
  const WEST = [sw, go(-22, 16.1, 5.2), toW, go(-39.5, 15, 5.4), go(-39.6, 8.85, 5.4, false)];
  const NORTH = [
    onBus,
    offBus,
    go(-21, 7, 4.2),
    l1,
    l2,
    toN,
    go(-20, -26, 5.4),
    onM,
    go(-8, -27, 4.8),
    hopLeg('nave', 0),
  ];
  // A ninja jumps high enough to skip the scaffolding.
  const east = (role: number) => [
    go(0, -27, 6.2),
    go(8, -30, 4.8),
    go(10.5, -33, 4.8),
    offM,
    go(23.5, -30, 5.8),
    go(26, -23.5, 5.8, false),
    ...(role === ROLE.NINJA
      ? [leap([26, -19.7], [26, -12.6], 7.2, { sprint: false })]
      : [toE, hopLeg('site', 0)]),
    go(34, -6.4, 7.2),
  ];
  const HOME = [
    go(33, -1.4, 3.6),
    go(26, 4, 3.6),
    offE,
    hopLeg('site', 1),
    go(20, 18.5, 5.2),
    se,
    go(6, 16.2, 4),
    go(-5, 16.2, 4),
    go(-9, 18.5, 4),
  ];

  it.each(Object.entries(CLASSES))('take a %s round the three quarters and home', (_, role) => {
    const s = at([-6.6, 0, 23.4], role);
    expect(fly(s, [...up, ...WEST, ...NORTH, ...east(role), ...HOME]).failed).toBeUndefined();
  });

  it.each(Object.entries(CLASSES))(
    'keep a %s who rolls out of the drop on the site’s first floor',
    (_, role) => {
      // All along the second floor's edge but over the builders' ramp, which takes him down.
      for (const x of [24.6, 25.5, 26.5, 27.5, 28.5, 29.5, 32, 36.3, 37]) {
        const s = at([x, 7.2, -7], role);
        s.p.yaw = Math.PI;
        expect(s.until(p => !p.ground, KEY.FORWARD | KEY.SPRINT)).toBeGreaterThan(0);
        s.until(
          p => p.ground,
          p => KEY.FORWARD | KEY.SPRINT | (p.y < 5 ? KEY.CROUCH : 0),
        );
        s.run(60, 0);
        expect(s.p.y, `from ${x}: ${s.p.x}, ${s.p.z}`).toBeCloseTo(3.6, 1);
      }
    },
  );

  it.each(Object.entries(CLASSES))('let a %s drop to each relay', (_, role) => {
    const drops: [string, Vec3, Leg[], Vec3][] = [
      ['west', [-39.2, 5.4, 9], [go(-39.2, 3, 0, false), go(-39.8, 1, 0, false)], FEET[0]],
      ['north', [0, 6.2, -27], [go(0, -33, 0, false), go(0, -35.4, 0, false)], FEET[1]],
      ['east', [34, 7.2, -6], [go(34, -1.4, 3.6), go(31, -0.6, 3.6)], FEET[2]],
    ];
    for (const [name, from, legs, to] of drops) {
      const s = at(from, role);
      expect(fly(s, legs).failed, name).toBeUndefined();
      expect(near([s.p.x, s.p.y, s.p.z], to), name).toBeLessThan(1);
    }
  });
});

describe('the insurgent city: the rebels', () => {
  it('has the garrison, the posts, the spawns and the square on one mesh, both ways', () => {
    const bad = POINTS.flatMap(([name, p]) => [
      ...(joined(square, p) ? [] : [`square to ${name}`]),
      ...(joined(p, square) ? [] : [`${name} to square`]),
      ...(joined(xyz(start), p) ? [] : [`start to ${name}`]),
    ]);
    expect(bad).toEqual([]);
  });

  it('holds the leader in his hall while the gate is shut, and lets him out once it is open', () => {
    const [x, y, z] = leader;
    const shut = build(REVOLT);
    expect(canStand({ x, y, z } as PlayerState, shut) && floorAt(shut, x, z, 0.5)).toBe(0);
    const way = (a: Vec3, b: Vec3) => near(path(navOf(shut), shut, a, b).at(-1)!.to, b) < 0.6;
    expect([way(xyz(leader), square), way(square, xyz(leader))]).toEqual([false, false]);
    for (const role of Object.values(CLASSES)) {
      for (let k = 0; k < 8; k++) {
        const s = Sim.at(shut);
        s.kit = KITS[role];
        s.put(...xyz(leader), (k * Math.PI) / 4);
        for (let t = 0; t < 240; t++) {
          s.step(KEY.FORWARD | KEY.SPRINT | (t % 14 < 5 ? KEY.JUMP : 0));
          expect(Math.abs(s.p.x) < 9 && s.p.z < gate.min[2] && s.p.z > -20).toBe(true);
        }
      }
    }
    setWeak(shut, RELAYS, 0, true);
    expect([way(xyz(leader), square), way(square, xyz(leader))]).toEqual([true, true]);
  });

  it('brings a rebel in out of sight of the ways to his relay, the street’s and the roofs’', () => {
    // The streets' as the mesh walks them, a step a metre, to the relay's foot; the roofs' by their drops.
    const roofs: Vec3[][] = [
      [
        [-35.5, 5, 16.1],
        [-39, 5.4, 15],
        [-39, 5.4, 8],
        [-39, 5.4, -6],
        [-32, 3.2, 8.85],
        [-21, 4.2, 7],
        [-21, 5.2, -3],
        // The court's fire escapes and the roofs over them.
        [-38.8, 3.1, 5.3],
        [-38.8, 3.1, -3.8],
      ],
      [
        [-20, 5.4, -24],
        [-8, 4.8, -27],
        [0, 6.2, -27],
        [8, 4.8, -30],
        [22, 5.8, -26],
        // Off the fire escape by the tower, the awning on the station's street, under its skylight.
        [-11.3, 2.78, -16.2],
        [-16.9, 3.15, -28.95],
        [1.7, 3.54, -31.4],
      ],
      [
        [26, 5.8, -15.5],
        [27, 7.2, -6],
        [31, 7.2, -4],
        [26, 4.4, 12],
        [24, 5.2, 18],
        // The fire escape on the lane, the leaps into the scaffolding.
        [19.1, 3.3, -8.2],
        [18.2, 6, -5.6],
        [22, 7.2, -5.6],
        [18.2, 4.6, 4.5],
        [22, 3.6, 2.2],
      ],
    ];
    const seen = relays.flatMap(({ spawns }, k) => {
      const street: Vec3[] = [];
      let p = xyz(start);
      for (const { to } of lead(p, FEET[k])) {
        const n = Math.ceil(near(p, to));
        for (let i = 1; i <= n; i++) {
          street.push(p.map((v, a) => v + ((to[a] - v) * i) / n) as Vec3);
        }
        p = to;
      }
      return [...street, ...roofs[k]].flatMap(([x, y, z]) =>
        spawns.flatMap(([a, b, c], i) =>
          [0.5, 1.2, 1.7].some(h => !hidden(w, [x, y + 1.6, z], [a, b + h, c]))
            ? [`${NAMES[k]} spawn ${i} from ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`]
            : [],
        ),
      );
    });
    expect(seen).toEqual([]);
  });
});

describe('the insurgent city: what is seen from the garrison’s gate', () => {
  it('shows the three masts’ lights and five metres of each', () => {
    relays.forEach(({ mast: [x, y, z] }, k) => {
      for (const h of [0.5, -1, -3, -5]) {
        // Just before the mast's own face.
        const l = Math.hypot(x - GATE_EYE[0], z - GATE_EYE[2]);
        const s = 1 - 0.6 / l;
        const p: Vec3 = [x * s, y + h, GATE_EYE[2] + (z - GATE_EYE[2]) * s];
        expect(hidden(w, GATE_EYE, p), `${NAMES[k]} at ${h}`).toBe(false);
      }
    });
  });

  it('hides the leader’s gate', () => {
    expect(hidden(w, GATE_EYE, [0, 1.6, gate.max[2] + 0.1])).toBe(true);
  });
});
