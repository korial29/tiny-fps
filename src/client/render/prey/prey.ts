// The prey of a vision's frame (Renderer.vision(), hunterVision()): who is revealed, sent to the
// VISION twins (Ve, Vk: VISION_PIXEL), and, in the xeno's, the contour of those near and in sight.
import { heightOf } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { hidden } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Fill } from '../fill';
import type { Programs } from '../programs';
import type { Session } from '../state';
import { GLOW_FULL, LINE_BEHIND, LINE_LEAST, LINE_WIDE } from './data';
import { SPAN } from './spans';
import { glowAt, lineAt, reachOf } from './near';

/** The most prey a frame shows: Ve's size (HEAD in shader/pieces.ts). */
const MOST = 16;

export interface Prey {
  /** The prey of the frame, from the players drawn `crowd` in their `colors`, `own` the eye's own: their uniforms, and what the frame's other passes ask of them. */
  mark: (
    crowd: PlayerState[],
    colors: ReadonlyMap<number, string>,
    own: string | undefined,
    eye: Vec3,
  ) => void;
  /** How many the frame has, the fallen near among them. */
  n: () => number;
  /** How much of the contour the player `id` has in this frame, 0 to 1 (lineAt()). */
  line: (id: number) => number;
  /**
   * The contours, after the map and before the bodies, which then cover all of them but the line:
   * no crease inside a silhouette. Twice: seen against the map at its own depth, leaving none; then
   * its depth alone, LINE_BEHIND the prey, so neither the sky nor what stands behind draws over
   * it. `first`: the frame's first vertex; `w`, `h`: the picture's size.
   */
  contours: (vp: Float32Array, fwd: Vec3, eye: Vec3, first: number, w: number, h: number) => void;
}

export const createPrey = (
  gl: WebGL2RenderingContext,
  world: World,
  S: Session,
  P: Programs,
  F: Fill,
  /** Draws the frame's pieces from one to before another, as in a depth pass. */
  place: (from: number, to: number) => void,
): Prey => {
  let prey: PlayerState[] = [];
  /** Those who fell near and in sight: no glow, no line, but their colours and their blood's stay (data.ts). */
  let fallen: PlayerState[] = [];
  const glows = new Float32Array(MOST);
  const { uni } = P;
  /** Whether the eye sees the head or the chest of `p`. */
  const inSight = (eye: Vec3, p: PlayerState, h: number) =>
    [0.6, 0.95].some(k => !hidden(world, eye, [p.x, p.y + h * k, p.z]));
  return {
    mark: (crowd, colors, own, eye) => {
      // Xeno vision uses enemy positions to reveal them through walls.
      const mode = S.seeing ? 0 : S.hunterMode;
      prey = S.seeing
        ? crowd.filter(p => !p.down && colors.get(p.id) !== own)
        : mode
          ? [...S.hunterTargets, ...(mode === 1 ? S.hunterCold : [])].filter(p => !p.down)
          : [];
      prey.length = Math.min(prey.length, MOST);
      fallen = S.seeing
        ? crowd.filter(p => p.down && reachOf(eye, p) < GLOW_FULL && inSight(eye, p, heightOf(p)))
        : [];
      fallen.length = Math.min(fallen.length, MOST - prey.length);
      const shown = [...prey, ...fallen];
      P.see(!!(S.seeing || mode));
      uni('uniform1i', 'Vn', S.seeing || mode ? shown.length + 1 : 0);
      uni('uniform1i', 'Hv', mode);
      if (!shown.length) {
        return;
      }
      uni(
        'uniform4fv',
        'Ve',
        shown.flatMap((p, i) => {
          const h = heightOf(p);
          const seen = i >= prey.length || inSight(eye, p, h);
          // Behind a wall it glows whole at any distance, and so does all the Hunter sees.
          glows[i] = S.seeing && seen ? glowAt(reachOf(eye, p)) : 1;
          if (i >= prey.length) {
            glows[i] *= -1;
          }
          // A cold one (thermal, a xeno) is told by its height 100 m too tall: all blue.
          const cold = mode === 1 && S.hunterCold.includes(p) ? 100 : 0;
          return [p.x, p.y, p.z, seen ? h + 0.3 + cold : -h - 0.3 - cold];
        }),
      );
      uni('uniform1fv', 'Vk', glows);
    },
    n: () => prey.length + fallen.length,
    line: id => {
      const i = prey.findIndex(p => p.id === id);
      return i < 0 ? 0 : lineAt(glows[i]);
    },
    contours: (vp, fwd, eye, first, w, h) => {
      let on = false;
      for (let i = 0; i < prey.length; i++) {
        const k = lineAt(glows[i]);
        const { spans } = F;
        let at = 0;
        while (at < spans.length && spans[at] !== prey[i].id) {
          at += SPAN;
        }
        if (!k || at >= spans.length) {
          continue;
        }
        if (!on) {
          on = true;
          P.use(P.outline());
        }
        const p = prey[i];
        const px = Math.max(LINE_LEAST, h * LINE_WIDE) * k;
        const [a, b] = [spans[at + 1], spans[at + 2]];
        // The depth on the picture of the plane LINE_BEHIND his middle.
        const far =
          (p.x - eye[0]) * fwd[0] +
          (p.y + heightOf(p) / 2 - eye[1]) * fwd[1] +
          (p.z - eye[2]) * fwd[2] +
          LINE_BEHIND;
        const [x, y, z] = eye.map((e, j) => e + fwd[j] * far);
        const behind =
          (vp[2] * x + vp[6] * y + vp[10] * z + vp[14]) /
          (vp[3] * x + vp[7] * y + vp[11] * z + vp[15]);
        for (const depth of [2, behind]) {
          const write = depth < 1;
          if (write && far <= LINE_BEHIND / 2) {
            break;
          }
          gl.depthMask(write);
          gl.colorMask(!write, !write, !write, !write);
          uni('uniform4f', 'Lw', (2 * px) / w, (2 * px) / h, w / h, depth);
          if (b > a) {
            gl.drawArrays(gl.TRIANGLES, first + a / STRIDE, (b - a) / STRIDE);
          }
          place(spans[at + 3], spans[at + 4]);
        }
      }
      if (on) {
        gl.depthMask(true);
        gl.colorMask(true, true, true, true);
        P.use(P.land);
      }
    },
  };
};
