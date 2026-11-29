import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, solve } from '../rig';
import { CHECK, FIDGET, SHIFT, SHRUG, checks, fidget } from './fidget';
import { BOW } from './constants';
import { createGait } from './create';

const DT = 1 / 60;

const state = (o: Partial<PlayerState> = {}): PlayerState =>
  ({
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    mode: MODE.GROUND,
    t: 0,
    wall: 0,
    edge: 0,
    jumps: 1,
    dashes: 1,
    dash: 0,
    stun: 0,
    coyote: 0,
    buffer: 0,
    held: 0,
    hp: 5,
    ammo: -1,
    cool: 0,
    down: 0,
    shots: 0,
    hits: 0,
    ev: 0,
    fall: 0,
    ...o,
  }) as PlayerState;

/** The gestures of player `id` over `secs` standing still, sampled each frame. */
const run = (id: number, gun: boolean, secs = 60) =>
  Array.from({ length: Math.round(secs / DT) }, (_, i) => fidget(i * DT, id, gun));

describe('fidget: the gestures of one standing still (the user, 2026-11-29)', () => {
  it('makes none before FIDGET.after seconds, then the weight onto one leg first', () => {
    for (const id of [1, 2, 7, 30]) {
      expect(fidget(FIDGET.after - 0.01, id, true).k).toBe(0);
      const f = fidget(FIDGET.after + FIDGET.last / 2, id, true);
      expect(f.kind).toBe(SHIFT);
      expect(f.k).toBeGreaterThan(0.9);
    }
  });

  it('eases in and out, from 0 at both ends of a gesture, and rests at 0 between two', () => {
    expect(fidget(FIDGET.after, 3, true).k).toBe(0);
    expect(fidget(FIDGET.after + FIDGET.last, 3, true).k).toBeCloseTo(0, 6);
    expect(fidget(FIDGET.after + FIDGET.last + 0.5, 3, true).k).toBe(0);
    const ks = run(3, true).map(f => f.k);
    expect(Math.max(...ks)).toBeLessThanOrEqual(1);
    expect(Math.min(...ks)).toBeGreaterThanOrEqual(0);
    // No jump from one frame to the next: in over half a second, out over 0.6 s.
    const steps = ks.slice(1).map((k, i) => Math.abs(k - ks[i]));
    expect(Math.max(...steps)).toBeLessThan(0.06);
  });

  it('comes every FIDGET.every seconds, each player at his own pace', () => {
    const starts = (id: number) =>
      run(id, true).flatMap((f, i, a) => (i && f.k > 0 && a[i - 1].k == 0 ? [i * DT] : []));
    const gaps = (id: number) =>
      starts(id)
        .slice(1)
        .map((t, i) => t - starts(id)[i]);
    for (const id of [1, 2, 7]) {
      for (const g of gaps(id)) {
        expect(g).toBeGreaterThanOrEqual(FIDGET.every[0] - 2 * DT);
        expect(g).toBeLessThanOrEqual(FIDGET.every[1] + 2 * DT);
      }
    }
    expect(gaps(1)[0]).not.toBeCloseTo(gaps(2)[0], 2);
  });

  it('is the same on every client: a function of the player and the time standing still alone', () => {
    expect(run(5, true)).toEqual(run(5, true));
  });

  it('looks at the gun only with one in hand, and makes all three kinds on both sides', () => {
    const kinds = (gun: boolean) =>
      new Set(
        Array.from({ length: 20 }, (_, id) => run(id + 1, gun, 120))
          .flat()
          .filter(f => f.k > 0)
          .map(f => f.kind),
      );
    expect(kinds(true)).toEqual(new Set([SHIFT, SHRUG, CHECK]));
    expect(kinds(false)).toEqual(new Set([SHIFT, SHRUG]));
    const sides = new Set(
      Array.from({ length: 20 }, (_, id) => fidget(FIDGET.after + 1, id + 1, true).side),
    );
    expect(sides).toEqual(new Set([-1, 1]));
  });

  it('checks(): a gun, a rail gun or a rifle, not the katana nor bare fists', () => {
    expect(checks(state({ ammo: 4 }))).toBe(true);
    expect(checks(state({ ammo: -1 }))).toBe(false);
    expect(checks(state({ ammo: 4, fists: true }))).toBe(false);
    expect(checks(state({ ammo: 4, wield: true }))).toBe(false);
  });
});

describe('gait: the gestures in the pose', () => {
  /** A player who stands still `secs` seconds; the gait and its last pose. */
  const stand = (secs: number, o: Partial<PlayerState> = {}, bow = BOW) => {
    const g = createGait(bow, 0);
    const p = state(o);
    for (let t = 0; t < secs - 1e-9; t += DT) {
      g.update(p, DT);
    }
    return { g, s: solve(g.pose()) };
  };

  it('puts the hips over one leg in the first gesture, and the eye body makes none', () => {
    const at = FIDGET.after + FIDGET.last / 2;
    const before = stand(FIDGET.after - 0.2);
    const during = stand(at);
    expect(during.g.fidget.kind).toBe(SHIFT);
    expect(during.g.fidget.k).toBeGreaterThan(0.9);
    const dx = during.s.pos[J.PELVIS][0] - before.s.pos[J.PELVIS][0];
    expect(Math.abs(dx)).toBeGreaterThan(0.04);
    expect(Math.sign(dx)).toBe(during.g.fidget.side);
    expect(stand(at, {}, 0).g.fidget.k).toBe(0);
  });

  it('starts the count again once he moves', () => {
    const g = createGait();
    const p = state();
    for (let t = 0; t < FIDGET.after + 1; t += DT) {
      g.update(p, DT);
    }
    expect(g.fidget.k).toBeGreaterThan(0);
    p.vz = -4;
    for (let t = 0; t < 0.5; t += DT) {
      p.z += p.vz * DT;
      g.update(p, DT);
    }
    expect(g.fidget.k).toBe(0);
  });
});
