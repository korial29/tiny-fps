// The drowned tunnel (drowned.data.ts) swum with the real physics, by each class; and its water nowhere else.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { swimTo } from '../../../test/swim';
import { createPredictor } from '../../client/play/predict';
import { SWIM_DEPTH, TICK_HZ } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { STILL } from '../physics';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, MODE } from '../types';
import type { Conn } from '../types';
import { waterAt } from '../water/pools';
import { build } from '../world';
import { LEVEL, SWUM } from './drowned.data';
import { NX, NZ, carving, spanAt } from './layout';
import { CAVES } from './level';
import { CELL, HALLS, ROCK } from './map.data';
import { CAVES_PLACES } from './places';
import { PART } from './types';

const w = build(CAVES);
const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });

describe('the drowned tunnel', () => {
  it.each(CLASSES)('is swum by a %s in 18 to 27 s, up onto the cavern’s floor', (_, role) => {
    const s = Sim.at(w);
    s.kit = KITS[role];
    s.put(...SWUM[0]);
    let wet = 0;
    for (const to of SWUM.slice(1)) {
      let k = 0;
      for (; k < 600 && Math.hypot(s.p.x - to[0], s.p.z - to[2]) > 0.6; k++) {
        const { yaw, pitch } = swimTo(s.p, to);
        s.step(KEY.FORWARD, yaw, pitch);
        wet += +(s.p.mode === MODE.SWIM);
      }
      expect(k, `to ${to}: at ${s.p.x} ${s.p.y} ${s.p.z}`).toBeLessThan(600);
    }
    s.settle();
    expect(s.p.mode).toBe(MODE.GROUND);
    expect(s.p.y).toBe(9);
    expect(wet / TICK_HZ).toBeGreaterThan(18);
    expect(wet / TICK_HZ).toBeLessThan(27);
  });

  it.each(CLASSES)('is left by its shore again by a %s who turns back', (_, role) => {
    const s = Sim.at(w);
    s.kit = KITS[role];
    s.put(-5, 4, -56, Math.PI / 2);
    s.until(p => p.ground && p.x < -8.6, KEY.FORWARD, Math.PI / 2, 600);
    expect(s.p.y).toBeCloseTo(8.75, 3);
  });

  it('has water in its own halls and ways alone, all of one piece', () => {
    const { air } = carving();
    const id = (x: number, z: number) =>
      Math.floor((z - ROCK.z[0]) / CELL) * NX + Math.floor((x - ROCK.x[0]) / CELL);
    // Where a body swims: the feet's level of the water over the floor.
    const under = (i: number) => {
      const level = waterAt(
        CAVES,
        ROCK.x[0] + ((i % NX) + 0.5) * CELL,
        ROCK.z[0] + (Math.floor(i / NX) + 0.5) * CELL,
      );
      return level === undefined ? [] : air[i].flatMap(([lo], n) => (lo < level ? [n] : []));
    };
    const all = new Set<string>();
    for (let i = 0; i < NX * NZ; i++) {
      under(i).forEach(n => all.add(`${i}:${n}`));
    }
    const [x, z] = HALLS.sump.at;
    const todo: [number, number][] = [[id(x, z), 0]];
    const seen = new Set<string>();
    while (todo.length) {
      const [i, n] = todo.pop()!;
      const key = `${i}:${n}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      for (const j of [i - 1, i + 1, i - NX, i + NX]) {
        for (const m of under(j)) {
          if (Math.min(air[i][n][1], air[j][m][1]) > Math.max(air[i][n][0], air[j][m][0])) {
            todo.push([j, m]);
          }
        }
      }
    }
    // The niches by the pool's shore are a hand under its level, a step up from it.
    const apart = [...all].filter(k => {
      const [i, n] = k.split(':').map(Number);
      return !seen.has(k) && air[i][n][0] < LEVEL - SWIM_DEPTH;
    });
    expect(apart.map(k => +k.split(':')[0]).map(i => [i % NX, Math.floor(i / NX)])).toEqual([]);
    expect(seen.size).toBeGreaterThan(800);
    for (const [a, y, b] of SWUM.slice(1, -2)) {
      expect(spanAt(a, y + 1, b), `${a} ${b}`).toBeTruthy();
    }
  });

  it('has no foe in wait in it, and stands between the river’s way back and the crystals’', () => {
    for (const { lairs } of CAVES_PLACES.ambushes) {
      for (const { at } of lairs) {
        expect(at[1] < (waterAt(CAVES, at[0], at[2]) ?? -Infinity), `${at}`).toBe(false);
      }
    }
    expect(CAVES_PLACES.parts[PART.RIVER].back[0]).toBeLessThan(SWUM[0][0]);
  });

  it('is foretold exactly by the page: down the pool and into the tunnel', () => {
    const room = new Room(
      { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.RIVER },
      CAVES,
    );
    const bins: ArrayBuffer[] = [];
    const conn: Conn = { send: d => typeof d !== 'string' && bins.push(d) };
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
    const me = room['peers'].get(conn)!.state;
    Object.assign(me, STILL, { x: -8.6, y: 8.75, z: -56, mode: MODE.GROUND, ground: true });
    room.tick();
    room.tick();
    const pred = createPredictor(w);
    pred.you(me.id, 0, ROLE.MARINE);
    pred.snapshot(decodeSnapshot(bins.at(-1)!)!, 0);
    bins.length = 0;
    const modes = new Set<number>();
    let next = 1;
    for (let k = 0; k < 480; k++) {
      const to = SWUM[next];
      next += Math.hypot(me.x - to[0], me.z - to[2]) < 0.8 ? 1 : 0;
      const i = { keys: KEY.FORWARD, ...swimTo(me, SWUM[next]) };
      room.receive(conn, encodeInput({ seq: k, ...i, view: room['ticks'] }));
      room.tick();
      pred.step(i, (k * 1000) / 60);
      modes.add(me.mode);
      // Each snapshot reaches him 6 ticks late.
      if (k > 6 && bins.length) {
        pred.snapshot(decodeSnapshot(bins.shift()!)!, (k * 1000) / 60);
      }
    }
    for (const b of bins) {
      pred.snapshot(decodeSnapshot(b)!, 9000);
    }
    expect(modes).toContain(MODE.SWIM);
    expect(me.x).toBeGreaterThan(8);
    const own = pred.me(1)!;
    const all = (p: typeof me) => [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.mode];
    expect(all(own)).toEqual(all(me));
  });
});
