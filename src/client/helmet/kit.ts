import { TAU } from '../../shared/physics';
import { GLOSS, SHINE, STRIDE, dress, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
import {
  BLOCK,
  CHEEK,
  COVER,
  DETAIL,
  FOOT,
  GREY,
  GUARD,
  GUARD_E,
  INTAKES,
  LIFT,
  LIGHT,
  PALE,
  PLATE,
  RIM,
  ROOF,
  SHELL,
  TINT,
  VENT,
  VISOR,
  WHITE,
  CORNER,
  topAt,
} from './constants';
import {
  band,
  cross,
  edge,
  guard,
  guardAt,
  guardOf,
  inside,
  loft,
  normal,
  onShell,
  pow,
  quad,
  sheet,
  shellAt,
  sub,
  uOf,
  unit,
  wide,
} from './maths';
import type { Spot } from './maths';
import { scratches } from './scratches';

interface Kit {
  shell: number[];
  visor: number[];
  rim: number[];
  guard: number[];
  vents: number[];
  plates: number[];
  strips: number[];
  intakes: number[];
  cheeks: number[];
  scratches: number[];
  collar: number[];
}

const kits = new Map<number, Kit>();

export const kit = (lod: number): Kit => {
  const level = Math.min(lod, 2);
  const k = kits.get(level);
  if (k) {
    return k;
  }
  const D = DETAIL[level];
  const [lon, lat] = D.shell;
  // The shell from its rim up to the crown, less what the visor hides.
  const a0 = Math.asin(pow((SHELL.rim - SHELL.c[1]) / SHELL.r[1], SHELL.e[1] / 2));
  const rows: Spot[][] = Array.from({ length: lat }, (_, r) => {
    const a = a0 + ((TAU / 4 - a0) * r) / lat;
    return Array.from({ length: lon }, (_, i) => {
      const p = shellAt(a, i / lon);
      return [p, normal(p)] as Spot;
    });
  });
  const crown: Spot = [
    [SHELL.c[0], SHELL.c[1] + SHELL.r[1], SHELL.c[2]],
    [0, 1, 0],
  ];
  const whole = sheet([...rows, [crown]], WHITE, -1);
  const shell: number[] = [];
  for (let i = 0; i < whole.length; i += 30) {
    // The triangles the visor and its rim cover all of: the others show round it, and none is
    // left just behind the visor to flicker through it.
    const hidden = [0, 10, 20].every(j => {
      const y = whole[i + j + 1];
      const u = uOf(whole.slice(i + j, i + j + 3) as Vec3);
      const m = band(u)[0];
      const near = (v: number, c: number) => v - Math.max(-COVER, Math.min(COVER, v - c));
      return whole[i + j + 2] < -0.02 && inside(near(u, VISOR.c[0]), near(y, m), 1);
    });
    if (!hidden) {
      shell.push(...whole.slice(i, i + 30));
    }
  }
  const n = D.visor;
  const ring = (w: number, lift: (t: number) => number): Spot[] =>
    Array.from({ length: n }, (_, i) => {
      const [x, y] = edge(i / n, w);
      return onShell(x, y, lift(i / n));
    });
  // The plate's rows from its middle out to the opening's edge.
  const scaled = (s: number): Spot[] =>
    Array.from({ length: n }, (_, i) => {
      // Scaled about the band's own middle line, which curves down at the sides.
      const [u, y] = edge(i / n, 0);
      const v = VISOR.c[0] + (u - VISOR.c[0]) * s;
      const [[m, h], [mv, hv]] = [band(u), band(v)];
      return onShell(v, mv + ((y - m) / h) * hv * s, LIFT);
    });
  const visor = sheet(
    [[onShell(VISOR.c[0], VISOR.c[1], LIFT)], scaled(0.35), scaled(0.7), scaled(1)],
    TINT,
    SHINE,
  );
  // The rim: from the shell up to a lip round the visor, the brow standing out most, and down its
  // inner wall to the visor. Far, none.
  const [RW, RO, RB] = RIM;
  const height = (t: number) => RO + RB * Math.max(edge(t, 0)[3], 0) ** 2;
  const rim =
    level > 0
      ? sheet(
          [
            ring(RW + RB * 0.6, () => 0),
            ring(0.004, height),
            ring(0, height),
            ring(-0.0005, () => LIFT),
          ],
          GREY,
          -1,
        )
      : [];
  const kitOut: Kit = {
    shell,
    visor,
    rim,
    guard: [],
    vents: [],
    plates: [],
    strips: [],
    intakes: [],
    cheeks: [],
    scratches: [],
    collar: [],
  };
  if (D.guard) {
    const steps = GUARD.map((_, i) => i / (GUARD.length - 1));
    const top = guardAt(0);
    const low = guardAt(1);
    loft(
      guard,
      s => {
        const [y, , , f, b] = guardAt(s);
        return [0, y, (f + b) / 2];
      },
      D.guard,
      steps,
      [
        [0, top[0] + 0.003, (top[3] + top[4]) / 2],
        [0, low[0] - 0.003, (low[3] + low[4]) / 2],
      ],
      PALE,
      kitOut.guard,
    );
  }
  if (D.vents) {
    // Four slots across the guard's front, as wide as it is there, a hair out of it; each in
    // pieces, so it follows the front's curve.
    const on = (k: number, y: number): Vec3 => {
      const g = guardAt(guardOf(y));
      const [, , , front, back] = g;
      const [zc, d] = [(front + back) / 2, (back - front) / 2];
      const x = k * wide(g, front);
      return [x, y, zc - d * Math.max(1 - Math.abs(k) ** GUARD_E, 0) ** (1 / GUARD_E) - 0.0025];
    };
    const PIECES = 6;
    // And a short one over them, at the box's top.
    for (const [y, span] of [
      [0.028, 0.38],
      [-0.012, 0.72],
      [-0.03, 0.72],
      [-0.048, 0.72],
      [-0.066, 0.72],
    ]) {
      const [y0, y1] = [y - 0.0032, y + 0.0032];
      for (let i = 0; i < PIECES; i++) {
        const [k0, k1] = [-span + (2 * span * i) / PIECES, -span + (2 * span * (i + 1)) / PIECES];
        const q = [on(k0, y0), on(k1, y0), on(k1, y1), on(k0, y1)];
        const m = unit(cross(sub(q[1], q[0]), sub(q[3], q[0])));
        quad(kitOut.vents, q, m[2] > 0 ? (m.map(v => -v) as Vec3) : m, VENT);
      }
    }
  }
  if (D.plate) {
    for (const side of [-1, 1]) {
      // The band's middle line: the path's two legs, the corner rounded by a quarter circle.
      const [[u0, y0], [u1, y1], [u2, y2]] = CHEEK.path;
      const r = CHEEK.round;
      const line: [number, number][] = [];
      const legs = D.plate;
      for (let i = 0; i <= legs; i++) {
        line.push([u0, y0 + (y1 + r - y0) * (i / legs)]);
      }
      for (let i = 1; i < 6; i++) {
        const a = (i / 6) * (TAU / 4);
        line.push([u1 - r + r * Math.cos(a), y1 + r - r * Math.sin(a)]);
      }
      for (let i = 0; i <= legs; i++) {
        line.push([u1 - r + (u2 - u1 + r) * (i / legs), y2]);
      }
      const [W, H] = [CHEEK.w, CHEEK.h];
      const pt = (u: number, y: number, off: number) => onShell(u * side, y, off)[0];
      const rows = line.map(([u, y], i) => {
        const [a, b] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
        // Across the band, in (u, y), then the 3D directions: out of the shell and across it.
        const d = unit([-(b[1] - a[1]), b[0] - a[0], 0]);
        const [, n] = onShell(u * side, y, 0);
        const across = unit(
          sub(pt(u + d[0] * 1e-3, y + d[1] * 1e-3, 0), pt(u - d[0] * 1e-3, y - d[1] * 1e-3, 0)),
        );
        const wall = (k: number) => unit([0, 1, 2].map(j => n[j] * 0.45 + across[j] * k) as Vec3);
        const at = (k: number, off: number) => pt(u + d[0] * k, y + d[1] * k, off);
        // Its foot in the shell, the bevelled top's two edges, the other foot.
        return [
          [at(-W * 1.2, -0.002), wall(-1)],
          [at(-W, H), unit([0, 1, 2].map(j => n[j] + across[j] * -0.3) as Vec3)],
          [at(W, H), unit([0, 1, 2].map(j => n[j] + across[j] * 0.3) as Vec3)],
          [at(W * 1.2, -0.002), wall(1)],
        ] as Spot[];
      });
      // Its ends closed flat.
      const end = (i: number, j: number): Spot => {
        const [u, y] = line[i];
        const [pu, py] = line[j];
        const t = unit(sub(pt(u, y, 0), pt(pu, py, 0)));
        return [pt(u, y, H * 0.5), t];
      };
      sheet(
        [[end(0, 1)], ...rows, [end(line.length - 1, line.length - 2)]],
        BLOCK,
        -1,
        kitOut.cheeks,
      );
    }
    for (const [u, y, w, h, slats, upright, out] of INTAKES) {
      // A frame on the shell where it is: across its surface along `side` and up, out along `n`.
      const [o, n] = onShell(u, y, 0);
      const flat = n[1] > 0.9;
      const up = unit(
        sub(flat ? [0, 0, -1] : [0, 1, 0], n.map(v => v * (flat ? -n[2] : n[1])) as Vec3),
      );
      const side = cross(up, n);
      const at = (a: number, b: number, c: number): Vec3 =>
        [0, 1, 2].map(k => o[k] + side[k] * a + up[k] * b + n[k] * c) as Vec3;
      const ring = (t: number, k: number, c: number): Vec3 => {
        const th = t * TAU;
        return at(w * k * pow(Math.cos(th), 2 / CORNER), h * k * pow(Math.sin(th), 2 / CORNER), c);
      };
      // The frame: from inside the shell out to its lip, then in to the opening's edge.
      loft(
        (t, s) => {
          const [k, c] =
            s < 0.5
              ? [1 + 0.06 * (1 - 2 * s), FOOT + (out - FOOT) * 2 * s]
              : [1 - (0.3 * (2 * s - 1) * 0.012) / Math.min(w, h), out];
          return ring(t, k, c);
        },
        s => at(0, 0, FOOT + (out - FOOT) * s),
        D.plate,
        [0, 0.45, 0.5, 1],
        [at(0, 0, FOOT), at(0, 0, out - 0.0001)],
        PALE,
        kitOut.intakes,
      );
      // The dark inside, a little in from the lip, and the slats across it.
      const dark = Array.from(
        { length: D.plate },
        (_, i) => [ring(i / D.plate, 0.72, out + 0.0004), n] as Spot,
      );
      sheet([[[at(0, 0, out + 0.0004), n]], dark], VENT, -1, kitOut.intakes);
      for (let i = 1; i <= slats; i++) {
        const f = (2 * i) / (slats + 1) - 1;
        const [a0, b0] = upright ? [f * w * 0.7, -h * 0.7] : [-w * 0.7, f * h * 0.7];
        const [a1, b1] = upright ? [a0, h * 0.7] : [w * 0.7, b0];
        const t = upright ? [0.0016, 0] : [0, 0.0016];
        quad(
          kitOut.intakes,
          [
            at(a0 - t[0], b0 - t[1], out + 0.0012),
            at(a1 - t[0], b1 - t[1], out + 0.0012),
            at(a1 + t[0], b1 + t[1], out + 0.0012),
            at(a0 + t[0], b0 + t[1], out + 0.0012),
          ],
          n,
          GREY,
        );
      }
    }
    const [cy, cz] = PLATE.c;
    const [hy, hz] = PLATE.r;
    const [x0, x1] = PLATE.x;
    for (const side of [-1, 1]) {
      // Along x out of the shell: the plate's full face, a bevel, then its flat front.
      const xs = [x0, x1 - 0.014, x1];
      const scale = [1, 0.97, 0.7];
      loft(
        (t, s) => {
          const f = s * (xs.length - 1);
          const i = Math.min(Math.floor(f), xs.length - 2);
          const k = f - i;
          const x = xs[i] + (xs[i + 1] - xs[i]) * k;
          const c = scale[i] + (scale[i + 1] - scale[i]) * k;
          const th = t * TAU;
          return [
            x * side,
            cy + hy * c * pow(Math.sin(th), 2 / CORNER),
            cz + hz * c * pow(Math.cos(th), 2 / CORNER),
          ];
        },
        s => [(x0 + (x1 - x0) * s) * side, cy, cz],
        D.plate,
        [0, 0.5, 1],
        [
          [(x0 - 0.001) * side, cy, cz],
          [(x1 + 0.0005) * side, cy, cz],
        ],
        BLOCK,
        kitOut.plates,
      );
      // A light strip up the plate's back edge, a hair out of its face.
      const x = (x1 + 0.0012) * side;
      const [za, zb] = [cz + hz * 0.45, cz + hz * 0.62];
      const [ya, yb] = [cy - hy * 0.55, cy + hy * 0.55];
      const m: Vec3 = [side, 0, 0];
      quad(
        kitOut.strips,
        [
          [x, ya, za],
          [x, ya, zb],
          [x, yb, zb],
          [x, yb, za],
        ],
        m,
        [1, 1, 1],
      );
    }
  }
  if (D.plate) {
    // The roof block: rings across it along z, each from its feet sunk in the shell to its flat top.
    const { w, h } = ROOF;
    const [za, zb] = ROOF.z;
    const zOf = (s: number) => za + (zb - za) * s;
    // From the middle back it sinks into the shell (the user: fading into the mass at the back):
    // its height falls under the surface and its top bends to the shell's curve.
    const fade = (s: number) => (s < 0.4 ? 1 : (1 + Math.cos((Math.PI * (s - 0.4)) / 0.6)) / 2);
    const tall = (s: number) => h * (fade(s) * 1.15 - 0.15);
    const ring = (t: number, s: number): Vec3 => {
      const z = zOf(s);
      const th = t * TAU;
      const x = w * pow(Math.cos(th), 2 / 6);
      const f = fade(s);
      const yb = topAt(x, z) - 0.01;
      const yt = topAt(0, z) * f + topAt(x, z) * (1 - f) + tall(s);
      return [x, yb + ((yt - yb) * (1 + pow(Math.sin(th), 2 / 6))) / 2, z];
    };
    loft(
      ring,
      s => [0, topAt(0, zOf(s)) + tall(s) / 2 - 0.005, zOf(s)],
      D.plate,
      Array.from({ length: 25 }, (_, i) => i / 24),
      [
        [0, topAt(0, za) + h / 2, za - 0.002],
        [0, topAt(0, zb) - 0.006, zb + 0.001],
      ],
      PALE,
      kitOut.intakes,
    );
    // The panel on its front face: a pale bar in a row of segments, a hair in front of it.
    const [y0, y1] = [topAt(0, za) + 0.003, topAt(0, za) + h - 0.004];
    const bar = (x0: number, x1: number, z: number, col: number[]) =>
      quad(
        kitOut.intakes,
        [
          [x0, y0, z],
          [x1, y0, z],
          [x1, y1, z],
          [x0, y1, z],
        ],
        [0, 0, -1],
        col,
      );
    bar(-w * 0.8, w * 0.8, za - 0.0035, LIGHT);
    for (let k = 1; k <= ROOF.slats; k++) {
      const x = -w * 0.8 + (k * 1.6 * w) / (ROOF.slats + 1);
      bar(x - 0.0012, x + 0.0012, za - 0.0042, GREY);
    }
  }
  if (D.collar) {
    kitOut.collar = dress(
      smooth(
        [
          [0.92, 0],
          [1, 1],
        ],
        D.collar,
      ),
      [1, 1, 1],
    );
  }
  // Hard and glossy (the user, 2026-11-10: reflections), then scratched close up.
  for (const v of [kitOut.shell, kitOut.guard, kitOut.plates, kitOut.intakes, kitOut.cheeks]) {
    for (let i = 8; i < v.length; i += STRIDE) {
      v[i] = v[i] == -1 ? GLOSS : v[i];
    }
  }
  if (D.vents) {
    scratches(kitOut.scratches);
  }
  kits.set(level, kitOut);
  return kitOut;
};
