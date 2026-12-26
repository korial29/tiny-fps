// What the Dreadnought fires, against the rules it is drawn from (shared/boss/dread/data.ts): what one sees is what hits.
// And what the busiest frame costs, within what the yard's buffers have from the start.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { BEAM, GUN, MISSILES, PLATE, RAM, SLAM, STOMP } from '../../../shared/boss/dread/data';
import { ringR } from '../../../shared/boss/dread/ring';
import { build, ray } from '../../../shared/world';
import { DECK, DREAD_AT } from '../../../shared/yard/data';
import { YARD } from '../../../shared/yard/level';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { tailOf } from '../../render/buffers';
import { setBoss } from '../../survival/look';
import { Verts } from '../../verts';
import { createBattle } from './battle';
import { reaches } from './beam';
import { DEATH, LASER, LIFT } from './data';
import type { Told } from './track';

const ID = 7;
const [X, Y, Z] = [DREAD_AT[0], DECK, DREAD_AT[1]];
const EYE: Vec3 = [X, Y + 1.6, Z + 12];
const world = build(YARD);

type Boss = NonNullable<Told['boss']>;
const told = (
  act: number,
  over: Partial<Omit<Boss, 'dread'>> = {},
  dread: Partial<NonNullable<Boss['dread']>> = {},
  down = false,
): Told =>
  ({
    tick: 0,
    over: false,
    boss: {
      ...{ phase: PHASE.CORE, hp: 300, act, t: 30, foe: 1, posture: 0, strikes: [] },
      ...over,
      dread: { heat: 0, line: 0, arc: 0, twin: false, rings: [], ...dread },
    },
    players: [
      { id: ID, x: X, y: Y, z: Z, yaw: 0, hp: 1, down },
      { id: 1, x: X, y: Y, z: Z - 9, yaw: 0, hp: 10, down: false },
    ],
  }) as unknown as Told;

/** What `at` seconds after `s` is told, each frame between drawn too. */
const play = (s: Told | undefined, at = 0.1, battle = createBattle(world), from = 100) => {
  let v: number[] = [];
  for (let t = 0; t <= at + 1e-9; t += 1 / 60) {
    const out = new Verts();
    battle(out, EYE, from + t, s);
    v = Array.from(out.slice(0, out.length));
    expect(v.every(Number.isFinite)).toBe(true);
    expect(v.length % (3 * STRIDE)).toBe(0);
  }
  return Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
};
const off = (p: number[]) => Math.hypot(p[0] - X, p[2] - Z);
/** Those lying on the floor. */
const lying = (v: number[][]) => v.filter(p => p[1] < Y + 2 * LIFT + 0.02);

beforeEach(() => setBoss(ID, 'dreadnought'));
afterEach(() => setBoss(undefined));

