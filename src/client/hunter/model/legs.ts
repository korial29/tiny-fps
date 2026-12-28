import { STRIDE, TWILL, WEAVE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { graphite, leather } from '../constants';
import { alloy, rim } from './constants';
import { CAP, GREAVE_HEM } from '../data/legs';
import type { Model, Surface } from './types';
import type { Slices } from '../../shape/slices';
import { armor, panel, part } from './surface';

/** A plate's relief at `u` across it, brought down to `hem` along its two back edges. */
const hemmed = (u: number, relief: number, hem: number) =>
  relief + (Math.min(relief, hem) - relief) * Math.abs(2 * u - 1) ** GREAVE_HEM.late;

/** In slices, the leg kit, side by side; returns the boots' centres across, by side, for fit(). */
export function* legKit(m: Model): Slices<Record<number, number>> {
  const { lod, parts } = m;
  // Fit the kit to cross-sections of the actual leg at this level of detail.
  // Each ray meets the skin before the ankle straps or the cords stand off it.
  const legSkin = parts['Marine anatomy'];
  const low = 0.083,
    step = 0.022,
    levels = 37,
    sectors = [12, 24, 36][lod];
  const bootCentres: Record<number, number> = {};
  for (const side of [-1, 1]) {
    yield;
    const centres: number[] = [];
    const radii: number[][] = [];
    const slices: number[][] = Array.from({ length: levels }, () => []);
    for (let i = 0; i < legSkin.length; i += 3 * STRIDE) {
      if (side * legSkin[i] < -0.005 || side * legSkin[i] > 0.31) {
        continue;
      }
      const a = legSkin[i + 1],
        b = legSkin[i + STRIDE + 1],
        c = legSkin[i + 2 * STRIDE + 1];
      const first = Math.max(0, Math.ceil((Math.min(a, b, c) - low) / step));
      const last = Math.min(levels - 1, Math.ceil((Math.max(a, b, c) - low) / step) - 1);
      for (let row = first; row <= last; row++) {
        slices[row].push(i);
      }
    }
    for (let row = 0; row < levels; row++) {
      const y = low + row * step;
      const edges: number[][] = [];
      let xmin = Infinity,
        xmax = -Infinity;
      for (const i of slices[row]) {
        const hits: number[] = [];
        for (let j = 0; j < 3; j++) {
          const a = i + j * STRIDE,
            b = i + ((j + 1) % 3) * STRIDE;
          if (legSkin[a + 1] > y === legSkin[b + 1] > y) {
            continue;
          }
          const t = (y - legSkin[a + 1]) / (legSkin[b + 1] - legSkin[a + 1]);
          hits.push(
            legSkin[a] + t * (legSkin[b] - legSkin[a]),
            legSkin[a + 2] + t * (legSkin[b + 2] - legSkin[a + 2]),
          );
        }
        if (hits.length !== 4) {
          continue;
        }
        edges.push(hits);
        xmin = Math.min(xmin, hits[0], hits[2]);
        xmax = Math.max(xmax, hits[0], hits[2]);
      }
      const cx = (xmin + xmax) / 2;
      centres.push(cx);
      radii.push(
        Array.from({ length: sectors }, (_, k) => {
          const angle = (2 * Math.PI * k) / sectors,
            dx = Math.sin(angle),
            dz = -Math.cos(angle);
          let radius = Infinity;
          for (const [x, z, bx, bz] of edges) {
            const ex = bx - x,
              ez = bz - z,
              det = dx * ez - dz * ex;
            if (Math.abs(det) < 1e-10) {
              continue;
            }
            const r = ((x - cx) * ez - z * ex) / det,
              t = ((x - cx) * dz - z * dx) / det;
            if (r > 0 && t >= 0 && t <= 1) {
              radius = Math.min(radius, r);
            }
          }
          return radius;
        }),
      );
    }
    bootCentres[side] = centres[0];
    function wrap(angle: number, y: number, gap: number): Vec3 {
      const h = Math.min(levels - 1, Math.max(0, (y - low) / step)),
        a = Math.floor(h),
        b = Math.min(levels - 1, a + 1);
      const turn = ((((angle / (2 * Math.PI)) % 1) + 1) % 1) * sectors,
        k = Math.floor(turn),
        next = (k + 1) % sectors;
      const radius = (row: number) =>
        radii[row][k] + (radii[row][next] - radii[row][k]) * (turn - k);
      const r = radius(a) + (radius(b) - radius(a)) * (h - a) + gap;
      return [
        centres[a] + (centres[b] - centres[a]) * (h - a) + r * Math.sin(angle),
        y,
        -r * Math.cos(angle),
      ];
    }

    yield;
    if (lod) {
      part(m, 'Thigh net ' + side);
      const cords = lod === 2 ? 11 : 8;
      for (const direction of [-1, 1]) {
        for (let i = 0; i < cords; i++) {
          panel(
            m,
            (u, v) =>
              wrap(
                (2 * Math.PI * i) / cords + direction * 3.75 * v + (u - 0.5) * 0.044,
                0.535 + 0.337 * v,
                0.007 + 0.0006 * (1 - direction),
              ),
            1,
            lod === 2 ? 24 : 14,
            leather,
            false,
            WEAVE,
          );
        }
      }
    }
    yield;
    part(m, 'Leg straps ' + side);
    for (const [base, width] of [
      [0.087, 0.029],
      [0.319, 0.026],
      [0.511, 0.021],
      [0.837, 0.034],
    ]) {
      panel(
        m,
        (u, v) => wrap(2 * Math.PI * u, base + width * v, 0.009 + 0.003 * Math.sin(Math.PI * v)),
        lod ? sectors : 8,
        lod ? 3 : 1,
        leather,
        false,
        TWILL,
      );
    }
    // Keep the lames and their raised seams on the same slim shell.
    const greave = (angle: number, y: number, relief: number) =>
      wrap(angle, y, 0.003 + 0.48 * relief);
    part(m, 'Shin plates ' + side);
    for (let course = 0; course < 5; course++) {
      const base = 0.143 + 0.062 * course;
      const jointClearance = course === 0 ? 0.018 : course === 4 ? 0.013 : 0;
      armor(
        m,
        (u, v) => {
          const angle = (u - 0.5) * (2.52 + 0.28 * v);
          const centre = 1 - 2 * Math.abs(u - 0.5);
          const fold = Math.max(0, 1 - Math.abs(u - 0.5) * 5);
          return greave(
            angle,
            base + 0.077 * v - 0.041 * centre,
            hemmed(
              u,
              0.012 + jointClearance + 0.014 * (1 - v) + 0.021 * fold + 0.004 * centre,
              GREAVE_HEM.plate,
            ),
          );
        },
        lod === 0 ? 6 : lod === 1 ? 10 : 12,
        lod === 0 ? 2 : 3,
        course % 2 ? [0.38, 0.42, 0.41] : [0.45, 0.49, 0.47],
      );
    }
    part(m, 'Shin seams ' + side);
    for (let course = 0; lod && course < 5; course++) {
      const base = 0.143 + 0.062 * course;
      const jointClearance = course === 0 ? 0.018 : course === 4 ? 0.013 : 0;
      armor(
        m,
        (u, v) => {
          const centre = 1 - 2 * Math.abs(u - 0.5);
          const fold = Math.max(0, 1 - Math.abs(u - 0.5) * 5);
          return greave(
            (u - 0.5) * 2.53,
            base - 0.041 * centre + 0.005 * v,
            hemmed(u, 0.029 + jointClearance + 0.023 * fold + 0.005 * centre, GREAVE_HEM.seam),
          );
        },
        8,
        1,
        [0.18, 0.22, 0.22],
      );
    }
    part(m, 'Ankle cuff ' + side);
    armor(
      m,
      (u, v) => greave((u - 0.5) * 2.65, 0.078 + 0.082 * v, 0.037 - 0.026 * v),
      8,
      2,
      [0.29, 0.33, 0.33],
    );
    // Fit the instep plates to transverse slices of the boot, from the
    // rounded toe up to the ankle. Their edges turn down with the leather.
    const footFaces: number[] = [];
    for (let i = 0; i < legSkin.length; i += 3 * STRIDE) {
      if (
        [0, 1, 2].every(
          k => side * legSkin[i + k * STRIDE] > 0 && legSkin[i + k * STRIDE + 1] < 0.19,
        )
      ) {
        footFaces.push(i);
      }
    }
    const footPoint = (angle: number, z: number): Vec3 => {
      const dx = Math.sin(angle),
        dy = Math.cos(angle);
      const cx = bootCentres[side],
        cy = 0.025;
      let radius = 0;
      for (const i of footFaces) {
        const za = legSkin[i + 2],
          zb = legSkin[i + STRIDE + 2],
          zc = legSkin[i + 2 * STRIDE + 2];
        if (z < Math.min(za, zb, zc) || z > Math.max(za, zb, zc)) {
          continue;
        }
        // In the plane normal to the ray, the sample lies at (0,z).
        const projected = [0, 1, 2].map(k => {
          const j = i + k * STRIDE;
          const x = legSkin[j] - cx,
            y = legSkin[j + 1] - cy;
          return [dy * x - dx * y, legSkin[j + 2] - z, dx * x + dy * y];
        });
        const [a, b, c] = projected;
        const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-10) {
          continue;
        }
        const u = (b[0] * c[1] - b[1] * c[0]) / det,
          v = (c[0] * a[1] - c[1] * a[0]) / det;
        if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) {
          radius = Math.max(radius, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
        }
      }
      return [cx + dx * (radius + 0.0035), cy + dy * (radius + 0.0035), z];
    };
    part(m, 'Boot lames ' + side);
    for (let j = 0; j < 2; j++) {
      panel(
        m,
        (u, v) => {
          const across = 2 * u - 1;
          return footPoint(across * 1.29, -0.227 + j * 0.09 + v * 0.083 + 0.022 * across ** 2);
        },
        lod === 0 ? 6 : 12,
        lod === 0 ? 2 : 4,
        j ? rim : alloy,
      );
    }
    part(m, 'Boot side ' + side);
    for (const edge of [-1, 1]) {
      panel(
        m,
        (u, v) => footPoint(edge * (1.46 - 0.5 * v), -0.035 + 0.102 * u),
        lod === 0 ? 3 : 6,
        2,
        graphite,
        edge < 0,
      );
    }
    part(m, 'Patella ' + side);
    const cap: Surface = (u, v) => {
      const angle = (u - 0.5) * (2.38 + 0.3 * v);
      const fold = Math.max(0, 1 - Math.abs(u - 0.5) * 4);
      const chevron = 1 - 2 * Math.abs(u - 0.5);
      return greave(
        angle,
        0.426 + 0.125 * v - 0.022 * chevron * (1 - v),
        hemmed(u, 0.039 + 0.031 * fold * Math.sin(Math.PI * v) + 0.011 * chevron, CAP.hem) -
          CAP.tuck * v ** CAP.late,
      );
    };
    armor(m, cap, lod === 0 ? 6 : lod === 1 ? 10 : 12, lod === 0 ? 2 : 4, [0.49, 0.52, 0.5]);
    part(m, 'Patella crest ' + side);
    armor(
      m,
      (u, v) => {
        const centre = 1 - 2 * Math.abs(u - 0.5);
        const y = 0.453 + 0.085 * v - 0.027 * centre;
        const up = Math.max(0, (y - 0.426) / 0.125);
        return greave((u - 0.5) * (1.4 + 0.2 * v), y, 0.088 - CAP.tuck * up ** CAP.late);
      },
      4,
      2,
      [0.54, 0.58, 0.56],
    );
  }
  return bootCentres;
}
