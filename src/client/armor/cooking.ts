import { GLOSS, cross } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Skin } from '../skin/lofts';
import { TURN } from './types';
import type { Corner, Recipe, Moulded } from './types';
import { PART } from './regions/types';
import { GUSSET, beltOff } from './regions/legs';
import { BLUED } from './data/ninja';
import { CLOTH, PAD } from './regions/colours';
import { REGIONS, OFF, WHITE, WALL, partOf } from './regions/table';
import type { Region } from './regions/types';
import { angle, split, landed, clip, REACH, BITS, LIMITS, SPANS } from './clip';
import { shaped, moulding, casting, shelling } from './shell';
import { scratchesOn } from './scratches';
import { BREAST, OWN } from './details';
import { rimming } from './rim';
import { inSplit, onSplit } from './seam';
import { FACES_OUT, WALL_FOOT, WALL_SHADE } from './data/plates';

/**
 * What cooking() goes through between two of its pauses, a millisecond or two on an M2: the skin's
 * triangles, and the pieces of them cut to a region's edges, far more under the moulded plates.
 */
const SLICE = 250;
const PIECES = 40;

/**
 * The recipe of the armour on the skin `s`, `fine` (curved outlines refined, scratches) or not,
 * pausing (yield) every SLICE skin triangles or PIECES of them and through the scratches: the close one takes a
 * third of a second, which preparing() spreads over tasks of their own.
 */
