// The glory kills as drawn from start to end (the user, 2026-12-03): what a still of one pose cannot show.
import { beforeAll, describe, expect, it } from 'vitest';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { force } from '../../glory/moves';
import { ends } from '../../katana/sword';
import { EXECUTE } from './constants';
import { played } from './played';
import type { Frame } from './played';
import { dist } from './testing';

/** How far the chest is bent back from the pelvis (under 0: forward), radians, whichever way both lean. */
const arch = ({ killer: s }: Frame): number => {
  const f = basis(Math.atan2(...facing(s.rot[J.PELVIS])), 0)[2];
  const lean = (j: number) => {
    const up = turn(s.rot[j], [0, 1, 0]);
    return Math.atan2(-(up[0] * f[0] + up[2] * f[2]), up[1]);
  };
  return lean(J.CHEST) - lean(J.PELVIS);
};
const facing = (q: Frame['killer']['rot'][0]): [number, number] => {
  const f = turn(q, [0, 0, -1]);
  return [-f[0], -f[2]];
};

/** How far the point `p` is from the bone `a` to `b`. */
const near = (p: Vec3, a: Vec3, b: Vec3): number => {
  const d = b.map((v, i) => v - a[i]);
  const u = p.reduce((sum, v, i) => sum + (v - a[i]) * d[i], 0) / d.reduce((s, v) => s + v * v, 0);
  return dist(p, a.map((v, i) => v + d[i] * Math.min(Math.max(u, 0), 1)) as Vec3);
};

const strike = EXECUTE.KNEEL[0];

describe('the killer’s motion in an execution', () => {
  let fists: Frame[];
  let katana: Frame[];
  beforeAll(() => {
    force('kick');
    fists = played(ROLE.MARINE, 150);
    force();
    katana = played(ROLE.NINJA, 150);
  });

  it('arches his back under the raised blade, then rounds it over the blow', () => {
    for (const kill of [katana]) {
      const raised = arch(kill[78]);
      const after = arch(kill[EXEC.TICKS + 4]);
      expect(raised - after).toBeGreaterThan(0.9);
    }
  });

  it('plays a fists’ kill (the kick, glory/) out of the room itself', () => {
    // His boot on the belly, then his fist through the head as the lock ends.
    const near = (e: number, mine: number, his: number) =>
      Math.min(
        ...[-2, -1, 0, 1, 2].map(k =>
          dist(fists[e + k].killer.pos[mine], fists[e + k].prey.pos[his]),
        ),
      );
    expect(near(23, J.FOOT_L, J.SPINE)).toBeLessThan(0.3);
    expect(near(60, J.HAND_L, J.NECK)).toBeLessThan(0.25);
    expect(near(86, J.HAND_R, J.HEAD)).toBeLessThan(0.25);
    // His hands on the floor between the two, and he goes down from the pose he was in.
    const floor = fists[0].prey.pos[J.TOE_R][1];
    expect(fists[50].prey.pos[J.HAND_L][1] - floor).toBeLessThan(0.15);
    for (let e = EXEC.TICKS - 4; e < EXEC.TICKS + 50; e++) {
      const [was, is] = [fists[e].prey.pos, fists[e + 1].prey.pos];
      is.forEach((p, j) => expect(dist(p, was[j]), `joint ${j} at ${e}`).toBeLessThan(0.2));
    }
  });

  it('thrusts the blade furthest at his chest, then cuts his neck, on their ticks', () => {
    const blade = (e: number) =>
      ends(katana[e].killer.pos[J.HAND_R], katana[e].killer.rot[J.HAND_R]);
    const along = (e: number, j: number) =>
      near(katana[e].prey.pos[j], ...(blade(e) as [Vec3, Vec3]));
    const thrust = Array.from({ length: 9 }, (_, i) => along(strike - 4 + i, J.CHEST));
    expect(thrust.indexOf(Math.min(...thrust))).toBe(4);
    expect(thrust[4]).toBeLessThan(0.55);
    expect(along(EXEC.TICKS - 2, J.NECK)).toBeGreaterThan(0.4);
    expect(along(EXEC.TICKS - 1, J.NECK)).toBeLessThan(0.2);
  });

  it('keeps the blade clear of his legs and over the floor after the cut', () => {
    const floor = katana[0].prey.pos[J.FOOT_R][1] - 0.1;
    for (let e = EXEC.TICKS; e < EXEC.TICKS + 25; e++) {
      const { killer, prey } = katana[e];
      const [a, b] = ends(killer.pos[J.HAND_R], killer.rot[J.HAND_R]) as [Vec3, Vec3];
      for (let k = 0; k <= 10; k++) {
        const p = a.map((v, i) => v + ((b[i] - v) * k) / 10) as Vec3;
        expect(p[1]).toBeGreaterThan(floor + 0.3);
        for (const thigh of [J.THIGH_L, J.THIGH_R]) {
          expect(near(p, prey.pos[thigh], prey.pos[thigh + 1])).toBeGreaterThan(0.15);
          expect(near(p, prey.pos[thigh + 1], prey.pos[thigh + 2])).toBeGreaterThan(0.15);
        }
      }
    }
  });
});

describe('the xeno after its kill', () => {
  let kill: Frame[];
  const LAND = GLORY_TICKS + 30;
  beforeAll(() => {
    kill = played(ROLE.XENO, GLORY_TICKS + 230);
  });

  it('keeps its head on its prey and turns it slowly, back to the player’s look too', () => {
    const look = (e: number) => turn(kill[e].killer.rot[J.HEAD], [0, 0, -1]);
    for (let e = GLORY_TICKS + 2; e < kill.length; e++) {
      // 27 degrees a tick once, its face thrown up by its bite.
      expect(dist(look(e), look(e - 1))).toBeLessThan(0.12);
    }
    for (let e = GLORY_TICKS + 2; e < GLORY_TICKS + 130; e++) {
      expect(look(e)[1]).toBeLessThan(-0.3);
    }
  });

  it('eats and crouches calmly: no jerk of its back, its head or its arms', () => {
    const joints = [J.HEAD, J.CHEST, J.PELVIS, J.FOREARM_L, J.FOREARM_R, J.HAND_L, J.HAND_R];
    for (let e = LAND + 26; e < kill.length - 1; e++) {
      for (const j of joints) {
        const [a, b, c] = [e - 1, e, e + 1].map(t => kill[t].killer.pos[j]);
        expect(dist(a, b)).toBeLessThan(0.05);
        // Its speed's change in a tick: 4 cm as it tore at him.
        expect(dist(c, b.map((v, i) => 2 * v - a[i]) as Vec3)).toBeLessThan(0.015);
      }
    }
  });
});
