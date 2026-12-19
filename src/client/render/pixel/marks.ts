// What the pixel mode takes from each frame (Renderer.frame() calls it while the mode is on): the
// enemies it outlines in their team's colour (the user, 2026-12-15), the nearest FOES standing
// ones, their feet and height for the bodies' PIXEL twin (Fe, Fn in gbuffer.ts) and their colour
// for the lines' pass (edges.ts); the camera's axes, which that pass turns the normals by; and its
// forward along the ground, which the sky's bands run square to (Fh, bands.ts); and its view rays
// (forward, right and up times the half field's tangents), which the lines' pass finds each pixel's
// place by for its occlusion (edges.ts, 2026-12-18).
import { heightOf } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { createRgb } from '../colour';
import type { Setter } from '../shader';
import { CHAMPION_LINE, FOES } from './data';

type Uni = (f: Setter, n: string, ...a: unknown[]) => void;

/**
 * Takes the frame's foes (the players of `crowd` not in the colour `own`, standing, nearest `eye`
 * first; those `gilded`, a champion, are lined in gold), the camera's `right` and `up`, and its `fwd`, the tangent of half its field `tan` and
 * the target's `aspect` (width over height) for the view rays.
 */
export type Marks = (
  uni: Uni,
  crowd: PlayerState[],
  colors: ReadonlyMap<number, string>,
  own: string | undefined,
  eye: Vec3,
  right: Vec3,
  up: Vec3,
  gilded?: ReadonlySet<number>,
  fwd?: Vec3,
  tan?: number,
  aspect?: number,
) => void;

/**
 * The frame's marks, and what the last frame set: the foes' colours (3 a foe), the camera's right
 * and up (axes), its view rays (view: forward, right times tan times aspect, up times tan).
 */
export const createMarks = () => {
  const rgb = createRgb();
  const at = new Float32Array(FOES * 4);
  const teams = new Float32Array(FOES * 3);
  const axes = new Float32Array(6);
  const view = new Float32Array(9);
  /** The camera's forward along the ground (Fh, bands.ts): its right turned a quarter round y. */
  const ahead = new Float32Array(3);
  const mark: Marks = (
    uni,
    crowd,
    colors,
    own,
    eye,
    right,
    up,
    gilded,
    fwd,
    tan = 1,
    aspect = 1,
  ) => {
    const near = (p: PlayerState) => (p.x - eye[0]) ** 2 + (p.z - eye[2]) ** 2;
    const foes = crowd
      .filter(p => !p.down && colors.get(p.id) !== own)
      .sort((a, b) => near(a) - near(b))
      .slice(0, FOES);
    foes.forEach((p, i) => {
      at.set([p.x, p.y, p.z, heightOf(p) + 0.3], i * 4);
      teams.set(rgb(gilded?.has(p.id) ? CHAMPION_LINE : (colors.get(p.id) ?? '#888')), i * 3);
    });
    uni('uniform4fv', 'Fe', at);
    uni('uniform1i', 'Fn', foes.length);
    axes.set(right);
    axes.set(up, 3);
    const r = Math.hypot(right[0], right[2]) || 1;
    ahead[0] = right[2] / r;
    ahead[2] = -right[0] / r;
    uni('uniform3fv', 'Fh', ahead);
    if (fwd) {
      for (let i = 0; i < 3; i++) {
        view[i] = fwd[i];
        view[3 + i] = right[i] * tan * aspect;
        view[6 + i] = up[i] * tan;
      }
    }
  };
  return { mark, teams, axes, view };
};
