// The pistol's reload in first person (the user, 2026-12-12, after a reference video): from the aim
// and back to it without a jump, the hand on the battery until it is home; and the rifle's.
import { describe, expect, it } from 'vitest';
import { GUN_RELOAD, HARPOON_RELOAD, RIFLE_RELOAD } from '../../shared/constants/guns';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import {
  CUES,
  PISTOL_SLAP,
  PISTOL_STEPS,
  RIFLE_SLAP,
  RIFLE_STEPS,
  palming,
  axes,
  grip,
  loadFrame,
  swapOf,
  swapped,
} from '../gun/reload';
import { JOINT as J, turn } from '../rig';
import type { Vec3 } from '../mesh';
import { createBody } from './create';
import { pistolSwaps, reloadMove } from './reload-view';
import type { BodyState } from './state';

const DT = 1 / 60;
const EYE: Vec3 = [0, 1.6, 0];
const man = (o: Partial<PlayerState> = {}): PlayerState =>
  ({
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...STILL,
    ammo: 30,
    mag: 5,
    ...o,
  }) as PlayerState;
const away = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
const of = (s: { pos: Vec3[]; rot: [number, number, number, number][] }, kind: number) => {
  const q = s.rot[J.HAND_R];
  return { at: grip(s.pos[J.HAND_R], q, kind), ax: axes(q, kind), s };
};
/** The poses of each tick of a reload, from the last one before it to the first after it. */
const played = (p: PlayerState, ticks: number, kind: number) => {
  const body = createBody();
  for (let i = 0; i < 90; i++) {
    body.update(p, DT);
  }
  const out = [of(body.pose(EYE, 0, 0)! as never, kind)];
  for (let t = ticks; t >= 0; t--) {
    body.update({ ...p, reload: t, mag: t ? 0 : 5 }, DT);
    out.push(of(body.pose(EYE, 0, 0)! as never, kind));
  }
  return out;
};

describe('the pistol reloaded in the own view', () => {
  const path = played(man(), GUN_RELOAD, 0);

  it('starts and ends in the aim', () => {
    for (const s of [0, 1]) {
      expect(Math.hypot(...reloadMove(0, s)!)).toBeCloseTo(0, 9);
    }
    // The breath alone between them: a centimetre and a few hundredths of a radian.
    for (const k of [1, path.length - 2, path.length - 1]) {
      expect(away(path[k].at, path[0].at), `frame ${k}`).toBeLessThan(0.01);
      for (const i of [0, 1, 2]) {
        expect(away(path[k].ax[i], path[0].ax[i]), `frame ${k}`).toBeLessThan(0.06);
      }
    }
  });

  it('never jumps from one tick to the next, gun or left hand, and never stands still', () => {
    for (let k = 1; k < path.length; k++) {
      const [a, b] = [path[k - 1], path[k]];
      expect(away(a.at, b.at), `gun at ${k}`).toBeLessThan(0.025);
      expect(away(a.ax[2], b.ax[2]), `nose at ${k}`).toBeLessThan(0.16);
      expect(away(a.ax[1], b.ax[1]), `top at ${k}`).toBeLessThan(0.22);
      // The slap alone goes faster; the hand dropped after it goes nearly 10 cm a tick.
      const slaps = k === 1 + Math.round(PISTOL_STEPS.home * GUN_RELOAD);
      expect(away(a.s.pos[J.HAND_L], b.s.pos[J.HAND_L]), `hand at ${k}`).toBeLessThan(
        slaps ? 0.12 : 0.1,
      );
    }
    for (let k = 6; k < path.length; k += 6) {
      expect(away(path[k].at, path[k - 6].at), `still at ${k}`).toBeGreaterThan(0.0005);
    }
  });

  it('has the battery 12 mm short until the palm, well off it, slaps it home at the click', () => {
    const { slide, release, brought, home } = PISTOL_STEPS;
    const { pushed, short } = PISTOL_SLAP;
    const tick = (sp: number) => Math.round(sp * GUN_RELOAD);
    expect(CUES[2]).toEqual([slide, home]);
    // All of it out of the grip as it falls and as the new one comes.
    expect(swapped(release - 1e-9, 0)[0]).toBeGreaterThan(0.092);
    expect(swapped(brought, 0)[0]).toBeGreaterThan(0.092);
    for (let n = tick(pushed); n < tick(home); n++) {
      expect(swapped(n / GUN_RELOAD, 0)[0], `tick ${n}`).toBeCloseTo(short, 6);
    }
    expect(swapped(tick(home) / GUN_RELOAD, 0)[0]).toBeCloseTo(0, 9);
    // Its fingers square to the battery there, so under the guard's bow and not through it.
    const struck = path[1 + tick(home)];
    const [, [, , line]] = loadFrame(struck.at, struck.ax, 0);
    const fingers = turn(struck.s.rot[J.HAND_L], [0, -1, 0]);
    expect(Math.abs(fingers.reduce((t, v, i) => t + v * line[i], 0))).toBeLessThan(0.05);
    /** From the battery's foot to the palm's skin (SLAP_PALM along the fingers, SLAP_SKIN off the bone) at tick `n`: down its line, and off it. */
    const palm = (n: number) => {
      const { at, ax, s } = path[1 + n];
      const [foot, [, , up]] = loadFrame(at, ax, 0, n / GUN_RELOAD);
      const q = s.rot[J.HAND_L];
      const [f, x] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
      const d = foot.map((v, i) => v - s.pos[J.HAND_L][i] - 0.05 * f[i] - 0.012 * x[i]);
      const down = d.reduce((t, v, i) => t + v * up[i], 0);
      return [down, Math.sqrt(Math.max(0, Math.hypot(...d) ** 2 - down * down))];
    };
    // Off it along the grip's line, 8 cm at least just before, then flat on its foot.
    expect(palm(tick(home) - 1)[0]).toBeGreaterThan(0.08);
    expect(palm(tick(home) - 1)[1]).toBeLessThan(0.01);
    expect(Math.hypot(...palm(tick(home)))).toBeLessThan(0.01);
    expect(palming(home)).toEqual([0, 1]);
  });

  it('has the left hand out of the view 0.15 s after the slap, to the end (the user, 2026-12-13)', () => {
    // Under the foot of a view 70 degrees high, from the elbow to the fingertips (0.2 m off the wrist).
    const foot = Math.tan((35 * Math.PI) / 180);
    for (let k = 1 + Math.round(PISTOL_STEPS.home * GUN_RELOAD) + 9; k < path.length; k++) {
      const { s } = path[k];
      const tip = turn(s.rot[J.HAND_L], [0, -0.2, 0]).map((v, i) => v + s.pos[J.HAND_L][i]);
      for (const at of [s.pos[J.FOREARM_L], s.pos[J.HAND_L], tip]) {
        expect(EYE[1] - at[1], `frame ${k}`).toBeGreaterThan(Math.max(0, -at[2]) * foot);
      }
    }
  });

  it('is the Hunter’s pistol’s too, and neither his harpoon’s nor the ninja’s', () => {
    const st = (o: object, me: object) => ({ me: man(me), ...o }) as BodyState;
    expect(pistolSwaps(st({}, {}))).toBe(true);
    expect(pistolSwaps(st({ hunter: true }, { sided: true }))).toBe(true);
    expect(pistolSwaps(st({ hunter: true }, {}))).toBe(false);
    expect(pistolSwaps(st({ ninja: true }, {}))).toBe(false);
    expect(pistolSwaps(st({}, { rifled: true }))).toBe(false);
    expect(swapOf({ reload: HARPOON_RELOAD } as never, true)).toBe(0);
    expect(swapOf({ reload: GUN_RELOAD } as never)).toBe(0);
  });
});

