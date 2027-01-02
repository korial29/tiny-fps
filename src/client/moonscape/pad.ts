// The landing pads, their plates and their sides. Nothing on one lies over another face: the plate's
// corners, the disc, the ring painted on it and its lights are cut out of each other and share their edges.
// Laid 2 cm over one another they flickered from a ship: the depth buffer's step is 2 cm at 180 m (the user,
// 2027-01-02). The map's brush (shared/moon.ts PADS) only collides.
import { TAU } from '../../shared/physics';
import { TEX } from '../../shared/types';
import { lit } from '../moonbase/brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { PAD } from './data';

/** A point on the pad from its middle, x and z. */
type Spot = readonly [x: number, z: number];
/** A vertex's normal and what follows it: the colour and the layer, or a texture's place. */
type Paint = (p: Vec3) => number[];

const { radius, deck, top, ring, rim, lamps } = PAD;

const circle = (r: number, sides: number): Spot[] =>
  Array.from({ length: sides }, (_, i) => {
    const t = (i * TAU) / sides;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
const RIM = circle(radius, rim);
const RING = ring.radii.map(r => circle(r, ring.sides));
const LAMPS = circle(lamps.at, lamps.count);
/** A lamp's corners from its middle, one a quarter turn. */
const SQUARE: Spot[] = [
  [lamps.half, lamps.half],
  [-lamps.half, lamps.half],
  [-lamps.half, -lamps.half],
  [lamps.half, -lamps.half],
];

/** The points of `l`, a circle, from the one nearest lamp `i`'s start to the one nearest its end, half way to the lamps beside it. */
const share = (l: Spot[], i: number): Spot[] => {
  const [a, b] = [i - 0.5, i + 0.5].map(k => Math.round((k * l.length) / lamps.count));
  return Array.from({ length: b - a + 1 }, (_, k) => l[(a + k + l.length) % l.length]);
};

/** The disc round lamp `i`, from the ring to the rim, as triangles with the lamp's square left out. */
const around = (i: number): Spot[][] => {
  const [x, z] = LAMPS[i];
  const corner = (q: number): Spot => {
    const [a, b] = SQUARE[q % 4];
    return [x + a, z + b];
  };
  const line = [...share(RIM, i), ...share(RING[1], i).reverse()];
  const next = (k: number) => line[(k + 1) % line.length];
  // Each side of the outline goes to the square's corner in its quarter; at a point where the quarter
  // changes, the square's side between the two corners goes to that point.
  const quarter = line.map(([a, b], k) => {
    const [c, d] = next(k);
    const t = Math.atan2((b + d) / 2 - z, (a + c) / 2 - x);
    return Math.floor((((t + TAU) % TAU) * 4) / TAU);
  });
  return line.flatMap((p, k) => {
    const [q, to] = [quarter[k], quarter[(k + 1) % line.length]];
    const turned = Array.from({ length: (to - q + 4) % 4 }, (_, j) => [
      next(k),
      corner(q + j),
      corner(q + j + 1),
    ]);
    return [[p, next(k), corner(q)], ...turned];
  });
};

/** The triangles of the disc, of the ring and of each lamp, all at one height. */
const DISC: Spot[][] = [
  ...RING[0].map((p, i): Spot[] => [[0, 0], p, RING[0][(i + 1) % ring.sides]]),
  ...LAMPS.flatMap((_, i) => around(i)),
];
const BAND: Spot[][] = RING[0].flatMap((a, i) => {
  const j = (i + 1) % ring.sides;
  const [b, c, d] = [RING[1][i], RING[1][j], RING[0][j]];
  return [
    [a, b, c],
    [a, c, d],
  ];
});
const LIGHTS: Spot[][][] = LAMPS.map(([x, z]) => {
  const [a, b, c, d] = SQUARE.map(([u, v]): Spot => [x + u, z + v]);
  return [
    [a, b, c],
    [a, c, d],
  ];
});

/** A triangle facing `out`, whichever way its corners are given. */
const tri = (o: number[], p: Vec3[], out: Vec3, paint: Paint) => {
  const [a, b, c] = p;
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const front =
    (uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2] > 0;
  for (const q of front ? [a, b, c] : [a, c, b]) {
    o.push(...q, ...paint(q));
  }
};

/** The pad whose middle is (px, pz): its plate's corners and sides, its disc, ring and lights. Its ship is drawn by craft.ts. */
export const pad = (o: number[], px: number, pz: number) => {
  const up: Vec3 = [0, 1, 0];
  const at = ([x, z]: Spot, y: number): Vec3 => [px + x, y, pz + z];
  const flat = (l: Spot[][], y: number, paint: Paint) =>
    l.forEach(t =>
      tri(
        o,
        t.map(p => at(p, y)),
        up,
        paint,
      ),
    );
  const plain =
    ([r, g, b]: readonly number[]): Paint =>
    () => [0, 1, 0, r, g, -1, b];
  // The disc is lit as a cap whose edge is round: upright in the middle, half over at the rim.
  const [r, g, b] = PAD.dark;
  const lean = Math.SQRT1_2;
  flat(DISC, top, ([x, , z]) => {
    const [a, c] = [((x - px) / radius) * lean, ((z - pz) / radius) * lean];
    const h = 1 - (1 - lean) * Math.hypot((x - px) / radius, (z - pz) / radius);
    return [...unit([a, h, c]), r, g, -1, b];
  });
  flat(BAND, top, plain(ring.paint));
  LIGHTS.forEach((l, i) =>
    lit(o, lamps.glow, () => flat(l, top, plain(lamps.paint[i % 3 ? 1 : 0]))),
  );
  // Its edge, what stands of it over the plate: level at the ground, half over at the top.
  const edge: Paint = ([x, y, z]) => {
    const [a, c, k] = [(x - px) / radius, (z - pz) / radius, y / top];
    const level = 1 - (1 - lean) * k;
    return [...unit([a * level, lean * k, c * level]), r, g, -1, b];
  };
  RIM.forEach((p, i) => {
    const q = RIM[(i + 1) % rim];
    const out: Vec3 = [p[0] + q[0], 0, p[1] + q[1]];
    tri(o, [at(p, deck), at(q, deck), at(q, top)], out, edge);
    tri(o, [at(p, deck), at(q, top), at(p, top)], out, edge);
  });
  // The plate, in the map's own metal: its texture's place is the world's, as on a brush (render/level.ts).
  const quarter = rim / 4;
  const corner = (k: number): Spot => {
    const [a, c] = SQUARE[k % 4];
    return [Math.sign(a) * radius, Math.sign(c) * radius];
  };
  for (let k = 0; k < 4; k++) {
    const arc = Array.from({ length: quarter }, (_, i): Spot[] => [
      corner(k),
      RIM[k * quarter + i],
      RIM[(k * quarter + i + 1) % rim],
    ]);
    flat(arc, deck, ([x, , z]) => [0, 1, 0, x, z, TEX.METAL, 1]);
    // The side between the corners k - 1 and k: the disc touches its middle.
    const [e, f] = [corner(k + 3), corner(k)];
    const mid = at(RIM[k * quarter], deck);
    const out: Vec3 = [
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, 0, -1],
    ][k] as Vec3;
    const metal: Paint = ([x, y, z]) => [...out, out[0] ? z : x, y, TEX.METAL, 1];
    tri(o, [mid, at(e, deck), at(e, 0)], out, metal);
    tri(o, [mid, at(e, 0), at(f, 0)], out, metal);
    tri(o, [mid, at(f, 0), at(f, deck)], out, metal);
  }
};
