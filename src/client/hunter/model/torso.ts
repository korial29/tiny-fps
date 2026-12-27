import { SHINE, STRIDE, TWILL, WEAVE, add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { STRIP, graphite, leather, strap } from '../constants';
import { GUARD_STEP, GUARD_THIN } from '../data/marine';
import { bell } from '../marine';
import { FLARE, OVER_THIGH, alloy, rim } from './constants';
import type { Model } from './types';
import type { Slices } from '../../shape/slices';
import { limb, panel, part, plate } from './surface';

/** Triangles fitted between two pauses. */
const FACES = 60;

export function* shoulderPlates(m: Model, chestFaces: number[]): Slices<void> {
  const { lod, parts } = m;
  const skin = parts['Marine anatomy'];
  part(m, 'Shoulder plates');
  const torsoFaces = new Set(chestFaces);
  const ribGuard: number[] = [];
  // Fit the shell directly to the sculpted deltoid and clavicle. Its front
  // edge sweeps inward across the pec, and its outer skirt sits on the arm.
  for (let i = 0; i < skin.length; i += 3 * STRIDE) {
    if (i % (3 * STRIDE * FACES) == 0) {
      yield;
    }
    const corners = [0, 1, 2].map(k => i + k * STRIDE);
    if (corners.every(k => skin[k + 1] < 1.02 || Math.abs(skin[k]) < 0.035)) {
      continue;
    }
    const rib = torsoFaces.has(i) && corners.some(k => skin[k] < -0.045 && skin[k + 1] < 1.49);
    for (let course = lod ? -2 : 0; course <= (rib ? 6 : 0); course++) {
      if (!lod && course > 0 && course !== 2 && course !== 4) {
        continue;
      }
      const corner = ([px, py, pz]: Vec3, pn: Vec3) => {
        const x = Math.abs(px),
          y = py,
          z = pz;
        const front = Math.max(0, Math.min(1, -z / 0.16));
        const inside = 0.18 - 0.08 * front + 0.026 * bell((y - 1.53) / 0.042);
        const lower =
          1.342 + 0.09 * Math.exp(-(((x - 0.17) / 0.115) ** 2)) + 0.032 * Math.max(0, z / 0.16);
        // Three long flutes run around the ribs under the armpit. Their
        // tips converge at the belt while the upper ends tuck under the pauldron.
        const t = Math.min(1, Math.max(0, (y - 1.035) / 0.425));
        const fullness = Math.sin(Math.PI * t);
        const width = 0.2 + 0.21 * t + 0.25 * fullness;
        const azimuth = Math.atan2(-px, -z);
        const centre = 1.3 - 0.25 * t + 0.08 * fullness;
        const flute = centre + (course - 2) * width * 0.57;
        const ribEdge = Math.min(
          (width * (lod ? 0.43 : 0.95) - Math.abs(azimuth - flute)) * 0.23,
          y - 1.035 - 0.018 * Math.abs(course - 2),
          1.425 - y - 0.008 * Math.abs(course - 2),
          // The flank alone: past the armpit a sliver of them hung before the shoulder.
          0.235 - x + 4 * Math.max(0, 1.39 - y),
        );
        // The side armour (the user, 2026-11-24, after a reference picture): a plate over his left
        // pec (course 4), from beside the breastbone to the flank and up under the yoke, its lower
        // edge drawn to a point, and two lames under it over the side of the abs (5 and 6), each
        // tucked under the one above and narrower.
        const left = -px;
        const flank = (0.02 - z) * 0.6;
        const top = 1.31 - 0.13 * (course - 5);
        // It goes under the shoulder plate: it ends a little way inside that plate's edge, and
        // sinks to the skin as it nears it (`tuck`, 1 clear of the shoulder plate).
        const shoulder = Math.min(x - inside, y - lower);
        const plateEdge =
          course === 4
            ? Math.min(
                left - 0.022,
                1.478 - y,
                y - 1.3 + 0.035 * bell((left - 0.12) / 0.07),
                flank,
                0.016 - shoulder,
              )
            : Math.min(
                left - 0.065 - 0.05 * (course - 5) - 0.42 * (top - y),
                top - y,
                y - top + 0.15,
                flank,
              );
        return {
          tuck: Math.min(1, Math.max(0, (0.004 - shoulder) / 0.05)),
          p: [px, py, pz] as Vec3,
          n:
            course > 0
              ? pn
              : // Half the skin's own: off the round of the deltoid alone it left the net through.
                unit(
                  add(
                    unit([
                      Math.sign(px) * Math.max(0.015, x - 0.205),
                      (y - 1.325) * 0.72,
                      z * 1.35,
                    ]),
                    pn,
                  ),
                ),
          edge:
            course > 3
              ? plateEdge
              : course > 0
                ? ribEdge
                : Math.min(
                    x - inside,
                    y - lower,
                    course === 0
                      ? 1
                      : y - lower + course * 0.043 - 0.023 * Math.min(1, Math.abs(z) / 0.16),
                  ),
        };
      };
      // The side armour's edges are cut in each face's sixteenths: the near level's faces are too
      // large to carry its outline.
      type Sample = [Vec3, Vec3];
      const quarter = (faces: Sample[][]) =>
        faces.flatMap(([a, b, c]) => {
          const mid = (u: Sample, v: Sample): Sample => [
            mix(u[0], v[0], 0.5),
            mix(u[1], v[1], 0.5),
          ];
          const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
          return [
            [a, ab, ca],
            [ab, b, bc],
            [ca, bc, c],
            [ab, bc, ca],
          ];
        });
      const whole = corners.map((k): Sample => [
        skin.slice(k, k + 3) as Vec3,
        skin.slice(k + 3, k + 6) as Vec3,
      ]);
      // The front of the shoulder's faces are smaller than the rest of the middle level's.
      const long = Math.max(
        ...[0, 1, 2].map(k => Math.hypot(...sub(whole[k][0], whole[(k + 1) % 3][0]))),
      );
      const small = lod === 1 && long < 0.065;
      const shaped = (faces: Sample[][]) =>
        faces.map(face => face.map(([at, normal]) => corner(at, normal)));
      let triangles = shaped(
        course > 3 && lod ? quarter(small ? [whole] : quarter([whole])) : [whole],
      );
      // A shoulder plate's too, where its edge crosses: straight over a whole face it ran ragged
      // (the near level's faces are small, and the front of the shoulder's).
      if (lod === 1 && course <= 0) {
        const edges = triangles[0].map(v => v.edge);
        if (!small && Math.min(...edges) < 0.014 && Math.max(...edges) > 0) {
          triangles = shaped(quarter([whole]));
        }
      }
      // Bevel the cut edge into a dark welt under the brushed metal face.
      const bevels = [
        [0, 0.005, 0.003, 0.005, graphite],
        [0.005, 0.014, 0.008, 0.006, rim],
        [0.014, 1, 0.014, 0, alloy],
      ] as const;
      const distant = [[0, 1, 0.009, 0, alloy]] as const;
      for (const triangle of triangles) {
        for (const [lo, hi, base, rise, tint] of lod ? bevels : distant) {
          let polygon = triangle;
          for (const bound of [lo, hi]) {
            const kept: typeof triangle = [];
            for (let j = 0; j < polygon.length; j++) {
              const a = polygon[j],
                b = polygon[(j + 1) % polygon.length];
              const keep = bound === lo ? a.edge >= bound : a.edge <= bound;
              if (keep) {
                kept.push(a);
              }
              const crosses = (a.edge - bound) * (b.edge - bound) < 0;
              if (!crosses) {
                continue;
              }
              const t = (bound - a.edge) / (b.edge - a.edge);
              kept.push({
                p: a.p.map((v, k) => v + t * (b.p[k] - v)) as Vec3,
                n: a.n.map((v, k) => v + t * (b.n[k] - v)) as Vec3,
                tuck: a.tuck + t * (b.tuck - a.tuck),
                edge: bound,
              });
            }
            polygon = kept;
          }
          for (let j = 2; j < polygon.length; j++) {
            for (const v of [polygon[0], polygon[j - 1], polygon[j]]) {
              const n = unit(v.n);
              const bevel = base + (rise * (v.edge - lo)) / (hi - lo);
              const lift =
                course > 3
                  ? (GUARD_THIN * bevel + GUARD_STEP * (7 - course)) * (0.32 + 0.68 * v.tuck)
                  : course > 0
                    ? 0.002 + 0.55 * bevel + 0.0015 * (3 - course)
                    : bevel - course * 0.007;
              const color =
                course > 3 || course <= 0 ? tint : lo === 0 ? leather : lo < 0.014 ? rim : graphite;
              const target = course > 0 ? ribGuard : m.out;
              target.push(
                v.p[0] + lift * n[0],
                v.p[1] + lift * n[1],
                v.p[2] + lift * n[2],
                ...n,
                color[0],
                color[1],
                TWILL,
                color[2],
              );
            }
          }
        }
      }
    }
  }
  parts['Rib guard'] = ribGuard;
}

export function belt(m: Model) {
  const { lod } = m;
  part(m, 'Belt');
  limb(m, [0, 0.973, 0], [0, 1.045, 0], [0.198, 0.206, 0.191], graphite, 0.86, WEAVE);
  // A layered clasp and narrow pouches break up the broad belt.
  plate(
    m,
    [
      [-0.052, 1.027, -0.202],
      [0.052, 1.027, -0.202],
      [0.054, 0.987, -0.211],
      [0.044, 0.963, -0.214],
      [-0.044, 0.963, -0.214],
      [-0.054, 0.987, -0.211],
    ],
    [0, 0.995, -0.223],
    alloy,
  );
  for (const side of [-1, 1]) {
    // Low profile pouches sit beside the buckle.
    limb(
      m,
      [side * 0.137, 0.966, -0.159],
      [side * 0.137, 1.035, -0.15],
      [0.034, 0.036, 0.031],
      leather,
      0.9,
      TWILL,
    );
  }
  // Each tasset folds along its spine. The turned lower lip casts a dark V
  // over the next lame, and the exposed leather traces the silhouette.
  for (let index = 0; index < 4; index++) {
    // Hung on a hinge as the strips under it are (stripSwing()), numbered after them.
    part(m, STRIP + (16 + index));
    const angle = (index * Math.PI) / 2;
    const side = index % 2 === 1;
    const length = side ? 0.29 : 0.315;
    const count = [2, 5, 7][lod];
    function tasset(across: number, down: number, lift: number, border = 0): Vec3 {
      const width = (side ? 0.074 : 0.065) * (1 - 0.24 * down - 0.3 * down ** 4) + border;
      const spine = 1 - Math.abs(across);
      const radius =
        (side ? 0.217 : index === 0 ? 0.205 : 0.196) +
        (side ? 0.02 : 0.03) * (1 - (1 - down) ** 3) +
        0.015 * spine +
        lift;
      const x = across * width;
      return [
        x * Math.cos(angle) + radius * Math.sin(angle),
        0.984 - length * down - (0.019 + 0.022 * down) * spine,
        x * Math.sin(angle) - radius * Math.cos(angle),
      ];
    }
    for (const half of [-1, 1]) {
      const face = (u: number) => (half < 0 ? u - 1 : u);
      panel(m, (u, v) => tasset(face(u), v, 0, 0.006), 1, 3, leather, true, WEAVE);
      for (let row = 0; row < count; row++) {
        const end = (row + 1) / count;
        panel(
          m,
          (u, v) => tasset(face(u), (row + 0.94 * v) / count, 0.003 + 0.009 * v),
          1,
          1,
          alloy,
          true,
          SHINE,
        );
        panel(
          m,
          (u, v) => tasset(face(u), end - (0.06 * (1 - v)) / count, 0.012 - 0.009 * v),
          1,
          1,
          rim,
          true,
          TWILL,
        );
      }
    }
  }
  // A ring of folded black strips sits under the tassets, flaring over the thigh net.
  const strips = 16;
  for (let i = 0; i < strips; i++) {
    // Each a part of its own: it hangs from the belt on a hinge (stripSwing()).
    part(m, STRIP + i);
    panel(
      m,
      (u, v) => {
        const angle = ((i + (u - 0.5) * (1.04 - 0.08 * v)) * 2 * Math.PI) / strips;
        const flare = 1 - (1 - v) ** 3;
        const hip = Math.sin(2 * angle) ** 2;
        const fold = 0.006 * Math.sin(Math.PI * u) + 0.004 * u;
        // Further out over the thighs in front, more the lower: standing, the thighs came
        // through the front strips from halfway down (the user, 2026-11-25).
        const over = OVER_THIGH * flare * hip * Math.max(0, Math.cos(angle)) ** 0.5;
        return [
          (0.193 + FLARE[0] * flare + 0.027 * hip + fold + 0.6 * over) * Math.sin(angle),
          0.987 - v * (0.26 + 0.016 * (i % 2) + 0.023 * Math.sin(Math.PI * u)),
          -(0.166 + FLARE[1] * flare + 0.058 * hip + fold + over) * Math.cos(angle),
        ];
      },
      lod ? 4 : 2,
      3,
      strap,
      true,
      WEAVE,
    );
  }
}
