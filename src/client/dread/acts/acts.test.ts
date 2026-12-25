// The Dreadnought's acts against its rules (docs/DREADNOUGHT.md): what its model shows is where the rules have it.
import { afterEach, describe, expect, it } from 'vitest';
import { ACT } from '../../../shared/boss/data';
import { BEAM, GUN, SLAM, STOMP, WAKE } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { DREAD_MOVES } from '../../pose/report/dread';
import { JOINT as J, JOINTS } from '../data/joints';
import type { Point } from '../data/joints';
import { carried, pointOf, solveDread } from '../pose';
import type { Posed } from '../pose';
import { setDread, tellDread } from '../state';
import { machineOn } from './deed';
import type { Machine } from './machine';
import { wrap } from './gait';

interface Frame {
  k: number;
  act: number;
  /** Ticks left in the act, as the rules count them (0: no end). */
  left: number;
  line: number;
  p: PlayerState;
  g: Machine;
  s: Posed;
}
/** The move `name` of the report's, a frame a tick; `each` sees every one of them. */
const played = (name: string, each: (f: Frame) => void): void => {
  const m = DREAD_MOVES[name];
  const p = { ...STILL, id: 3, x: 0, y: 0, z: 40, yaw: 0, ground: true, hp: 100 } as PlayerState;
  let g: Machine | undefined;
  for (let k = 0; k < Math.round(m.secs * TICK_HZ); k++) {
    m.host!(k, p);
    const word = m.dread!.word(k, p);
    tellDread(p.id, word);
    g = machineOn(g, p, 1 / TICK_HZ, {});
    each({
      ...{ k, p, g, act: word.act, left: word.t, line: word.dread!.line },
      s: solveDread(g.pose, [p.x, p.y, p.z], p.yaw),
    });
  }
};
/** The way from its middle to `name`, radians, as a look. */
const bearing = ({ s, p }: Frame, name: Point) => {
  const [x, , z] = pointOf(s, name);
  return Math.atan2(p.x - x, p.z - z);
};
afterEach(() => setDread(undefined));

describe('the Dreadnought plays its rules', () => {
  it.each(['dreadbeam', 'dreadbeams'])(
    '%s: its lens is at the height and on the line of the beam',
    name => {
      let n = 0;
      played(name, f => {
        if (f.act === ACT.BEAM) {
          n++;
          expect(Math.abs(pointOf(f.s, 'lens')[1] - BEAM.y)).toBeLessThan(0.05);
          expect(Math.abs(wrap(bearing(f, 'lens') - f.line))).toBeLessThan(0.1);
          expect(Math.abs(wrap(bearing(f, 'lensBack') - f.line - Math.PI))).toBeLessThan(0.1);
        }
      });
      expect(n).toBeGreaterThanOrEqual(BEAM.ticks);
    },
  );

  it('fires from its muzzle at the height of its shots, level and down their line', () => {
    let n = 0;
    played('dreadgun', f => {
      if (f.act === ACT.SPRAY && f.left < GUN.ticks - 6) {
        n++;
        const mouth = pointOf(f.s, 'muzzle');
        const back = carried(f.s, J.SPIN, [1.36, 1.93, -0.5]);
        const way = Math.atan2(back[0] - mouth[0], back[2] - mouth[2]);
        expect(Math.abs(mouth[1] - GUN.y)).toBeLessThan(0.25);
        expect(Math.abs(wrap(way - f.line))).toBeLessThan(0.16);
        expect(Math.abs(mouth[1] - back[1])).toBeLessThan(0.16);
      }
    });
    expect(n).toBeGreaterThan(100);
  });

  it('opens its racks before the first missile leaves', () => {
    let most = 0;
    played('dreadmissiles', ({ act, left, g }) => {
      if (act === ACT.MISSILES && left < 54 && left > 14) {
        most++;
        const [x, , , w] = g.pose.rot[J.DOOR_R]!;
        expect((2 * Math.atan2(Math.abs(x), w) * 180) / Math.PI).toBeGreaterThan(80);
      }
    });
    expect(most).toBeGreaterThan(30);
  });

  it('has its foot up while it tells the stamp, and down as it falls', () => {
    let high = 0;
    played('dreadstomp', ({ act, left, s, k }) => {
      const y = pointOf(s, 'footR')[1];
      if (act === ACT.STOMP_WIND) {
        high = Math.max(high, y);
      } else if (act === ACT.STOMP && left > STOMP.ticks - 4) {
        expect(Math.abs(y), `${k}`).toBeLessThan(0.04);
      }
    });
    expect(high).toBeGreaterThan(0.5);
  });

  it('has its fist on the floor at each pound', () => {
    const at: number[] = [];
    let last = 0;
    played('dreadslam', ({ act, left, s, k }) => {
      const first = act === ACT.SLAM && last !== ACT.SLAM;
      const second = act === ACT.SLAM && left === SLAM.ticks - 2 && k > at[0] + 60;
      if (first || second) {
        at.push(k);
        const tips = [J.TIP_A, J.TIP_B, J.TIP_C].map(j => carried(s, j, JOINTS[j].at)[1]);
        expect(Math.min(...tips), `${k}`).toBeLessThan(0.55);
      }
      last = act;
    });
    expect(at.length).toBeGreaterThanOrEqual(3);
  });

  it.each(['dreadvent', 'dreadventcore'])(
    '%s: its vents are up and its reactor behind it',
    name => {
      played(name, f => {
        if (f.act === ACT.VENT && f.left > 60 && f.g.m.t > 0.6) {
          const [x, , , w] = f.g.pose.rot[J.VENT_R]!;
          expect((2 * Math.atan2(Math.abs(x), w) * 180) / Math.PI).toBeGreaterThan(35);
          expect(f.g.look.open).toBe(true);
          // Under the hits that count as its back.
          expect(Math.abs(wrap(bearing(f, 'reactor') - f.p.yaw - Math.PI))).toBeLessThan(0.45);
        }
      });
    },
  );

  it('starts its fight shut down, not falling asleep', () => {
    played('dreadwake', ({ k, act, g }) => {
      if (!k && act === ACT.WAKE) {
        expect(g.pose.lift![1]).toBeLessThan(-0.4);
      }
    });
    expect(WAKE).toBeGreaterThan(60);
  });

  it('loses its front plates as it rises into its last phase, and goes on bare', () => {
    let [whole, bare] = [0, 0];
    played('dreadrise', ({ act, g, left }) => {
      if (act === ACT.BROKEN || (act === ACT.RISE && left > 40)) {
        expect(g.look.core).toBe(false);
        whole++;
      } else if (act === ACT.FIGHT && whole) {
        expect(g.look.core).toBe(true);
        expect(g.pose.shed?.length ?? 0).toBe(3);
        bare++;
      }
    });
    expect(whole).toBeGreaterThan(60);
    expect(bare).toBeGreaterThan(60);
  });

  it('is thrown by a hit, and plays the same twice', () => {
    const run = () => {
      const out: number[] = [];
      played('dreadhit', ({ g }) => out.push(...g.s));
      return out;
    };
    const [a, b] = [run(), run()];
    expect(a).toEqual(b);
    const calm: number[] = [];
    played('dreadidle', ({ k, g }) => void (k < 450 && calm.push(...g.s)));
    expect(Math.max(...a.map((v, i) => Math.abs(v - calm[i])))).toBeGreaterThan(5);
  });
});
