// An emblem's front as facets, from its parts' outlines (data.ts): what statue.ts stands on both
// faces and banner.ts lays flat on its cloth. The emblem's frame: x across, y up, z out toward who
// reads it, from -1 to 1 over its width.
import { cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { blend } from '../shape/vec';
import { clamp } from '../../shared/maths/clamp';
import {
  BROW,
  CROWN,
  EMBLEMS,
  HALO,
  HORN_CUTS,
  HORN_SIDES,
  KEEL,
  KEEL_AT,
  LIGHT,
  TONE,
} from './data';
import type { Band, Horn, P, Part, Plates, Ramp } from './data';
import { area, offset, seam, triangles } from './outline';

/** A flat convex piece of the front: its corners, the way it looks, its colour and its part's rank from the back. */
export interface Facet {
  at: Vec3[];
  n: Vec3;
  rgb: number[];
  part: number;
  /** A side, square to the front: nothing of it shows laid flat. */
  side: boolean;
  glow: boolean;
}

/** The ramp's colour on a facet looking along n, under the emblem's own light. */
const shade = (ramp: Ramp, n: Vec3, lift = 0) => {
  const t = clamp(
    TONE.dark + lift + TONE.lit * Math.max(0, dot(n, LIGHT as Vec3)),
    TONE.least,
    TONE.most,
  );
  return t < 0.5 ? blend(ramp[0], ramp[1], t * 2) : blend(ramp[1], ramp[2], t * 2 - 1);
};

/**
 * A part's outlines as drawn, y up and counterclockwise: each mirrored, before its turn (`to`)
 * round the emblem, so that a seam still lies on x = 0.
 */
const copies = ({ plates: outlines, turns = 1, mirror }: Plates) =>
  outlines.flatMap(q =>
    (mirror ? [1, -1] : [1]).flatMap(m => {
      const v = q.map(([x, y]): P => [m * x, -y]);
      const raw = area(v) < 0 ? v.reverse() : v;
      return Array.from({ length: turns }, (_, k) => {
        const a = (k * 2 * Math.PI) / turns;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return { raw, m, to: ([x, y]: P): P => [x * c - y * s, x * s + y * c] };
      });
    }),
  );

/** Where a horn's middle runs, its corners cut to round it: Chaikin's rule, the ends kept. */
const curve = ({ horn }: Horn) => {
  let v = horn.map(p => [...p]);
  for (let k = 0; k < HORN_CUTS; k++) {
    v = [
      v[0],
      ...v.slice(1).flatMap((q, i) => [blend(v[i], q, 0.25), blend(v[i], q, 0.75)]),
      v[v.length - 1],
    ];
  }
  return v.map(([x, y, r], i) => {
    const [a, b] = [v[Math.max(0, i - 1)], v[Math.min(v.length - 1, i + 1)]];
    const [dx, dy] = [b[0] - a[0], a[1] - b[1]];
    const l = Math.hypot(dx, dy);
    return { x, y: -y, r, across: [-dy / l, dx / l] };
  });
};

/** The corner i of a band's rim of radius r. Its sides, not its corners, face up: as the crystal's arms do. */
const rim = ({ sides }: Band, i: number, r: number): P => {
  const a = ((i + 0.5) * 2 * Math.PI) / sides;
  return [Math.sin(a) * r, Math.cos(a) * r];
};

type Add = (at: Vec3[], out: Vec3, side?: boolean) => void;

const plates = (part: Plates, add: Add) => {
  const { z, rise, inset = 0, keel, apex } = part;
  for (const { raw, m, to } of copies(part)) {
    const up = (p: P, h: number): Vec3 => [
      ...to(p),
      h + (keel ? KEEL * (KEEL_AT - Math.abs(p[0])) - CROWN * Math.max(0, p[1] - BROW) : 0),
    ];
    const flat = (p: P): Vec3 => [...to(p), 0];
    const inner = inset ? offset(raw, -inset) : raw;
    raw.forEach((a, i) => {
      const j = (i + 1) % raw.length;
      const b = raw[j];
      const sewn = seam(a, b);
      if (!sewn) {
        const [p, q] = [flat(a), flat(b)];
        add([p, q, up(b, z), up(a, z)], [q[1] - p[1], p[0] - q[0], 0], true);
      }
      if (apex) {
        add([up(a, z), up(b, z), up([m * apex[0], -apex[1]], z + rise)], [0, 0, 1]);
      } else if (inset && !sewn) {
        // Two triangles: a crown's bevel is not flat.
        const [c, d] = [up(inner[j], z + rise), up(inner[i], z + rise)];
        add([up(a, z), up(b, z), c], [0, 0, 1]);
        add([up(a, z), c, d], [0, 0, 1]);
      }
    });
    if (!apex) {
      for (const t of triangles(inner)) {
        add(
          t.map(p => up(p, z + rise)),
          [0, 0, 1],
        );
      }
    }
  }
};

const band = (part: Band, add: Add) => {
  const { z, rise, sides } = part;
  const [r0, r1] = part.band;
  for (let i = 0; i < sides; i++) {
    const at = (k: number, r: number, h: number): Vec3 => [...rim(part, i + k, r), h];
    const out = at(0.5, 1, 0);
    const m = (r0 + r1) / 2;
    add([at(0, r1, 0), at(1, r1, 0), at(1, r1, z), at(0, r1, z)], out, true);
    add([at(0, r1, z), at(1, r1, z), at(1, m, z + rise), at(0, m, z + rise)], [0, 0, 1]);
    add([at(0, m, z + rise), at(1, m, z + rise), at(1, r0, z), at(0, r0, z)], [0, 0, 1]);
    add([at(0, r0, 0), at(1, r0, 0), at(1, r0, z), at(0, r0, z)], [-out[0], -out[1], 0], true);
  }
};

const horn = (part: Horn, add: Add) => {
  const path = curve(part);
  for (const s of [1, -1]) {
    const at = (i: number, k: number): Vec3 => {
      const { x, y, r, across } = path[i];
      const a = (k * Math.PI) / HORN_SIDES;
      return [
        s * (x + across[0] * r * Math.cos(a)),
        y + across[1] * r * Math.cos(a),
        r * Math.sin(a),
      ];
    };
    for (let i = 0; i + 1 < path.length; i++) {
      for (let k = 0; k < HORN_SIDES; k++) {
        const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
        const mid: Vec3 = [s * path[i].x, path[i].y, 0];
        // Two triangles: a tapering horn's quads are not flat.
        for (const t of [
          [q[0], q[1], q[2]],
          [q[0], q[2], q[3]],
        ]) {
          add(t, sub(t[0], mid));
        }
      }
    }
  }
};

const made = new Map<number, Facet[]>();

/** The facets of the front of a role's emblem, from its parts at the back to those at the front; none for a role without one. */
export const relief = (role: number): readonly Facet[] => {
  const had = made.get(role);
  if (had) {
    return had;
  }
  const out: Facet[] = [];
  (EMBLEMS[role] ?? []).forEach((p: Part, part) => {
    const add: Add = (at, toward, side = false) => {
      const n = cross(sub(at[1], at[0]), sub(at[2], at[0]));
      if (Math.hypot(...n) < 1e-9) {
        return;
      }
      const u = unit(n);
      const f = dot(u, toward) < 0 ? (u.map(v => -v) as Vec3) : u;
      out.push({
        at,
        n: f,
        rgb: p.glow ? p.ramp[1] : shade(p.ramp, f, p.lift),
        part,
        side,
        glow: !!p.glow,
      });
    };
    if ('plates' in p) {
      plates(p, add);
    } else if ('band' in p) {
      band(p, add);
    } else {
      horn(p, add);
    }
  });
  made.set(role, out);
  return out;
};

/** The emblem's silhouette grown by HALO, as flat convex pieces (x, y) that may overlap. */
export const halo = (role: number): P[][] =>
  (EMBLEMS[role] ?? []).flatMap((p): P[][] => {
    if ('plates' in p) {
      return copies(p).flatMap(({ raw, to }) => triangles(offset(raw, HALO)).map(t => t.map(to)));
    }
    if ('band' in p) {
      const [r0, r1] = [p.band[0] - HALO, p.band[1] + HALO];
      return Array.from({ length: p.sides }, (_, i) => [
        rim(p, i, r0),
        rim(p, i + 1, r0),
        rim(p, i + 1, r1),
        rim(p, i, r1),
      ]);
    }
    const path = curve(p);
    return [1, -1].flatMap(s =>
      path.slice(1).map((b, i) => {
        const a = path[i];
        const at = ({ x, y, r, across }: typeof a, k: number): P => [
          s * (x + across[0] * k * (r + HALO)),
          y + across[1] * k * (r + HALO),
        ];
        return [at(a, -1), at(b, -1), at(b, 1), at(a, 1)];
      }),
    );
  });

/** Twice the area of the smallest facet flats() keeps, on an emblem 2 across. */
const SPECK = 0.008;
type Flat = { at: readonly (readonly number[])[]; rgb: number[]; part: number };

/**
 * An emblem as paint on something small (a lorry's door), from back to front: its plates in their relief's
 * tones but for their specks, its bands and its horns in one tone and at half their pieces.
 */
export const flats = (role: number): Flat[] =>
  (EMBLEMS[role] ?? []).flatMap((p: Part, part): Flat[] => {
    const one = (at: P[]) => ({ at, rgb: p.ramp[1], part });
    if ('plates' in p) {
      return relief(role).filter(
        f => f.part === part && !f.side && Math.abs(area(f.at.map(([x, y]): P => [x, y]))) > SPECK,
      );
    }
    if ('band' in p) {
      const [r0, r1] = p.band;
      return Array.from({ length: Math.ceil(p.sides / 2) }, (_, k) => {
        const [i, j] = [2 * k, Math.min(p.sides, 2 * k + 2)];
        return one([rim(p, i, r0), rim(p, j, r0), rim(p, j, r1), rim(p, i, r1)]);
      });
    }
    const all = curve(p);
    const path = all.filter((_, i) => i % 2 === 0 || i === all.length - 1);
    return [1, -1].flatMap(s =>
      path.slice(1).map((b, i) => {
        const a = path[i];
        const at = ({ x, y, r, across }: typeof a, k: number): P => [
          s * (x + across[0] * k * r),
          y + across[1] * k * r,
        ];
        return one([at(a, -1), at(b, -1), at(b, 1), at(a, 1)]);
      }),
    );
  });
