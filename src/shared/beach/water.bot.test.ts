// Landfall's bots fallen into the water (#795): a man, a ninja, an astronaut or a Hunter gets out of
// the lagoon from wherever it is and goes on to the other flag, and two who meet afloat do not stay
// there, neither able to strike the other.
import { describe, expect, it } from 'vitest';
import { BEACH, ZED } from '../beach';
import { Bot } from '../bot';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { navOf, path } from '../nav';
import type { Vec3 } from '../nav';
import { floorAt, move, spawn } from '../physics';
import { clear } from '../physics/collision';
import { surface } from '../physics/control';
import { PLAYER_H, STEP_H, TICK_HZ } from '../constants/core';
import { ground } from '../relief';
import { FLAG, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';

const world = build(BEACH);
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const LEVEL = Math.fround(surface(world));
/** Past this x a body is on the beach, out of the lagoon. */
const SHORE = 32;
const CLASSES = [
  ['marine', ROLE.MARINE],
  ['ninja', ROLE.NINJA],
  ['astronaut', ROLE.ASTRONAUT],
  ['Hunter', ROLE.HUNTER],
] as const;

/** A body of the class, armed (it has no rack to go by first), at (x, y, z): afloat, or on a floor. */
const body = (id: number, team: number, kit: Kit, [x, y, z]: Vec3): PlayerState => {
  const p = { ...spawn(id, world, 0, team, kit), ammo: 10, mag: 5, blade: true, rifle: 10 };
  const afloat = y <= LEVEL;
  return Object.assign(p, {
    ...{ rail: 10, flak: 6, vx: 0, vy: 0, vz: 0 },
    ...{ x: Math.fround(x), y: Math.fround(y), z: Math.fround(z) },
    ...{ mode: afloat ? MODE.SWIM : MODE.GROUND, ground: !afloat },
  });
};

/** Seconds a bot alone takes from `at` to the beach, at most `secs`. */
const ashore = (
  id: number,
  team: number,
  kit: Kit,
  at: Vec3,
  secs: number,
  mode?: number,
): number => {
  const state = body(id, team, kit, at);
  state.mode = mode ?? state.mode;
  const bot = new Bot(id);
  const me = { id, team, state };
  let k = 0;
  for (; k < secs * TICK_HZ && state.x < SHORE; k++) {
    const i = bot.think({ me, others: [], flags: [home, home], world, kit });
    move(state, { ...i, seq: k & 0xffff }, world, 0, [], kit);
  }
  return k / TICK_HZ;
};

/** The lagoon every `step` metres within the relief's bound: the water's level, the waded bed, or the top of what stands in it. */
const lagoon = (step: number): Vec3[] => {
  const [cx, cz, ea, eb] = world.relief!.bound;
  const out: Vec3[] = [];
  for (let x = -42; x < 30; x += step) {
    for (let z = 3; z < ZED; z += step) {
      const y = Math.max(LEVEL, ground(world, x, z), floorAt(world, x, z, 3));
      if (
        ((x - cx) / ea) ** 2 + ((z - cz) / eb) ** 2 < 0.97 &&
        clear(world, x, z, y + STEP_H, y + PLAYER_H)
      ) {
        out.push([x, y, z]);
      }
    }
  }
  return out;
};

describe('LANDFALL, a bot fallen into the lagoon', () => {
  const points = lagoon(6);

  it('is dropped all over it: in the water, on the islets, the floats and the wreck', () => {
    expect(points.filter(([, y]) => y === LEVEL).length).toBeGreaterThan(200);
    expect(points.filter(([, y]) => y > 0.1).length).toBeGreaterThan(10);
  });

  for (const [name, role] of CLASSES) {
    it(`gets out of it from anywhere, the ${name}, and goes on to the other flag`, () => {
      const late = points.flatMap((at, n) => {
        const t = ashore(1 + (n % 5), n & 1, KITS[role], at, 40);
        return t < 40 ? [] : [at];
      });
      expect(late).toEqual([]);
    });
  }

  it('steps off a float into the deep water its way crosses, whatever its class', () => {
    // On the float's top, the next point of the way is the waded bed past the water: the bot saw
    // no floor for a step and stood there for good.
    const at: Vec3 = [12.8, 0.5, 139.5];
    const [first] = path(navOf(world), world, at, BEACH.teams[0].base);
    expect(first.to[1]).toBeGreaterThan(LEVEL);
    expect(first.wet).toBe(true);
    for (const [, role] of CLASSES) {
      for (const id of [1, 2, 3, 4, 5]) {
        expect(ashore(id, 1, KITS[role], at, 20)).toBeLessThan(20);
      }
    }
  });

  it('creeps out from under the wreck’s flank, where a swimmer comes ashore with no room to stand', () => {
    for (const [x, z] of [
      [19.08, 119.35],
      [20.54, 118.79],
      [19.56, 130.65],
      [18.81, 130.65],
    ]) {
      const at: Vec3 = [x, ground(world, x, z), z];
      expect(clear(world, x, z, at[1] + STEP_H, at[1] + PLAYER_H)).toBe(false);
      for (const [, role] of CLASSES) {
        for (const team of [0, 1]) {
          expect(ashore(1, team, KITS[role], at, 20, MODE.CROUCH)).toBeLessThan(20);
        }
      }
    }
  });

  it('does not float for good under an enemy on a column it has no way up', () => {
    const [x, y, z] = BEACH.plates![0];
    for (const [, role] of CLASSES) {
      const state = body(1, 0, KITS[role], [x + 6, LEVEL, z]);
      const foe = { id: 2, team: 1, state: body(2, 1, KITS[ROLE.XENO], [x, y, z]) };
      const bot = new Bot(1);
      const me = { id: 1, team: 0, state };
      let k = 0;
      for (; k < 30 * TICK_HZ && state.x < SHORE; k++) {
        const i = bot.think({
          ...{ me, others: [foe], flags: [home, home], world, kit: KITS[role], solo: true },
        });
        move(state, { ...i, seq: k & 0xffff }, world, 0, [], KITS[role]);
      }
      expect(k / TICK_HZ).toBeLessThan(30);
    }
  });

  for (const solo of [false, true]) {
    it(`leaves an enemy it cannot strike afloat and swims on, in ${solo ? 'deathmatch' : 'capture the flag'}`, () => {
      for (const [a, b] of [
        [ROLE.NINJA, ROLE.NINJA],
        [ROLE.HUNTER, ROLE.HUNTER],
        [ROLE.NINJA, ROLE.HUNTER],
      ]) {
        const two = [a, b].map((role, team) => ({
          id: team + 1,
          team,
          kit: KITS[role],
          state: body(team + 1, team, KITS[role], [4, LEVEL, 60 + 8 * team]),
          mind: new Bot(team + 1),
          /** Whether it has come out on the waded bed or the sand. */
          out: false,
        }));
        for (let k = 0; k < 20 * TICK_HZ; k++) {
          const inputs = two.map(me =>
            me.mind.think({
              me,
              others: two.filter(o => o !== me),
              flags: [home, home],
              world,
              kit: me.kit,
              solo,
            }),
          );
          two.forEach((me, n) => {
            move(me.state, { ...inputs[n], seq: k & 0xffff }, world, 0, [], me.kit);
            me.out ||= me.state.ground && me.state.x > 16;
          });
        }
        expect(two.map(me => me.out)).toEqual([true, true]);
      }
    });
  }
});
