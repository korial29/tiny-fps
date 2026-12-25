// The Dictator's shell as it is drawn, from snapshots: a stone that breaks bursts once, the last one
// locks with the shock wave, the balls are where and when the rules have them, and out of his last
// phase nothing is drawn nor worked out.
import { describe, expect, it, vi } from 'vitest';
import { GATHER, ORB_R, RISE, RISE_SHOCK, SHELL_R } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import * as flights from '../../../shared/boss/flights';
import { BURST, burst, orbsOf } from '../../../shared/boss/orbs';
import { ROWS, STONES, WHOLE, stoneAt } from '../../../shared/boss/stones';
import { PALACE } from '../../../shared/palace/level';
import { SPOTS } from '../../../shared/palace/data';
import type { BossState, Burst } from '../../../shared/types';
import { build } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Draw, Pieces } from '../../render/store';
import { Verts } from '../../verts';
import { locksAt, tearsAt } from './blocks';
import { SHARDS, SIZES } from './data';
import { createShell } from './shell';
import { kitOf, warmShell } from './stone';

const EYE: Vec3 = [3, 1.7, 6];
const world = build(PALACE);
// Made as the palace's chunk makes them.
Array.from(warmShell([1, 3, 5]));
const kit = kitOf()!;
const boss = (o: Partial<BossState> = {}): BossState => ({
  ...{ phase: PHASE.SHELL, wave: 3, left: 0, hp: 200, act: ACT.ORBS, t: 400, foe: -1 },
  ...{ strikes: [], stones: WHOLE, bursts: [] },
  ...o,
});
/** A match's drawer fed a snapshot at the tick `t`: the frame's pieces and its glowing vertices. */
const stage = () => {
  const shell = createShell(world);
  return (t: number, b: BossState | undefined) => {
    const pieces: Pieces = [];
    const out = new Verts();
    shell.solids(pieces, t / 60, { tick: t & 0xffff, over: false, boss: b });
    shell.glows(out, EYE);
    const v = out.slice(0, out.length);
    expect(v.every(Number.isFinite)).toBe(true);
    expect(v.length % (3 * STRIDE)).toBe(0);
    for (const p of pieces) {
      expect([...p.q, ...p.t, p.k].every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...p.q)).toBeCloseTo(1, 1);
    }
    return { pieces, v };
  };
};
const of = (pieces: Pieces, lits: readonly { m: Draw['m'] }[]) =>
  pieces.filter(p => lits.some(l => l.m === p.m));

describe('the stones', () => {
  it('stand where the rules have them, all of them', () => {
    const { pieces } = stage()(1000, boss());
    const stones = of(pieces, kit.stones);
    expect(stones).toHaveLength(STONES);
    stones.forEach((d, k) => {
      const at = stoneAt(k, 1000);
      expect(d.t[0]).toBeCloseTo(SPOTS.arena[0] - Math.sin(at.yaw) * at.r, 1);
      expect(d.t[2]).toBeCloseTo(SPOTS.arena[2] - Math.cos(at.yaw) * at.r, 1);
    });
  });

  it('burst once each, and leave their hole', () => {
    const frame = stage();
    frame(1000, boss());
    const gone = WHOLE & ~(1 << 9);
    const seen: number[] = [];
    let hot = 0;
    for (let t = 1002; t < 1300; t += 2) {
      const { pieces } = frame(t, boss({ stones: gone }));
      expect(of(pieces, kit.stones)).toHaveLength(STONES - 1);
      hot += of(pieces, kit.hot).length;
      seen.push(of(pieces, kit.shards).length);
    }
    expect(hot).toBeGreaterThan(0);
    // Splinters once, for their life, and none again: one run of frames.
    const runs = seen.filter((n, i) => n > 0 && !(seen[i - 1] > 0)).length;
    expect(runs).toBe(1);
    expect(Math.max(...seen)).toBe(SHARDS.n);
    expect(seen.at(-1)).toBe(0);
  });

  it('do not burst for who joins once they are gone, nor as the next match starts', () => {
    const frame = stage();
    const late = frame(1000, boss({ stones: 0b111 }));
    expect(of(late.pieces, kit.shards)).toHaveLength(0);
    expect(of(late.pieces, kit.stones)).toHaveLength(3);
    frame(1002, boss({ phase: PHASE.THRONE }));
    const next = frame(1004, boss({ act: ACT.RISE, t: RISE }));
    expect(of(next.pieces, kit.shards)).toHaveLength(0);
  });

  it('all burst at the empty bar', () => {
    const frame = stage();
    frame(1000, boss());
    frame(1002, boss({ stones: 0, act: ACT.BROKEN, t: 700 }));
    const { pieces } = frame(1012, boss({ stones: 0, act: ACT.BROKEN, t: 700 }));
    expect(of(pieces, kit.stones)).toHaveLength(0);
    expect(of(pieces, kit.shards)).toHaveLength(STONES * SHARDS.last);
  });

  it('leave the splinters in flight on their way as the bar empties', () => {
    const [one, two] = [stage(), stage()];
    const gone = WHOLE & ~(1 << 9);
    const end = { stones: 0, act: ACT.BROKEN, t: 700 };
    for (const frame of [one, two]) {
      frame(1000, boss());
      frame(1002, boss({ stones: gone }));
      frame(1020, boss({ stones: gone }));
    }
    const were = of(one(1024, boss({ stones: gone })).pieces, kit.shards);
    const left = two(1024, boss(end)).pieces;
    const now = of(left, kit.shards).filter(d => were.some(w => w.t.every((x, i) => x === d.t[i])));
    expect(now).toHaveLength(SHARDS.n);
  });

  it('lock one after the other, the last with the shock wave', () => {
    expect(locksAt(STONES - 1)).toBe(RISE - RISE_SHOCK);
    for (let k = 0; k < STONES; k++) {
      expect(tearsAt(k) + 20).toBeLessThan(locksAt(k) - 15);
    }
    const frame = stage();
    let last = 0;
    for (let e = 0; e <= RISE - RISE_SHOCK; e += 2) {
      last = of(frame(1000 + e, boss({ act: ACT.RISE, t: RISE - e })).pieces, kit.stones).length;
    }
    expect(last).toBe(STONES);
  });
});

