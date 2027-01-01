import type { Cast } from './cascade/data';
import { SHADOW, STILL } from './constants';
import type { Setter } from './shader';
import type { Pieces } from './store';
import { ARC } from '../gun/data/paint';
import { packed } from '../armor/bell/bend';
import { DENSE } from '../xeno/data/bend';

/** A piece's power-up, fury and gold when it has none. */
const NO_GLOW = [0, 0, 0] as const;
/** A piece's fold when it has none (Draw.o). */
const UNFOLDED = new Float32Array(4);
/** What a piece burns in when it does not say: the rail gun's violet, nothing charred first. */
const BOLT = [...ARC, 0];
/** Where a blade's line is drawn in the near shadow window, in texels aside: round it, so three texels wide or more at any slope. */
const WIDE = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(y => [x, y] as const));

/** The frame's pieces `from` one `to` before another (all of them), drawn after the frame's own vertices in every pass; in a `depth` pass, not the thin ones but in the sun's near window's. */
export const placePieces = (
  gl: WebGL2RenderingContext,
  uni: (f: Setter, n: string, ...a: unknown[]) => void,
  pieces: Pieces,
  glowPieces: (readonly [gp: number, fu: number, au: number] | undefined)[],
  main: WebGLVertexArrayObject,
  kept: WebGLVertexArrayObject,
  none: WebGLVertexArrayObject,
  depth: Cast = false,
  from = 0,
  to = pieces.length,
) => {
  let [gp, fu, au] = [0, 0, 0];
  for (let i = from; i < to; i++) {
    const { m, q, t, k, f, w, h, s, z, v, b, c, e, l, o } = pieces[i];
    const [g, r, a] = glowPieces[i] ?? NO_GLOW;
    if (!depth && (g !== gp || r !== fu || a !== au)) {
      [gp, fu, au] = [g, r, a];
      uni('uniform1f', 'Gp', gp);
      uni('uniform1f', 'Fu', fu);
      uni('uniform1f', 'Au', au);
    }
    if (depth && depth !== 'thin' && s) {
      continue;
    }
    uni('uniform1f', 'Ak', +(w ?? 0));
    uni('uniform1f', 'Fz', z ?? 0);
    if (o) {
      uni('uniform4fv', 'Fd', o);
    }
    // The embers' triangles counted from the piece's own first vertex, as dissolve() does: a blade's line
    // in the store before it put the count a vertex off, and triangles torn in two ran to the floor. The
    // bolt's are left as they were (its look stays as it is, the user, 2026-12-31).
    uni('uniform1i', 'Zo', v && !f ? m.first : 0);
    if (z && !depth) {
      uni('uniform4fv', 'Zc', v ?? BOLT);
    }
    if (f) {
      // Posed by the shader from its texels: no vertex array.
      gl.bindVertexArray(none);
      uni('uniform1i', 'Sm', f.kind);
      uni('uniform1f', 'Ss', f.seed ?? 0);
      // The skin's last: 2 its chitin (CHITIN), 3 a woven suit (WEAVE), 4 the ninja's plated armour (quilted on the trunk, Wa + 4), 5 the same with its breastplate painted, else whether an armour is plated.
      const [at, count] = (depth === 'thin' && f.low) || [f.at, m.count];
      uni(
        'uniform4i',
        'Sb',
        ...at,
        f.chitin ? 2 : f.woven ? 3 : f.quilt ? 4 + +!!f.breast : +!!f.plate,
      );
      uni('uniform4fv', 'Sq', f.d);
      uni('uniform3fv', 'Sp', f.pal);
      uni('uniform4fv', 'Sw', f.face);
      uni('uniform3fv', 'Sc', [...(f.plate ?? [0, 0, 0]), ...(f.accent ?? [0, 0, 0])]);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      uni('uniform1i', 'Sm', 0);
    } else {
      gl.bindVertexArray(kept);
      uni('uniform4fv', 'R', [...q, ...t, k]);
      if (b) {
        // A xeno's tail, bent along its frames (mode 5): R[0].x its stretch, R[1] its vertebrae's length and count, the rings of one and how many have a frame at each.
        uni('uniform1i', 'Sm', 5);
        uni('uniform4fv', 'Sq', b.d);
        uni('uniform4fv', 'R', [b.k, 0, 0, 1, b.z, b.n, b.s, DENSE]);
      } else if (h) {
        // Close hair, coloured and swayed by the shader (mode 3, swayOf()).
        uni('uniform1i', 'Sm', 3);
        uni('uniform3fv', 'Hc', h.rgb);
        uni('uniform4f', 'Hs', ...h.sw, h.t);
      }
      if (e) {
        // The marine's shoulder bell, bent between the trunk and the arm (mode 7).
        uni('uniform1i', 'Sm', 7);
        uni('uniform4fv', 'Sq', packed(e));
      }
      if (c && !depth) {
        // The painted run in mode 6, between what comes before it and after it.
        const [start, end] = c.run;
        if (start) {
          gl.drawArrays(gl.TRIANGLES, m.first, start);
        }
        uni('uniform1i', 'Sm', 6);
        uni('uniform3fv', 'Sc', [...c.rgb, 0, 0, 0]);
        gl.drawArrays(gl.TRIANGLES, m.first + start, end - start);
        uni('uniform1i', 'Sm', 0);
        if (end < m.count) {
          gl.drawArrays(gl.TRIANGLES, m.first + end, m.count - end);
        }
      } else {
        gl.drawArrays(gl.TRIANGLES, m.first, m.count);
        if (l && depth === 'thin') {
          // A line covers a texel all along it, however narrow the blade is from the sun. The lookup's
          // tent is three texels across: on a line two wide it came to 3/4 of the shadow at most, which
          // crossed the pixel mode's step in beads (2026-12-28); on three it is whole all along.
          for (const [x, y] of WIDE) {
            gl.viewport(x, y, SHADOW, SHADOW);
            gl.drawArrays(gl.LINE_STRIP, l.first, l.count);
          }
          gl.viewport(0, 0, SHADOW, SHADOW);
        }
      }
      if (h || b || e) {
        uni('uniform1i', 'Sm', 0);
      }
    }
    if (o) {
      uni('uniform4fv', 'Fd', UNFOLDED);
    }
  }
  if (gp || fu || au) {
    uni('uniform1f', 'Gp', 0);
    uni('uniform1f', 'Fu', 0);
    uni('uniform1f', 'Au', 0);
  }
  uni('uniform1f', 'Ak', 0);
  uni('uniform1f', 'Fz', 0);
  uni('uniform1i', 'Zo', 0);
  uni('uniform4fv', 'R', STILL);
  gl.bindVertexArray(main);
};
