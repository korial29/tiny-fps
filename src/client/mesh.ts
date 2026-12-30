// Vertex format and the shapes built from it, shared by the renderer and the models. No DOM.
import { TAU } from '../shared/physics';
import { Verts, room } from './verts';
import type { Out } from './verts';

export type Vec3 = [number, number, number];

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vec3): Vec3 => {
  // Its three numbers handed one by one, the same call as the spread: spread, it went through the
  // array's iterator and was a twentieth of a hand's build (2026-12-19). A longer array (some callers
  // hand one) still counts all of it.
  const l = (a.length === 3 ? Math.hypot(a[0], a[1], a[2]) : Math.hypot(...a)) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Floats per vertex: position, normal, then c. A map vertex has c = (u, v, texture layer, light),
 * u and v in metres. A player vertex has layer -1 and its flat colour in c.x, c.y, c.w; layer -2 is
 * the same colour, bright and unlit (dust, visors, markers).
 */
export const STRIDE = 10;
/**
 * The layer of polished metal (the guns): a flat colour lit like -1, with a sharp highlight and the
 * sky reflected in it, more at a grazing angle.
 */
export const SHINE = -1.25;
/**
 * The layer of brushed polished steel (the flak shotgun, the user 2026-12-01): SHINE's light and
 * reflection, with fine streaks and a long highlight along an axis, worked per pixel (BRUSH_GLSL in
 * gun/flak/glsl.ts). Its colour carries no colour: its red and green are BRUSH_BASE plus the
 * vertex's place across the axis, its blue the base plus how far along it (BRUSH_ALONG of it).
 */
export const BRUSHED = -1.29;
/**
 * The layer of walnut (the flak shotgun's stock and fore-end): lit like -1, its growth rings, figure
 * and pores worked per pixel (WOOD_GLSL in gun/flak/glsl.ts) from the place in the wood its colour
 * carries: WOOD_BASE plus across the grain, deep into it, and along it (WOOD_ALONG of it). Over
 * -0.5: from -1 to -0.5 the shader weaves cloth (WEAVE) and pores skin.
 */
export const WALNUT = -0.45;
/**
 * The layer of a glossy hard shell (the space helmet, its pack): lit like -1 with polished
 * metal's sharp highlight, but none of its sky reflection, which would grey it under a black sky.
 */
export const GLOSS = -1.12;
/**
 * A glossy shell in colours of its own (the xeno's mottled dome, its lips and cheek folds, 2026-12-08, the user: head
 * reshaped after a reference sculpt): within GLOSS's band of the fragment shader, so it keeps the
 * clear coat and the sharp highlight, but out of the vertex shader's narrower one, where a player's
 * GLOSS pieces all take the livery's one colour.
 */
export const MOTTLED = -1.106;
/**
 * The layer of gold (the ninja's shoulder pads, the user, 2026-11-13: it must shine): polished
 * metal's sharp highlight, and the sky reflected in it tinted by its own colour (SHINE's, barely
 * tinted, turned yellow olive under a blue sky).
 */
export const GILT = -1.42;
/**
 * The Dictator's guards' plates and their gold trims (the user, 2026-12-30: scratches on the armours, more
 * realistic): MOTTLED and GILT, each within its band of the shader, which the caves' chunk scars, brushes and
 * soils (guards/scars.ts); where that code is not compiled in, plain MOTTLED and GILT.
 */
export const [SCARRED, SCARRED_GILT] = [-1.104, -1.415];
/**
 * The layer of a lit pane of glass (Tranquility's portholes, the user, 2026-11-27: reflections on
 * them): a glow like -2, with the sky, the horizon and the ground mirrored in it over the glow, more
 * at a grazing angle, and the sun's highlight. Its normals bulge to the rim so the mirror moves
 * across it.
 */
export const PANE = -2.2;
/**
 * Hair: a band of layers from HAIR_ROOT (the root) to HAIR_ROOT - HAIR_SPAN (the tip), how far along
 * its strand a point is: the shader takes the strand's way from the band's gradient (Kajiya-Kay
 * highlights, streaks). Lit like -1 but for its own highlights.
 */
export const [HAIR_ROOT, HAIR_SPAN] = [-1.45, 0.04];
/**
 * The strand cards of close hair (hair.ts): CARD_BASE - CARD_STEP * (card + across), across 0 to 1
 * over the card, the card's id under 280 (below 100 the dense base, below 200 a clump, then a
 * flyaway), a band no other layer of the shader takes. The shader cuts it into thin strands, alpha
 * to coverage, and the depth passes leave it out.
 */
export const [CARD_BASE, CARD_STEP] = [-1.36, 1e-4];
/**
 * The layer of bare skin posed by the shader (flesh.ts): lit like -1 (it falls in -1's band of
 * the shader's SPEC row), plus the skin pass on its rest place: pores and grain, mottling, a soft
 * terminator that runs red, an oily sheen. Between -1 and SKIN_LAYER the pass fades in, so an edge
 * to a -1 corner blends. The CPU's skin (the own body, a runner coming apart) stays at -1.
 */
export const SKIN_LAYER = -1.06;
/**
 * The own bare hands' skin (the Hunter's): the frame's vertices carry no rest place, so the vertex
 * shader finds theirs in the hand's own space (Body.palms) and sets it HAND_MARK metres along x, far
 * from any body's, to tell the skin pass it is a hand's. There the pass adds a hide's grain to a
 * man's fine pores (the user, 2026-11-26: more grain): this much of the colour for its grain, its
 * blotches and its pores.
 */
export const HAND_MARK = 50;
export const HAND_GRAIN = [0.3, 0.2, 0.14];
/**
 * The xeno's chitin (the user, 2026-11-16: a texture), on its rest place: a shell of small
 * plates with fine seams, a grain, a mottled tone and a wet gloss that varies over it. Its rigid
 * pieces and its skin; not its tail, drawn in the world's frame each frame (it would swim on it).
 * Within SHINE's band of the shader (0.1 round it): it takes polished metal's sky reflection, a
 * blue sheen under a blue sky (the user, 2026-11-16: keep it).
 */
export const CHITIN = -1.17;
/**
 * Its striated tubes (the user, 2026-11-16: dark ringed pipes, "the render is top"): rings of
 * grooves round a tube. Its red carries how far along the tube the point is, metres, not a colour
 * (tubed() in xeno.ts); the shader paints its own grey (the user: lighter, to show), with little
 * of SHINE's sheen, whose band it is in.
 */
export const TUBE = -1.19;

/**
 * Brushed, scratched metal (the ninja's guard and shoulder pads, the user, 2026-11-17: a metallic
 * texture with scratches; it was a twill): within GLOSS's band of the shader, so it keeps the clear
 * coat and the wear, with a fine brushing across it and long pale scratches two ways, on its rest
 * place.
 */
export const TWILL = -1.135;
/**
 * Forged steel, slightly blued (the ninja's shoulder pads, the user, 2026-12-06: a white patch
 * under the sun, black splatter for scratches): fine light scratches and a faint brushing on its
 * rest place, a small tight highlight and a blue sky sheen (STEEL_GLSL in ninja/steel.ts). Out of
 * GLOSS's band and SHINE's (-1.15 down), so neither clear coat nor wear chips reach it.
 */
export const FORGED = -1.145;
/**
 * Woven cloth (the ninja's hood, the user, 2026-11-17: a weave on it), on its rest place: a plain
 * weave of threads round the piece's upright axis and up it, each over one and under the next, a
 * bump and a tone, and a slow mottle. Lit like -1, whose band of the shader's SPEC row it is in.
 */
export const WEAVE = -0.94;
/**
 * The Dictator's guards' wool (the user, 2026-12-30: a fabric texture on the textile parts): the cloth's face and its
 * lining, each a band of layers WOOL_SHADE wide, how lit the fold is. The frame's cloth has no rest place, so its
 * colour carries where the point is on it (guards/wool.ts); lit like -1. Between WEAVE's band and WALNUT.
 */
export const [WOOL, WOOL_LINING, WOOL_SHADE] = [-0.8, -0.64, 0.1];

/**
 * Camera axes [right, up, forward]: forward is (-sin yaw cos pitch, sin pitch, -cos yaw cos pitch),
 * y up at roll 0. A positive roll leans the camera right: up tilts toward right.
 */
export const basis = (yaw: number, pitch: number, roll = 0): [Vec3, Vec3, Vec3] => {
  const [sy, cy, sp, cp, sr, cr] = [yaw, pitch, roll].flatMap(a => [Math.sin(a), Math.cos(a)]);
  const r: Vec3 = [cy, 0, -sy];
  const u: Vec3 = [sy * sp, cp, cy * sp];
  return [
    r.map((v, i) => v * cr - u[i] * sr) as Vec3,
    u.map((v, i) => v * cr + r[i] * sr) as Vec3,
    [-sy * cp, sp, -cy * cp],
  ];
};

/**
 * Revolves a profile of [radius, length] points around the axis through `at` along -z: `length`
 * runs forward from `at`. Returns triangles as x, y, z, nx, ny, nz per vertex, `sides` quads per
 * profile segment. The profile goes from back to front and closes on the axis. The normals are
 * smooth around the ring and along the profile (a point takes the mean of its two segments'; on
 * the axis, the axis), so a coarse profile still reads round. A segment that touches the axis is
 * one triangle per side, not a quad.
 */
export const smooth = (
  points: [number, number][],
  sides: number,
  at: Vec3 = [0, 0, 0],
): number[] => {
  const out: number[] = [];
  const profile = points.filter(
    (p, i) => !i || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-9,
  );
  // Outward in the (radius, length) plane: the segment tangent turned a quarter.
  const seg = profile.slice(1).map(([r1, l1], k) => {
    const [r0, l0] = profile[k];
    const len = Math.hypot(r1 - r0, l1 - l0);
    return [(l1 - l0) / len, -(r1 - r0) / len];
  });
  const norm = profile.map(([r], k) => {
    const [nr, nl] = [0, 1].map(i => (seg[k - 1]?.[i] ?? 0) + (seg[k]?.[i] ?? 0));
    const h = Math.hypot(nr, nl);
    return r ? [nr / h, nl / h] : [0, Math.sign(nl)];
  });
  const ring = (i: number, k: number) => {
    const [r, l] = profile[k];
    const [c, s] = [Math.cos((i * TAU) / sides), Math.sin((i * TAU) / sides)];
    out.push(at[0] + r * c, at[1] + r * s, at[2] - l, norm[k][0] * c, norm[k][0] * s, -norm[k][1]);
  };
  for (let k = 1; k < profile.length; k++) {
    for (let i = 0; i < sides; i++) {
      // The two triangles of a quad, less the one that has collapsed onto the axis.
      const tris = [
        ...(profile[k - 1][0]
          ? [
              [i, k - 1],
              [i + 1, k - 1],
              [i + 1, k],
            ]
          : []),
        ...(profile[k][0]
          ? [
              [i, k - 1],
              [i + 1, k],
              [i, k],
            ]
          : []),
      ];
      tris.forEach(([j, q]) => ring(j, q));
    }
  }
  return out;
};

/**
 * A tapered capsule along -z from `at`, `len` between the centres of its two end spheres: the
 * radius at equal steps along it is `radii` (more than two for a bulge, a muscle), and each end is
 * a hemisphere of `rings` steps from the equator to the pole, or a flat cut with 0.
 */
export const capsule = (
  len: number,
  radii: number[],
  sides: number,
  [a, b]: [number, number],
  at?: Vec3,
) => {
  /** The steps of an end sphere of radius r short of the equator, pole first; d is -1 at the far end. */
  const cap = (r: number, n: number, l: number, d: number): [number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const t = (i * TAU) / n / 4;
      return [r * Math.sin(t), l - d * r * Math.cos(t)];
    });
  return smooth(
    [
      ...(a ? cap(radii[0], a, 0, 1) : [[0, 0] as [number, number]]),
      ...radii.map((r, i): [number, number] => [r, (len * i) / (radii.length - 1)]),
      ...(b ? cap(radii[radii.length - 1], b, len, -1).reverse() : [[0, len] as [number, number]]),
    ],
    sides,
    at,
  );
};

