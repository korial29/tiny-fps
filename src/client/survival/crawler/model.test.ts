import { describe, expect, it } from 'vitest';
import { STILL } from '../../../shared/physics';
import { EYE } from '../../../shared/constants/core';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerState } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import { MODE } from '../../../shared/types';
import { kindOf, setKin, zombieOf } from './kin';
import { HUNTER_FIT } from './data';
import { crawler, headOf } from './model';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { basis } from '../../mesh';

const at = (x: number, z: number, yaw = 0): PlayerState =>
  ({ ...STILL, id: 0, vy: 0, pitch: 0, ground: true, x, y: 0, z, yaw }) as PlayerState;
/** The highest and the mean place of the vertices drawn. */
const span = (v: number[]) => {
  const n = v.length / STRIDE;
  const ys = Array.from({ length: n }, (_, i) => v[i * STRIDE + 1]);
  const xs = Array.from({ length: n }, (_, i) => v[i * STRIDE]);
  const zs = Array.from({ length: n }, (_, i) => v[i * STRIDE + 2]);
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  return { top: Math.max(...ys), low: Math.min(...ys), x: mean(xs), z: mean(zs) };
};

describe('the crawler', () => {
  it('stands small on its legs, its feet on the ground', () => {
    const v: number[] = [];
    crawler(v, at(0, 0), 1);
    const s = span(v);
    expect(v.length / STRIDE).toBeGreaterThan(100);
    expect(s.top).toBeLessThan(0.75);
    expect(s.low).toBeGreaterThan(-0.05);
  });

  it('sits on the face of the man it latched', () => {
    const v: number[] = [];
    const man = at(5, 2);
    crawler(v, at(5, 1.5), 1, headOf(man));
    const s = span(v);
    expect(Math.hypot(s.x - 5, s.z - 2)).toBeLessThan(0.3);
    expect(s.top).toBeGreaterThan(EYE);
  });
});

// The user's playtest, 2026-12-12: the victim did not see the glory kill. In his own eyes he is
// not one of the crowd, so the latched crawler sat at his feet, out of his view.
// The user, 2026-12-12: it sat on the skull like a helmet, and floated 20 cm over a zombie's head.
describe('the latch round the head the rig posed', () => {
  const head = (t: number, ride = false) => {
    const v: number[] = [];
    const joint: [[number, number, number], [number, number, number, number]] = [
      [1, 1.55, 2],
      [0, 0, 0, 1],
    ];
    const p = { ...at(1, 1.8), lock: Math.round(GLORY_TICKS * (1 - t)) };
    crawler(v, p, 2, { eye: [1, 1.6, 2], yaw: 0, pitch: 0, own: false, joint }, ride);
    // In the head joint's frame: [right, up, back].
    return Array.from({ length: v.length / STRIDE }, (_, i) => [
      v[i * STRIDE] - 1,
      v[i * STRIDE + 1] - 1.55,
      v[i * STRIDE + 2] - 2,
    ]);
  };

  it('covers his face brow to chin and holds his head all round, on a zombie too', () => {
    for (const ride of [false, true]) {
      const h = head(0.6, ride);
      // Seated on the head, not over it: nothing 4 cm above his crown (0.2 m over the joint).
      expect(Math.max(...h.map(p => p[1]))).toBeLessThan(0.24);
      // Its belly on the face: ahead of the eyes, from the brow down to the chin.
      const face = h.filter(([x, , z]) => z < -0.08 && Math.abs(x) < 0.03);
      expect(Math.max(...face.map(p => p[1]))).toBeGreaterThan(0.12);
      expect(Math.min(...face.map(p => p[1]))).toBeLessThan(-0.03);
      // Its legs reach behind the head.
      expect(Math.max(...h.map(p => p[2]))).toBeGreaterThan(0.09);
    }
  });
});

// 2026-12-12: the man's profile stretched to the Hunter left the crawler 14 cm over his sloping skull.
describe("the latch on the Hunter's head", () => {
  it('lies on his skull, brow and crown, no higher than its own thickness', () => {
    const v: number[] = [];
    const joint: [[number, number, number], [number, number, number, number]] = [
      [0, 1.7, 0],
      [0, 0, 0, 1],
    ];
    const p = { ...at(0, 0), lock: GLORY_TICKS / 2 };
    crawler(v, p, 2, { eye: [0, 1.9, 0], yaw: 0, pitch: 0, own: false, joint, fit: HUNTER_FIT });
    // His crown stands 0.46 m over the joint (hunter/model/).
    const { top } = span(v);
    expect(top - 1.7).toBeGreaterThan(0.46);
    expect(top - 1.7).toBeLessThan(0.53);
  });
});

// The user, 2026-12-12: too small in a match.
describe('the size of the crawler', () => {
  it('stands 0.45 m tall on its feet', () => {
    const v: number[] = [];
    crawler(v, { ...at(0, 0), id: 46 }, 2);
    const { top, low } = span(v);
    expect(top).toBeCloseTo(0.45, 1.5);
    expect(Math.abs(low)).toBeLessThan(0.005);
  });

  it('keeps its feet put on the ground as it runs', () => {
    let last: number[] = [];
    let [bearing, slide] = [0, 0];
    for (let i = 0; i < 40; i++) {
      const v: number[] = [];
      // 9 m/s at 60 frames a second.
      crawler(v, { ...at(0, -0.15 * i), id: 47 }, 1, undefined, false, i / 60);
      for (let k = 0; i > 3 && k < v.length; k += STRIDE) {
        if (v[k + 1] < 0.004 && last[k + 1] < 0.004) {
          bearing++;
          slide = Math.max(slide, Math.abs(v[k + 2] - last[k + 2]));
        }
      }
      last = v;
    }
    expect(bearing).toBeGreaterThan(100);
    expect(slide).toBeLessThan(0.001);
  });

  it('draws in from its size in the leap to the head as it lands', () => {
    const tall = (ticks: number) => {
      const v: number[] = [];
      crawler(v, { ...at(0, 0), lock: GLORY_TICKS - ticks }, 1, headOf(at(0, 0)));
      const { top, low } = span(v);
      return top - low;
    };
    expect(tall(0)).toBeGreaterThan(tall(30) * 1.2);
  });
});