describe('the balls', () => {
  const told = (b: Burst, t: number): Burst => ({ ...b, t });
  it('are drawn where the rules have them, a wall stopping them where it stops the room', () => {
    const b = burst(BURST.RING, 0.4, 0, 2);
    const frame = stage();
    let v: number[] = [];
    for (let t = 0; t <= 120; t += 2) {
      v = frame(1000 + t, boss({ bursts: [told(b, t)] })).v;
    }
    const f = flights.flight(b);
    flights.fly(world, f, 120, SPOTS.arena);
    const up = orbsOf(b, 120, SPOTS.arena).filter((o, i) => o.s > 0 && !flights.stopped(f, i, 120));
    expect(up.length).toBeGreaterThan(20);
    for (const o of up) {
      const near = (at: number) =>
        Math.hypot(v[at] - o.x, v[at + 1] - o.y, v[at + 2] - o.z) < ORB_R * 0.2;
      expect(v.some((_, i) => i % STRIDE === 0 && near(i))).toBe(true);
    }
  });

  it('die out when the host takes them back, and the match over', () => {
    const b = burst(BURST.WAVE, 0, 0, 2);
    const frame = stage();
    for (let t = 0; t <= 60; t += 2) {
      frame(1000 + t, boss({ bursts: [told(b, t)] }));
    }
    const idle = stage()(1000, boss()).v.length;
    expect(frame(1062, boss()).v.length).toBeGreaterThan(idle);
    for (let t = 64; t < 90; t += 2) {
      frame(1000 + t, boss());
    }
    expect(frame(1090, boss()).v).toHaveLength(idle);
  });
});

describe('the costs', () => {
  it('draws and works out nothing out of his last phase', () => {
    const fly = vi.spyOn(flights, 'fly');
    const frame = stage();
    const bursts = [{ ...burst(BURST.SPIRAL, 0, 0, 1), t: 40 }];
    for (const phase of [PHASE.THRONE, PHASE.SABER, PHASE.STORM]) {
      const { pieces, v } = frame(1000, boss({ phase, bursts, stones: 3 }));
      expect([pieces.length, v.length]).toEqual([0, 0]);
    }
    expect(frame(1002, undefined).pieces).toEqual([]);
    expect(fly).not.toHaveBeenCalled();
  });

  it('keeps the shell under 25 000 vertices, and the most balls an attack throws under 40 000', () => {
    const sum = [...kit.stones.map(l => l.m), ...kit.rocks, ...kit.scars].reduce(
      (n, m) => n + m.count,
      0,
    );
    expect(sum).toBeLessThan(25000);
    // A spiral's balls all up as the rings after it come.
    const all: [Burst, number][] = [
      [burst(BURST.SPIRAL, 0, 0, 1), 0],
      ...[0, 1, 2, 3].map((k): [Burst, number] => [burst(BURST.RING, 0, 0, 2 * k), 220 + 51 * k]),
    ];
    const frame = stage();
    let most = 0;
    for (let t = 0; t < 420; t += 4) {
      const bursts = all.filter(([, at]) => t >= at).map(([b, at]) => told(b, t - at));
      most = Math.max(most, frame(1000 + t, boss({ bursts })).v.length / STRIDE);
    }
    process.stderr.write(`shell ${sum}, balls ${most}\n`);
    expect(most).toBeLessThan(40000);
  });

  const told = (b: Burst, t: number): Burst => ({ ...b, t });
  it('gathers its light and lets it all in before the warning', () => {
    const frame = stage();
    const at = (t: number) => frame(1000 + t, boss({ act: ACT.GATHER, t: GATHER - t })).v.length;
    let most = 0;
    for (let t = 0; t < GATHER - 30; t += 4) {
      most = Math.max(most, at(t));
    }
    expect(at(GATHER - 20)).toBeLessThan(most / 2);
  });
});

it('is drawn within the radius that keeps the bodies out', () => {
  ROWS.forEach(({ r }, k) => {
    const { w, h, d, lean } = SIZES[k];
    const out = r + (d / 2) * Math.cos(lean) + (h / 2) * Math.sin(Math.abs(lean));
    expect(Math.hypot(out, w / 2)).toBeLessThanOrEqual(SHELL_R);
  });
});