/** smooth() vertices (position, normal) given a flat colour, in the vertex format above. */
export const dress = (v: number[], [r, g, b]: number[]): number[] =>
  Array.from({ length: v.length * (STRIDE / 6) }, (_, i) => {
    const [k, j] = [Math.floor(i / STRIDE), i % STRIDE];
    return j < 6 ? v[k * 6 + j] : [r, g, -1, b][j - 6];
  });

/**
 * Levels of detail of a solid: sides around, and rings from the equator to the pole of a round
 * end. Far runners, near runners, the own hands and arms.
 */
export const DETAIL: [number, number][] = [
  [5, 1],
  [7, 2],
  [10, 3],
];

const solids = new Map<string, number[]>();

/**
 * A white capsule (see capsule) at a level of detail, built once: tinted when placed. `ends` is
 * the fraction of the level's rings each end gets, 0 for a flat cut: an end buried in the next part
 * can be cheap. The coarsest level keeps three radii at most. A sphere is a capsule of no length,
 * an ellipsoid that sphere scaled by place().
 */
export const solid = (
  lod: number,
  len: number,
  radii: number[],
  ends: [number, number] = [1, 1],
) => {
  const [sides, rings] = DETAIL[lod];
  if (!lod && radii.length > 3) {
    radii = [radii[0], radii[radii.length >> 1], radii[radii.length - 1]];
  }
  const key = `${lod} ${len} ${radii} ${ends}`;
  let v = solids.get(key);
  if (!v) {
    v = dress(
      capsule(len, radii, sides, ends.map(e => Math.ceil(rings * e)) as [number, number]),
      [1, 1, 1],
    );
    solids.set(key, v);
  }
  return v;
};

