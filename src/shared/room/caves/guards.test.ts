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
  on: across(-39),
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
          lots: [3, 3],
          lairs: [at(0, -44), at(8, -44), at(-8, -44)],
          later: [at(40, -44), at(40, -40), at(40, -36)],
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
  it('come after their scene alone, three at once, a halberd in hand and nothing else', () => {
    const { room, man } = clearing();
    walk(room, man, -22);
    expect(guards(room)).toHaveLength(0);
    walk(room, man, -35);
    expect(room.world.caves!.scene).toBe(0);
    expect(guards(room)).toHaveLength(0);
    pass(room, man);
    const up = guards(room);
    expect(up).toHaveLength(3);
    for (const { state, info } of up) {
      expect(state.hp).toBe(info.chief ? CHIEF.hp.marine : GUARD.hp.marine);
      expect(state).toMatchObject({ blade: true, wield: true, halberd: true, ammo: -1 });
      expect([state.rifle ?? -1, state.nades ?? 0, state.armor ?? 0]).toEqual([-1, 0, 0]);
    }
  });

  it('keep the ship away until the last of them is down', () => {
    const { room, man } = clearing();
    walk(room, man, -22);
    walk(room, man, -35);
    pass(room, man);
    expect(room.world.caves).toMatchObject({ called: true, came: 0 });
    let fallen = 0;
    for (let k = 0; k < 600 && room.world.caves!.came === 0; k++) {
      man.state.hp = 8;
      // His men first, then their chief.
      const [g] = guards(room).sort((a, b) => +!!a.info.chief - +!!b.info.chief);
      if (g) {
        // The next come in from out of his sight, not where the scene had them.
        expect(fallen < 2 || !!g.info.chief || g.state.x > 20).toBe(true);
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
    walk(room, man, -35);
    pass(room, man);
    room.harm(guards(room)[0], Infinity);
    die(room, man);
    expect(room.world.caves!.scene).toBe(-1);
    expect(Math.abs(man.state.x - 5) + Math.abs(man.state.z + 25)).toBeLessThan(1);
    act(room, man);
    expect(guards(room)).toHaveLength(3);
    expect(room.world.caves!.came).toBe(0);
  });
});
