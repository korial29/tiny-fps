// His axe out of his hand (flight.ts), over his throw as the pose report plays it: in his hand or in
// the air at every frame, never both nor neither, and going from the one to the other without a jump.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { load, replay } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { HELD_MID, HELD_TURN, heldAxe } from './axe';
import { axePart } from './draw';
import { flightAt } from './flight';
import { ARMS, setJarl } from './state';
import { tailor } from './skin';

beforeAll(load);
afterAll(() => setJarl(undefined));

const FPS = 60;
interface Seen {
  away: boolean;
  held: boolean;
  /** Its middle, wherever it is, and how far that is from where his hand would have it. */
  at: Vec3;
  off: number;
}
const thrown = (): Seen[] => {
  const out: Seen[] = [];
  replay({ role: 'jarl', move: 'jarlthrow', fps: FPS }, f => {
    const g = f.r.giant;
    if (!g) {
      return;
    }
    const [wrist, rot] = [f.s.pos[J.HAND_R], f.s.rot[J.HAND_R] as Quat];
    const low = g.b.grip[2];
    const m = turn(rot, [HELD_MID[0], HELD_MID[1], HELD_MID[2] - low]);
    const hand: Vec3 = [wrist[0] + m[0], wrist[1] + m[1], wrist[2] + m[2]];
    const o = { at: [0, 0, 0] as Vec3, q: [0, 0, 0, 1] as Quat, back: false };
    const away = flightAt(g.flight, wrist, rot, low, o);
    const at = away ? o.at : hand;
    expect([...o.at, ...o.q].every(Number.isFinite)).toBe(true);
    out.push({
      ...{ away, held: !away && g.look.arms === ARMS.AXE, at: [...at] as Vec3 },
      off: Math.hypot(at[0] - hand[0], at[1] - hand[1], at[2] - hand[2]),
    });
  });
  return out;
};

describe('the Jarl’s axe in flight', () => {
  it('is in his hand or in the air at every frame of his throw, once out and once back', () => {
    const v = thrown();
    expect(v.filter(s => s.away).length).toBeGreaterThan(60);
    expect(v.every(s => s.away !== s.held)).toBe(true);
    expect(v.filter((s, i) => i > 0 && s.away !== v[i - 1].away)).toHaveLength(2);
  });

  it('leaves his fist where it was and comes back into it, without a jump', () => {
    const v = thrown();
    const [out, home] = [v.findIndex(s => s.away), v.map(s => s.away).lastIndexOf(true)];
    expect(v[out].off).toBeLessThan(0.02);
    expect(v[home].off).toBeLessThan(0.4);
    const steps = v
      .slice(1)
      .map(({ at }, i) => Math.hypot(at[0] - v[i].at[0], at[1] - v[i].at[1], at[2] - v[i].at[2]));
    // 16 m/s is 0.27 m a frame; his own arm throws it no faster than twice that.
    expect(Math.max(...steps.slice(out - 1, home + 2))).toBeLessThan(0.6);
  });

  it('is held at HELD_MID, turned by HELD_TURN, as his hand is built round it', () => {
    const t = tailor();
    heldAxe(t, 0);
    const held = t.done().rigid.find(([j]) => j === J.HAND_R)![1];
    const flown = axePart(0);
    expect(held).toHaveLength(flown.length);
    let far = 0;
    for (let i = 0; i < flown.length; i += STRIDE) {
      const v = turn(HELD_TURN, [flown[i], flown[i + 1], flown[i + 2]]);
      far = Math.max(far, ...[0, 1, 2].map(c => Math.abs(v[c] + HELD_MID[c] - held[i + c])));
    }
    expect(far).toBeLessThan(1e-6);
  });
});