/** Where place() builds what goes to a plain array: its loop only ever writes to a typed store. */
const spare = new Verts();

/**
 * Appends model-space vertices (x right, y up, -z forward) scaled by k (one factor, or one per
 * axis), then carried to the world: axes `[r, u, f]` at eye, moved by off = (right, up, forward)
 * along them. `tint` multiplies the flat colour. A normal is turned with the inverse of the scale,
 * so an ellipsoid made of a sphere shades like one. Written without allocations: a body is placed
 * a thousand vertices at a time.
 */
export const place = (
  out: Out,
  src: number[],
  eye: Vec3,
  [r, u, f]: Vec3[],
  off: Vec3,
  k: number | Vec3,
  tint: number[] = [1, 1, 1],
) => {
  if (Array.isArray(out)) {
    spare.length = 0;
    place(spare, src, eye, [r, u, f], off, k, tint);
    for (let i = 0; i < spare.length; i++) {
      out.push(spare.a[i]);
    }
    return;
  }
  const [kx, ky, kz] = typeof k == 'number' ? [k, k, k] : k;
  const even = kx == ky && ky == kz;
  const [rx, ry, rz, ux, uy, uz, fx, fy, fz] = [...r, ...u, ...f];
  const ox = eye[0] + rx * off[0] + ux * off[1] + fx * off[2];
  const oy = eye[1] + ry * off[0] + uy * off[1] + fy * off[2];
  const oz = eye[2] + rz * off[0] + uz * off[1] + fz * off[2];
  const a = out.room(src.length);
  let at = out.length;
  for (let i = 0; i < src.length; i += STRIDE) {
    const x = src[i] * kx;
    const y = src[i + 1] * ky;
    const z = src[i + 2] * kz;
    let m = src[i + 3];
    let n = src[i + 4];
    let w = src[i + 5];
    if (!even) {
      m /= kx;
      n /= ky;
      w /= kz;
      const h = Math.sqrt(m * m + n * n + w * w) || 1;
      m /= h;
      n /= h;
      w /= h;
    }
    a[at++] = ox + rx * x + ux * y - fx * z;
    a[at++] = oy + ry * x + uy * y - fy * z;
    a[at++] = oz + rz * x + uz * y - fz * z;
    a[at++] = rx * m + ux * n - fx * w;
    a[at++] = ry * m + uy * n - fy * w;
    a[at++] = rz * m + uz * n - fz * w;
    a[at++] = src[i + 6] * tint[0];
    a[at++] = src[i + 7] * tint[1];
    a[at++] = src[i + 8];
    a[at++] = src[i + 9] * tint[2];
  }
  out.length = at;
};

