// The glory kills as drawn from start to end (the user, 2026-12-03): what a still of one pose cannot show.
import { beforeAll, describe, expect, it } from 'vitest';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { force } from '../../glory/moves';
import { played } from './played';
import type { Frame } from './played';
import { dist } from './testing';

describe('the killer’s motion in an execution', () => {
  let fists: Frame[];
  beforeAll(() => {
    force('kick');
    fists = played(ROLE.MARINE, 150);
    force();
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
