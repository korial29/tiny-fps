// The Hunter's bare shoulders as he stands (the user, 2026-12-24: "the shoulders droop too much"):
// the skin posed, his arms held out, where they fell from the neck's foot into the arm.
import { beforeAll, describe, expect, it } from 'vitest';
import { cutAt, girthOf } from '../../../test/sections';
import { inv } from '../body/constants';
import { STRIDE, add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { load, replay } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { blendHunter, hunterPose, hunterRig } from './animation';
import { HUNTER_REST } from './rest';

beforeAll(load);

/** A set of pieces of its own (hunterRig()'s `cover`): the skin alone. */
const SKIN = 90;

/** His skin and joints on the last of `frames` of the move `move`, in the chest's rest frame. */
const posed = (move: string, frames: number) => {
  let pos: Vec3[] = [];
  let rot: Quat[] = [];
  replay({ role: 'hunter', move, frames, fps: 60 }, ({ p, s }) => {
    pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw);
    rot = s.rot.map((q): Quat => [...q]);
  });
  const rig = hunterRig(1, n => !/^(Marine anatomy|Right arm)$/.test(n), false, SKIN);
  const skin: number[] = [];
  for (const { joint, vertices: v } of rig.pieces) {
    for (let i = 0; i < v.length; i += STRIDE) {
      const at = turn(rot[joint], [v[i], v[i + 1], v[i + 2]]);
      skin.push(...add(at, pos[joint]), ...v.slice(i + 3, i + STRIDE));
    }
  }
  rig.bands.forEach(band => blendHunter(skin, band, pos, rot));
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
