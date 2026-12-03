import { STRIDE, TWILL, capsule, dress, segment, solid, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Model, Surface } from './types';

/** Starts the part `name`: the helpers draw into it until the next part starts. */
export function part(m: Model, name: string) {
  m.out = m.parts[name] = [];
}

export function limb(
  m: Model,
  a: Vec3,
  b: Vec3,
  radii: number[],
  color: Vec3,
  depth = 1,
  layer = -1,
  rounded = false,
) {
  const { lod, out } = m;
  const start = out.length;
  const length = Math.hypot(...sub(b, a));
  const side: Vec3 = Math.abs(b[0] - a[0]) > length * 0.9 ? [0, 1, 0] : [1, 0, 0];
  const rings = rounded ? (lod === 2 ? 6 : 3) : 0;
  const profile = radii.flatMap((radius, i) => {
    if (i === radii.length - 1 || lod === 0) {
      return [radius];
    }
    const mid = (radius + radii[i + 1]) / 2;
    const bend =
      (radius +
        radii[i + 1] -
        radii[Math.max(0, i - 1)] -
        radii[Math.min(radii.length - 1, i + 2)]) /
      16;
    return [radius, mid + bend];
  });
  const mesh =
    lod === 0
      ? solid(0, length, radii, rounded ? [1, 1] : [0, 0])
      : dress(capsule(length, profile, lod === 2 ? 24 : 12, [rings, rings]), [1, 1, 1]);
  segment(out, mesh, a, b, side, length, [1, depth], color);
  for (let i = start + 8; i < out.length; i += STRIDE) {
    out[i] = layer;
  }
}
// Round the outline with a quadratic Bezier at each corner, then loft the shell
// through shrinking copies of the outline to the crown. Shared normals cross each seam.
export function plate(
  m: Model,
  edge: Vec3[],
  peak: Vec3,
  color: Vec3,
  sharp = false,
  layer = TWILL,
) {
  const { lod, out } = m;
  const outline: Vec3[] = [];
  const corners = [1, 3, 6][lod];
  const blend = sharp ? 0.05 : 0.34;
  const area = edge.reduce((sum, p, i) => {
    const q = edge[(i + 1) % edge.length];
    return sum + p[0] * q[1] - p[1] * q[0];
  }, 0);
  if (area > 0) {
    edge.reverse();
  }
  edge.forEach((p, i) => {
    const prev = edge[(i + edge.length - 1) % edge.length];
    const next = edge[(i + 1) % edge.length];
    for (let j = 0; j <= corners; j++) {
      const t = j / corners;
      outline.push(
        p.map(
          (v, k) => v + blend * ((1 - t) ** 2 * (prev[k] - v) + t ** 2 * (next[k] - v)),
        ) as Vec3,
      );
    }
  });
  const steps = [2, 4, 7][lod];
  const points: Vec3[] = [];
  const faces: number[][] = [];
  const count = outline.length;
  for (let row = 0; row < steps; row++) {
    const angle = (Math.PI * row) / (2 * steps);
    const width = sharp ? 1 - row / steps : Math.cos(angle);
    const height = sharp ? row / steps : Math.sin(angle);
    outline.forEach((q, i) => {
      points.push([
        peak[0] + width * (q[0] - peak[0]),
        peak[1] + width * (q[1] - peak[1]),
        q[2] + height * (peak[2] - q[2]),
      ]);
      const a = row * count + i,
        b = row * count + ((i + 1) % count);
      if (row === steps - 1) {
        faces.push([a, b, steps * count]);
      } else {
        faces.push([a, b, b + count], [a, b + count, a + count]);
      }
    });
  }
  points.push(peak);
  const normals: Vec3[] = points.map(() => [0, 0, 0]);
  function normal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
    const u = sub(b, a),
      v = sub(c, a);
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  }
  const vertex = (p: Vec3, n: Vec3) => out.push(...p, ...n, color[0], color[1], layer, color[2]);
  for (const [a, b, c] of faces) {
    const n = normal(points[a], points[b], points[c]);
    for (const i of [a, b, c]) {
      for (let k = 0; k < 3; k++) {
        normals[i][k] += n[k];
      }
    }
  }
  const smooth = normals.map(unit);
  for (const face of faces) {
    for (const i of face) {
      vertex(points[i], smooth[i]);
    }
  }
  const back: Vec3 = [peak[0], peak[1], Math.max(...edge.map(p => p[2])) + 0.014];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % count],
      n = unit(normal(b, a, back));
    for (const p of [b, a, back]) {
      vertex(p, n);
    }
  });
}
// A tube swept along a path, its section carried from point to point without twist, with shared
// normals round it and a fan closing its last ring.
export function sweep(
  m: Model,
  path: Vec3[],
  radii: number[],
  sides: number,
  color: Vec3,
  layer = -1,
) {
  const out = m.out;
  const rings: [Vec3, Vec3][][] = [];
  let side: Vec3 = [0, 0, 1];
  path.forEach((p, i) => {
    const along = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    // A path along the section's own axis takes another to start from.
    if (Math.abs(side[0] * along[0] + side[1] * along[1] + side[2] * along[2]) > 0.99) {
      side = [1, 0, 0];
    }
    const k = side[0] * along[0] + side[1] * along[1] + side[2] * along[2];
    side = unit([side[0] - k * along[0], side[1] - k * along[1], side[2] - k * along[2]]);
    const up: Vec3 = [
      along[1] * side[2] - along[2] * side[1],
      along[2] * side[0] - along[0] * side[2],
      along[0] * side[1] - along[1] * side[0],
    ];
    rings.push(
      Array.from({ length: sides }, (_, j): [Vec3, Vec3] => {
        const a = (2 * Math.PI * j) / sides,
          c = Math.cos(a),
          d = Math.sin(a);
        const n: Vec3 = [c * side[0] + d * up[0], c * side[1] + d * up[1], c * side[2] + d * up[2]];
        return [[p[0] + radii[i] * n[0], p[1] + radii[i] * n[1], p[2] + radii[i] * n[2]], n];
      }),
    );
  });
  const vertex = ([p, n]: [Vec3, Vec3]) =>
    out.push(...p, ...n, color[0], color[1], layer, color[2]);
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      [
        rings[i][j],
        rings[i][k],
        rings[i + 1][k],
        rings[i][j],
        rings[i + 1][k],
        rings[i + 1][j],
      ].forEach(vertex);
    }
  }
  const last = rings.length - 1,
    end = path[last],
    along = unit(sub(end, path[last - 1]));
  for (let j = 0; j < sides; j++) {
    [rings[last][j], rings[last][(j + 1) % sides], [end, along] as [Vec3, Vec3]].forEach(vertex);
  }
}
// Angles run from the wearer's left to right across the face. Each panel
// has its own edge normals so the lip of the visor catches a separate highlight.
export function panel(
  m: Model,
  surface: Surface,
  cols: number,
  rows: number,
  tint: Vec3,
  reverse = false,
  layer = TWILL,
) {
  const out = m.out;
  const verts: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows;
      const du = sub(surface(Math.min(1, u + 0.001), v), surface(Math.max(0, u - 0.001), v));
      const dv = sub(surface(u, Math.min(1, v + 0.001)), surface(u, Math.max(0, v - 0.001)));
      const n = unit([
        dv[1] * du[2] - dv[2] * du[1],
        dv[2] * du[0] - dv[0] * du[2],
        dv[0] * du[1] - dv[1] * du[0],
      ]);
      verts.push([
        ...surface(u, v),
        ...n.map(c => (reverse ? -c : c)),
        tint[0],
        tint[1],
        layer,
        tint[2],
      ]);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i,
        b = a + 1,
        c = a + cols + 1,
        d = c + 1;
      for (const k of reverse ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) {
        out.push(...verts[k]);
      }
    }
  }
}

// One smooth normal field per plate; separate calls keep the overlapping lips distinct.
export function armor(m: Model, surface: Surface, cols: number, rows: number, tint: Vec3) {
  panel(m, surface, cols, rows, tint);
}
