// The cars left in the insurgent city's streets (docs/UPRISING.md): what stands where, and the boxes one
// bumps into and climbs. How they look is client/revolt/cars/. Metres; a car's own frame has its nose to -z.
import { ROADS, ROAD_LOW } from './data';
import type { Box } from './data';

export type Model = 'sedan' | 'hatch' | 'suv' | 'van' | 'bus';
/** What the riot left of it. */
export type Wear = 'whole' | 'smashed' | 'open' | 'burnt' | 'side';

/** A model's measures: its length and width, the top of its bonnet, its roof, and where the roof starts and ends along it. */
export interface Shape {
  l: number;
  w: number;
  hood: number;
  roof: number;
  z0: number;
  z1: number;
}
export const SHAPES: Record<Model, Shape> = {
  sedan: { l: 4.5, w: 1.84, hood: 0.95, roof: 1.44, z0: -0.7, z1: 1.35 },
  hatch: { l: 3.9, w: 1.76, hood: 0.98, roof: 1.5, z0: -0.65, z1: 1.8 },
  suv: { l: 4.7, w: 1.92, hood: 1.1, roof: 1.72, z0: -0.75, z1: 2.15 },
  van: { l: 5.2, w: 2, hood: 1.15, roof: 2.6, z0: -1.55, z1: 2.55 },
  bus: { l: 10.1, w: 2.5, hood: 3.2, roof: 3.2, z0: -5.05, z1: 5.05 },
};

export interface Car {
  model: Model;
  /** Its middle on the ground. */
  x: number;
  z: number;
  /** Quarter turns from facing -z, as a yaw's: 1 faces -x. */
  turn: 0 | 1 | 2 | 3;
  wear: Wear;
  /** An index of the paints (client/revolt/cars/data.ts). */
  paint: number;
  /** A taxi's sign, a police car's lamps. */
  kit?: 'taxi' | 'police';
  /** The side a wall is on: its door there stays shut. */
  kerb?: 1 | -1;
}

/** The bus across the avenue: the roofs' way over it. */
export const BUS: Car = { model: 'bus', x: -31.95, z: 8.85, turn: 1, wear: 'smashed', paint: 3 };

export const CARS: Car[] = [
  BUS,
  // The shopping street's west kerb: the two one climbs to the cinema's canopy by, then past the bus.
  { model: 'sedan', x: -34.6, z: -7.05, turn: 0, wear: 'smashed', paint: 0, kit: 'taxi' },
  { model: 'van', x: -34.6, z: -12.95, turn: 0, wear: 'whole', paint: 1 },
  { model: 'hatch', x: -34.6, z: 13.4, turn: 2, wear: 'open', paint: 4 },
  { model: 'suv', x: -34.6, z: 20.4, turn: 2, wear: 'burnt', paint: 2 },
  // Its east kerb.
  { model: 'hatch', x: -28.5, z: -2.6, turn: 0, wear: 'open', paint: 3 },
  { model: 'suv', x: -28.5, z: -8.4, turn: 0, wear: 'smashed', paint: 5 },
  { model: 'sedan', x: -28.5, z: -14.2, turn: 2, wear: 'burnt', paint: 2 },
  // In the middle of the road: thrown on its side, and the police's line at the far end.
  { model: 'sedan', x: -31.6, z: 3.2, turn: 1, wear: 'side', paint: 4 },
  { model: 'sedan', x: -31.9, z: -17.6, turn: 3, wear: 'smashed', paint: 1, kit: 'police' },
  // The south street, and the steps from the forecourt to the roofs.
  { model: 'hatch', x: -6.4, z: 20.88, turn: 1, wear: 'smashed', paint: 5 },
  { model: 'van', x: -10.95, z: 21, turn: 1, wear: 'open', paint: 0 },
  { model: 'sedan', x: -18.6, z: 23.1, turn: 3, wear: 'burnt', paint: 2 },
  { model: 'hatch', x: -14.2, z: 26.2, turn: 1, wear: 'whole', paint: 4 },
  { model: 'sedan', x: -23.3, z: 26.08, turn: 1, wear: 'open', paint: 0, kit: 'taxi', kerb: -1 },
  { model: 'suv', x: 6.3, z: 20.96, turn: 1, wear: 'whole', paint: 1 },
  { model: 'sedan', x: 12.3, z: 20.92, turn: 1, wear: 'smashed', paint: 3 },
  // The garrison's own, in its yard.
  { model: 'suv', x: 13.04, z: 34.65, turn: 2, wear: 'whole', paint: 6 },
  // Under the footbridge: on its side, the south street's barricade.
  { model: 'sedan', x: -1.25, z: 18.2, turn: 3, wear: 'side', paint: 4 },
  // From the square to the western quarter's first roof.
  { model: 'hatch', x: -11.12, z: 4.3, turn: 0, wear: 'burnt', paint: 2 },
  { model: 'van', x: -11, z: 9.8, turn: 2, wear: 'smashed', paint: 4 },
];

