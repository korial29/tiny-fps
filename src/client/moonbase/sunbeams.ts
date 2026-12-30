// The sun through the moon bases' portholes (docs/MOON.md; the user, 2026-12-30: only those the sun falls on): the panes are drawn on
// solid walls, which the shadow map lets no light through, so each beam is worked out here, once, from the map's own sun.
import { HALL, MODULES, ROOM, WALL } from '../../shared/moonbase';
import { ZED } from '../../shared/moon';
import { trace } from '../../shared/relief';
import type { Brush, World } from '../../shared/world';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Beam } from '../render/scene';
import { CX, CZ, R, TOP } from './constants';
import { HALL_PANE, walls } from './hall';
import { PORTHOLES } from './moonhull';
import { SUNBEAM } from './sunbeams.data';

type Bounds = readonly [Vec3, Vec3];
/** A pane seen from inside: its middle there and outside, the axis of its way out and its sense, its radius, its room. */
interface Pane {
  inside: Vec3;
  outside: Vec3;
  axis: 0 | 2;
  sign: number;
  r: number;
  room: Bounds;
  hall: boolean;
}

/** Red's: the hall's round windows, then the modules' portholes; the drum's others give on no room. */
const panes = (): Pane[] => {
  const wide = HALL[0][0];
  const hall: Bounds = [
    [CX - wide, 0, CZ - wide],
    [CX + wide, TOP, CZ + wide],
  ];
  return [
    ...walls().flatMap(({ k, j, at, sign, panes }) =>
      panes.map(([c, y]): Pane => {
        const inside: Vec3 = [CX, y + HALL_PANE.up, CZ];
        inside[k] = at - sign * HALL_PANE.off;
        inside[j] += c;
        const room = hall.map(v => [...v]) as [Vec3, Vec3];
        room[sign > 0 ? 1 : 0][k] = inside[k];
        return {
          inside,
          outside: inside,
          axis: k as 0 | 2,
          sign,
          r: HALL_PANE.r,
          room,
          hall: true,
        };
      }),
    ),
    ...PORTHOLES.filter(p => p[6]).map(([x, y, z, sign, , r]): Pane => {
      const { min, max } = MODULES.find(
        m => x > m.min[0] - 1 && x < m.max[0] + 1 && z > m.min[2] && z < m.max[2],
      )!;
      return {
        ...{ inside: [x - sign * (WALL + 0.08), y, z], outside: [x + sign * 0.05, y, z] },
        ...{ axis: 0, sign, r, hall: false },
        room: [
          [min[0] + WALL, 0, min[2] + WALL],
          [max[0] - WALL, ROOM, max[2] - WALL],
        ],
      };
    }),
  ];
};
const flip = ([x, y, z]: Vec3): Vec3 => [x, y, ZED - z];
/** Blue's twin of a pane. */
const twin = (p: Pane): Pane => ({
  ...p,
  ...{ inside: flip(p.inside), outside: flip(p.outside) },
  sign: p.axis === 2 ? -p.sign : p.sign,
  room: [
    [p.room[0][0], p.room[0][1], ZED - p.room[1][2]],
    [p.room[1][0], p.room[1][1], ZED - p.room[0][2]],
  ],
});

/** Where the ray enters and leaves a box, and the axis of the face it enters by. */
const slab = (o: Vec3, d: Vec3, lo: ArrayLike<number>, hi: ArrayLike<number>) => {
  let [t0, t1, axis] = [-Infinity, Infinity, 0];
  for (let a = 0; a < 3; a++) {
    const [p, q] = [(lo[a] - o[a]) / (d[a] || 1e-9), (hi[a] - o[a]) / (d[a] || 1e-9)];
    if (Math.min(p, q) > t0) {
      [t0, axis] = [Math.min(p, q), a];
    }
    t1 = Math.min(t1, Math.max(p, q));
  }
  return { t0, t1, axis };
};
const along = (o: Vec3, d: Vec3, t: number) => o.map((v, a) => v + d[a] * t) as Vec3;

/** The axis of the hall's wall a point stands on: its distance from the centre is one of the plan's half sides. */
const wallAxis = (p: Vec3, cx: number, cz: number): 0 | 2 => {
  const off = (v: number) => Math.min(...HALL.flat().map(h => Math.abs(Math.abs(v) - h)));
  return off(p[0] - cx) < off(p[2] - cz) ? 0 : 2;
};