describe('the detail of the crawler', () => {
  it('keeps its vertices on the ground and latched, by level', () => {
    const count = (lod: number, held: boolean) => {
      const v: number[] = [];
      const p = { ...at(0, 0), id: 45, lock: held ? GLORY_TICKS / 2 : 0 };
      crawler(v, p, lod, held ? headOf(at(0, 0)) : undefined);
      return v.length / STRIDE;
    };
    expect([0, 1, 2].map(lod => [count(lod, false), count(lod, true)])).toEqual([
      [2280, 3444],
      [4842, 5796],
      [10932, 12144],
    ]);
  });
});

describe("the latch in the victim's own eyes", () => {
  const eye: [number, number, number] = [2, 1.6, 3];
  const [yaw, pitch] = [0.7, -0.2];
  /** Each vertex drawn, in the camera's frame: [right, up, ahead] metres. */
  const seen = (lock: number) => {
    const v: number[] = [];
    crawler(v, { ...at(0, 0), lock }, 2, { eye, yaw, pitch, own: true });
    const [r, u, f] = basis(yaw, pitch);
    return Array.from({ length: v.length / STRIDE }, (_, i) => {
      const d = [0, 1, 2].map(k => v[i * STRIDE + k] - eye[k]);
      return [r, u, f].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
    });
  };

  it('lands before his eyes, past the near plane, and fills his view', () => {
    const held = seen(GLORY_TICKS / 2);
    const ahead = held.filter(([, , z]) => z > 0.1);
    // Nothing of it in his view (70 degrees high, 16:9) comes nearer than the near plane: no hole.
    const near = held.filter(
      ([x, y, z]) => z > 0 && z < 0.1 && Math.abs(x) < 1.25 * z && Math.abs(y) < 0.7 * z,
    );
    expect(near).toEqual([]);
    // Straight ahead of the camera: the body covers the middle of the view.
    const mid = ahead.filter(([x, y]) => Math.hypot(x, y) < 0.05);
    expect(mid.length).toBeGreaterThan(0);
    // Its legs reach out past the view's edges (70 degrees: a half-width of 0.7 per metre ahead).
    expect(ahead.some(([x, y, z]) => Math.hypot(x, y) > 0.7 * z)).toBe(true);
  });

  it('slams in from further out at the grip', () => {
    const near = (lock: number) => Math.min(...seen(lock).map(([, , z]) => z));
    expect(near(GLORY_TICKS)).toBeGreaterThan(near(GLORY_TICKS / 2) + 0.2);
  });
});

describe('the crawler in motion', () => {
  const draw = (p: PlayerState) => {
    const v: number[] = [];
    crawler(v, p, 1);
    return v;
  };

  it('steps its legs by the ground it covers, and holds them still standing', () => {
    const id = 41;
    const still = draw({ ...at(0, 0), id });
    expect(draw({ ...at(0, 0), id })).toEqual(still);
    // A quarter of a step on, the same body is drawn with its legs elsewhere.
    const moved = draw({ ...at(0, -0.11), id });
    const back = moved.map((x, i) => (i % STRIDE === 2 ? x + 0.11 : x));
    const shift = back.reduce((m, x, i) => Math.max(m, Math.abs(x - still[i])), 0);
    expect(shift).toBeGreaterThan(0.05);
  });

  it('reaches its front legs out ahead in a leap', () => {
    const ground = span(draw({ ...at(0, 0), id: 42 }));
    const air = { ...at(0, 0), id: 43, mode: MODE.AIR };
    const v = draw(air);
    // Yaw 0 faces -z: the legs reach further ahead (lower z) than on the ground.
    const n = v.length / STRIDE;
    const ahead = Math.min(...Array.from({ length: n }, (_, i) => v[i * STRIDE + 2]));
    const g = draw({ ...at(0, 0), id: 44 });
    const groundAhead = Math.min(...Array.from({ length: n }, (_, i) => g[i * STRIDE + 2]));
    expect(ahead).toBeLessThan(groundAhead - 0.15);
    expect(span(v).top).toBeGreaterThan(ground.top);
  });
});

describe('the crawlers and zombies of the roster', () => {
  it('tells a crawler, a zombie and its victim', () => {
    setKin([
      { id: 1, name: 'a', team: 0, color: '#fff' },
      { id: 4, name: 'Xeno', team: 1, color: '#f00', kind: KIND.CRAWLER },
      { id: 5, name: 'a (zombie)', team: 1, color: '#fff', kind: KIND.ZOMBIE, of: 1 },
    ]);
    expect([1, 4, 5].map(kindOf)).toEqual([0, KIND.CRAWLER, KIND.ZOMBIE]);
    expect(zombieOf(1)).toBe(5);
    expect(zombieOf(4)).toBeUndefined();
  });
});
