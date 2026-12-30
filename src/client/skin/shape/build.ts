import { LIMB } from '../../../shared/types';
import { KIND } from '../../face/features';
import type { Loft, Skin } from '../lofts';
import { channels } from './channels';
import { context } from './context';
import { head } from './head';
import { lofts } from './lofts';
import { armpits, shoulders } from './relax';
import { shade as occlusion } from './shade';
import { kit } from '../../classes/kit';
import type { Baked } from '../../xeno/back';
import type { Slices } from '../../shape/slices';

/**
 * The skin's mesh at a level of detail, the xeno's or the runner's: each stage pushes into
 * one context made here, in this order; the stages that read what an earlier one left take it
 * as an argument (the trunk's rows, the vertices' neighbours). In slices, for one built in a match.
 */
export function* shape(
  lod: number,
  xeno = false,
  pit = false,
  /** The man's lofts, other than LOFTS. */
  worn?: Loft[],
): Slices<Skin> {
  const s = context(lod, xeno, pit);
  const { v, j, w, t, c, l, g, c2, cm } = s;
  const trunk = lofts(s, worn);
  if (lod != 2 && !xeno) {
    yield;
    yield* head(s, trunk);
  }
  yield;
  const near = yield* armpits(s, trunk);
  yield;
  const o = yield* occlusion(s);
  const m = yield* channels(s, near);
  yield;
  const r = shoulders(s, near);
  // The xeno's spine down its back and the pipes up its neck (backOf() in xeno.ts), and its
  // ankles' arches (ankleOf() in xeno/ankle.ts), each on its leg: baked in, so the shader poses
  // them with the rest of it. In the open: no shade.
  let shade = o;
  let d: Skin['d'];
  if (xeno) {
    const [right, left] = kit.xeno.ankleOf(lod);
    // And its deltoids (deltoidOf() in xeno/deltoid.ts), each with its arm; none for the eye's own.
    const shoulders = kit.xeno.deltoidOf(lod).map((x, i) => [x, i ? LIMB.ARM_L : LIMB.ARM_R]);
    const baked: [Baked, number][] = [
      ...(lod != 2 ? [[kit.xeno.backOf(lod).baked, LIMB.NONE] as [Baked, number]] : []),
      // Its belly's muscles (absOf() in xeno/abs.ts).
      [kit.xeno.absOf(lod), LIMB.NONE],
      [right, LIMB.LEG_R],
      [left, LIMB.LEG_L],
      ...(shoulders as [Baked, number][]),
    ];
    const at0 = w.length;
    d = { skin: at0, balls: [] };
    for (const [x, limb] of baked) {
      const at = w.length;
      if (shoulders.some(([b]) => b == x)) {
        d.balls.push([at, at + x.w.length]);
      }
      for (let i = 0; i < x.w.length; i++) {
        v.push(...x.v.slice(i * 6, i * 6 + 6));
        j.push(x.j[i * 2], x.j[i * 2 + 1]);
        w.push(x.w[i]);
        g.push(KIND.BODY);
      }
      x.t.forEach(k => t.push(k + at));
      c.push(...x.c);
      l.push(...Array<number>(x.t.length / 3).fill(limb));
    }
    shade = new Float32Array(w.length).fill(1);
    shade.set(o.subarray(0, at0));
  }
  return {
    v: new Float32Array(v),
    o: shade,
    j: new Uint8Array(j),
    w: new Float32Array(w),
    t: new Uint16Array(t),
    c: new Uint8Array(c),
    l: new Uint8Array(l),
    c2: Uint8Array.from({ length: c.length }, (_, i) => c2[i] ?? 0),
    cm: Float32Array.from({ length: c.length }, (_, i) => cm[i] ?? 0),
    g: new Uint8Array(g),
    m,
    r,
    d,
  };
}
