// The way out of the caves in the room (docs/CAVES.md "The way out"): the call once a match, the boarding that ends
// the danger, the ship's leaving, skipped or not, and the win told at the boarding; then the real level's last part.
import { describe, expect, it } from 'vitest';
import { act, across, ambush, caves, die, eggs, landed, walk } from '../../../../test/caves';
import { input, peer, roster } from '../../../../test/room';
import { toward } from '../../../../test/pilot';
import { LAND, SCENE_TICKS, SKIP_AFTER, WASH } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { onShip } from '../../caves/ship';
import { plus } from '../../caves/state';
import { PART } from '../../caves/types';
import type { CavesDef, SceneDef } from '../../caves/types';
import { ROLE } from '../../kit';
import { navOf, path } from '../../nav';
import { Room } from '../../room';
import { decodeSnapshot } from '../../protocol/decode';
import { KEY } from '../../types';
import type { Player } from '../shared';

const exit = { min: [-4, 0, -49], max: [4, 5, -45] } satisfies CavesDef['exit'];
const leave: SceneDef = {
  kind: 'leave',
  part: PART.ASCENT,
  on: exit,
  path: [[0, 1, -47]],
  camera: { at: [0, 5, -30], to: [0, 1, -47] },
};
const call = across(-39);
const last = (over: Partial<CavesDef> = {}) =>
  caves({ scenes: [leave], call, ...over }, 0, { escapeStep: PART.ASCENT });
const brood = (room: Room): Player[] => room.players().filter(p => p.bot);
const told = (conn: { texts: { t: string }[] }, t: string) =>
  conn.texts.filter(m => m.t === t).length;

describe('the way out of the caves', () => {
  it('calls him to the ship once a match, from the daylight on', () => {
    const { room, man } = last();
    walk(room, man, -20);
    expect(room.world.caves!.called).toBe(false);
    walk(room, man, -35);
    expect(room.ctf.wire().caves!.called).toBe(true);
    die(room, man);
    walk(room, man, -20);
    expect(room.world.caves!.called).toBe(true);
  });

  it('calls nobody whom the nest still holds', () => {
    const hold = eggs(PART.NEST);
    const { room, man } = caves({ call, wall: hold }, 0, { escapeStep: PART.NEST });
    walk(room, man, -5);
    walk(room, man, -35);
    expect(room.world.caves).toMatchObject({ part: PART.NEST, called: false });
  });

  it('ends the danger at the boarding: no brood, no acid, no blow while the ship leaves', () => {
    const { room, conn, man } = last({
      ambushes: [ambush({ part: PART.ASCENT, on: across(-39), kind: 'crawler' })],
    });
    walk(room, man, -35);
    expect(brood(room)).toHaveLength(3);
    man.state.hp = 1;
    landed(room);
    walk(room, man, -47);
    expect(brood(room)).toHaveLength(0);
    expect(room.balls).toHaveLength(0);
    expect(roster(conn).players).toHaveLength(1);
    expect(told(conn, 'aboard')).toBe(1);
    const { hp, x, z } = man.state;
    for (let k = 0; k < SCENE_TICKS.leave - 1; k++) {
      act(room, man);
      expect(room.ctf.over).toBe(false);
    }
    expect(brood(room)).toHaveLength(0);
    expect([man.state.hp, man.state.x, man.state.z]).toEqual([hp, x, z]);
    act(room, man);
    expect([room.ctf.over, room.ctf.survived]).toEqual([true, true]);
    expect([told(conn, 'aboard'), told(conn, 'end')]).toEqual([1, 1]);
    // His page stays on the clearing under the end screen.
    act(room, man, KEY.FORWARD);
    expect(room.world.caves).toMatchObject({ scene: 0, t: SCENE_TICKS.leave });
    expect(man.state.z).toBe(z);
  });

  it('is skipped by a new key, to the same end', () => {
    const { room, conn, man } = last();
    landed(room);
    walk(room, man, -47);
    for (let k = 0; k <= SKIP_AFTER; k++) {
      act(room, man);
    }
    expect(room.ctf.over).toBe(false);
    act(room, man, KEY.USE);
    expect([room.ctf.over, room.world.caves!.t]).toEqual([true, SCENE_TICKS.leave]);
    expect(conn.texts.find(m => m.t === 'end')).toMatchObject({ lost: false });
  });

  it('starts a new match with neither the call nor the ship gone', () => {
    const { room, man } = last();
    walk(room, man, -35);
    landed(room);
    walk(room, man, -47);
    for (let k = 0; k < 60 * 60 && room.world.caves!.scene >= 0; k++) {
      act(room, man);
    }
    act(room, man);
    expect(room.ctf.over).toBe(false);
    expect(room.world.caves).toMatchObject({
      part: PART.ASCENT,
      called: false,
      came: 0,
      scene: -1,
    });
  });

  it('takes nobody aboard before the ship is down with its ramp open, LAND.OPEN ticks from the call', () => {
    const { room, conn, man } = last();
    walk(room, man, -35);
    expect(room.world.caves).toMatchObject({ called: true, came: 0 });
    for (let k = 1; k < LAND.OPEN; k++) {
      walk(room, man, -47);
      expect(room.world.caves).toMatchObject({ came: k, scene: -1 });
    }
    expect(told(conn, 'aboard')).toBe(0);
    walk(room, man, -47);
    expect(told(conn, 'aboard')).toBe(1);
  });

  it('comes down whatever becomes of him, once a match, and is told so to a page that joins late', () => {
    const { room, conn, man } = last();
    walk(room, man, -35);
    die(room, man);
    const { came } = room.world.caves!;
    expect(came).toBeGreaterThan(100);
    const sent = decodeSnapshot(conn.bins.at(-1)!)!.caves!;
    expect(sent.called).toBe(true);
    expect(came - sent.came).toBeLessThan(4);
    // Called again from the same place: it goes on from where it is.
    for (let k = 0; k < LAND.LONG + 5; k++) {
      walk(room, man, -35);
    }
    expect(room.world.caves!.came).toBe(LAND.LONG);
  });
});

