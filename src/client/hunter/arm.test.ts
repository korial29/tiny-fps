// The Hunter's bare arms (the user, 2026-12-25: "very angular, they must be rounded to have the shape
// of the muscles"): his near level, which the match and the character picture both draw.
import { beforeAll, describe, expect, it } from 'vitest';
import { cutAt } from '../../../test/sections';
import { STRIDE, add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { MAPS } from '../../shared/maps';
import { spawn } from '../../shared/physics';
import { KITS, ROLE } from '../../shared/kit';
import { build } from '../../shared/world';
import { HUNTER_GEAR } from '../soldier/data/hunter';
import { createRunner } from '../soldier/runner';
import { stance } from '../soldier/stance';
import { load, replay } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { blendHunter, hunterPose, hunterRig } from './animation';
import { hunter } from './model';
import { HUNTER_REST } from './rest';

beforeAll(load);

const parts = hunter(1);
const skin = [...parts['Marine anatomy'], ...parts['Right arm']];
const SIDES: [string, number, number, number][] = [
  ['left', -1, J.ARM_L, J.FOREARM_L],
  ['right', 1, J.ARM_R, J.FOREARM_R],
];

/** The level section `t` along the upper arm at rest, its points in order round the bone, outward and ahead. */
const section = (side: number, arm: number, fore: number, t: number): [number, number][] => {
  const at = HUNTER_REST[arm].map((v, k) => v + (HUNTER_REST[fore][k] - v) * t) as Vec3;
  const cut = cutAt(skin, at, [0, 1, 0], 0.12).map((p): [number, number] => [
    side * (p[0] - at[0]),
    at[2] - p[2],
  ]);
  cut.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return cut.filter((p, i) => far(p, cut[(i + 1) % cut.length]) > 0.002);
};
const degrees = (x: number) =>
  (Math.abs(x - 2 * Math.PI * Math.round(x / (2 * Math.PI))) * 180) / Math.PI;

const RIG = () => hunterRig(1, n => !/^(Marine anatomy|Right arm)$/.test(n), false, 90);
/** His skin on the joints `pos`, `rot`. */
const drawn = (pos: Vec3[], rot: Quat[]): number[] => {
  const rig = RIG();
  const out: number[] = [];
  for (const { joint, vertices: v } of rig.pieces) {
    for (let i = 0; i < v.length; i += STRIDE) {
      out.push(
        ...add(turn(rot[joint], [v[i], v[i + 1], v[i + 2]]), pos[joint]),
        ...v.slice(i + 3, i + STRIDE),
      );
    }
  }
  rig.bands.forEach(band => blendHunter(out, band, pos, rot));
  return out;
};
interface Pose {
  pos: Vec3[];
  rot: Quat[];
}
/** As he stands in a match. */
const idle = (): Pose => {
  let pose: Pose = { pos: [], rot: [] };
  replay({ role: 'hunter', move: 'idle', frames: 60, fps: 60 }, ({ p, s }) => {
    pose = {
      pos: hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw),
      rot: s.rot.map((q): Quat => [...q]),
    };
  });
  return pose;
};
/** What the character screen has him hold (hud/lobby.ts MENU_ARMS). */
const HELD = { blade: true, wield: true, clip: 1 };
/** As the character screen shows him (render/portrait.ts): his gear on him, the claw out. */
const picture = (): Pose => {
  const p = { ...spawn(1, build(MAPS.highline), 0, 0, KITS[ROLE.HUNTER]), ...HUNTER_GEAR, ...HELD };
  const r = createRunner(p, undefined, 0, { role: ROLE.HUNTER }, false);
  const { s } = stance(r);
  return {
    pos: hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw).map(v => [...v] as Vec3),
    rot: s.rot.map((q): Quat => [...q]),
  };
};

