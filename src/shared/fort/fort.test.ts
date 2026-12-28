// The night fort (docs/INFILTRATION.md): its boxes neither overlap nor leave a slot, nobody gets out
// of its bounds, each way in is passed by every class with the real physics, the garrison's places are on the
// bots' mesh and joined, and the start is out of sight of every round. The map passed explicitly.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { fly, go, leap } from '../../../test/routes';
import type { Leg } from '../../../test/routes';
import { LANDING_HARD } from '../infiltration/data';
import { KITS, ROLE } from '../kit';
import { cracks, overlaps } from '../mapcheck/geometry';
import { mapOf } from '../maps';
import { navOf, path } from '../nav';
import { canStand, floorAt } from '../physics/collision';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import { build, hidden } from '../world';
import { FORT_KEY, RIM } from './data';
import type { Vec3 } from './data';
import { FORT } from './level';
import { GARRISON, PLACES, RAIDERS } from './places';

const w = build(FORT);
const { start, entries, posts, shelter, rounds } = PLACES;
const xyz = ([x, y, z]: readonly number[]): Vec3 => [x, y, z];
const CLASSES = { marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER };
/** Where the garrison's spawns are: every place of theirs is reached from there. */
const HUB: Vec3 = [19, 0, -11.4];

/** Every named point of the map. */
const POINTS: [string, Vec3][] = [
  ['start', xyz(start)],
  ['shelter', shelter],
  ...posts.map((p, i): [string, Vec3] => [`post ${i}`, xyz(p)]),
  ...entries.flatMap(({ name, from, to }): [string, Vec3][] => [
    [`${name} from`, from],
    [`${name} to`, to],
  ]),
  ...rounds.flatMap(({ points }, i) =>
    points.map((p, k): [string, Vec3] => [`round ${i}.${k}`, p]),
  ),
  ...RAIDERS.map((p, i): [string, Vec3] => [`raider ${i}`, xyz(p)]),
  ...GARRISON.map((p, i): [string, Vec3] => [`garrison ${i}`, xyz(p)]),
  ...FORT.packs!.map((p, i): [string, Vec3] => [`pack ${i}`, p]),
  ...FORT.ammo!.map((p, i): [string, Vec3] => [`ammo ${i}`, p]),
];

/** Whether the bots' mesh leads from `a` to within 0.6 m of `b`, on foot: no jump, no drop. */
const leads = (a: Vec3, b: Vec3): boolean => {
  const way = path(navOf(w), w, a, b);
  const end = way?.at(-1)?.to;
  return !!end && way!.every(s => !s.leg) && Math.hypot(...end.map((v, i) => v - b[i])) < 0.6;
};

describe('the fort: the map', () => {
  it('is an arena of its own', () => {
    expect(mapOf(FORT_KEY, 'assassination')).toBe(FORT);
    expect(FORT.fort).toBe(PLACES);
  });

  it('has no box through another, and no slot a body would be held in', () => {
    expect(overlaps(FORT.brushes)).toEqual([]);
    expect(cracks(FORT.brushes, 'all', 0.01)).toEqual([]);
  });

  it('stands every place on a floor, with room for a man', () => {
    const bad = POINTS.filter(
      ([, [x, y, z]]) =>
        Math.abs(floorAt(w, x, z, y + 0.5) - y) > 1e-6 || !canStand({ x, y, z } as PlayerState, w),
    );
    expect(bad).toEqual([]);
  });

  it.each(Object.entries(CLASSES))('keeps a %s in its bounds, off its walls', (_, role) => {
    const from: Vec3[] = [
      [-48, 0, 20],
      [-20, 0, 48],
      [48, 0, 20],
      [38, 0, -8],
      [-36.5, 2.5, 9],
      [-28, 4, 10],
      [-28, 4, -17],
      [-32, 5, -32],
      [15, 5, 32.5],
      [32, 0, 10],
      [-38, 0, -33],
    ];
    for (const p of from) {
      for (let k = 0; k < 8; k++) {
        const s = Sim.at(w);
        s.kit = KITS[role];
        const yaw = (k * Math.PI) / 4;
        s.put(...p, yaw);
        for (let t = 0; t < 240; t++) {
          // A sprint into whatever is there, jumping over and over: a hop, a second one, a hold.
          s.step(KEY.FORWARD | KEY.SPRINT | (t % 14 < 5 ? KEY.JUMP : 0), yaw);
          const { x, y, z } = s.p;
          const at = `${p} yaw ${k} tick ${t}: ${x}, ${y}, ${z}`;
          expect(Math.abs(x) < RIM.far && z > RIM.north && z < RIM.far, at).toBe(true);
          expect(y, at).toBeGreaterThan(-2);
        }
      }
    }
  });
});

