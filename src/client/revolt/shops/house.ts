// A low house of the street: its walls round its shopfronts, its corners turned, its cornice, its pipes and its
// vents, and its roof, paved, its edge pale so that a jump reads from the next one. Its box stays what a body meets.
import { DENS, DOOR, SHOP } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import { UNITS } from '../../../shared/revolt/solids';
import { TEX } from '../../../shared/types';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LIGHT, dice, paint } from '../kit';
import type { Site } from '../kit';
import { H, LOW, SHOPFRONTS, planeOf } from './data';
import type { Front, Side } from './data';
import { frontOf } from './frame';

const FACES: Record<Side, readonly [0 | 2, 1 | -1]> = {
  n: [2, -1],
  s: [2, 1],
  w: [0, -1],
  e: [0, 1],
};
const R = 0.28;
/** The roof's pale edge, and the cornice under it. */
const [EDGE, CORNICE] = [0.34, 0.34];

/** An ink whose texture is drawn `k` times smaller. */
export const fine = (i: Ink, k: number): Ink => {
  const push = (...v: number[]) => {
    v[6] *= k;
    v[7] *= k;
    return i.out.push(...v);
  };
  return { ...i, out: { push } as unknown as number[] };
};
/** What a house's walls are made of. */
const clothOf = (s: Site, wall: (typeof LOW)[number]['wall']): Ink =>
  wall === 'brick'
    ? fine(s.of(TEX.BRICK, 'north', 0.95), 2.1)
    : wall === 'tile'
      ? s.of(ARCH.PODIUM, 'east', 1)
      : s.of(ARCH.WALL, 'west', 0.95);

/** A flat piece of a wall, its texture in metres, from `a` to `b` and `y0` to `y1`, in cells so that a lamp spreads on it. */
const wallOf = (k: Ink, a: number, b: number, y0: number, y1: number) => {
  if (b - a < 0.01 || y1 - y0 < 0.01) {
    return;
  }
  facet(
    k,
    [
      [a, y0, 0],
      [b, y0, 0],
      [b, y1, 0],
      [a, y1, 0],
    ],
    [(a + b) / 2, (y0 + y1) / 2, -1],
  );
};

/** An air unit on brackets: a casing with round corners, its fan behind a grille, its pipe and its drip. */
export const unit = (s: Site, f: (k: Ink) => Ink, x: number, y: number) => {
  const shell = f(s.of(ARCH.CASING, 'hall', 0.8));
  const dark = f(paint(s.out, [0.015, 0.015, 0.016]));
  const iron = f(paint(s.out, [0.12, 0.12, 0.12], CHROME));
  block(shell, [x - 0.42, y, 0.08], [x + 0.42, y + 0.6, 0.42], 0.06);
  facet(
    shell,
    [
      [x - 0.42, y, 0.08],
      [x + 0.42, y, 0.08],
      [x + 0.42, y, 0.42],
      [x - 0.42, y, 0.42],
    ],
    [x, y + 1, 0.2],
  );
  facet(
    dark,
    Array.from({ length: 16 }, (_, i): Vec3 => [
      x - 0.1 + 0.23 * Math.cos((i * Math.PI) / 8),
      y + 0.3 + 0.23 * Math.sin((i * Math.PI) / 8),
      0.425,
    ]),
    [x, y, 0],
  );
  for (const r of [0.07, 0.14, 0.21]) {
    tube(
      iron,
      Array.from({ length: 15 }, (_, i): Vec3 => [
        x - 0.1 + r * Math.cos((i * Math.PI) / 7),
        y + 0.3 + r * Math.sin((i * Math.PI) / 7),
        0.435,
      ]),
      0.007,
      4,
    );
  }
  for (const e of [-0.3, 0.3]) {
    rod(iron, [x + e, y - 0.02, 0], [x + e, y - 0.02, 0.44], 0.018, 5);
    rod(iron, [x + e, y - 0.3, 0], [x + e, y - 0.03, 0.36], 0.014, 5);
  }
  tube(
    f(paint(s.out, [0.4, 0.39, 0.36])),
    [
      [x + 0.42, y + 0.2, 0.2],
      [x + 0.55, y + 0.18, 0.14],
      [x + 0.58, y, 0.05],
      [x + 0.58, y - 0.7, 0.04],
    ],
    0.028,
    6,
  );
};