describe('what the Dreadnought fires', () => {
  it('is drawn in its own fight alone', () => {
    const s = told(ACT.BEAM, {}, { arc: 5 });
    expect(play(s).length).toBeGreaterThan(0);
    setBoss(ID, 'dictator');
    expect(play(s)).toEqual([]);
    setBoss(ID, 'dreadnought');
    expect(play(undefined)).toEqual([]);
  });

  it('shines its laser at the rule’s height and way, up to the wall that stops it', () => {
    for (const line of [0, 1, 2.2, 3.6, 5]) {
      const far = reaches(world, X, Y, Z, line);
      expect(far).toBeCloseTo(
        ray(world, [X, Y + BEAM.y, Z], [-Math.sin(line), 0, -Math.cos(line)], BEAM.range),
        6,
      );
      const v = play(told(ACT.BEAM, {}, { line, arc: 0 }), 0);
      const halo = LASER.layers[0][0];
      const beam = v.filter(p => Math.abs(p[1] - Y - BEAM.y) < halo * 1.2 && off(p) > 2);
      expect(beam.length).toBeGreaterThan(0);
      const ahead = beam.map(p => -Math.sin(line) * (p[0] - X) - Math.cos(line) * (p[2] - Z));
      expect(Math.abs(Math.max(...ahead) - far)).toBeLessThan(0.8);
    }
  });

  it('shines two beams, one behind the other, when the rule has two', () => {
    const ends = (twin: boolean) => {
      const v = play(told(ACT.BEAM, {}, { twin }), 0).filter(
        p => Math.abs(p[1] - Y - BEAM.y) < 0.2,
      );
      return [Math.min(...v.map(p => p[2])) < Z - 3, Math.max(...v.map(p => p[2])) > Z + 3];
    };
    expect(ends(false)).toEqual([true, false]);
    expect(ends(true)).toEqual([true, true]);
  });

  it('turns its laser between two snapshots as fast as the rule does', () => {
    const battle = createBattle(world);
    const s = told(ACT.BEAM, {}, { arc: 6 });
    const way = (at: number) => {
      const out = new Verts();
      battle(out, EYE, at, s);
      const a = out.slice(0, out.length);
      const v = Array.from({ length: a.length / STRIDE }, (_, i) => i * STRIDE)
        .map(i => [a[i], a[i + 1], a[i + 2]])
        .filter(p => Math.abs(p[1] - Y - BEAM.y) < 0.2 && off(p) > 5);
      const [x, z] = [0, 2].map(k => v.reduce((sum, p) => sum + p[k], 0) / v.length);
      return Math.atan2(-(x - X), -(z - Z));
    };
    const first = way(50);
    expect(way(50.05) - first).toBeCloseTo((2 * Math.PI * 3) / BEAM.ticks, 2);
  });

  it('marks each missile’s target as wide as it hurts, from its warning on', () => {
    const [x, z] = [X + 3, Z - 8];
    const v = play(told(ACT.MISSILES, { strikes: [{ x, y: Y, z, t: MISSILES.wind }] }), 0);
    const far = lying(v).map(p => Math.hypot(p[0] - x, p[2] - z));
    // The disc's own rim; its ticks go a little past it.
    expect(far.some(r => Math.abs(r - MISSILES.r) < 1e-4)).toBe(true);
    expect(Math.max(...far)).toBeLessThan(MISSILES.r + 0.55);
  });

  it('marks its stomp as wide as it hurts', () => {
    const v = play(told(ACT.STOMP_WIND, { t: STOMP.wind }), 0.2);
    expect(lying(v).some(p => Math.abs(off(p) - STOMP.from) < 1e-4)).toBe(true);
  });

  it('sends its ring at the rule’s radius and height, and none behind a cover', () => {
    const t = 30;
    const s = told(ACT.SLAM, {}, { rings: [{ x: X, y: Y, z: Z, t }] });
    const v = play(s, 0).filter(p => p[1] < Y + SLAM.h + 1e-6);
    const ring = v.filter(p => Math.abs(off(p) - ringR(t)) <= SLAM.half + 1e-6);
    expect(Math.max(...ring.map(off))).toBeCloseTo(ringR(t) + SLAM.half, 5);
    expect(Math.min(...ring.map(off))).toBeCloseTo(ringR(t) - SLAM.half, 5);
    const high = Math.max(...ring.map(p => p[1])) - Y;
    expect(high).toBeGreaterThan(SLAM.h * 0.9);
    // Late, it has met the yard's covers and walls: what is left of it is open to the blow.
    const late = lying(play(told(ACT.SLAM, {}, { rings: [{ x: X, y: Y, z: Z, t: 100 }] }), 0));
    const out = late.filter(p => off(p) > ringR(100) - SLAM.half - 1e-6);
    expect(out.length).toBeLessThan(ring.length);
    for (const p of out) {
      const r = off(p);
      const d: Vec3 = [(p[0] - X) / r, 0, (p[2] - Z) / r];
      const open = [-0.1, 0, 0.1].map(a =>
        ray(
          world,
          [X, Y + SLAM.h / 2, Z],
          [d[0] * Math.cos(a) - d[2] * Math.sin(a), 0, d[0] * Math.sin(a) + d[2] * Math.cos(a)],
          SLAM.range,
        ),
      );
      expect(Math.max(...open)).toBeGreaterThanOrEqual(ringR(100) - 1e-6);
    }
  });

  it('lays its charge’s lane as wide as it hurts', () => {
    const v = lying(play(told(ACT.RAM_WIND, { t: RAM.wind }), 0.5));
    const wide = Math.max(...v.filter(p => p[2] < Z - 2).map(p => Math.abs(p[0] - X)));
    expect(wide).toBeGreaterThan(RAM.r - 0.02);
    expect(wide).toBeLessThan(RAM.r + 0.15);
  });

  it('tells its gun down the line it fires along', () => {
    const v = lying(
      play(told(ACT.SPIN, { phase: PHASE.FORTRESS, t: GUN.wind }, { line: 0.3 }), 0.5),
    );
    expect(v.length).toBeGreaterThan(0);
    const side = v
      .filter(p => off(p) > 3)
      .map(p => Math.abs(Math.cos(0.3) * (p[0] - X) - Math.sin(0.3) * (p[2] - Z)));
    expect(Math.min(...side)).toBeLessThan(0.2);
  });

  it('keeps its busiest frame, model and match over, in what the yard’s buffers start with', () => {
    const battle = createBattle(world);
    let most = 0;
    let from = 200;
    const strikes = Array.from({ length: MISSILES.n }, (_, k) => ({
      ...{ x: X - 6 + 2.4 * k, y: Y, z: Z - 8 },
      t: MISSILES.wind + k * MISSILES.gap,
    }));
    const rings = [0, 40].map(t => ({ x: X, y: Y, z: Z, t }));
    const acts: [Told, number][] = [
      [told(ACT.MISSILES, { strikes }, { hit: { plate: PLATE.BARE, yaw: 0, n: 1, by: 1 } }), 1.1],
      [told(ACT.VENT, {}, { hit: { plate: PLATE.BARE, yaw: 0, n: 2, by: 1 } }), 0.6],
      [told(ACT.SLAM, {}, { rings, hit: { plate: PLATE.BARE, yaw: 0, n: 3, by: 1 } }), 0.4],
      [
        told(ACT.BEAM, {}, { arc: 6, twin: true, hit: { plate: PLATE.BARE, yaw: 0, n: 4, by: 1 } }),
        1,
      ],
      [told(ACT.BROKEN, {}, {}, true), Math.max(...DEATH.blasts.map(b => b[0])) + 1],
    ];
    for (const [s, at] of acts) {
      for (let t = 0; t < at; t += 1 / 60) {
        const out = new Verts();
        battle(out, EYE, from + t, s);
        most = Math.max(most, out.length);
      }
      from += at;
    }
    // 1.2 million floats are the match's own and its model's.
    expect(most).toBeLessThan(400_000);
    expect(most + 1_200_000).toBeLessThan(tailOf(YARD) / 4);
  });
});