/** The guards of the clearing beaten: the ship is on its way. */
const beat = (room: Room): void => {
  const s = room.world.caves!;
  s.done = s.def.ambushes.reduce((n, a, i) => (a.kind === 'guard' ? plus(n, i) : n), s.done);
};

describe('the caves themselves', () => {
  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'take class %i from the ASCENT’s checkpoint to the end',
    role => {
      const room = new Room(
        { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
        CAVES,
      );
      const conn = peer();
      room.connect(conn);
      room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
      const [man] = room.humans();
      let seq = 1;
      const step = (keys = 0, yaw = man.state.yaw) => {
        man.state.hp = 100;
        room.receive(conn, input((seq = (seq + 1) & 0xffff), keys, yaw));
        room.tick();
      };
      const { ship, parts, call: zone } = CAVES.caves!;
      step(KEY.FORWARD);
      const [x, y, z] = parts[PART.ASCENT].back;
      expect(Math.hypot(man.state.x - x, man.state.z - z)).toBeLessThan(1);
      // Set down along the bots' way up to the light: nothing on it but what chases him.
      const mouth = [(zone.min[0] + zone.max[0]) / 2, 35, 51.6] as [number, number, number];
      for (const { to } of path(navOf(room.world), room.world, [x, y, z], mouth)) {
        Object.assign(man.state, { x: to[0], y: to[1], z: to[2], vx: 0, vy: 0, vz: 0 });
        Object.assign(man.state, { lock: 0, down: 0 });
        step();
      }
      expect(room.world.caves).toMatchObject({ part: PART.ASCENT, called: true });
      expect(brood(room).length).toBeGreaterThan(0);
      beat(room);
      // The run to the ship on his own feet.
      const lip = onShip(ship, [0, 0, 7.6]);
      const on = path(navOf(room.world), room.world, mouth, lip).map(leg => leg.to);
      for (const q of [...on, lip, parts[PART.ASCENT].goal]) {
        const far = () => Math.hypot(man.state.x - q[0], man.state.z - q[2]);
        for (let k = 0; k < 900 && far() > 0.4 && !told(conn, 'aboard'); k++) {
          step(KEY.FORWARD | KEY.SPRINT, toward(man.state.x, man.state.z, q[0], q[2]));
        }
      }
      expect(told(conn, 'aboard')).toBe(1);
      expect(brood(room)).toHaveLength(0);
      for (let k = 0; k <= SCENE_TICKS.leave; k++) {
        step();
      }
      expect([room.ctf.over, room.ctf.survived]).toEqual([true, true]);
    },
  );

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'keep class %i out from under the ship as it lands, however fast he comes, and let him in after',
    role => {
      const { ship, parts, call: zone } = CAVES.caves!;
      const first: number[] = [];
      // At a sprint, leaping, dashing, both.
      for (const more of [0, KEY.JUMP, KEY.DASH, KEY.DASH | KEY.JUMP]) {
        const room = new Room(
          { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: 5 },
          CAVES,
        );
        const conn = peer();
        room.connect(conn);
        room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
        const [man] = room.humans();
        let seq = 1;
        // Called, then already in the clearing as it comes down: it lands once he has fought there.
        const mid = (zone.min[0] + zone.max[0]) / 2;
        for (let k = 0; k < 120 && !room.world.caves!.called; k++) {
          Object.assign(man.state, { x: mid, y: 35.25, z: 51, vx: 0, vy: 0, vz: 0 });
          room.receive(conn, input((seq = (seq + 1) & 0xffff), KEY.FORWARD));
          room.tick();
        }
        expect(room.world.caves!.called).toBe(true);
        // Their scene played too: his run in is the ship's alone.
        room.ctf.caves!.played = CAVES.caves!.scenes.reduce((n, _, i) => plus(n, i), 0);
        beat(room);
        Object.assign(man.state, { x: 68, y: 35, z: 53.8, vx: 9, vy: 0, vz: 0 });
        const [bx, , bz] = parts[PART.ASCENT].goal;
        const lip = onShip(ship, [0, 0, 7.6]);
        let near = 0;
        let turned = false;
        for (let k = 0; k < 900 && !told(conn, 'aboard'); k++) {
          const { x, z } = man.state;
          turned ||= Math.hypot(x - lip[0], z - lip[2]) < 0.7;
          const yaw = turned ? toward(x, z, bx, bz) : toward(x, z, lip[0], lip[2]);
          man.state.hp = 100;
          const keys = KEY.FORWARD | KEY.SPRINT | (k % 2 && !turned ? more : 0);
          room.receive(conn, input((seq = (seq + 1) & 0xffff), keys, yaw));
          room.tick();
          const s = room.world.caves!;
          const off = Math.hypot(man.state.x - ship.at[0], man.state.z - ship.at[2]);
          if (s.called && s.came < LAND.OPEN) {
            // Held there for seconds he is at the edge itself, but for the rounding of his place.
            expect(off).toBeGreaterThan(WASH.R - 1e-3);
          }
          if (!near && s.called && off < WASH.R + 1) {
            near = s.came;
          }
        }
        expect(told(conn, 'aboard'), `more ${more}`).toBe(1);
        expect(room.world.caves!.came).toBeGreaterThanOrEqual(LAND.OPEN);
        first.push(near / 60);
      }
      process.stderr.write(`class ${role}: at its wind's edge ${first.map(v => v.toFixed(2))} s\n`);
    },
  );
});
