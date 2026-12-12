// The pistol's reload in first person (the user, 2026-12-12, after a reference video): from the aim
// and back to it without a jump, the hand on the battery until it is home, and the rifle's left as
// it was.
import { describe, expect, it } from 'vitest';
import { GUN_RELOAD, HARPOON_RELOAD, RIFLE_RELOAD } from '../../shared/constants/guns';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import {
  CUES,
  PISTOL_SLAP,
  PISTOL_STEPS,
  palming,
  axes,
  grip,
  loadFrame,
  stepsOf,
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
      // The slap alone goes faster.
      const slaps = k === 1 + Math.round(PISTOL_STEPS.home * GUN_RELOAD);
      expect(away(a.s.pos[J.HAND_L], b.s.pos[J.HAND_L]), `hand at ${k}`).toBeLessThan(
        slaps ? 0.12 : 0.09,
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

/** The rifle's grip and the left wrist at six moments of its reload, taken from master before. */
const RIFLE_PATH = [
  [0.0459, 1.4522, -0.3752, -0.0228, 1.491, -0.5209],
  [0.041, 1.455, -0.38, -0.2536, 0.9906, 0.0479],
  [0.041, 1.455, -0.38, -0.1423, 1.3789, -0.1223],
  [0.041, 1.455, -0.38, -0.1095, 1.4093, -0.2045],
  [0.041, 1.4587, -0.3825, -0.123, 1.3531, -0.2348],
  [0.0882, 1.425, -0.3331, 0.0086, 1.425, -0.4791],
];

describe('the rifle reloaded in the own view', () => {
  it('moves as it did before the pistol had its own way (2026-12-12, at 164f61d5)', () => {
    expect(reloadMove(3, 0.5)).toBeUndefined();
    expect(stepsOf(3)).toMatchObject({ release: 0.18, brought: 0.5, home: 0.76 });
    const path = played(man({ rifled: true, rifle: 60, clip: 30 }), RIFLE_RELOAD, 3);
    const seen = [0.1, 0.25, 0.45, 0.6, 0.75, 0.9].map(sp => {
      const { at, s } = path[1 + Math.round(sp * RIFLE_RELOAD)];
      return [...at, ...s.pos[J.HAND_L]].map(v => +v.toFixed(4));
    });
    expect(seen).toEqual(RIFLE_PATH);
  });
});