describe.each(SIDES)('his bare arm: %s', (_, side, arm, fore) => {
  it('has no corner round it', () => {
    let most = 0;
    for (const t of [0.42, 0.5, 0.57, 0.65, 0.75, 0.85, 0.95]) {
      const ring = section(side, arm, fore, t);
      const way = ring.map((p, i) => {
        const q = ring[(i + 1) % ring.length];
        return Math.atan2(q[1] - p[1], q[0] - p[0]);
      });
      way.forEach((w, i) => (most = Math.max(most, degrees(way[(i + 1) % way.length] - w))));
    }
    // 61 degrees before.
    expect(most).toBeLessThan(30);
  });

  it('has a biceps parted from the triceps by a soft groove outside, fullest at the middle of the arm', () => {
    /** How far the skin is from the bone at the height `t`, `round` it: 0 outward, 90 ahead. */
    const out = (t: number, round: number) => {
      const ring = section(side, arm, fore, t);
      const off = (p: [number, number]) =>
        degrees(Math.atan2(p[1], p[0]) - (round * Math.PI) / 180);
      const near = ring.filter(p => off(p) < 16);
      return near.reduce((sum, p) => sum + Math.hypot(...p), 0) / near.length;
    };
    // The straight line from the biceps to the outer side: a round arm stands 2 cm over it.
    const [a, b] = [out(0.57, 95), out(0.57, 5)];
    const line = (Math.SQRT2 * a * b) / (a + b);
    expect(line - out(0.57, 50)).toBeGreaterThan(-0.016);
    expect(out(0.57, 105) - out(0.92, 105)).toBeGreaterThan(0.018);
    expect(out(0.57, 105) - out(0.4, 105)).toBeGreaterThan(0.004);
  });

  it.each(['idle', 'picture'])('runs from the shoulder to the elbow without a dip: %s', pose => {
    const { pos, rot } = pose === 'idle' ? idle() : picture();
    const body = drawn(pos, rot);
    const along = sub(pos[fore], pos[arm]);
    const u = unit(along);
    // Outward and behind him, square to the arm, turned with his chest.
    const square = (v: Vec3) => {
      const d = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
      return unit(v.map((x, k) => x - d * u[k]) as Vec3);
    };
    const outward = square(turn(rot[J.CHEST], [side, 0, 0]));
    const behind = square(turn(rot[J.CHEST], [0, 0, 1]));
    // His outline from ahead and from behind, from beside and between the two.
    for (const [name, a] of [
      ['ahead', 0],
      ['between', Math.PI / 4],
      ['beside', Math.PI / 2],
    ] as [string, number][]) {
      const way = outward.map((v, k) => v * Math.cos(a) + behind[k] * Math.sin(a));
      const line = Array.from({ length: 17 }, (_, i) => {
        const at = pos[arm].map((v, k) => v + along[k] * 0.05 * i) as Vec3;
        return Math.max(
          ...cutAt(body, at, along, 0.13).map(p =>
            sub(p, at).reduce((sum, x, k) => sum + x * way[k], 0),
          ),
        );
      });
      // Under the straight lines from the deltoid to the triceps: the deepest.
      let dip = 0;
      for (let i = 2; i < 7; i++) {
        for (let j = 9; j < 16; j++) {
          for (let k = i + 1; k < j; k++) {
            dip = Math.max(dip, line[i] + ((line[j] - line[i]) * (k - i)) / (j - i) - line[k]);
          }
        }
      }
      // 16 to 23 mm from ahead before.
      expect(dip, name).toBeLessThan(0.003);
    }
  });

  it('is parted from the pectoral by a shaded groove', () => {
    /** How light the hide is before him at `x` across, level with the armpit. */
    const light = (x: number) => {
      let [sum, weight] = [0, 0];
      for (let i = 0; i < skin.length; i += STRIDE) {
        const [px, y, z] = [side * skin[i], skin[i + 1], skin[i + 2]];
        if (z < -0.1 && y > 1.66 && y < 1.73) {
          const w = Math.exp(-(((px - x) / 0.015) ** 2));
          sum += w * skin[i + 6];
          weight += w;
        }
      }
      return sum / weight;
    };
    // As light as the deltoid before.
    expect(light(0.222)).toBeLessThan(0.8 * Math.min(light(0.15), light(0.3)));
  });
});