/** What a car stands on: the road when it is whole inside one, else the pavement it was driven onto. */
export const groundOf = ({ model, x, z, turn, wear }: Car) => {
  const { l, w, roof } = SHAPES[model];
  const wide = wear === 'side' ? roof : w;
  const [a, b] = turn % 2 ? [l / 2, wide / 2] : [wide / 2, l / 2];
  return ROADS.some(([x0, x1, z0, z1]) => x - a >= x0 && x + a <= x1 && z - b >= z0 && z + b <= z1)
    ? ROAD_LOW
    : 0;
};

/**
 * A model's tops along it, from its nose: [from, to, height]. The bonnet falls to the nose, the boot is lower than
 * the roof, the glass between them leans: none stands out past the sheet by more than a hand (the user, 2027-01-01).
 */
type Step = readonly [number, number, number];
export const TOPS: Record<Exclude<Model, 'bus'>, readonly Step[]> = {
  sedan: [
    [-2.25, -1.78, 0.76],
    [-1.78, -0.92, 0.94],
    [-0.92, 1.5, 1.43],
    [1.5, 1.78, 1.2],
    [1.78, 2.25, 0.92],
  ],
  hatch: [
    [-1.95, -1.58, 0.8],
    [-1.58, -0.84, 0.96],
    [-0.84, 1.95, 1.49],
  ],
  suv: [
    [-2.35, -1.95, 0.91],
    [-1.95, -0.96, 1.08],
    [-0.96, 2.35, 1.7],
  ],
  van: [
    [-2.6, -2.3, 0.98],
    [-2.3, -1.98, 1.12],
    [-1.98, -1.68, 1.95],
    [-1.68, 2.6, 2.58],
  ],
};
/** How far a burnt car has come down on its rims. */
const SUNK = 0.1;
/** On its side: its belly's half, its cabin's, its two wheels up, [across from, to, up to, along from, to]. */
const TIPPED: readonly Box[] = [
  [-0.5, 0.24, 0, 1.82, -2.22, 2.25],
  [0.24, 0.72, 0, 1.64, -1.1, 1.34],
  [-0.72, -0.5, 0, 1.82, -1.68, -1.15],
  [-0.72, -0.5, 0, 1.82, 1.02, 1.34],
];
/** An open door, swung square: which of a model's doors, on which side; its thickness and how far under the bonnet's line it ends. */
export const AJAR = { swing: 1.5, thick: 0.1, foot: 0.3 };
/** Each model's doors along it, and those an open car has open: [door, side]. */
export const DOORS: Record<Exclude<Model, 'bus'>, readonly (readonly [number, number])[]> = {
  sedan: [
    [-0.92, 0.2],
    [0.24, 1.12],
  ],
  hatch: [[-0.82, 0.32]],
  suv: [
    [-0.9, 0.16],
    [0.2, 1.08],
  ],
  van: [[-1.5, -0.44]],
};
export const openOf = ({ model, wear, kerb }: Car): readonly (readonly [number, 1 | -1])[] => {
  if (wear !== 'open' || model === 'bus') {
    return [];
  }
  const all = [
    [0, -1],
    [1, 1],
  ] as const;
  return all.filter(([i, s]) => i < DOORS[model].length && s !== kerb);
};

/** A car's boxes: its tops in a row, its open doors; a car on its side is as high as it was wide. */
export const boxesOf = (car: Car): Box[] => {
  const { model, x, z, turn, wear } = car;
  const g = groundOf(car);
  const { l, w, hood, roof } = SHAPES[model];
  /** A box of the car's own frame, in the city. */
  const at = (a0: number, a1: number, y0: number, y1: number, b0: number, b1: number): Box => {
    // As the client turns it: a quarter takes (a, b) to (b, -a).
    const [cos, sin] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ][turn];
    const [p, q] = [
      [a0 * cos + b0 * sin, a1 * cos + b1 * sin],
      [b0 * cos - a0 * sin, b1 * cos - a1 * sin],
    ];
    return [
      x + Math.min(...p),
      x + Math.max(...p),
      g + y0,
      g + y1,
      z + Math.min(...q),
      z + Math.max(...q),
    ];
  };
  if (wear === 'side') {
    return TIPPED.map(b => at(...b));
  }
  if (model === 'bus') {
    return [at(-w / 2, w / 2, 0, roof, -l / 2, l / 2)];
  }
  const low = wear === 'burnt' ? SUNK : 0;
  return [
    ...TOPS[model].map(([a, b, h]) => at(-w / 2, w / 2, 0, h - low, a, b)),
    ...openOf(car).map(([i, s]) => {
      const [a, b] = DOORS[model][i];
      const out = s * (w / 2 + b - a - 0.06);
      return at(
        Math.min((s * w) / 2, out),
        Math.max((s * w) / 2, out),
        AJAR.foot,
        hood - 0.03,
        a,
        a + AJAR.thick,
      );
    }),
  ];
};
