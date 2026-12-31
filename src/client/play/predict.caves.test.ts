// The caves predicted (caves/): the player's page gives itself the weapons and the packs he walks onto on the
// same step as the host, loses them at a death and has them back with him, stops at the wall of eggs and in a cinematic,
// to the bit.
import { describe, expect, it } from 'vitest';
import { caves, cavesWorld, eggs } from '../../../test/caves';
import { put } from '../../../test/fort';
import { STEP as MS } from '../../../test/predict';
import { roster } from '../../../test/room';
import { LAND, SCENE_TICKS } from '../../shared/caves/data';
import { PART } from '../../shared/caves/types';
import type { CavesDef, Vec3 } from '../../shared/caves/types';
import { ROLE } from '../../shared/kit';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { setWeak } from '../../shared/weak';
import { BLOWS } from '../../shared/weak/data';
import { build } from '../../shared/world';
import { createPredictor } from './predict';

const ARMS = [
  'ammo',
  'mag',
  'side',
  'sideMag',
  'rifle',
  'clip',
  'nades',
  'flak',
  'shells',
  'rail',
  'rockets',
] as const;
const LAG = 6;
const pick = (p: PlayerState) =>
  JSON.stringify([
    p.x,
    p.y,
    p.z,
    p.vx,
    p.vz,
    p.hp,
    !!p.blade,
    !!p.wield,
    // -1 and absent both say he has not got it.
    ...ARMS.map(a => Math.max(0, p[a] ?? 0)),
  ]);

/** He runs north from z = `z`, at 5 HP; `at`: the host's step he dies at, `clear`: the wall of eggs falls at, `offer`: the third weapon is there from, `beat`: the last blow falls on the guards' chief at. */
const play = (
  role: number,
  n: number,
  z: number,
  { at = -1, clear = -1, offer = -1, beat = -1, over = {} as Partial<CavesDef>, part = 0 } = {},
) => {
  const { room, conn, man } = caves(over, role, part ? { escapeStep: part } : {});
  put(man, [0, 1, z]);
  man.state.hp = 5;
  const pred = createPredictor(build(cavesWorld(over)));
  pred.you(man.info.id, 0, role, new Map(roster(conn).players.map(p => [p.id, p.team])), 1);
  room.tick();
  const sent: ArrayBuffer[] = [];
  const mine: (string | undefined)[] = [];
  const differ: number[] = [];
  const scenes: number[] = [];
  let [seen, back] = [0, -1];
  for (let k = 0; k < n + LAG; k++) {
    sent.push(encodeInput(pred.step({ keys: KEY.FORWARD | KEY.BLADE, yaw: 0, pitch: 0 }, k * MS)));
    const own = pred.me(1);
    mine.push(own && pick(own));
    const j = k - LAG;
    if (j >= 0) {
      if (j === at) {
        room.harm(man, Infinity);
      }
      if (j === clear) {
        room.world.weak!.forEach((_, e) => setWeak(room.world, e, BLOWS.egg, true));
      }
      if (j === offer) {
        room.world.caves!.offered = true;
      }
      if (j === beat) {
        const chief = room.players().find(p => p.info.chief)!;
        chief.state.hp = 1;
        // From nobody: what the player does from off his ground is turned aside.
        room.harm(chief, 1);
      }
      const lay = man.state.down;
      room.receive(conn, sent[j]);
      room.tick();
      if (lay && !man.state.down) {
        back = j;
      }
      if (room.world.caves!.scene >= 0) {
        scenes.push(j);
      }
      if (mine[j] && pick(man.state) !== mine[j]) {
        differ.push(j);
      }
    } else {
      room.tick();
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * MS);
    }
  }
  return { room, man, differ, back, scenes };
};

