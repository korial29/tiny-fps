// The enemies the pixel mode outlines in their team's colour (the user, 2026-12-15): each frame,
// the nearest FOES standing ones, their feet and height for the bodies' PIXEL twin (Fe, Fn in
// gbuffer.ts), their colour for the edges pass (edges.ts).
import { heightOf } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { createRgb } from '../colour';
import type { Setter } from '../shader';
import { FOES } from './data';

type Uni = (f: Setter, n: string, ...a: unknown[]) => void;

/** Marks the frame's foes: the players of `crowd` not in the colour `own`, standing, nearest `eye` first. */
export type Foes = (
  uni: Uni,
  crowd: PlayerState[],
  colors: ReadonlyMap<number, string>,
  own: string | undefined,
  eye: Vec3,
) => void;

/** The foes' marks, and their colours (3 a foe) as the last frame set them. */
export const createFoes = () => {
  const rgb = createRgb();
  const at = new Float32Array(FOES * 4);
  const teams = new Float32Array(FOES * 3);
  const mark: Foes = (uni, crowd, colors, own, eye) => {
    const near = (p: PlayerState) => (p.x - eye[0]) ** 2 + (p.z - eye[2]) ** 2;
    const foes = crowd
      .filter(p => !p.down && colors.get(p.id) !== own)
      .sort((a, b) => near(a) - near(b))
      .slice(0, FOES);
    foes.forEach((p, i) => {
      at.set([p.x, p.y, p.z, heightOf(p) + 0.3], i * 4);
      teams.set(rgb(colors.get(p.id) ?? '#888'), i * 3);
    });
    uni('uniform4fv', 'Fe', at);
    uni('uniform1i', 'Fn', foes.length);
  };
  return { mark, teams };
};
