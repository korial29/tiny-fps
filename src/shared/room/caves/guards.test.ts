// The Dictator's guards before the ship (docs/CAVES.md "The way out"; the user, 2026-12-29: "we fight them, then the ship").
import { describe, expect, it } from 'vitest';
import { across, act, ambush, caves, die, walk } from '../../../../test/caves';
import { CHIEF, GUARD, SCENE_TICKS } from '../../caves/data';
import { PART } from '../../caves/types';
import type { Lair, SceneDef } from '../../caves/types';
import { ROLE } from '../../kit';
import type { Room } from '../../room';
import { isGuard } from '../../survival/crawler/kits';
import type { Player } from '../shared';

const at = (x: number, z: number): Lair => ({ at: [x, 1, z], yaw: 0, on: 'floor' });
const threat: SceneDef = {
  kind: 'threat',
  part: PART.ASCENT,
  on: across(-34),
  path: [[0, 1, -44]],
  camera: { at: [0, 3, -30], to: [0, 1, -44] },
  back: [5, 1, -25, 0],
};
const clearing = () =>
  caves(
    {
      scenes: [threat],
      call: across(-29),
      ambushes: [
        ambush({
          part: PART.ASCENT,
          on: { min: [-50, 0, -50], max: [50, 5, -20] },
          kind: 'guard',
          count: 6,
          chief: true,
          first: 2,
          lairs: [at(0, -38), at(8, -38), at(-8, -38), at(4, -42), at(-4, -42), at(0, -44)],
          arena: { at: [0, 1, -38], r: [40, 10] },
        }),
      ],
    },
    ROLE.MARINE,
    { escapeStep: PART.ASCENT },
  );
const guards = (room: Room): Player[] =>
  room.players().filter(p => isGuard(p.info) && !p.state.down);
const pass = (room: Room, man: Player): void => {
  // To its end, and the tick after it.
  for (let k = 0; k <= SCENE_TICKS.threat; k++) {
    act(room, man);
  }
};

describe("the Dictator's guards", () => {
  it('stand in their places before their scene and through it, still, and nothing hurts them', () => {
    const { room, man } = clearing();
    walk(room, man, -22);
    const up = guards(room);
    expect(up).toHaveLength(6);
    const at6 = () => up.map(({ state: { x, z, yaw } }) => [x, z, yaw]);
    const was = at6();
    for (let k = 0; k < 120; k++) {
      act(room, man);
    }
    up.forEach(g => expect(room.harm(g, 3, man)).toBe(false));
    room.boom([0, 2, -38], man.info.id, man.info.team);
    expect(at6()).toEqual(was);
    walk(room, man, -30);
    expect(room.world.caves!.scene).toBe(0);
    expect(at6()).toEqual(was);
    for (let k = 1; k < SCENE_TICKS.threat; k++) {
      act(room, man);
    }
    expect(at6()).toEqual(was);
    act(room, man);
    act(room, man);
    expect(room.ctf.caves!.joined!.size).toBe(2);
    for (const { state, info } of up) {
      expect(state.hp).toBe(info.chief ? CHIEF.hp.marine : GUARD.hp.marine);
      expect(state).toMatchObject({ blade: true, wield: true, halberd: true, ammo: -1 });
      // Of the marine's class, without his sabre nor its shield (the user, 2026-12-31).
      const kit = room.kit([...room['peers'].values()].find(q => q?.state === state)!);
      expect([kit.halberd, kit.sabre, kit.parry]).toEqual([true, false, 0]);
      expect([state.rifle ?? -1, state.nades ?? 0, state.armor ?? 0]).toEqual([-1, 0, 0]);
    }
  });

  it('keep the ship away until the last of them is down', () => {
    const { room, man } = clearing();
    walk(room, man, -22);
    walk(room, man, -30);
    pass(room, man);
    expect(room.world.caves).toMatchObject({ called: true, came: 0 });
    let fallen = 0;
    for (let k = 0; k < 600 && room.world.caves!.came === 0; k++) {
      man.state.hp = 8;
      // His men first, then their chief.
      const [g] = guards(room).sort((a, b) => +!!a.info.chief - +!!b.info.chief);
      if (g) {
        expect(!!g.info.chief).toBe(fallen === 5);
        expect(room.world.caves!.came).toBe(0);
        room.harm(g, Infinity);
        fallen++;
      }
      act(room, man);
    }
    expect(fallen).toBe(6);
    expect(room.world.caves!.came).toBeGreaterThan(0);
  });

  it('are all back after a death, without the scene, before he is from its place', () => {
    const { room, man } = clearing();
    walk(room, man, -30);
    pass(room, man);
    room.harm(guards(room)[0], Infinity);
    die(room, man);
    expect(room.world.caves!.scene).toBe(-1);
    expect(Math.abs(man.state.x - 5) + Math.abs(man.state.z + 25)).toBeLessThan(1);
    // Within two ticks, and they wait for him again.
    act(room, man);
    const up = guards(room);
    expect(up).toHaveLength(6);
    const chief = up.find(p => p.info.chief)!;
    expect(chief.state).toMatchObject({ x: 0, z: -38, hp: CHIEF.hp.marine });
    for (let k = 0; k < 120; k++) {
      act(room, man);
    }
    expect(room.ctf.caves!.joined).toBeUndefined();
    up.forEach(g => expect(room.harm(g, 3, man)).toBe(false));
    expect(room.world.caves!.came).toBe(0);
  });
});