describe('the fort: the ways in', () => {
  /** Onto the pump house: by its crate, or at one bound for the ninja, whose hold is longer. */
  const HUT = (role: number): Leg[] =>
    role === ROLE.NINJA
      ? [leap([-42.6, 10.4], [-39, 10.4], 2.5, { sprint: false })]
      : [
          leap([-42.6, 10.2], [-41, 10.2], 1.3, { sprint: false }),
          leap([-40.8, 10.4], [-39, 10.4], 2.5, { sprint: false }),
        ];
  const WALL: Leg[] = [
    leap([-36, 10.4], [-34.5, 10.4], 4.6, { sprint: false }),
    go(-31, 10.5, 4, false),
  ];
  const waysOf = (role: number): Record<string, Leg[]> => ({
    gate: [go(1.2, 33, 0, false), go(2, 28.6, 0, false), go(-5.6, 29.6, 0, false)],
    breach: [go(34.5, 1.5, 0.8, false), go(31, 1.5, 0, false)],
    roofs: [...HUT(role), ...WALL],
  });

  it.each(Object.entries(CLASSES))(
    'lets a %s through the gate, the breach and over the roofs',
    (_, role) => {
      for (const [name, legs] of Object.entries(waysOf(role))) {
        const entry = entries.find(e => e.name === name)!;
        const s = Sim.at(w);
        s.kit = KITS[role];
        s.put(...xyz(entry.from), 0);
        expect(fly(s, legs).failed, name).toBeUndefined();
        expect(
          Math.hypot(s.p.x - entry.to[0], s.p.y - entry.to[1], s.p.z - entry.to[2]),
        ).toBeLessThan(1);
      }
    },
  );

  it.each(Object.entries(CLASSES))('lets a %s through the sewer, crouched', (_, role) => {
    const { from, to } = entries.find(e => e.name === 'sewer')!;
    const s = Sim.at(w);
    s.kit = KITS[role];
    s.put(...xyz(from), -Math.PI / 2);
    for (let t = 0; t < 1800 && s.p.x < to[0]; t++) {
      s.step(KEY.FORWARD | KEY.CROUCH, -Math.PI / 2);
    }
    expect(s.p.x).toBeGreaterThan(to[0] - 0.1);
    expect(s.p.y).toBeCloseTo(0, 3);
  });

  it.each(Object.entries(CLASSES))(
    'lets a %s jump from the barracks to the radio roof',
    (_, role) => {
      const s = Sim.at(w);
      s.kit = KITS[role];
      s.put(-24, 4, 6);
      expect(fly(s, [leap([-23.6, 0.6], [-23.6, -6.5], 4)]).failed).toBeUndefined();
    },
  );
});

describe('the fort: down from the roofs', () => {
  it('has a silent way: no landing a guard hears', () => {
    const s = Sim.at(w);
    const yaw = -Math.PI / 2;
    s.put(-24, 4, 16.5, yaw);
    let fall = 0;
    for (let t = 0; t < 300 && s.p.x < -16.8; t++) {
      s.step(KEY.FORWARD | KEY.CROUCH, yaw);
      fall = Math.max(fall, -s.p.vy);
    }
    s.settle();
    expect(s.p.y).toBe(0);
    expect(fall).toBeLessThan(LANDING_HARD);
  });
});

describe('the fort: the garrison', () => {
  it('has three posts, a dozen rounds or more and the four ways in', () => {
    expect(posts).toHaveLength(3);
    expect(rounds.length).toBeGreaterThanOrEqual(12);
    expect(entries.map(e => e.name)).toEqual(['gate', 'breach', 'sewer', 'roofs']);
    expect(GARRISON.length).toBeGreaterThanOrEqual(11);
  });

  it('joins its posts, its shelter and its rounds on the bots’ mesh, both ways', () => {
    for (const [name, p] of POINTS.filter(([n]) => /post|shelter|round/.test(n))) {
      expect(leads(HUB, p), `to ${name}`).toBe(true);
      expect(leads(p, HUB), `from ${name}`).toBe(true);
    }
    for (const { points } of rounds) {
      points.forEach((p, k) => {
        const next = points[(k + 1) % points.length];
        expect(leads(p, next), `${p} to ${next}`).toBe(true);
      });
    }
  });

  it('leads a guard out by the breach and the gate, to hunt outside', () => {
    expect(leads(HUB, entries[0].from)).toBe(true);
    expect(leads(HUB, entries[1].from)).toBe(true);
  });

  it('leaves the officer in his shelter in the line of a shot, from outside its door and its slits', () => {
    const chest: Vec3 = [shelter[0], 1.5, shelter[2]];
    const outside: Vec3[] = [
      [-4.1, 1.6, -24.5],
      [-11, 1.6, -30.8],
      [3, 1.6, -31.8],
    ];
    for (const eye of outside) {
      expect(hidden(w, eye, chest), `${eye}`).toBe(false);
    }
  });

  it('starts the player out of sight of every round, standing', () => {
    for (const [x, , z] of RAIDERS) {
      for (const [gx, gy, gz] of rounds.flatMap(r => r.points)) {
        for (const h of [0.5, 1.2, 1.8]) {
          expect(hidden(w, [gx, gy + 1.6, gz], [x, h, z]), `${gx}, ${gz} sees ${x}, ${z}`).toBe(
            true,
          );
        }
      }
    }
  });
});
