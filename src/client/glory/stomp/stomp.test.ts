import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { add, basis, dot, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { GLORY } from '../../pose/report/glory';
import { load, replay } from '../../pose/report/run';
import { JOINT as J, rest, solve, turn } from '../../rig';
import { body, Q, skin } from '../../skin/pose';
import { KILL } from '../data';
import { createGlory } from '../glory';
import type { View } from '../glory';
import { force } from '../moves';
import { FLOOR, HIGH, LAND, SKULL } from './data/beats';

type Solved = ReturnType<typeof solve>;
const FULL = body(1);
const PALETTE = Array.from({ length: 64 }, () => [1, 1, 1]);

/** The skin that hangs on `joints` (on every joint, without them) in the pose `s`, and the box round it. */
const skinned = (s: Solved, ...joints: number[]) => {
  skin([] as never, FULL, s, PALETTE);
  const pts: Vec3[] = [];
  FULL.w.forEach((w, i) => {
    if (!joints.length || joints.includes(FULL.j[2 * i + (w > 0.5 ? 1 : 0)])) {
      pts.push([Q[6 * i], Q[6 * i + 1], Q[6 * i + 2]]);
    }
  });
  const lo = [0, 1, 2].map(c => Math.min(...pts.map(p => p[c])));
  const hi = [0, 1, 2].map(c => Math.max(...pts.map(p => p[c])));
  return { lo, hi, mid: lo.map((v, c) => (v + hi[c]) / 2) };
};

/** Both bodies at the tick `e` of the lock, and the killer's view in his own eyes, as measured by `tell`. */
type Tell = (e: number, mine: Solved, his: Solved, view?: View) => void;

const eyes = (tell: Tell) => {
  force('stomp');
  const g = createGlory();
  const player = (o: Partial<PlayerState>) =>
    ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;
  for (let e = 0; e <= 110; e++) {
    const lock = Math.max(EXEC.TICKS - e, 0);
    const on = lock > 0;
    const me = player({ id: 1, z: 0.85, lock, foe: 2, exec: on ? EXEC.KILLER : 0 });
    const foe = player({ id: 2, lock, foe: 1, exec: on ? EXEC.VICTIM : 0, down: on ? 0 : 300 });
    g.frame(me, [foe], 1 / 60);
    const own = rest([me.x, me.y, me.z]);
    const laid = g.laid();
    const his = solve(g.pins()[0][1]!(rest([0, 0, 0], Math.PI)));
    const view = g.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 });
    tell(e, solve(laid ? laid.pose(own) : own), his, view);
  }
};
const outside = (tell: Tell) =>
  replay(
    { role: 'marine', move: 'stompkill' },
    ({ i, s, killer }) => i >= GLORY.FROM && tell(i - GLORY.FROM, s, killer!.s),
  );

describe.each([
  ['its killer’s eyes', eyes],
  ['the others’', outside],
])('the stomp in %s', (_, film) => {
  beforeAll(load);
  afterEach(() => force());

  it('brings the sole down on the middle of his skull, and to the floor once it has burst', () => {
    const over: Record<number, number> = {};
    film((e, mine, his) => {
      if (e < HIGH || e > FLOOR + 1) {
        return;
      }
      const boot = skinned(mine, J.FOOT_R, J.TOE_R);
      const head = skinned(his, J.HEAD);
      over[e] = boot.lo[1] - head.hi[1];
      if (e === LAND || e === KILL - 1) {
        const [x, , z] = sub(boot.mid as Vec3, head.mid as Vec3);
        expect(Math.hypot(x, z), `off his skull at ${e}`).toBeLessThan(0.09);
        // On it, pressed in a little: neither over it nor through it.
        expect(over[e], `sole at ${e}`).toBeLessThan(0.01);
        expect(over[e], `sole at ${e}`).toBeGreaterThan(-0.08);
      }
      if (e >= FLOOR) {
        expect(boot.lo[1], `sole at ${e}`).toBeLessThan(0.03);
      }
    });
    // From high over it, all in the last ticks.
    expect(over[HIGH]).toBeGreaterThan(0.2);
    expect(over[LAND - 3]).toBeGreaterThan(0.12);
  });

  it('keeps his head by the floor from its fall to the boot, and nothing under the floor', () => {
    film((e, mine, his) => {
      if (e < 6) {
        return;
      }
      expect(skinned(mine).lo[1], `the killer at ${e}`).toBeGreaterThan(-0.03);
      expect(skinned(his).lo[1], `the foe at ${e}`).toBeGreaterThan(-0.03);
      const low = skinned(his, J.HEAD).lo[1];
      if (e === SKULL) {
        expect(low, 'his head as it strikes the floor').toBeLessThan(0.05);
      } else if (e > SKULL && e < KILL) {
        // No higher than he props himself up on his elbow.
        expect(low, `his head at ${e}`).toBeLessThan(e >= LAND ? 0.05 : 0.36);
      }
    });
  });
});

describe('the killer’s legs in his own eyes', () => {
  afterEach(() => force());

  it('leave the face clear as his head strikes the floor, and until the boot starts down', () => {
    eyes((e, mine, his, v) => {
      if (!(e >= SKULL && e <= SKULL + 4) && !(e >= 62 && e <= LAND - 3)) {
        return;
      }
      const [r, u, f] = basis(v!.yaw, v!.pitch, v!.roll);
      /** Where a point is in the picture, and the size of a metre there. */
      const seen = (p: Vec3) => {
        const d = sub(p, v!.at);
        const z = Math.max(dot(d, f), 0.05);
        return [dot(d, r) / z, dot(d, u) / z, 1 / z];
      };
      const skull = seen(add(his.pos[J.HEAD], turn(his.rot[J.HEAD], [0, 0.11, -0.02])));
      for (const [a, b, thick] of [
        [J.THIGH_L, J.SHIN_L, 0.09],
        [J.SHIN_L, J.FOOT_L, 0.07],
        [J.THIGH_R, J.SHIN_R, 0.09],
        [J.SHIN_R, J.FOOT_R, 0.07],
        [J.FOOT_R, J.TOE_R, 0.05],
      ]) {
        for (let i = 0; i <= 10; i++) {
          const p = seen(mix(mine.pos[a], mine.pos[b], i / 10));
          const gap = Math.hypot(p[0] - skull[0], p[1] - skull[1]) - thick * p[2];
          expect(gap, `limb ${a} at ${e}`).toBeGreaterThan(0.11 * skull[2]);
        }
      }
    });
  });
});
