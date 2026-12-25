// The Hunter's bare shoulders as he stands (the user, 2026-12-24: "the shoulders droop too much"):
// the skin posed, his arms held out, where they fell from the neck's foot into the arm.
import { beforeAll, describe, expect, it } from 'vitest';
import { cutAt, girthOf } from '../../../test/sections';
import { inv } from '../body/constants';
import { STRIDE, add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { load, replay } from '../pose/report/run';
import { JOINT as J, axis, turn } from '../rig';
import type { Quat } from '../rig';
import { blendHunter, hunterPose, hunterRig, unmasked } from './animation';
import { HUNTER_REST } from './rest';

beforeAll(load);

/** A set of pieces of its own (hunterRig()'s `cover`): the skin alone. */
const SKIN = 90;

/** His joints on the last of `frames` of the move `move`. */
const stood = (move: string, frames: number) => {
  let pos: Vec3[] = [];
  let rot: Quat[] = [];
  replay({ role: 'hunter', move, frames, fps: 60 }, ({ p, s }) => {
    pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw);
    rot = s.rot.map((q): Quat => [...q]);
  });
  return { pos, rot };
};

/** His skin on the joints `pos`, `rot`. */
const drawn = (pos: Vec3[], rot: Quat[]): number[] => {
  const rig = hunterRig(1, n => !/^(Marine anatomy|Right arm)$/.test(n), false, SKIN);
  const skin: number[] = [];
  for (const { joint, vertices: v } of rig.pieces) {
    for (let i = 0; i < v.length; i += STRIDE) {
      const at = turn(rot[joint], [v[i], v[i + 1], v[i + 2]]);
      skin.push(...add(at, pos[joint]), ...v.slice(i + 3, i + STRIDE));
    }
  }
  rig.bands.forEach(band => blendHunter(skin, band, pos, rot));
  return skin;
};

/** His skin and joints on the last of `frames` of the move `move`, in the chest's rest frame. */
const posed = (move: string, frames: number) => {
  const { pos, rot } = stood(move, frames);
  const skin = drawn(pos, rot);
  const back = inv(rot[J.CHEST]);
  const home = (p: Vec3) => add(turn(back, sub(p, pos[J.CHEST])), HUNTER_REST[J.CHEST]);
  for (let i = 0; i < skin.length; i += STRIDE) {
    [skin[i], skin[i + 1], skin[i + 2]] = home([skin[i], skin[i + 1], skin[i + 2]]);
  }
  return { skin, joints: pos.map(home) };
};
describe('his bare shoulders as he stands', () => {
  it.each([
    ['left', -1, J.ARM_L, J.FOREARM_L],
    ['right', 1, J.ARM_R, J.FOREARM_R],
  ])('are near level and round: %s', (_, side, arm, fore) => {
    const { skin, joints } = posed('idle', 60);
    const top = (x: number) =>
      Math.max(...cutAt(skin, [side * x, 0, 0], [1, 0, 0], 9).map(p => p[1]));
    // From the neck's foot to over the shoulder's point: 38 to 49 degrees before, as he breathes.
    const slope = (Math.atan2(top(0.1) - top(0.3), 0.2) * 180) / Math.PI;
    expect(slope).toBeGreaterThan(14);
    expect(slope).toBeLessThan(23);
    // Rounded off past it, no square corner.
    expect(top(0.26) - top(0.32)).toBeGreaterThan(0.03);
    // The deltoid stands out as far as the shoulder's height: 29 cm from the middle before.
    const out = (y: number) =>
      Math.max(...cutAt(skin, [0, y, 0], [0, 1, 0], 9).map(p => side * p[0]));
    expect(out(1.7)).toBeGreaterThan(0.315);
    // And bigger round than the upper arm under it.
    const along = sub(joints[fore], joints[arm]);
    const girth = (t: number) =>
      girthOf(cutAt(skin, add(joints[arm], along.map(v => v * t) as Vec3), along, 0.12), along)
        .girth;
    expect(girth(0.2)).toBeGreaterThan(girth(0.57) + 0.005);
  });
});

