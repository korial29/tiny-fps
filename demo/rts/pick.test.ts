import { describe, expect, it } from 'vitest';
import { project, viewProj } from '../../src/client/render/camera';
import { FOV_DEG } from '../../src/client/render/constants';
import { Room } from '../../src/shared/room';
import { eyeOf } from './camera';
import { FOV_ADD } from './data';
import { groundHit, rayOf } from './pick';

const world = new Room({ map: 'highline' }).world;

describe('the cursor’s pick', () => {
  const view = { ...eyeOf({ x: 44, y: 17.2, z: 120, yaw: 0.4, h: 40 }), fov: FOV_ADD };
  const aspect = 16 / 9;

  it('casts the ray the markers’ projection draws on: a point along it projects back under the cursor', () => {
    const tan = Math.tan(((FOV_DEG + view.fov) * Math.PI) / 360);
    const vp = viewProj(view.pov, view.yaw, view.pitch, aspect, 0, tan);
    for (const [sx, sy] of [
      [0.5, 0.5],
      [0.1, 0.8],
      [0.9, 0.2],
    ]) {
      const [o, d] = rayOf(view, sx, sy, aspect);
      const s = project(vp, o[0] + d[0] * 50, o[1] + d[1] * 50, o[2] + d[2] * 50)!;
      expect(s[0]).toBeCloseTo(sx, 4);
      expect(s[1]).toBeCloseTo(sy, 4);
    }
  });

  it('meets the first floor under the cursor: a Midtown roof, the canopy’s glass over the dais', () => {
    const roof = { ...eyeOf({ x: 48, y: 21.2, z: 174, yaw: 0.4, h: 40 }), fov: FOV_ADD };
    const hit = groundHit(world, rayOf(roof, 0.5, 0.5, aspect))!;
    expect(Math.hypot(hit[0] - 48, hit[2] - 174)).toBeLessThan(0.5);
    expect(hit[1]).toBeCloseTo(21.2, 1);
    // The dais (17.2) under its glass canopy (21.9): the ray stops on the glass.
    expect(groundHit(world, rayOf(view, 0.5, 0.5, aspect))![1]).toBeCloseTo(21.9, 1);
  });
});