export function* cooking(s: Skin, fine: boolean): Generator<undefined, Recipe, undefined> {
  // The regions are written on the man's rest mesh: another build's plates are cut there and sit
  // on its own skin, corner for corner.
  const { t, l } = s;
  const v = s.u ?? s.v;
  const r: Recipe = { c: [], t: [], on: [] };
  if (!l) {
    return r;
  }
  /** The region of the triangles added now: -1 for the scratches. */
  let at = -1;
  /** The region the triangles added now lie on: `at`'s, a scratch's plate's. */
  let on = -1;
  /** The corners turned (TURN) of the skin triangle the triangles added now are cut out of. */
  let flat = 0;
  const add = (
    cs: Corner[],
    offs: number[],
    swell: Region['swell'],
    col: number[],
    layer: number,
    wall: number,
    k: number,
    moulded?: Moulded[],
  ) => {
    cs.forEach((c, i) => {
      let g = [0, 0, 0];
      if (moulded) {
        const m = moulded[i];
        r.c.push(k, c[3], c[4], c[5], offs[i], m[1], m[2], m[3], m[4], m[5], m[6]);
        return;
      }
      if (swell) {
        const e = 1e-3;
        g = [
          (swell(c[0] + e, c[1], c[2]) - swell(c[0] - e, c[1], c[2])) / (2 * e),
          (swell(c[0], c[1] + e, c[2]) - swell(c[0], c[1] - e, c[2])) / (2 * e),
          0,
        ];
        const nl = Math.hypot(c[6], c[7], c[8]) || 1;
        const n = [c[6] / nl, c[7] / nl, c[8] / nl];
        const gn = g[0] * n[0] + g[1] * n[1];
        g = g.map((x, j) => x - n[j] * gn);
      }
      r.c.push(k, c[3], c[4], c[5], offs[i], g[0], g[1], g[2], c[6], c[7], c[8]);
    });
    r.t.push(col[0], col[1], col[2], layer, wall | flat, at);
    r.on!.push(at < 0 ? on : at);
  };
  /** A corner at rest set `d` off along its rest normal: to wind the walls out. */
  const lift = (c: Corner, d: number) => {
    const nl = Math.hypot(c[6], c[7], c[8]) || 1;
    return [0, 1, 2].map(j => c[j] + (c[6 + j] / nl) * d);
  };
  let cut = 0;
  const rims = rimming(s, add);
  for (const [i, g] of REGIONS.entries()) {
    if (g.mould) {
      yield* shelling(s.b ?? 0, i);
    }
  }
  const moulds = REGIONS.map((g, i) =>
    g.mould ? moulding(s, i) : g.cast ? casting(s) : undefined,
  );
  for (let k = 0; k < t.length / 3; k++) {
    if (k % SLICE == SLICE - 1) {
      yield;
    }
    const part = partOf(l[k]);
    if (part < 0) {
      continue;
    }
    const ys = [0, 1, 2].map(c => v[t[k * 3 + c] * 6 + 1]);
    const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
    for (let g = 0; g < REGIONS.length; g++) {
      const region = shaped(REGIONS[g], s);
      at = g;
      if (
        region.part != part ||
        hi < SPANS[g][0] ||
        lo > SPANS[g][1] ||
        (region.fem && !s.b) ||
        (region.man && s.b)
      ) {
        continue;
      }
      const tri: Corner[] = [0, 1, 2].map(c => {
        const i = t[k * 3 + c] * 6;
        return [
          v[i],
          v[i + 1],
          v[i + 2],
          +(c == 0),
          +(c == 1),
          +(c == 2),
          v[i + 3],
          v[i + 4],
          v[i + 5],
          0,
        ];
      });
      // A triangle on the rim of a hole of the trunk's skin (the arm's): the rim's normals point
      // in, against its face. A plate set off along them dived into the body, a breach across it
      // (the user, 2026-11-13): such a corner's normal is taken the other way, level (TURN, a bit a
      // corner of the skin triangle), the same for every triangle that shares it, so they still meet.
      flat = 0;
      if (part == PART.TRUNK) {
        const [p, q, w] = tri;
        const [e, f] = [q.map((x, j) => x - p[j]), w.map((x, j) => x - p[j])];
        const n = cross(e as Vec3, f as Vec3);
        // Its face, the way out of the trunk; one that faces up or down has no rim to tell.
        const out =
          (n[0] * p[0] + n[2] * p[2]) / ((Math.hypot(...n) || 1) * Math.hypot(p[0], p[2]));
        const sign = out < 0 ? -1 : 1;
        if (Math.abs(out) > FACES_OUT) {
          tri.forEach((c, i) => {
            if ((n[0] * c[6] + n[1] * c[7] + n[2] * c[8]) * sign < 0) {
              flat |= TURN << i;
            }
          });
        }
        // All three against it: a face of the skin turned in, not a rim. Left as it was.
        if (flat == TURN * 7) {
          flat = 0;
        }
        // The other way, and level: tilted up or down it made a point on the plate's edge.
        tri.forEach((c, i) => {
          if (flat & (TURN << i)) {
            [c[6], c[7], c[8]] = [-c[6], 0, -c[8]];
          }
        });
      }
      // A triangle across the turn opposite the plate's face, where its angles jump by 360, would
      // seem to cross the plate's edges: it is out of every plate short of a whole ring.
      // Nor is one wholly far round from it: the middle of the back reads +180 or -180 by the sign
      // of a hair, and a moulded plate's corners set off there flipped across it, the clip taking
      // that jump for its edge and leaving slivers 8 cm out behind the back (the user, 2026-11-13).
      // The strip at the trunk's split, no wider than a hair on the chest: its slivers, each set
      // off on a shell fitted to so thin a triangle, stood out of the ninja's plate as dark blades
      // (seam.ts). Left out; the curtains close the plate over it.
      if (region.alone && inSplit(tri)) {
        continue;
      }
      if (region.a[1] - region.a[0] < 360) {
        const as = tri.map(c => angle(region, c[0], c[2]));
        if (
          Math.max(...as) - Math.min(...as) > 180 ||
          as.every(q => q < region.a[0] - REACH) ||
          as.every(q => q > region.a[1] + REACH)
        ) {
          continue;
        }
      }
      // A round or curved outline needs finer pieces than the skin's, close up.
      // A moulded plate's curves, finer still: the woman's domes. Not close up too: on the near
      // skin its outline went by the skin's big triangles, in steps, and the V at the neck was gone
      // (the user, 2026-11-13: smooth the stairs on the pecs).
      const pieces =
        region.mould || region.cast
          ? split(fine ? split([tri]) : [tri])
          : fine && (region.round || region.low || region.high)
            ? split([tri])
            : [tri];
      for (const piece of pieces) {
        if (++cut % PIECES == 0) {
          yield;
        }
        const shell = moulds[g];
        const mould = shell && ((c: Corner, k: number) => shell(c, k, flat));
        // A moulded plate is cut where it lies, on its shell, not where its skin is: set off some
        // centimetres along normals that fan out, the edges of two pieces of skin (the trunk's and
        // the shoulder's) did not meet, a triangle standing out by the armpit (the user, 2026-11-13).
        // Her vest is cut where the skin is (the user, 2026-12-06: on the shell, the tops of her
        // cups came out in a sawtooth, the landing jumping from one skin triangle to the next,
        // which her rim, rim.ts, made worse): its top falls under the trunk's split before the
        // shoulder's skin starts, so the two skins' edges have nothing to meet. His runs over the
        // split, and cut there it left a hole at the near level.
        const onShell = mould && !(region.alone && region.fem);
        const poly = LIMITS[g].reduce(
          (p, f, i) => clip(p, onShell ? c => f(landed(c, mould(c, k))) : f, 1 << i),
          piece,
        );
        if (poly.length < 3) {
          continue;
        }
        if (region.belt) {
          // The belt: blued steel plates on leather, its edges rolled lighter (BAND_SHADES), no wall.
          const off = (c: Corner) => beltOff(angle({ ...region, face: 0 }, c[0], c[2]), c[1]);
          for (let i = 1; i + 1 < poly.length; i++) {
            add(
              [poly[0], poly[i], poly[i + 1]],
              [off(poly[0]), off(poly[i]), off(poly[i + 1])],
              undefined,
              BLUED.map(v => v * (region.crest ?? 1)),
              -1,
              0,
              k,
            );
          }
          continue;
        }
        if (region.thin) {
          // Cloth: no wall.
          for (let i = 1; i + 1 < poly.length; i++) {
            add(
              [poly[0], poly[i], poly[i + 1]],
              [GUSSET.off, GUSSET.off, GUSSET.off],
              undefined,
              CLOTH,
              -1,
              0,
              k,
            );
          }
          continue;
        }
        // The ninja's armour in its own near black (OWN), his breastplate paintable.
        const own = region.alone ? OWN | (region.stuff?.paint ? BREAST : 0) : 0;
        const [tint, sheen] = region.stuff
          ? [region.stuff.rgb, region.stuff.sheen ?? -1]
          : [PAD, GLOSS];
        const off = (c: Corner) =>
          mould
            ? mould(c, k)[0]
            : (region.off ?? OFF) + (region.swell ? region.swell(c[0], c[1], c[2]) : 0);
        for (let i = 1; i + 1 < poly.length; i++) {
          const cs = [poly[0], poly[i], poly[i + 1]];
          // The ninja's in its own near black (OWN), not the plate's that wear() gives the others.
          add(
            cs,
            cs.map(off),
            region.swell,
            region.alone ? tint : WHITE,
            region.alone ? sheen : GLOSS,
            own,
            k,
            mould && cs.map(c => mould(c, k)),
          );
        }
        // The walls along the plate's edge, wound outward (away from its middle, at rest).
        const mid = [0, 1, 2].map(j => poly.reduce((sum, c) => sum + c[j], 0) / poly.length);
        for (let i = 0; i < poly.length; i++) {
          const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
          if (!(p[BITS] & q[BITS])) {
            continue;
          }
          const [pt, qt, qb] = [lift(p, off(p)), lift(q, off(q)), lift(q, WALL_FOOT)];
          const f = [
            (qt[1] - pt[1]) * (qb[2] - pt[2]) - (qt[2] - pt[2]) * (qb[1] - pt[1]),
            (qt[2] - pt[2]) * (qb[0] - pt[0]) - (qt[0] - pt[0]) * (qb[2] - pt[2]),
            (qt[0] - pt[0]) * (qb[1] - pt[1]) - (qt[1] - pt[1]) * (qb[0] - pt[0]),
          ];
          const outward =
            f[0] * (p[0] - mid[0]) + f[1] * (p[1] - mid[1]) + f[2] * (p[2] - mid[2]) >= 0;
          const [P, Q] = outward ? [p, q] : [q, p];
          const [wall, kind] = region.alone ? [tint.map(v => v * WALL_SHADE), 1 | own] : [WALL, 1];
          add([P, Q, Q], [off(P), off(Q), WALL_FOOT], undefined, wall, -1, kind, k);
          add([P, Q, P], [off(P), WALL_FOOT, WALL_FOOT], undefined, wall, -1, kind, k);
        }
        // The ninja's plate hangs a curtain of itself under each edge along the trunk's split
        // (seam.ts), lit as the plate and both ways round: the step to the plate beyond shows it,
        // not the suit.
        for (let i = 0; region.alone && i < poly.length; i++) {
          const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
          if (p[BITS] & q[BITS] || !onSplit(tri, p, q)) {
            continue;
          }
          const ms = mould && [p, q].map(c => mould(c, k));
          const at = (c: Corner) => ms && ms[+(c == q)];
          const [pt, qt] = [off(p), off(q)];
          for (const [a, b] of [
            [p, q],
            [q, p],
          ]) {
            const [at0, bt] = a == p ? [pt, qt] : [qt, pt];
            add(
              [a, b, b],
              [at0, bt, WALL_FOOT],
              region.swell,
              tint,
              sheen,
              own,
              k,
              ms && [at(a)!, at(b)!, at(b)!],
            );
            add(
              [a, b, a],
              [at0, WALL_FOOT, WALL_FOOT],
              region.swell,
              tint,
              sheen,
              own,
              k,
              ms && [at(a)!, at(b)!, at(a)!],
            );
          }
        }
        if (region.rim) {
          rims(poly, region, g, k, off, mould, flat);
        }
      }
    }
  }
  at = -1;
  flat = 0;
  if (fine) {
    yield;
    yield* scratchesOn(s, add, moulds, (g, o) => ([at, on] = [g, o]));
    on = -1;
    at = -1;
  }
  return r;
}

/**
 * The plates' details (the user, 2026-11-13, on a picture of a trooper's armour: discreet, on the
 * chest plate and the forearms): dark strokes drawn as the scratches are. Each is [the part, its
 * middle line across, the angle round it (degrees, 0 the front, + outward), its height, its tilt
 * from upright (degrees), its length, its half width, the side it is on (0: both)].
 */