describe('his armpits (the user, 2026-12-25: too low, the arm one block with the chest)', () => {
  it.each([
    ['left', -1],
    ['right', 1],
  ])('open level with the lower third of the pectoral: %s', (_, side) => {
    const { skin } = posed('idle', 60);
    /** Whether light shows between his flank and his arm at the height `y`. */
    const open = (y: number) => {
      const spans: [number, number][] = [];
      for (let i = 0; i < skin.length; i += 3 * STRIDE) {
        const xs = cutAt(skin.slice(i, i + 3 * STRIDE), [0, y, 0], [0, 1, 0], 9).map(
          p => side * p[0],
        );
        if (xs.length) {
          spans.push([Math.min(...xs), Math.max(...xs)]);
        }
      }
      spans.sort((a, b) => a[0] - b[0]);
      let end = 0;
      return spans.some(([from, to]) => {
        const gap = end > 0.15 && end < 0.3 && from > end + 0.004;
        end = Math.max(end, to);
        return gap;
      });
    };
    let y = 1.7;
    while (!open(y) && y > 1.4) {
      y -= 0.005;
    }
    // 1.59 at first, then 1.62, still too low in the picture.
    expect(y).toBeGreaterThan(1.637);
    expect(y).toBeLessThan(1.67);
  });

  it('have a hollow before them, between the pectoral and the deltoid', () => {
    const { skin } = posed('idle', 60);
    /** How far ahead the skin is at `x` across and `y` up. */
    const ahead = (x: number, y: number) =>
      Math.max(
        ...cutAt(skin, [x, 0, 0], [1, 0, 0], 9)
          .filter(p => Math.abs(p[1] - y) < 0.012)
          .map(p => -p[2]),
      );
    // Under the straight line from one to the other: 2 cm over it before.
    const hollow = (ahead(-0.18, 1.64) + ahead(-0.26, 1.64)) / 2 - ahead(-0.225, 1.64);
    expect(hollow).toBeGreaterThan(0.01);
  });

  it('do not tear with the arm raised, before him or out', () => {
    const rest = drawn(
      HUNTER_REST,
      HUNTER_REST.map((): Quat => [0, 0, 0, 1]),
    );
    const met = new Map<string, number[]>();
    for (let i = 0; i < rest.length; i += STRIDE) {
      const key = [0, 1, 2].map(k => Math.round(rest[i + k] * 1e4)).join();
      met.set(key, [...(met.get(key) ?? []), i]);
    }
    for (const about of [
      [1, 0, 0],
      [0, 0, 1],
    ] as Vec3[]) {
      for (let a = 0; a <= 2.8; a += 0.4) {
        const rot = HUNTER_REST.map((): Quat => [0, 0, 0, 1]);
        const pos = HUNTER_REST.map(p => [...p] as Vec3);
        const q = axis(about, a);
        for (const j of [J.ARM_R, J.FOREARM_R, J.HAND_R]) {
          rot[j] = q;
          pos[j] = add(HUNTER_REST[J.ARM_R], turn(q, sub(HUNTER_REST[j], HUNTER_REST[J.ARM_R])));
        }
        const skin = drawn(pos, rot);
        let gap = 0;
        for (const [first, ...others] of met.values()) {
          // The shoulder alone.
          if (rest[first] < 0.1 || rest[first + 1] < 1.45) {
            continue;
          }
          for (const i of others) {
            gap = Math.max(gap, Math.hypot(...[0, 1, 2].map(k => skin[i + k] - skin[first + k])));
          }
        }
        expect(gap, `${about} ${a}`).toBeLessThan(0.002);
      }
    }
  });
});

it('has a neck in keeping with his shoulders (the user, 2026-12-25: a bit too long)', () => {
  const parts = unmasked(1);
  const ys = (name: string) => {
    const out: number[] = [];
    for (let i = 0; i < parts[name].length; i += STRIDE) {
      if (Math.abs(parts[name][i]) < 0.03 && parts[name][i + 2] < 0) {
        out.push(parts[name][i + 1]);
      }
    }
    return out;
  };
  // From the net's hem to the chin: 8 cm at first, then 6, still too long.
  const long = Math.min(...ys('Bare skull')) - Math.max(...ys('Yoke'));
  expect(long).toBeGreaterThan(0.038);
  expect(long).toBeLessThan(0.046);
});
