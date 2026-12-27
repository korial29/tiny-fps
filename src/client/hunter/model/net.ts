// The Hunter's net and the leather yoke over his shoulders, cut from the finished skin's triangles.
import { STRIDE, WEAVE, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { stature, strap } from '../constants';
import type { Slices } from '../../shape/slices';
import { YOKE_DIP, YOKE_LINE, YOKE_SPAN } from '../data/marine';

/** Faces netted between two pauses. */
const FACES = 80;

// In slices. Cut each diagonal ribbon on the finished skin triangles. Interpolating at
// their shared edges keeps the diamonds continuous over the pecs and flanks.
export function* net(
  skin: number[],
  faces: number[],
  // Where a point of the skin is on the net: its turn round the body or the limb, how far along,
  // and its distance inside the net's two ends (cut where one is negative).
  at: (p: Vec3) => { angle: number; y: number; collar: number; low: number },
  // The strands round the body and per unit along it.
  around: number,
  along: number,
): Slices<number[]> {
  const mesh: number[] = [];
  type Corner = { p: Vec3; angle: number; y: number; collar: number; low: number };
  function clip(polygon: Corner[], distance: (v: Corner) => number): Corner[] {
    const kept: Corner[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      const da = distance(a),
        db = distance(b);
      if (da >= 0) {
        kept.push(a);
      }
      if (da >= 0 === db >= 0) {
        continue;
      }
      const t = da / (da - db);
      kept.push({
        p: a.p.map((x, k) => x + (b.p[k] - x) * t) as Vec3,
        angle: a.angle + (b.angle - a.angle) * t,
        y: a.y + (b.y - a.y) * t,
        collar: a.collar + (b.collar - a.collar) * t,
        low: a.low + (b.low - a.low) * t,
      });
    }
    return kept;
  }
  for (const [f, start] of faces.entries()) {
    if (f % FACES == FACES - 1) {
      yield;
    }
    const tri = [0, 1, 2].map(k => {
      const i = start + k * STRIDE;
      // A hair over the skin: it follows the same bones (BENDY), so it never sinks in.
      const p = [0, 1, 2].map(axis => skin[i + axis] + 0.003 * skin[i + 3 + axis]) as Vec3;
      return { p, ...at([skin[i], skin[i + 1], skin[i + 2]]) };
    });
    for (const v of tri) {
      v.angle -= Math.round(v.angle - tri[0].angle);
    }
    const patch = clip(
      clip(tri, v => v.low),
      v => v.collar,
    );
    if (patch.length < 3) {
      continue;
    }
    const [a, b, c] = tri.map(v => v.p);
    const ab = sub(b, a),
      ac = sub(c, a);
    const n = unit([
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ]);
    for (const direction of [-1, 1]) {
      const phase = (v: Corner) => around * v.angle + direction * along * v.y;
      const phases = patch.map(phase);
      for (
        let strand = Math.ceil(Math.min(...phases) - 0.035);
        strand <= Math.max(...phases) + 0.035;
        strand++
      ) {
        const band = clip(
          clip(patch, v => phase(v) - strand + 0.035),
          v => strand + 0.035 - phase(v),
        );
        for (let k = 2; k < band.length; k++) {
          for (const v of [band[0], band[k - 1], band[k]]) {
            mesh.push(...v.p, ...n, 0.07, 0.063, WEAVE, 0.055);
          }
        }
      }
    }
  }
  return mesh;
}

/** The yoke's lower edge at `x` across the shoulders, in the runner's metres. */
export const yokeLine = (x: number) =>
  YOKE_LINE + YOKE_DIP * Math.min(1, Math.abs(x) / YOKE_SPAN) ** 2;
/** How far the yoke stands off the skin `h` over its lower edge. */
export const yokeLift = (h: number) => 0.002 + 0.006 * Math.min(1, h / 0.012);
// The yoke (the user, 2026-11-24): black leather as the belt's strips, over the base of the neck
// and the collarbones from one shoulder plate to the other. It is the skin's own triangles above
// yokeLine(), lifted off it, the lift easing to nothing at the edge.
export function yoke(skin: number[], faces: number[]): number[] {
  const mesh: number[] = [];
  type Corner = { p: Vec3; n: Vec3; h: number };
  for (const start of faces) {
    const tri = [0, 1, 2].map((k): Corner => {
      const i = start + k * STRIDE;
      return {
        p: [skin[i], skin[i + 1], skin[i + 2]],
        n: [skin[i + 3], skin[i + 4], skin[i + 5]],
        h: skin[i + 1] / stature - yokeLine(skin[i]),
      };
    });
    const kept: Corner[] = [];
    tri.forEach((a, i) => {
      const b = tri[(i + 1) % 3];
      if (a.h >= 0) {
        kept.push(a);
      }
      if (a.h >= 0 !== b.h >= 0) {
        const t = a.h / (a.h - b.h);
        kept.push({ p: mix(a.p, b.p, t), n: unit(mix(a.n, b.n, t)), h: 0 });
      }
    });
    for (let k = 2; k < kept.length; k++) {
      for (const v of [kept[0], kept[k - 1], kept[k]]) {
        const lift = yokeLift(v.h);
        mesh.push(
          ...v.p.map((c, axis) => c + lift * v.n[axis]),
          ...v.n,
          strap[0],
          strap[1],
          WEAVE,
          strap[2],
        );
      }
    }
  }
  return mesh;
}