describe('the caves predicted', () => {
  const NEWS = 2 * LAG + 4;

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'class %i carries the same as on the host through its finds, a death and a return',
    role => {
      const at = 420;
      const { room, man, differ, back } = play(role, 1300, 39, { at });
      const { found, part } = room.world.caves!;
      expect([found, part]).toEqual([3, PART.ASCENT]);
      expect(back).toBeGreaterThan(at);
      expect(man.state.down).toBe(0);
      // Only the steps the news of his death had not reached.
      expect(differ.filter(j => j < at || j > at + NEWS)).toEqual([]);
    },
  );

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'class %i takes the third weapon on the same step, once it is there',
    role => {
      const { finds } = cavesWorld().caves!;
      const over = {
        finds: [...finds, { kind: 'third' as const, at: [0, 1, 20] as Vec3, yaw: 0 }],
      };
      const missed = play(role, 420, 39, { over });
      expect(missed.room.world.caves!.found & 4).toBe(0);
      expect(missed.differ).toEqual([]);
      const { room, differ } = play(role, 420, 39, { over, offer: 20 });
      expect(room.world.caves!.found & 4).toBe(4);
      expect(differ).toEqual([]);
    },
  );

  it('takes a pack on the same step', () => {
    const { room, man, differ } = play(ROLE.MARINE, 260, 20, { part: PART.TUNNELS });
    expect(room.world.caves!.taken).toBeGreaterThan(0);
    expect(man.state.hp).toBeGreaterThan(5);
    expect(differ).toEqual([]);
  });

  it('takes those of the guards’ arena on the same step', () => {
    const supplies: CavesDef['supplies'] = [
      { kind: 'health', at: [0, 1, 36] },
      { kind: 'ammo', at: [0, 1, 25] },
    ];
    const { room, man, differ } = play(ROLE.MARINE, 260, 39, { over: { supplies } });
    expect(room.world.caves!.gone[0]).toBeGreaterThan(0);
    expect(man.state.hp).toBe(8);
    expect(differ).toEqual([]);
  });

  it('stops at the wall of eggs as on the host', () => {
    const { man, differ } = play(ROLE.MARINE, 300, 27, { over: { wall: eggs(PART.PIT) } });
    expect(man.state.z).toBeGreaterThan(21);
    expect(man.state.z).toBeLessThan(22);
    expect(differ).toEqual([]);
  });

  it('goes on as on the host once the wall is down', () => {
    const clear = 200;
    const over = { wall: eggs(PART.PIT) };
    const { man, differ } = play(ROLE.MARINE, 420, 27, { over, clear });
    expect(man.state.z).toBeLessThan(19);
    // Only the steps the news of it had not reached.
    expect(differ.filter(j => j < clear || j > clear + NEWS)).toEqual([]);
  });

  it('stands still through a cinematic, and goes on from there', () => {
    const over: Partial<CavesDef> = {
      scenes: [
        {
          kind: 'ceiling',
          part: PART.PIT,
          on: { min: [-50, 0, 25], max: [50, 5, 30] },
          path: [],
          camera: { at: [0, 4, 30], to: [0, 9, 20] },
        },
      ],
    };
    const { man, differ, scenes } = play(ROLE.MARINE, 700, 33, { over });
    expect(Math.abs(scenes.length - SCENE_TICKS.ceiling)).toBeLessThan(3);
    const [from, to] = [scenes[0], scenes.at(-1)!];
    expect(man.state.z).toBeLessThan(20);
    // The news of its start and of its end take their way to him.
    expect(differ.filter(j => j < from || (j > from + NEWS && j < to) || j > to + NEWS)).toEqual(
      [],
    );
  });

  it('stands still as the guards’ chief gets away, then runs into the wind of the ship that comes, as on the host', () => {
    const beat = 60;
    const over: Partial<CavesDef> = {
      ship: { at: [0, 1, -34], yaw: 0 },
      call: { min: [-50, 0, -20], max: [50, 5, -15] },
      ambushes: [
        {
          part: PART.ASCENT,
          on: { min: [-50, 0, -50], max: [50, 5, -10] },
          ...{ kind: 'guard', count: 1, every: 0, chief: true },
          lairs: [{ at: [40, 1, 20], yaw: 0, on: 'floor' }],
          arena: { at: [40, 1, 20], r: [9, 9] },
        },
      ],
      scenes: [
        {
          kind: 'escape',
          part: PART.ASCENT,
          on: { min: [-50, 0, -50], max: [50, 5, 50] },
          path: [[40, 1, 20]],
          camera: { at: [36, 3, 20], to: [40, 1, 20] },
        },
      ],
    };
    const { room, man, differ, scenes } = play(ROLE.MARINE, 1000, -12, { over, beat, part: 5 });
    expect([scenes[0], scenes.length]).toEqual([beat, SCENE_TICKS.escape]);
    expect(room.world.caves!.came).toBeGreaterThan(300);
    // Held at the wind's edge.
    expect(man.state.z).toBeGreaterThan(-26.01);
    expect(man.state.z).toBeLessThan(-24);
    const [from, to] = [scenes[0], scenes.at(-1)!];
    expect(differ.filter(j => j < from || (j > from + NEWS && j < to) || j > to + NEWS)).toEqual(
      [],
    );
  });

  it.each([ROLE.MARINE, ROLE.NINJA])(
    'holds class %i off the ship that lands as the host does',
    role => {
      const over: Partial<CavesDef> = {
        ship: { at: [0, 1, -34], yaw: 0 },
        call: { min: [-50, 0, -20], max: [50, 5, -15] },
      };
      const { room, man, differ } = play(role, LAND.OPEN - 20, -13, { over, part: PART.ASCENT });
      expect(room.world.caves!.called).toBe(true);
      // He runs into its wind and no further.
      expect(man.state.z).toBeLessThan(-25);
      expect(man.state.z).toBeGreaterThan(-26);
      expect(differ).toEqual([]);
      // Its ramp down, he goes on.
      const on = play(role, LAND.OPEN + 160, -13, { over, part: PART.ASCENT });
      expect(on.man.state.z).toBeLessThan(-34);
      expect(on.differ).toEqual([]);
    },
  );
});