/** A downpipe with its collars and its shoe. */
const pipe = (s: Site, f: (k: Ink) => Ink, x: number, top: number) => {
  const k = f(paint(s.out, [0.1, 0.085, 0.075]));
  tube(
    k,
    [
      [x, top - 0.45, 0.02],
      [x, top - 0.55, 0.09],
      [x, 0.3, 0.09],
      [x, 0.14, 0.12],
      [x, 0.05, 0.22],
    ],
    0.05,
    8,
  );
  for (let y = 1; y < top - 0.6; y += 1.3) {
    rod(k, [x, y, 0.09], [x, y + 0.07, 0.09], 0.065, 8);
  }
};

/** A small window over a shop: its stone, its frame, its glass lit, dark or broken. */
const light = (s: Site, f: (k: Ink) => Ink, x: number, y0: number, y1: number, on: boolean) => {
  const stone = f(s.of(ARCH.PODIUM, 'hall', 0.8));
  slab(stone, [x - 0.62, y0 - 0.1, -0.02], [x + 0.62, y0, 0.14], 0.03);
  slab(stone, [x - 0.56, y1, -0.02], [x + 0.56, y1 + 0.1, 0.08], 0.03);
  const glass = f(on ? paint(s.out, [0.72, 0.42, 0.17], LIGHT) : s.of(ARCH.CURTAIN, 'far', 1));
  facet(
    glass,
    [
      [x - 0.5, y0, 0.012],
      [x + 0.5, y0, 0.012],
      [x + 0.5, y1, 0.012],
      [x - 0.5, y1, 0.012],
    ],
    [x, y0, -1],
  );
  const frame = f(paint(s.out, [0.06, 0.055, 0.05]));
  for (const e of [-0.5, 0, 0.5]) {
    slab(frame, [x + e - 0.03, y0, 0], [x + e + 0.03, y1, 0.05], 0.012);
  }
  slab(frame, [x - 0.5, y1 - 0.04, 0], [x + 0.5, y1, 0.05], 0.012);
};

/** The roof: slabs inside, a pale stone edge round it, the cornice's swell under it. */
const roof = (s: Site, [x0, x1, , top, z0, z1]: Box) => {
  const plan = roundBox(x0, x1, z0, z1, R, 4);
  const stone = s.of(ARCH.WALL, 'hall', 1.25);
  swept(s.of(ARCH.WALL, 'hall', 1), plan, [
    [0, top - CORNICE - 0.1],
    [0.05, top - CORNICE],
    [0.07, top - 0.2],
    [0.13, top - 0.16],
    [0.14, top - 0.05],
    [0.1, top],
    [0, top + 0.004],
  ]);
  swept(stone, plan, [
    [0.02, top + 0.005],
    [-EDGE, top + 0.005],
  ]);
  lid(
    s.of(ARCH.ROOF, 'hall', 0.72),
    plan.slice(0, -1).map((p: Rim) => [p[0] - p[2] * EDGE, p[1] - p[3] * EDGE]),
    top + 0.003,
  );
};

const same = (a: Box, b: Box) => a.join() === b.join();
/** The hollow house a box is, if it is one. */
const denOf = (b: Box) => DENS.find(d => same(b, [d.x0, d.x1, d.y, d.top, d.z0, d.z1]));

