// What Kazehime throws and blows, against the rules it is drawn from (shared/boss/kaze/): what one sees is what hits, and
// what one stands in shelters. And what the busiest frame costs, within what the nave's buffers have from the start.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { COVERS, DECK, FLOOR, SHRINES_AT } from '../../../shared/altar/data';
import { ALTAR } from '../../../shared/altar/level';
import { ACT, PHASE } from '../../../shared/boss/data';
import { DIVE, DRAFT, FEATHERS, GALE, GUST, THICK, WHEEL } from '../../../shared/boss/kaze/data';
import { cutOf, doorOff, gale, reachOf, stops } from '../../../shared/boss/kaze/gales';
import { sheltered } from '../../../shared/boss/kaze/wind';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Gale, KazeState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { kazeKit } from '../../kaze/kit';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { tailOf } from '../../render/buffers';
import type { Pieces } from '../../render/store';
import { setBoss } from '../../survival/look';
import { Verts } from '../../verts';
import { createBattle } from './battle';
import { HERSELF, JADE, LIFT, STEP } from './data';
import type { Told } from './track';

const ID = 7;
const [X, Y, Z] = [40, DECK, 100];
const EYE: Vec3 = [X - 12, Y + 1.6, Z + 3];
const world = build(ALTAR);
const shrines = SHRINES_AT.map((_, i) => ({ id: 61 + i, priest: i ? 71 + i : -1, hp: 24 }));

const told = (act: number, kaze: Partial<KazeState> = {}, over: object = {}, down = false): Told =>
  ({
    tick: 0,
    over: false,
    boss: {
      ...{ phase: PHASE.EYE, hp: 300, act, t: 30, foe: 1, posture: 0, strikes: [] },
      ...over,
      kaze: { round: 1, shrines: [], gales: [], drafts: [], ...kaze },
    },
    players: [
      { id: ID, x: X, y: Y + 5, z: Z, yaw: 0, hp: 1, down },
      { id: 1, x: X, y: Y, z: Z - 9, yaw: 0, hp: 10, down: false },
      ...SHRINES_AT.map(([x, z], i) => ({ id: 61 + i, x, y: Y, z, yaw: 0, hp: 24, shrine: true })),
    ],
  }) as unknown as Told;

/** What `s` draws `at` seconds after it is told, each frame between drawn too. */
const play = (s: Told | undefined, at = 0, battle = createBattle(world), from = 100, eye = EYE) => {
  let v: number[] = [];
  for (let t = 0; t <= at + 1e-9; t += 1 / 60) {
    const out = new Verts();
    battle(out, eye, from + t, s, {} as Pieces);
    v = Array.from(out.slice(0, out.length));
    expect(v.every(Number.isFinite)).toBe(true);
    expect(v.length % (3 * STRIDE)).toBe(0);
  }
  return Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
};
const off = (p: number[], x = X, z = Z) => Math.hypot(p[0] - x, p[2] - z);
const lying = (v: number[][]) => v.filter(p => p[1] < Y + LIFT + 10 * STEP);
const thrown = (kind: number, t: number, yaw = 0): Gale => ({
  ...gale(kind, X, Y + 1.6, Z, yaw),
  t,
});
const jade = (p: number[]) => [p[6], p[7], p[9]].every((c, i) => Math.abs(c - JADE[i]) < 1e-5);

/** Where whole blades are put, and with which kit it was before. */
let put: [number, readonly number[], number][] = [];
const kit = { ...kazeKit };
beforeEach(() => {
  put = [];
  setBoss(ID, 'kazehime');
  kazeKit.blade = ((_: unknown, kind: number, at: readonly number[], yaw: number) => {
    put.push([kind, [...at], yaw]);
  }) as unknown as typeof kazeKit.blade;
});
afterEach(() => {
  setBoss(undefined);
  Object.assign(kazeKit, { blade: undefined }, kit);
});

