// The kusarigama as a grapple (grapple.ts, physics/tow.ts, room/hook.ts): what it catches, the pull,
// its limits, and the host and the predicting client in step through all of it.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { createPredictor } from '../../client/play/predict';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import { MAPS } from '../maps';
import { STILL, spawn, stumble } from '../physics';
import { encodeInput } from '../protocol/input';
import { decodeSnapshot } from '../protocol/decode';
import { Room } from '../room';
import { FLAG, KEY, MODE, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { Brush, World, WorldDef } from '../world';
import { GRAPPLE, HOOK_RANGE, HOOK_WIND, TOW_OUT } from './constants';
import { anchor, grappling } from './grapple';

const { SPECIAL, RAIL, BLADE, FORWARD, JUMP, CROUCH, FIRE } = KEY;
const NINJA = KITS[ROLE.NINJA];
/** Facing +x. */
const EAST = -Math.PI / 2;
const box = (min: Brush['min'], max: Brush['max']): Brush => ({
  min,
  max,
  top: TEX.TILE,
  side: TEX.BRICK,
});
const arena = (...more: Brush[]): WorldDef => ({
  brushes: [box([-100, -5, -100], [100, 1, 100]), ...more],
  teams: [
    { ...duo([[0, 1, 0, EAST]])[0], base: [-60, 1, 4] },
    { ...duo([[40, 1, 30, EAST]])[1], base: [60, 1, 4] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
/** A wall `x` m to the east, `top` m over the floor. */
const wall = (x: number, top = 30) => box([x, 1, -20], [x + 4, 1 + top, 20]);

const ninja = (w: World, at: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(0, w, 0, 0, NINJA), { rail: 0, cap: 1 }, at);
const go = (p: PlayerState, w: World, keys: number, pitch = 0.3, yaw = EAST) =>
  step(p, { seq: 0, keys, yaw, pitch }, w, 0, true, [], NINJA);
/** Throws, then steps with `keys` until the mode is `mode`, `most` steps at most: whether it was. */
const until = (
  p: PlayerState,
  w: World,
  mode: number,
  pitch = 0.3,
  keys: number = RAIL,
  most = 150,
) => {
  for (let k = 0; k < most && p.mode !== mode; k++) {
    go(p, w, keys | (k ? 0 : SPECIAL), pitch);
  }
  return p.mode === mode;
};

describe('the grapple', () => {
  it('pulls him to the wall, holds him there half a second and drops him', () => {
    const w = build(arena(wall(12)));
    const p = ninja(w);
    expect(until(p, w, MODE.TOW, 0.6)).toBe(true);
    let fast = 0;
    while (p.mode === MODE.TOW) {
      go(p, w, RAIL, 0.6);
      fast = Math.max(fast, Math.hypot(p.vx, p.vy, p.vz));
    }
    expect(fast).toBeCloseTo(GRAPPLE.speed, 3);
    expect(p.mode).toBe(MODE.DANGLE);
    expect(p.x).toBeCloseTo(12 - 0.4, 1);
    expect(p.y).toBeCloseTo(p.biteY! - GRAPPLE.arms, 1);
    let n = 0;
    while (p.mode === MODE.DANGLE) {
      go(p, w, RAIL, 0.6);
      n++;
    }
    expect([n, p.mode]).toEqual([GRAPPLE.hang + 1, MODE.AIR]);
    while (p.mode === MODE.AIR) {
      go(p, w, RAIL, 0.6);
    }
    expect(p.y).toBe(1);
  });

  it('takes hold of the ledge near an edge, and climbs it', () => {
    const w = build(arena(wall(10, 8)));
    for (const pitch of [0.5, 0.53, 0.56]) {
      const p = ninja(w);
      expect(until(p, w, MODE.HANG, pitch), `${pitch}`).toBe(true);
      expect(until(p, w, MODE.GROUND, pitch, RAIL | FORWARD)).toBe(true);
      expect(p.y).toBe(9);
    }
  });

  it('lands him on a roof it caught, across a gap and down', () => {
    const def = arena();
    def.brushes = [box([-9, -5, -9], [3, 1, 9]), box([8, -5, -9], [30, -1, 9])];
    const w = build(def);
    const p = ninja(w);
    expect(until(p, w, MODE.TOW, -0.3)).toBe(true);
    while (p.mode === MODE.TOW) {
      go(p, w, RAIL, -0.3);
    }
    expect([p.mode, p.y]).toEqual([MODE.GROUND, -1]);
    expect(Math.hypot(p.x - p.biteX!, p.z - p.biteZ!)).toBeLessThan(0.7);
  });

  it('never takes him through a wall that stands between his body and the point', () => {
    // A low wall he sees over, and a lintel over his head.
    const w = build(
      arena(wall(14), box([6, 1, -9], [6.2, 2.4, 9]), box([9, 4, -9], [9.3, 4.4, 9])),
    );
    const p = ninja(w);
    until(p, w, MODE.TOW, 0.1);
    const solid = w.def.brushes;
    for (let k = 0; k < 120; k++) {
      go(p, w, RAIL, 0.1);
      const inside = solid.some(
        ({ min, max }) =>
          p.x > min[0] - 0.39 &&
          p.x < max[0] + 0.39 &&
          Math.abs(p.z) < 9 &&
          p.y + 0.51 < max[1] &&
          p.y + 1.78 > min[1],
      );
      expect(inside, `${k}: ${p.x} ${p.y}`).toBe(false);
    }
  });
});

describe('the grapple’s limits', () => {
  it('reaches a wall 18 m away, not one further', () => {
    for (const [x, at] of [
      [GRAPPLE.range - 0.1, TOW_OUT],
      [GRAPPLE.range + 0.1, 0],
    ]) {
      const w = build(arena(wall(x)));
      const p = ninja(w);
      for (let k = 0; k <= HOOK_WIND; k++) {
        go(p, w, RAIL | (k ? 0 : SPECIAL), 0);
      }
      expect(p.tow).toBe(at);
    }
  });

  it('waits 3 to 4 s between two pulls, SPECIAL held', () => {
    const w = build(arena(wall(8)));
    const p = ninja(w);
    const at: number[] = [];
    for (let k = 0, was = 0; k < 1000; k++) {
      go(p, w, RAIL | SPECIAL, 0.6);
      if (p.mode === MODE.TOW && was !== MODE.TOW) {
        at.push(k);
      }
      was = p.mode;
    }
    expect(at.length).toBeGreaterThan(2);
    for (let n = 1; n < at.length; n++) {
      expect((at[n] - at[n - 1]) / 60).toBeGreaterThanOrEqual(3);
      // Held, the throw that comes a moment too soon is lost, and the next is 2 s later.
      expect((at[n] - at[n - 1]) / 60).toBeLessThan(6);
    }
    Object.assign(p, STILL, { x: 0, y: 1, z: 0, rail: 0, cap: 1, tow: 1 });
    go(p, w, RAIL, 0.6);
    expect([p.tow, GRAPPLE.cool]).toEqual([0, 210]);
  });

  it('takes two throws at least up a tower of 26 m, jumps before and after the first included', () => {
    const w = build(arena(wall(3, 26)));
    let best = 0;
    // Both jumps before the throw, one kept for after, or none; let go at each tick of the pull and
    // the hang, or never; every pitch that catches high.
    for (const [first, second] of [
      [-1, -1],
      [0, -1],
      [0, 14],
      [0, 26],
      [0, 34],
    ]) {
      for (let click = 0; click < 50; click += 4) {
        for (const pitch of [1.35, 1.4, 1.45, 1.5]) {
          for (let off = 0; off < 100; off += 6) {
            const p = ninja(w);
            let pull = -1;
            for (let k = 0; k < 260; k++) {
              pull = p.mode === MODE.TOW || pull >= 0 ? pull + 1 : -1;
              const jump = k === first || k === second || pull === off || pull === off + 26;
              const keys = RAIL | (k === click ? SPECIAL : 0) | (jump ? JUMP : 0);
              go(p, w, keys | (pull > 0 ? FORWARD : 0), pitch);
              best = Math.max(best, p.y);
              if (p.ground && k > 90) {
                break;
              }
            }
          }
        }
      }
    }
    // Feet over the floor: the pull was worth it, the roof was not reached.
    expect(best - 1).toBeGreaterThan(18);
    expect(best - 1).toBeLessThan(26);
  });

  it('leaves no air jump, but for a ledge or a landing', () => {
    const w = build(arena(wall(12)));
    const p = ninja(w);
    Object.assign(p, { y: 9, mode: MODE.AIR });
    expect(until(p, w, MODE.DANGLE, 0.6)).toBe(true);
    expect(p.jumps).toBe(0);
  });

  it('catches nothing with a flag, and a flag taken ends the pull', () => {
    const w = build(arena(wall(12)));
    const p = ninja(w, { laden: true });
    expect(until(p, w, MODE.TOW)).toBe(false);
    const q = ninja(w);
    until(q, w, MODE.TOW);
    q.laden = true;
    go(q, w, RAIL);
    expect(q.mode).toBe(MODE.AIR);
  });

  it('ends on a jump, with some of the speed, on a crouch, a swap, a stumble and a down', () => {
    const w = build(arena(wall(16)));
    const towed = () => {
      const p = ninja(w);
      until(p, w, MODE.TOW);
      for (let k = 0; k < 10; k++) {
        go(p, w, RAIL);
      }
      expect(p.mode).toBe(MODE.TOW);
      return p;
    };
    const p = towed();
    go(p, w, RAIL | JUMP);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.vx).toBeGreaterThan(8);
    expect([p.vy >= GRAPPLE.hop, p.vy <= GRAPPLE.up]).toEqual([true, true]);
    for (const keys of [RAIL | CROUCH, BLADE]) {
      const q = towed();
      go(q, w, keys);
      expect(q.mode).toBe(MODE.AIR);
    }
    const hit = towed();
    stumble(hit, 0, 1);
    go(hit, w, RAIL);
    expect(grappling(hit)).toBe(false);
    const dead = towed();
    dead.down = 60;
    go(dead, w, RAIL);
    expect(grappling(dead)).toBe(false);
  });

  it('holds on no floor he is over, no slick wall, no door and nothing by the kill floor', () => {
    const at = (def: WorldDef, pitch: number, doors = false) => {
      const w = build(def);
      if (doors) {
        w.doors = [{ open: 0, wait: 0 }];
      }
      const p = ninja(w, { yaw: EAST, pitch });
      anchor(p, w);
      return p.tow;
    };
    expect(at(arena(wall(9)), 0)).toBe(TOW_OUT);
    expect(at(arena(wall(9)), -0.4)).toBe(0);
    expect(at(arena({ ...wall(9), slick: true }), 0)).toBe(0);
    const door = { ...arena(wall(9)), doors: [{ min: [5, 1, -2], max: [5.2, 4, 2] }] } as WorldDef;
    expect(at(door, 0, true)).toBe(0);
    const low = {
      ...arena(),
      brushes: [box([-2, -30, -2], [2, 1, 2]), box([9, -40, -9], [20, 1, 9])],
    };
    expect(at(low, 0 - 0.2)).toBe(TOW_OUT);
    expect(at({ ...low, floor: -1.5 }, -0.3)).toBe(0);
  });

  it('holds on none of the walls that close the maps, nor on the pieces over the play space', () => {
    const bar: [string, Partial<PlayerState>][] = [
      // Highline's mast; Landfall's forest and its headland; Seraphfall's crown, tail and end walls and its crest.
      ['highline', { x: 75, y: 14.5, z: 108.4, yaw: Math.PI / 2 }],
      ['landfall', { x: 90, y: 4, z: 30, yaw: EAST }],
      ['landfall', { x: 92, y: 30, z: 255, yaw: Math.PI }],
      ['seraphfall', { x: 78, y: 40, z: 100, yaw: EAST }],
      ['seraphfall', { x: 4, y: 40, z: 100, yaw: Math.PI / 2 }],
      ['seraphfall', { x: 30, y: 40, z: 190, yaw: Math.PI }],
      ['seraphfall', { x: 66, y: 30, z: 104, yaw: 0 }],
    ];
    for (const [map, at] of bar) {
      const w = build(MAPS[map]);
      const p = ninja(w, { ...at, pitch: 0 });
      anchor(p, w);
      expect(p.tow, `${map} ${JSON.stringify(at)}`).toBe(0);
      // The same wall, neither slick nor a bound (Brush.sheer), would hold.
      const brushes = MAPS[map].brushes.map(b => ({ ...b, slick: false, sheer: false }));
      anchor(p, build({ ...MAPS[map], brushes }));
      expect(p.tow, `${map} ${JSON.stringify(at)}`).toBe(TOW_OUT);
    }
  });
});

describe('the grapple through the room', () => {
  /** A ninja at the middle, his client `lag` ticks away each way, and a foe `at`. */
  const play = (def: WorldDef, lag: number, at: Partial<PlayerState> = {}) => {
    const room = new Room({}, def);
    const bins: ArrayBuffer[] = [];
    const conns: Conn[] = [
      { send: d => typeof d !== 'string' && bins.push(d) },
      { send: () => {} },
    ];
    const [p, foe] = conns.map((c, k) => {
      room.connect(c);
      room.receive(
        c,
        JSON.stringify({ t: 'join', name: `p${k}`, role: k ? ROLE.MARINE : ROLE.NINJA }),
      );
      return room['peers'].get(c)!.state;
    });
    Object.assign(p, STILL, { x: 0, y: 1, z: 0, rail: 0, cap: 1, ground: true });
    Object.assign(foe, STILL, { x: 40, y: 1, z: 30, ground: true, armor: 0, ...at });
    const pred = createPredictor(build(def));
    pred.you(p.id, 0, ROLE.NINJA);
    while (bins.length < 1) {
      room.tick();
    }
    pred.snapshot(decodeSnapshot(bins.splice(0).at(-1)!)!, 0);
    const up: ArrayBuffer[] = [];
    const down: ArrayBuffer[][] = [];
    /** What the client saw after each input, and the host. */
    const seen: string[] = [];
    const real: string[] = [];
    const powers = new Set<number>();
    const show = (s: PlayerState) =>
      [s.x, s.y, s.z, s.vx, s.vy, s.vz].map(Math.fround).join() +
      ` ${s.mode} ${s.t} ${s.tow} ${s.jumps} ${s.edge}`;
    const tick = (keys: number, pitch: number) => {
      const k = seen.length;
      const i = pred.step({ keys, yaw: EAST, pitch }, (k * 1000) / 60);
      seen.push(show(pred.me(1)!));
      up.push(encodeInput(i));
      if (up.length > lag) {
        room.receive(conns[0], up.shift()!);
        real.push(show(p));
      }
      room.receive(conns[1], encodeInput({ seq: k, keys: 0, yaw: -EAST, pitch: 0 }));
      room.tick();
      room['balls'].forEach(b => powers.add(b.power!));
      down.push(bins.splice(0));
      if (down.length > lag) {
        down.shift()!.forEach(b => pred.snapshot(decodeSnapshot(b)!, (k * 1000) / 60));
      }
    };
    return { room, p, foe, tick, seen, real, powers };
  };

  it('moves the own player exactly as the host does under every lag: a whole pull, a jump out of it, a ledge', () => {
    const runs: [string, WorldDef, number, (k: number) => number, number][] = [
      ['a pull, the hang and the fall', arena(wall(12)), 0.6, () => 0, MODE.DANGLE],
      ['a jump out', arena(wall(14)), 0.5, k => (k === 60 ? JUMP : 0), MODE.TOW],
      ['a jump off the hang', arena(wall(9)), 0.6, k => (k === 72 ? JUMP : 0), MODE.DANGLE],
      ['a ledge', arena(wall(10, 8)), 0.56, k => (k > 70 ? FORWARD : 0), MODE.CLIMB],
      ['a run and a throw in the air', arena(wall(20)), 0.4, k => (k < 90 ? FORWARD : 0), MODE.TOW],
    ];
    for (const [name, def, pitch, keys, mode] of runs) {
      for (const lag of [0, 1, 3, 7, 12]) {
        const g = play(def, lag);
        const start = mode === MODE.TOW && name.startsWith('a run') ? 40 : 2;
        const jump = start > 2 ? (k: number) => (k === 45 ? JUMP : 0) : () => 0;
        for (let k = 0; k < 240; k++) {
          g.tick(RAIL | keys(k) | jump(k) | (k === start ? SPECIAL : 0), pitch);
        }
        const n = g.real.length;
        expect(n).toBe(240 - lag);
        expect(g.seen.slice(0, n), `${name}, lag ${lag}`).toEqual(g.real);
        expect(
          g.real.some(s => +s.split(' ')[1] === mode),
          `${name}, lag ${lag}`,
        ).toBe(true);
      }
    }
  });

  it('still hooks a foe within 12 m, with a wall behind him, and leaves the ninja where he is', () => {
    const g = play(arena(wall(14)), 0, { x: 9, z: 0, yaw: -EAST });
    const hp = g.foe.hp;
    for (let k = 0; k < 100; k++) {
      g.tick(RAIL | (k ? 0 : SPECIAL), 0);
    }
    expect(g.foe.hp).toBeLessThan(hp);
    expect([g.p.x, g.p.tow]).toEqual([0, 0]);
    expect(Math.hypot(g.foe.x, g.foe.z)).toBeLessThan(3);
  });

  it('hooks no foe past 12 m: the chain goes on to the wall', () => {
    const g = play(arena(wall(17)), 0, { x: HOOK_RANGE + 2, z: 0, yaw: -EAST });
    const hp = g.foe.hp;
    for (let k = 0; k < 60; k++) {
      g.tick(RAIL | (k ? 0 : SPECIAL), 0.2);
    }
    expect([g.foe.hp, g.foe.stun]).toEqual([hp, 0]);
    expect(g.p.mode).toBe(MODE.TOW);
  });

  it('keeps the chain on the wall while he is on it, then brings it back', () => {
    const g = play(arena(wall(12)), 0);
    for (let k = 0; k < 240; k++) {
      g.tick(RAIL | (k ? 0 : SPECIAL), 0.6);
      if (g.p.mode === MODE.DANGLE) {
        const [b] = g.room['balls'];
        expect([b.x, b.y, b.z]).toEqual([g.p.biteX, g.p.biteY, g.p.biteZ]);
      }
    }
    expect([...g.powers]).toEqual([15, 21, 20]);
    expect(g.room['balls']).toEqual([]);
  });

  it('tells the room’s carriers, whom a flag taken takes off the chain', () => {
    const g = play(arena(wall(16)), 0);
    for (let k = 0; g.p.mode !== MODE.TOW; k++) {
      g.tick(RAIL | (k ? 0 : SPECIAL), 0.3);
    }
    Object.assign(g.room['ctf'].flags[1], { state: FLAG.CARRIED, by: g.p.id });
    g.tick(RAIL, 0.3);
    expect(g.p.laden).toBe(true);
    g.tick(RAIL | FIRE, 0.3);
    expect(g.p.mode).toBe(MODE.AIR);
  });
});