export const houses = (s: Site) => {
  LOW.forEach(({ box, wall, open, blind = [] }, n) => {
    const [x0, x1, , top, z0, z1] = box;
    const d = dice(n + 70);
    const cloth = clothOf(s, wall);
    // A den's own brushes are drawn for its room: its front stands a hair over them.
    const den = denOf(box);
    const skin = den ? 0.012 : 0;
    roof(s, box);
    const ceil = top - CORNICE - 0.1;
    /** How high the walls go between the fronts: a hut is lower than a shop's sign. */
    const low = Math.min(ceil, H.fascia + 0.1);
    // The turned corners, over a granite foot.
    const plan = roundBox(x0, x1, z0, z1, R, 4);
    plan.slice(1).forEach((b, i) => {
      const a = plan[i];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3) {
        swept(
          cloth,
          [a, b],
          [
            [0, 0.5],
            [0, ceil],
          ],
        );
        swept(
          s.of(ARCH.PODIUM, 'far', 1),
          [a, b],
          [
            [0.04, 0],
            [0.04, 0.44],
            [0, 0.5],
          ],
        );
      }
    });
    (Object.keys(FACES) as Side[]).forEach(side => {
      const face = FACES[side];
      if (blind.includes(side) || (open && x0 === SHOP.x0 && face[0] === 0)) {
        return;
      }
      const shops = SHOPFRONTS.find(q => same(q.box, box) && q.face.join() === face.join());
      const it: Front = shops ?? { box, face, bays: [] };
      const flat = frontOf(it);
      const to = ([p, q, o]: Vec3) => flat([p, q, o + skin]);
      const f = (k: Ink): Ink => ({ ...k, to });
      const [a, b] = face[0] === 0 ? [z0 + R, z1 - R] : [x0 + R, x1 - R];
      const k = f(cloth);
      const foot = f(s.of(ARCH.PODIUM, 'far', 1));
      // Its air units (solids.ts's): a light keeps clear of them.
      const units = UNITS.filter(([w]) => w.join() === planeOf(it).join());
      const hung = (x: number) => units.some(([, u]) => Math.abs(u - x) < 0.9);
      for (const [, x, y] of units) {
        if (x > a && x < b) {
          unit(s, f, x, y);
        }
      }
      let at = a;
      const pier = (p: number, q: number) => {
        wallOf(k, p, q, 0.5, low);
        slab(foot, [p, 0, -0.05], [q, 0.5, 0.04], 0.03);
      };
      // A den's door is a hole in its wall.
      const door = den?.side === side ? den : undefined;
      const holes = door ? [[door.a, door.b]] : it.bays.map(y => [y.a, y.b]);
      for (const [p, q] of holes) {
        if (p > at) {
          pier(at, p);
        }
        at = q;
      }
      if (b > at) {
        pier(at, b);
      }
      if (door) {
        wallOf(k, door.a, door.b, DOOR, low);
        const wood = f(paint(s.out, [0.05, 0.07, 0.09]));
        for (const x of [door.a, door.b]) {
          slab(wood, [x - 0.07, 0, -0.1], [x + 0.07, 2.36, 0.06], 0.03);
        }
        slab(wood, [door.a - 0.1, 2.26, -0.1], [door.b + 0.1, 2.4, 0.06], 0.03);
      }
      wallOf(k, a, b, low, ceil);
      const room = ceil - H.fascia - 0.35;
      if (holes.length && !door) {
        for (let x = a + 1.3; x < b - 0.9 && room > 0.9; x += 2.1) {
          const q = d();
          if (!hung(x)) {
            light(s, f, x, H.fascia + 0.32, ceil - 0.16, q < 0.3);
          }
        }
        pipe(s, f, a + 0.02, ceil);
      } else if (ceil < 3.6) {
        for (let x = a + 1.4; x < b - 1; x += 2.9) {
          if (!door || x < door.a - 1 || x > door.b + 1) {
            light(s, f, x, 1.3, 2.2, d() > 0.5);
          }
        }
      } else {
        for (let x = a + 1.6; x < b - 1; x += d(2.2, 3.6)) {
          if (door && x > door.a - 1.2 && x < door.b + 1.2) {
            continue;
          }
          const [q, lit] = [d(), d()];
          if (q <= 0.55 && !hung(x)) {
            light(s, f, x, 2.3, 3.5, lit > 0.6);
          }
        }
        pipe(s, f, b - 0.1, ceil);
      }
    });
  });
};