/** Dims by `k` the glow (layer -2) of the vertices of `out` from the float `from` on: a light that is off, or coming on. */
export const dim = (out: Out, from: number, k: number) => {
  const a = room(out, 0);
  for (let i = from; k < 1 && i < out.length; i += STRIDE) {
    if (a[i + 8] == -2) {
      a[i + 6] *= k;
      a[i + 7] *= k;
      a[i + 9] *= k;
    }
  }
};

/**
 * Axes [r, u, f] with f along the unit vector `to` and r as near `side` as it can be: the frame of
 * a bone, which `place` takes. Right-handed like `basis`.
 */
export const aim = (to: Vec3, side: Vec3): [Vec3, Vec3, Vec3] => {
  const d = to[0] * side[0] + to[1] * side[1] + to[2] * side[2];
  const r = side.map((v, i) => v - to[i] * d) as Vec3;
  const l = Math.hypot(...r) || 1;
  const [x, y, z] = r.map(v => v / l);
  return [[x, y, z], [y * to[2] - z * to[1], z * to[0] - x * to[2], x * to[1] - y * to[0]], to];
};

/**
 * Places the solid `src`, built `len` long, from `a` to `b`: stretched to the distance between
 * them, `k` wide (a number, or across `side` and across the other way), `side` being where
 * its x axis points as near as it can.
 */
export const segment = (
  out: Out,
  src: number[],
  a: Vec3,
  b: Vec3,
  side: Vec3,
  len: number,
  k: number | [number, number] = 1,
  tint?: number[],
) => {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d) || 1;
  const [kx, ky] = typeof k == 'number' ? [k, k] : k;
  place(out, src, a, aim([d[0] / l, d[1] / l, d[2] / l], side), [0, 0, 0], [kx, ky, l / len], tint);
};
