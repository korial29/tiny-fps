import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { fly, go } from '../../../test/routes';
import { CAMP, EDGE, FRAME, HOLD, LAYOUT } from '../beach';
import { PLAYER_H, SNAP_EVERY } from '../constants/core';
import { spawn } from '../physics';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput } from '../protocol/input';
import { ground } from '../relief';
import { Room } from '../room';
import { EV, FLAG, KEY, TEAM } from '../types';
import type { Conn, PlayerState, Snapshot } from '../types';
import {
  world,
  brushes,
  MID,
  meets,
  red,
  blue,
  inArea,
  GALLERY,
  HIGH,
  WING_DOWN,
  WING_UP,
  teams,
} from '../../../test/beach';

describe('LANDFALL, random play', () => {
  it('never puts a player in a brush, under the sand or out of the beach, whatever is pressed', () => {
    const inside = (p: PlayerState) =>
      brushes.some(
        b =>
          p.x > b.min[0] + 1e-3 &&
          p.x < b.max[0] - 1e-3 &&
          p.z > b.min[2] + 1e-3 &&
          p.z < b.max[2] - 1e-3 &&
          p.y > b.min[1] + 1e-3 &&
          p.y < b.max[1] - 1e-3,
      );
    let landed = 0;
    let wet = 0;
    // From four spawns, then from inside the hull: the hold, the gallery, the nose's and the tail's lower decks.
    for (const [seed, team, spawnAt, ...at] of [
      [1, 0, 0],
      [2, 0, 4],
      [3, 1, 7],
      [4, 1, 2],
      [5, 0, 0, 59, HOLD.floor, MID],
      [6, 1, 0, 70, 8.5, MID],
      [7, 0, 0, 93, 5.75, MID],
      [8, 1, 0, 30, 2.25, MID],
    ]) {
      let r = seed;
      const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
      const sim = new Sim(spawn(0, world, spawnAt, team), world);
      if (at.length) {
        sim.put(at[0], at[1], at[2]);
      }
      let keys = 0;
      let yaw = sim.p.yaw;
      let turn = 0;
      for (let k = 0; k < (at.length ? 6000 : 12000); k++) {
        if (k % 8 === 0) {
          keys =
            (rnd() < 0.85 ? 1 : 0) | (Math.floor(rnd() * 256) & ~1 & (rnd() < 0.5 ? 0xff : 0x1c));
          turn = (rnd() - 0.5) * 0.15;
          if (rnd() < 0.05) {
            yaw += (rnd() - 0.5) * 6;
          }
        }
        yaw += turn;
        const p = sim.step(keys, yaw);
        const label = `seed ${seed}, step ${k}: ${p.x}, ${p.y}, ${p.z}`;
        for (const v of [p.x, p.y, p.z, p.vx, p.vy, p.vz]) {
          expect(Number.isFinite(v), label).toBe(true);
        }
        expect(inside(p), label).toBe(false);
        expect(inArea(p), label).toBe(true);
        expect(p.y, label).toBeGreaterThanOrEqual(ground(world, p.x, p.z) - 1e-3);
        landed += p.ev & EV.LAND ? 1 : 0;
        wet += p.y < FRAME.water ? 1 : 0;
      }
    }
    expect(landed).toBeGreaterThan(50);
    expect(wet).toBeGreaterThan(0);
  });

  it('leaves no runner stuck on the wreck or in it: from every top a body stands on, a few seconds of running and jumping get him 4 m away', () => {
    const kinds = [
      'skin',
      'deck',
      'fairing',
      'crate',
      'wingpiece',
      'rail',
      'fallen',
      'frame',
      'heap',
    ];
    let tried = 0;
    for (const p of LAYOUT.pieces.filter(q => kinds.includes(q.kind))) {
      for (let x = p.min[0] + 0.2; x < Math.min(p.max[0], EDGE.east - 0.5); x += 2.9) {
        const z = (p.min[2] + p.max[2]) / 2;
        if (
          brushes.some(b => meets(b, x, p.max[1], z, PLAYER_H)) ||
          ground(world, x, z) > p.max[1]
        ) {
          continue;
        }
        tried++;
        let r = Math.round(x * 31 + z * 17 + p.max[1] * 7) + 1;
        const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
        const s = red().put(x, p.max[1], z, rnd() * 6.28);
        let yaw = s.p.yaw;
        let out = false;
        for (let k = 0; k < 1500 && !out; k++) {
          if (k % 40 === 0) {
            yaw = rnd() * 6.28;
          }
          const q = s.step(KEY.FORWARD | (rnd() < 0.08 ? KEY.JUMP : 0), yaw);
          out = Math.hypot(q.x - x, q.z - z) > 4 || (q.ev & EV.RESPAWN) !== 0;
        }
        expect(out, `from ${x}, ${p.max[1]}, ${z} on a ${p.kind}`).toBe(true);
      }
    }
    expect(tried).toBeGreaterThan(300);
  });
});

describe('LANDFALL, capture the flag, end to end through a room', () => {
  const peer = () => {
    const c: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && c.bins.push(d),
    };
    return c;
  };
  const snap = (c: { bins: ArrayBuffer[] }): Snapshot => decodeSnapshot(c.bins.at(-1)!)!;

  it("has red take the high road, take blue's flag by its hearth and carry it home through the gallery to score", () => {
    const room = new Room({ map: 'landfall' });
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'Ann' }));
    for (let k = 0; k < SNAP_EVERY; k++) {
      room.tick();
    }
    // Fly it on a sim from the spawn the room gave, then send the room the same inputs.
    const me = snap(c).players[0];
    const n = teams[0].spawns.findIndex(([x, , z]) => x === me.x && z === me.z);
    expect(n).toBeGreaterThanOrEqual(0);
    const s = red(n);
    const base = teams[1].base;
    const there = [...HIGH, go(base[0], base[2] + 3, CAMP), go(base[0], base[2], base[1], false)];
    expect(fly(s, there).failed).toBeUndefined();
    const carried = s.inputs.length;
    const home = teams[0].base;
    const back = [
      go(base[0], base[2] + 3, CAMP),
      ...blue([...WING_UP.slice(1), ...GALLERY]),
      GALLERY[0],
      go(62, 136, 8.5),
      ...WING_DOWN,
      go(home[0], home[2] - 3, CAMP),
      go(home[0], home[2], home[1], false),
    ];
    expect(fly(s, back).failed).toBeUndefined();

    let took = false;
    let dropped = false;
    for (const [k, step] of s.inputs.entries()) {
      room.receive(c, encodeInput({ seq: k & 0xffff, ...step }));
      room.tick();
      if (k === carried) {
        for (let j = 0; j < SNAP_EVERY; j++) {
          room.tick();
        }
        const f = snap(c).flags[TEAM.BLUE];
        took = f.state === FLAG.CARRIED && f.by === 0;
      }
      dropped ||= snap(c).flags.some(f => f.state === FLAG.DROPPED);
    }
    expect(took).toBe(true);
    expect(dropped).toBe(false);
    for (let j = 0; j < SNAP_EVERY; j++) {
      room.tick();
    }
    const end = snap(c);
    // The room and the sim stand in the same place, and the capture is scored.
    expect(end.players[0].x).toBe(Math.fround(s.p.x));
    expect(end.players[0].z).toBe(Math.fround(s.p.z));
    expect(end.score).toEqual([1, 0]);
    expect(end.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
  });
});