describe('what Kazehime throws and blows', () => {
  it('is drawn in her own fight alone', () => {
    const s = told(ACT.FIGHT, { eye: { x: X, z: Z, r: 11 } });
    expect(play(s).length).toBeGreaterThan(0);
    setBoss(ID, 'dreadnought');
    expect(play(s)).toEqual([]);
    setBoss(ID, 'kazehime');
    expect(play(undefined)).toEqual([]);
  });

  it('puts each blade at the rule’s reach along its ways', () => {
    for (const kind of [GALE.FLAT, GALE.EDGE, GALE.FAN]) {
      put = [];
      const t = cutOf(kind).wind + 12;
      play(told(ACT.FIGHT, { gales: [thrown(kind, t, 0.4)] }));
      expect(put.length).toBe(kind === GALE.FAN ? FEATHERS.n : 1);
      for (const [k, at, yaw] of put) {
        const r = reachOf(kind, t);
        expect(k).toBe(kind);
        expect(at[0]).toBeCloseTo(X - Math.sin(yaw) * r, 5);
        expect(at[2]).toBeCloseTo(Z - Math.cos(yaw) * r, 5);
      }
    }
  });

  it('draws no blade past a cover that stops it', () => {
    const [x0, z0, x1, z1] = COVERS[0];
    const [dx, dz] = [(x0 + x1) / 2 - X, (z0 + z1) / 2 - Z];
    const g = { ...thrown(GALE.EDGE, 0, Math.atan2(-dx, -dz)) };
    let [seen, hidden] = [0, 0];
    for (let t = cutOf(GALE.EDGE).wind; reachOf(GALE.EDGE, t) < cutOf(GALE.EDGE).range; t++) {
      put = [];
      play(told(ACT.FIGHT, { gales: [{ ...g, t }] }));
      const r = reachOf(GALE.EDGE, t);
      const [x, z] = [X - Math.sin(g.yaw) * r, Z - Math.cos(g.yaw) * r];
      const stopped = stops(world, { ...g, t }, Y, x, z);
      expect(put.length).toBe(stopped ? 0 : 1);
      if (stopped) {
        hidden++;
      } else {
        seen++;
      }
    }
    expect(Math.min(seen, hidden)).toBeGreaterThan(3);
  });

  it('opens the wheel at the rule’s doors, as high and at the radius it hurts', () => {
    const g = thrown(GALE.WHEEL, WHEEL.wind + 40, 0.7);
    const r = reachOf(GALE.WHEEL, g.t);
    const v = play(told(ACT.FIGHT, { gales: [g] })).filter(p => !jade(p));
    const ring = v.filter(p => Math.abs(off(p) - r) <= THICK + 1e-6 && p[1] > Y + 0.1);
    expect(ring.length).toBeGreaterThan(100);
    // Leaning at its top, the last blade by a door may hang over its edge, no more.
    const doors = ring.map(p => Math.abs(doorOff(g, Math.atan2(X - p[0], Z - p[2]))));
    expect(Math.min(...doors)).toBeGreaterThan(WHEEL.open / 2 - 0.09);
    expect(Math.max(...ring.map(p => p[1])) - Y).toBeCloseTo(WHEEL.h, 1);
  });

  it('draws the storm’s line at the rule’s radius, its wall outside', () => {
    const [x, z, r] = [X + 1, Z - 1, 9];
    // From inside: outside, arrows of its colour lead back.
    const eye: Vec3 = [X, Y + 1.6, Z];
    const v = play(told(ACT.FIGHT, { eye: { x, z, r } }), 0, undefined, 100, eye);
    const line = v.filter(jade).map(p => off(p, x, z));
    expect(Math.max(...line)).toBeLessThan(r + 0.03);
    expect(line.some(d => Math.abs(d - r) < 0.03)).toBe(true);
    const wall = v.filter(p => p[1] > Y + 0.6);
    expect(Math.min(...wall.map(p => off(p, x, z)))).toBeGreaterThan(r - 0.1);
  });

  it('makes its columns as wide as they lift', () => {
    const at = { x: X, z: Z + DRAFT.off };
    const v = play(told(ACT.FIGHT, { drafts: [{ ...at, t: DRAFT.wind + 20 }] }));
    const far = lying(v).map(p => off(p, at.x, at.z));
    expect(far.some(d => Math.abs(d - DRAFT.r) < 1e-4)).toBe(true);
    expect(Math.max(...far)).toBeLessThan(DRAFT.r + 0.05);
    expect(Math.max(...v.map(p => p[1])) - Y).toBeGreaterThan(DRAFT.top);
  });

  it('blows over nobody a cover shelters, and hatches that lee', () => {
    const yaw = 1.2;
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
    const s = told(ACT.GUST, { gust: { yaw, t: GUST.ticks } });
    const v = play(s, 0.5);
    const lee = lying(v).filter(jade);
    expect(lee.length).toBeGreaterThan(0);
    for (const p of lee) {
      // A step into the wind's way from its line, unless it is the end of one.
      const back = [p[0] - fx * 0.3, p[2] - fz * 0.3] as const;
      const on = (q: number) =>
        sheltered(world, { x: back[0] + fz * q, y: Y, z: back[1] - fx * q }, yaw);
      const [x0, z0, x1, z1] = FLOOR;
      if (back[0] > x0 && back[0] < x1 && back[1] > z0 && back[1] < z1) {
        expect(on(0) || on(0.35) || on(-0.35) || on(1) || on(-1)).toBe(true);
      }
    }
  });

  it('lays her dive’s lane as wide as it hurts', () => {
    const lane = { x: X, z: Z + 6, yaw: 0, run: 14 };
    const v = lying(play(told(ACT.DIVE_WIND, { lane }), 0.5));
    expect(Math.max(...v.map(p => Math.abs(p[0] - X)))).toBeCloseTo(DIVE.r, 1);
    expect(Math.min(...v.map(p => p[2]))).toBeCloseTo(lane.z - lane.run, 1);
  });

  it('binds each shrine that stands to her, and none that is broken', () => {
    const cords = (n: number) => {
      const up = shrines.map((q, i) => (i < n ? q : { id: -1, priest: -1, hp: 0 }));
      const v = play(told(ACT.FIGHT, { shrines: up }, { phase: PHASE.SUMMONING }), 0.05);
      return SHRINES_AT.map(([x, z]) => v.some(p => off(p, x, z) < 0.6 && p[1] > Y + 1.9));
    };
    expect(cords(3)).toEqual([true, true, true]);
    expect(cords(1)).toEqual([true, false, false]);
  });

  it('keeps its busiest frame, model and match over, in what the nave’s buffers start with', () => {
    const battle = createBattle(world);
    let [most, from] = [0, 200];
    const eye = { x: X, z: Z, r: 11 };
    const drafts = [-1, 1].map(k => ({ x: X, z: Z + k * DRAFT.off, t: 0 }));
    const gales = [
      ...Array.from({ length: 6 }, (_, i) => thrown(i % 3, 0, i)),
      thrown(GALE.WHEEL, 0),
      thrown(GALE.WHEEL, 0, 1),
    ];
    const gust = { yaw: 1, t: GUST.ticks + GUST.wind };
    const all = { eye, drafts, gales, gust, shrines };
    const acts: [Told, number][] = [
      [told(ACT.FIGHT, all), 2],
      [told(ACT.DIVE, { ...all, lane: { x: X, z: Z, yaw: 0, run: 14 } }), 1],
      [told(ACT.FALLEN, { ...all, shrines: [] }), 1],
      [told(ACT.RISE, { eye }), 1],
      [told(ACT.BROKEN, { eye }, {}, true), HERSELF.death.rays + 2],
    ];
    for (const [s, at] of acts) {
      for (let t = 0; t < at; t += 1 / 60) {
        const out = new Verts();
        const k = Math.round(t * TICK_HZ);
        battle(out, [X, Y + 1.6, Z + 14], from + t, { ...s, tick: k } as Told, {} as Pieces);
        most = Math.max(most, out.length);
      }
      from += at;
    }
    // 1.2 million floats are the match's own and her model's.
    expect(most).toBeLessThan(400_000);
    expect(most + 1_200_000).toBeLessThan(tailOf(ALTAR) / 4);
  });
});
