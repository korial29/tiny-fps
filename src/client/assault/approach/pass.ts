// Draws the shells' bursts in the sea round the round's first barges (schedule.ts), from the landing's weather
// (weather/pass.ts) and with its blending: each burst its foam then its column, two draws, on the round's clock alone, so
// that who joins late or looks from the hill sees the same.
import { LEAD_TICKS, RUN_TICKS } from '../../../shared/assault';
import type { LaneState } from '../../../shared/assault/lanes';
import { TICK_HZ } from '../../../shared/constants/core';
import type { WorldDef } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { linkProgram } from '../../render/program';
import { COLUMN, FOAM } from './data';
import { burstsOf } from './schedule';
import type { SeaBurst } from './schedule';
import { COLUMN_FRAG, COLUMN_VERT, FOAM_FRAG, FOAM_VERT, FOAM_VERTS, SPRITES } from './splash';

/** The round's tick from which nothing of them is left. */
const LAST = LEAD_TICKS + RUN_TICKS + FOAM.life * TICK_HZ;

/** The landing's clock as the frame has it (CtfScene). */
export interface Crossing {
  landing?: number;
  lanes?: readonly LaneState[];
  holder?: number;
}

/** A burst still to come: nothing of it shows. */
const UNBORN: SeaBurst = { at: 1e6, x: 0, z: 0, off: 0, side: 1, size: 0, seed: 0 };

export const createSplashes = (gl: WebGL2RenderingContext, def: Pick<WorldDef, 'assault'>) => {
  const barges = def.assault?.barges ?? [];
  let foam: ReturnType<typeof linkProgram>;
  let column: ReturnType<typeof linkProgram>;
  /** Not drawn yet: the first frame draws an unborn one, for the driver to make its pipelines then. */
  let cold = true;
  /** Those of this frame, and the eye they are sorted from. */
  const live: SeaBurst[] = [];
  let [ex, ez] = [0, 0];
  const farther = (a: SeaBurst, b: SeaBurst) =>
    (b.x - ex) ** 2 + (b.z - ez) ** 2 - (a.x - ex) ** 2 - (a.z - ez) ** 2;
  const foamDraw = () => gl.drawArrays(gl.TRIANGLES, 0, FOAM_VERTS);
  const columnDraw = () => gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, SPRITES);
  return {
    /** `roofs`: the texture unit of the map of what stands over each place (weather/pass.ts). */
    setup(roofs: number) {
      const names = ['m', 'E', 'T', 'B', 'Z', 'Hm', 'Lc', 'Px'];
      foam = linkProgram(gl, FOAM_VERT, FOAM_FRAG, names);
      gl.uniform1i(foam[1].Hm, roofs);
      column = linkProgram(gl, COLUMN_VERT, COLUMN_FRAG, names);
      gl.uniform1i(column[1].Hm, roofs);
      cold = true;
    },
    /** The view `vp` from `eye`, a pixel `px` radians wide, at `now` (s), in the light `lc`. */
    draw(
      { landing: t = -1, lanes, holder }: Crossing,
      vp: Float32Array,
      eye: Vec3,
      px: number,
      now: number,
      lc: readonly number[],
    ) {
      if (!cold && !(t >= 0 && t < LAST)) {
        return;
      }
      // The farthest first: a near column covers one behind it.
      live.length = 0;
      for (let k = 0; k < barges.length; k++) {
        for (const b of burstsOf(barges, k, lanes?.[k], holder)) {
          if (t > b.at && t < b.at + FOAM.life * TICK_HZ) {
            live.push(b);
          }
        }
      }
      [ex, ez] = [eye[0], eye[2]];
      live.sort(farther);
      if (cold) {
        live.push(UNBORN);
      }
      const pass = ([p, u]: typeof foam, life: number, draw: () => void) => {
        gl.useProgram(p);
        gl.uniformMatrix4fv(u.m, false, vp);
        gl.uniform3f(u.E, eye[0], eye[1], eye[2]);
        gl.uniform1f(u.T, now);
        gl.uniform1f(u.Px, px);
        gl.uniform3f(u.Lc, lc[0], lc[1], lc[2]);
        for (const b of live) {
          const age = (t - b.at) / TICK_HZ;
          if (age < life) {
            gl.uniform4f(u.B, b.x, b.z, age, b.seed);
            gl.uniform1f(u.Z, b.size);
            draw();
          }
        }
      };
      if (live.length) {
        pass(foam, FOAM.life, foamDraw);
        pass(column, COLUMN.drift + 1, columnDraw);
      }
      cold = false;
    },
  };
};
