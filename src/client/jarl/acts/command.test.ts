// The Jarl before he fights (command.ts): one order, whether his cinematic is seen to its end or skipped, and a watch that
// never comes round.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { load, replay } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import { setJarl } from '../state';

beforeAll(load);
afterAll(() => setJarl(undefined));

/** Of every frame of `move`: how far his left hand is out to his left and ahead of his feet, metres; his trunk's turn. */
const seen = (move: string) => {
  const out: { reach: number; high: number; yaw: number; head: number }[] = [];
  replay({ role: 'jarl', move, fps: 60 }, ({ p, s, r }) => {
    const [x, y, z] = s.pos[J.HAND_L];
    const sh = s.pos[J.ARM_L];
    out.push({
      reach: Math.hypot(x - sh[0], z - sh[2]),
      high: y - p.y,
      yaw: r.giant!.turned,
      head: r.giant!.b.head[1],
    });
  });
  return out;
};
/** How many times his left arm is thrown out, level, and the frame of each. */
const orders = (move: string) => {
  const at: number[] = [];
  let out = false;
  seen(move).forEach(({ reach, high }, i) => {
    const is = reach > 0.75 && high > 1.9;
    if (is && !out) {
      at.push(i);
    }
    out = is || (out && reach > 0.6 && high > 1.7);
  });
  return at;
};

describe('the Jarl before he fights', () => {
  it('gives his order once: in his cinematic, after a skip before it, in the middle of it, alone', () => {
    const whole = orders('jarlintro');
    expect(whole).toHaveLength(1);
    expect(whole[0] / 60).toBeGreaterThan(7.9);
    expect(whole[0] / 60).toBeLessThan(8.3);
    const skipped = orders('jarlintroskip');
    expect(skipped).toHaveLength(1);
    expect((skipped[0] - 260) / 60).toBeGreaterThan(0.4);
    expect((skipped[0] - 260) / 60).toBeLessThan(0.8);
    expect(orders('jarlintrolate')).toHaveLength(1);
    expect(orders('jarlwatch')).toHaveLength(0);
  });

  it('has his back to red, then comes round and stays so', () => {
    const at = seen('jarlintro').map(f => f.yaw);
    expect(Math.abs(at[60])).toBeGreaterThan(2.9);
    expect(Math.max(...at.slice(330).map(Math.abs))).toBeLessThan(0.02);
    for (let i = 1; i < at.length; i++) {
      expect(Math.abs(at[i] - at[i - 1])).toBeLessThan(0.06);
    }
    // Skipped, he faces red at once.
    expect(seen('jarlintroskip')[262].yaw).toBe(0);
  });

  it('looks on for 40 s without coming round to where he was', () => {
    const heads = seen('jarlwatch')
      .slice(60, 2700)
      .map(f => f.head);
    const mean = heads.reduce((a, b) => a + b) / heads.length;
    const [x, n] = [heads.map(v => v - mean), heads.length];
    for (let lag = 180; lag < n / 2; lag += 6) {
      let [ab, aa, bb] = [0, 0, 0];
      for (let i = 0; i + lag < n; i++) {
        ab += x[i] * x[i + lag];
        aa += x[i] ** 2;
        bb += x[i + lag] ** 2;
      }
      expect(ab / Math.sqrt(aa * bb)).toBeLessThan(0.75);
    }
  });
});