/** Whether the sun reaches a point outside: neither a brush nor the regolith in its way. */
const lit = (w: World, brushes: readonly Brush[], o: Vec3, sun: Vec3) =>
  !brushes.some(b => {
    const { t0, t1 } = slab(o, sun, b.min, b.max);
    return t0 <= t1 && t1 > 0;
  }) && trace(w, o, sun, SUNBEAM.far) >= SUNBEAM.far;

/** The beams of both bases, those whose pane the sun falls on; none on a map without them (the tactics' open site). */
export const sunbeams = (w: World): Beam[] => {
  if (w.def.open) {
    return [];
  }
  const sun = unit(w.def.sun.dir as Vec3);
  const down = sun.map(v => -v) as Vec3;
  const red = panes();
  return [red, red.map(twin)].flatMap((side, blue) => {
    const [cx, cz] = [CX, blue ? ZED - CZ : CZ];
    // The base's own dome shades none of its hall's windows: they are its drum's, behind which it stands.
    const own = ({ min, max }: Brush) =>
      Math.max(cx - min[0], max[0] - cx, cz - min[2], max[2] - cz) < SUNBEAM.dome * R;
    const others = w.def.brushes.filter(b => !own(b));
    return side.flatMap(({ inside, outside, axis, sign, r, room, hall }): Beam[] => {
      const facing = sun[axis] * sign;
      if (facing < SUNBEAM.facing) {
        return [];
      }
      // Its middle and four points of its rim, those of the hall's taken out through the drum.
      const seen = SUNBEAM.rim.filter(([a, b]) => {
        const o: Vec3 = [...outside];
        o[1] += b * r;
        o[2 - axis] += a * r;
        if (hall) {
          const [x, z, h] = [o[0] - cx, o[2] - cz, sun[0] ** 2 + sun[2] ** 2];
          const m = x * sun[0] + z * sun[2];
          const t = (Math.sqrt(m * m - h * (x * x + z * z - (R + 0.1) ** 2)) - m) / h;
          return lit(w, others, along(o, sun, t), sun);
        }
        return lit(w, w.def.brushes, o, sun);
      }).length;
      if (seen * 2 < SUNBEAM.rim.length) {
        return [];
      }
      // Inward to the first of the room's faces and of what stands in it, whose face then bounds the beam.
      const box = [[...room[0]], [...room[1]]] as [Vec3, Vec3];
      let t = slab(inside, down, box[0], box[1]).t1;
      if (hall) {
        // Its plan is four crossed rectangles: out of one, on in the next.
        const rects = [...HALL, ...HALL.map(([a, b]) => [b, a])].map(([a, b]) =>
          slab(inside, down, [cx - a, 0, cz - b], [cx + a, TOP, cz + b]),
        );
        let u = 0;
        for (let i = 0; i < 4; i++) {
          rects.forEach(({ t0, t1 }) => t0 <= u + 0.1 && t1 > u && (u = t1));
        }
        if (u < t) {
          // On a wall: it bounds the beam, or its edge would run on behind, out through the drum.
          t = u;
          const p = along(inside, down, u);
          const a = wallAxis(p, cx, cz);
          box[down[a] > 0 ? 1 : 0][a] = p[a];
        }
      }
      let stop: Brush | undefined;
      let face = 1;
      let buried = false;
      w.def.brushes.forEach(b => {
        const { t0, t1, axis: a } = slab(inside, down, b.min, b.max);
        if (t0 > t1 || t1 <= 0.02) {
          return;
        }
        if (t0 < 0.02) {
          buried ||= t1 > 0.1;
        } else if (t0 < t) {
          [t, stop, face] = [t0, b, a];
        }
      });
      if (buried || t < SUNBEAM.least) {
        return [];
      }
      if (stop) {
        const up = down[face] > 0;
        box[up ? 1 : 0][face] = (up ? stop.min : stop.max)[face];
      }
      return [
        { at: inside, axis, r, box, end: along(inside, down, t), share: seen / SUNBEAM.rim.length },
      ];
    });
  });
};
