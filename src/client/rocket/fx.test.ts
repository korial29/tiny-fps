import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { BOUNCER, ROCKET } from '../../shared/rocket/constants';
import { build } from '../../shared/world';
import type { Orb } from '../beams';
import { GRENADE } from '../gun/rocket/grenade';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { BALL, GLOWS, KIND, MOST, PUFF, TRAIL } from './constants';
import { createRocketFx } from './fx';
import { smokeRgb } from './pass';
import { createPuffs } from './puffs';
import { lift, tumble } from './shells';

const orb = (key: number, p: Vec3, power = ROCKET, d: Vec3 = [0, 0, -1]): Orb => ({
  p,
  d,
  tail: 5,
  power,
  key,
});
/** How many smoke puffs a rocket flown at 32 m/s for a third of a second leaves, drawn `fps` times a second. */
const trail = (fps: number) => {
  const fx = createRocketFx();
  for (let i = 0; i <= fps / 3; i++) {
    fx.update(1 / fps);
    fx.fly([orb(1, [0, 2, (-32 * i) / fps])]);
  }
  fx.fly([]);
  return fx.puffs.size();
};

describe('the puffs', () => {
  it('drops the oldest when full, and those whose life is over', () => {
    const s = createPuffs();
    for (let i = 0; i < MOST[1] + 5; i++) {
      s.add(KIND.FIRE, [i, 0, 0], i, [0, 0, 0], 10, 1, 1, 0.5, 0);
    }
    const out = new Float32Array((MOST[0] + MOST[1] + GLOWS) * PUFF);
    expect(s.write(out)).toBeLessThanOrEqual(MOST[1]);
    expect(out[(s.size() - 1) * PUFF]).toBe(MOST[1] + 4);
    s.prune(MOST[1] + 4);
    expect(s.size()).toBe(10);
  });

  it('writes the smoke before the fire over it, and the glows last, for a frame', () => {
    const s = createPuffs();
    s.glow([3, 0, 0], [0, 0, 1], 1, 1);
    s.add(KIND.FIRE, [2, 0, 0], 0, [0, 0, 0], 1, 1, 1, 0.5, 0);
    s.add(KIND.TRAIL, [1, 0, 0], 0, [0, 0, 0], 1, 1, 1, 0.5, 0);
    const out = new Float32Array(3 * PUFF);
    s.write(out);
    expect([0, 1, 2].map(i => out[i * PUFF])).toEqual([1, 2, 3]);
    s.dim();
    expect(s.size()).toBe(2);
  });
});

describe('the launcher’s effects', () => {
  it('leave as much smoke whatever the frame rate', () => {
    const want = 32 / 3 / TRAIL.step;
    for (const fps of [30, 60, 144]) {
      expect(Math.abs(trail(fps) - want), `${fps} fps`).toBeLessThan(4);
    }
  });

  it('hear a grenade bounce once, and not as it lies still', () => {
    const fx = createRocketFx();
    const heights = [1, 0.8, 0.6, 0.4, 0.2, 0.3, 0.4, 0.4, 0.4, 0.4];
    let n = 0;
    heights.forEach((y, i) => {
      fx.update(1 / 30);
      fx.fly([orb(1, [i * 0.1, y, 0], BOUNCER, [1, 0, 0])]);
      n += fx.bounced().length;
    });
    expect(n).toBe(1);
  });

  it('light only a few of a volley, and go out', () => {
    const fx = createRocketFx();
    fx.update(1 / 60);
    fx.fly(Array.from({ length: 6 }, (_, i) => orb(i, [i, 2, 0])));
    for (let i = 0; i < 6; i++) {
      fx.explode([i, 2, -5]);
    }
    fx.launch([0, 2, 0], [0, 0, -1], true);
    expect(fx.lights([0, 2, 0]).length).toBeLessThanOrEqual(5);
    fx.update(BALL.glow + 0.01);
    fx.fly([]);
    expect(fx.lights([0, 2, 0])).toEqual([]);
    fx.update(3);
    expect(fx.puffs.size()).toBe(0);
  });

  it('draw whole triangles for what flies', () => {
    const fx = createRocketFx();
    fx.update(1 / 60);
    fx.fly([orb(1, [0, 2, 0]), orb(2, [1, 2, 0], BOUNCER), orb(3, [2, 2, 0], 1)]);
    const out: number[] = [];
    fx.solids(out);
    expect(out.length).toBeGreaterThan(0);
    expect(out.length % (3 * STRIDE)).toBe(0);
    expect(out.every(Number.isFinite)).toBe(true);
  });
});

describe('a grenade', () => {
  it('rests on its side, its own radius over the floor', () => {
    const s = { tip: 1, roll: 0, way: [1, 0, 0] as Vec3 };
    for (let i = 0; i < 120; i++) {
      tumble(s, [1, 0, 0], 0, 1 / 60);
    }
    expect(lift(s.tip, 1)).toBeCloseTo(GRENADE.r, 3);
    expect(lift(Math.PI / 2, 2)).toBeCloseTo(GRENADE.long, 6);
  });
});

it('the smoke is pale on every map, its lit side the brighter', () => {
  for (const def of Object.values(MAPS)) {
    const [lit, dark] = smokeRgb(build(def)).map(c => (c[0] + c[1] + c[2]) / 3);
    expect(lit).toBeGreaterThan(0.75);
    expect(lit).toBeGreaterThan(dark);
    expect(dark).toBeGreaterThan(0.4);
  }
});