describe('the rifle reloaded in the own view', () => {
  const rifle = { rifled: true, rifle: 60, clip: 30 };
  const path = played(man(rifle), RIFLE_RELOAD, 3);
  const { slide, pulled, release, brought, home } = RIFLE_STEPS;
  const tick = (sp: number) => Math.round(sp * RIFLE_RELOAD);

  it('starts and ends in the aim, the left hand on the handguard', () => {
    for (const k of [1, path.length - 2, path.length - 1]) {
      expect(away(path[k].at, path[0].at), `frame ${k}`).toBeLessThan(0.01);
      for (const i of [0, 1, 2]) {
        expect(away(path[k].ax[i], path[0].ax[i]), `frame ${k}`).toBeLessThan(0.06);
      }
      expect(away(path[k].s.pos[J.HAND_L], path[0].s.pos[J.HAND_L])).toBeLessThan(0.02);
    }
  });

  it('never jumps from one tick to the next, gun or left hand', () => {
    for (let k = 1; k < path.length; k++) {
      const [a, b] = [path[k - 1], path[k]];
      expect(away(a.at, b.at), `gun at ${k}`).toBeLessThan(0.03);
      expect(away(a.ax[2], b.ax[2]), `nose at ${k}`).toBeLessThan(0.16);
      expect(away(a.ax[1], b.ax[1]), `top at ${k}`).toBeLessThan(0.25);
      // The old cell's throw and the slap go the fastest.
      const gone = away(a.s.pos[J.HAND_L], b.s.pos[J.HAND_L]);
      expect(gone, `hand at ${k}`).toBeLessThan(0.12);
    }
  });

  it('has the old cell pulled by the hand, the new one slapped home at the click', () => {
    expect(CUES[3]).toEqual([slide, home]);
    expect(swapped(pulled! - 1e-9, 3)[0]).toBeCloseTo(0.1, 6);
    expect(swapped(release - 1e-9, 3)[0]).toBeGreaterThan(0.099);
    expect(swapped(brought, 3)[0]).toBeGreaterThan(0.099);
    for (let n = tick(RIFLE_SLAP.pushed) + 1; n < tick(home); n++) {
      expect(swapped(n / RIFLE_RELOAD, 3)[0], `tick ${n}`).toBeCloseTo(RIFLE_SLAP.short, 6);
    }
    expect(swapped(tick(home) / RIFLE_RELOAD, 3)[0]).toBeCloseTo(0, 9);
    expect(palming((tick(home) - 1) / RIFLE_RELOAD, 3)[0]).toBeGreaterThan(0.08);
    expect(palming(home, 3)).toEqual([0, 1]);
  });

  it('has the hand back on the handguard 0.25 s after the slap', () => {
    // As far from the grip as in the aim.
    const gap = ({ at, s }: (typeof path)[0]) => away(at, s.pos[J.HAND_L]);
    for (let k = 1 + tick(home) + 15; k < path.length; k++) {
      expect(Math.abs(gap(path[k]) - gap(path[0])), `frame ${k}`).toBeLessThan(0.02);
    }
  });
});
