import { describe, expect, it } from 'vitest';
import { JOINT as J, PARENT, RESTS, SKELETON, turn } from '../rig';
import type { Quat } from '../rig';
import { SWING_L, SWING_R } from '../skin/lofts';
import { beast } from '../skin/pose';
import { posed } from '../pose/report/clearance';
import { lastPose, load } from '../pose/report/run';
import { HEAD, proportions } from '../pose/report/proportions';

/**
 * The xeno's shoulder joint sits over the chest's mid-depth and the relaxed upper arm hangs near
 * vertical (the user, 2026-12-10: the arms sat too far forward of the bust).
 */
describe('the standing xeno shoulders', () => {
  it('put the joint over the trunk mid-depth and hang the upper arm near vertical', async () => {
    await load();
    const { s, ground } = lastPose({
      role: 'xeno',
      move: 'idle',
      frames: 30,
      fps: 60,
      build: 0,
      weapon: 'none',
      plain: true,
    });
    const { height: H, shoulder_h } = proportions(s, ground, HEAD.xeno);
    // PR #723's height; #728's unrolled collarbones had lifted it to 87.1 %.
    expect(Math.abs(shoulder_h - 84.1)).toBeLessThan(1);
    const rest = RESTS[SKELETON.XENO];
    const world: number[][] = [];
    rest.forEach((o: number[], j: number) => {
      const p = PARENT[j] < 0 ? [0, 0, 0] : world[PARENT[j]];
      world[j] = [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
    });
    const q = s.rot[J.CHEST];
    const inv: Quat = [-q[0], -q[1], -q[2], q[3]];
    const toChest = (p: number[]) => {
      const d = turn(inv, [
        p[0] - s.pos[J.CHEST][0],
        p[1] - s.pos[J.CHEST][1],
        p[2] - s.pos[J.CHEST][2],
      ]);
      return [d[0] + world[J.CHEST][0], d[1] + world[J.CHEST][1], d[2] + world[J.CHEST][2]];
    };
    const sk = beast(1);
    const n = sk.v.length / 6;
    for (const [a, f] of [
      [J.ARM_R, J.FOREARM_R],
      [J.ARM_L, J.FOREARM_L],
    ]) {
      const sh = toChest(s.pos[a]);
      let zmin = Infinity;
      let zmax = -Infinity;
      for (let i = 0; i < n; i++) {
        const js = [sk.j[i * 2], sk.j[i * 2 + 1]];
        if (!js.every(j => j === J.CHEST || j === J.SPINE || j === J.NECK)) {
          continue;
        }
        if (Math.abs(sk.v[i * 6 + 1] - sh[1]) > 0.02 || Math.abs(sk.v[i * 6]) > 0.1) {
          continue;
        }
        zmin = Math.min(zmin, sk.v[i * 6 + 2]);
        zmax = Math.max(zmax, sk.v[i * 6 + 2]);
      }
      const offset = ((sh[2] - (zmin + zmax) / 2) / H) * 100;
      expect(Math.abs(offset)).toBeLessThan(1);
      const arm = [0, 1, 2].map(k => s.pos[f][k] - s.pos[a][k]);
      const ahead = (Math.atan2(-arm[2], -arm[1]) * 180) / Math.PI;
      expect(Math.abs(ahead)).toBeLessThan(10);
    }
  });

  // The user, 2026-12-13 ("remove the black bars under its armpits"): the arm's opening hung 9 cm
  // under the joint, and its first strip ran 14 to 17 cm from there to the arm, in the open. They
  // meet under the deltoid's ball now (ARM_HOLE, ARM_CAP): 5 to 7 cm, 4 cm under the joint.
  it('bridge no skin from the ribs to the arms below the deltoid', async () => {
    await load();
    const { s } = lastPose({
      role: 'xeno',
      move: 'idle',
      frames: 30,
      fps: 60,
      build: 0,
      weapon: 'none',
      plain: true,
    });
    const ARMS: number[] = [
      J.ARM_L,
      J.ARM_R,
      J.FOREARM_L,
      J.FOREARM_R,
      J.HAND_L,
      J.HAND_R,
      SWING_L,
      SWING_R,
    ];
    for (const lod of [0, 1, 3]) {
      const sk = beast(lod);
      const q = posed(sk, s);
      const armed = (i: number) =>
        +ARMS.includes(sk.j[i * 2]) * (1 - sk.w[i]) + +ARMS.includes(sk.j[i * 2 + 1]) * sk.w[i] >=
        0.5;
      let joins = 0;
      let longest = 0;
      let lowest = Infinity;
      for (let t = 0; t < sk.t.length; t += 3) {
        const tri = [...sk.t.subarray(t, t + 3)];
        const chest = tri.filter(i => !armed(i));
        // The lofts' alone: the deltoid's ball is one muscle over both.
        if (tri[0] >= sk.d!.skin || !chest.length || chest.length === 3) {
          continue;
        }
        joins++;
        tri.forEach((a, e) => {
          const b = tri[(e + 1) % 3];
          const edge = [0, 1, 2].map(r => q[a * 6 + r] - q[b * 6 + r]);
          longest = Math.max(longest, Math.hypot(...edge));
        });
        for (const i of chest) {
          const joint = s.pos[q[i * 6] > 0 ? J.ARM_R : J.ARM_L];
          lowest = Math.min(lowest, q[i * 6 + 1] - joint[1]);
        }
      }
      expect(joins).toBeGreaterThan(0);
      expect(longest).toBeLessThan(0.08);
      expect(lowest).toBeGreaterThan(-0.05);
    }
  });
});
