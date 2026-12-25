import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { SWEEP } from '../../../shared/boss/jarl/data';
import { load, replay } from '../../pose/report/run';
import type { Frame } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import { setJarl, tellJarl, toldOf } from '../state';

beforeAll(load);
afterAll(() => setJarl(undefined));

/** Every frame of `move`, at the physics' rate, through `see`. */
const seen = <T>(move: string, see: (f: Frame) => T | undefined): T[] => {
  const out: T[] = [];
  replay({ role: 'jarl', move, fps: 60 }, f => {
    const v = see(f);
    if (v !== undefined) {
      out.push(v);
    }
  });
  return out;
};
/** The joint `j` seen from his feet: to his right, up, behind him. */
const from = ({ p, s }: Frame, j: number) => {
  const [x, y, z] = s.pos[j];
  const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  const [dx, dz] = [x - p.x, z - p.z];
  return [c * dx - n * dz, y - p.y, n * dx + c * dz];
};

describe('the Jarl in his acts', () => {
  it('has both fists on the haft and ahead of him as each sweep deals its blow', () => {
    let was = 0;
    let n = 0;
    const blows = seen('jarlsweep', f => {
      const act = toldOf()?.act ?? 0;
      n = act === ACT.SWEEP && was === ACT.SWEEP ? n + 1 : 1;
      was = act;
      if (act !== ACT.SWEEP || n !== SWEEP.at) {
        return undefined;
      }
      const [l, r] = [f.s.pos[J.HAND_L], f.s.pos[J.HAND_R]];
      return {
        ahead: Math.max(from(f, J.HAND_L)[2], from(f, J.HAND_R)[2]),
        apart: Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2]),
        grip: f.r.giant!.b.grip[0],
      };
    });
    expect(blows.length).toBeGreaterThan(0);
    for (const b of blows) {
      expect(b.ahead).toBeLessThan(-0.3);
      expect(b.apart).toBeLessThan(0.9);
      expect(b.grip).toBeGreaterThan(0.9);
    }
  });

  it.each(['jarlsweep', 'jarlrest', 'jarlhowl', 'jarlflurry', 'jarlthrow'])(
    'keeps on the floor the foot he stands on: %s',
    move => {
      const off = seen(move, f => {
        const b = f.r.giant?.b;
        return b
          ? Math.max(
              ...[[b.legL, J.TOE_L] as const, [b.legR, J.TOE_R] as const].map(([leg, toe]) =>
                leg[1] < 0.1 && leg[7] < 0.05 ? f.s.pos[toe][1] - f.p.y : 0,
              ),
            )
          : undefined;
      });
      expect(Math.max(...off)).toBeLessThan(0.09);
    },
  );

  it.each(['jarlgrab', 'jarlgrabninja', 'jarlgrabhunter', 'jarlgrabxeno'])(
    'holds a red up by the neck, his feet off the floor: %s',
    move => {
      const held = seen(move, ({ s, killer }) => {
        if (toldOf()?.act !== ACT.HOLD || !killer) {
          return undefined;
        }
        const [a, b] = [s.pos[J.HAND_L], killer.s.pos[J.NECK]];
        return {
          off: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
          feet: Math.min(killer.s.pos[J.FOOT_L][1], killer.s.pos[J.FOOT_R][1]),
        };
      }).slice(24);
      expect(held.length).toBeGreaterThan(60);
      expect(Math.max(...held.map(h => h.off))).toBeLessThan(0.35);
      expect(Math.min(...held.map(h => h.feet))).toBeGreaterThan(0.1);
    },
  );

  it('comes up in his rage without the axe or the mask', () => {
    const looks = seen('jarlrise', f => f.r.giant?.look);
    expect(looks[0].mask).toBe(true);
    expect(looks[looks.length - 1].mask).toBe(false);
  });

  it('is nobody again once no snapshot tells of him', () => {
    tellJarl(1, { phase: PHASE.HUNT, act: ACT.FIGHT, t: 0 });
    expect(toldOf()?.act).toBe(ACT.FIGHT);
    tellJarl(undefined, undefined);
    expect(toldOf()).toBeUndefined();
  });
});
