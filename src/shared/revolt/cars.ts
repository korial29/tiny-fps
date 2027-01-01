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
  { model: 'sedan', x: -23.3, z: 26.08, turn: 1, wear: 'open', paint: 0, kit: 'taxi' },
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

/** A car on its side is as high as it was wide. */
export const boxesOf = (car: Car): Box[] => {
  const { model, x, z, turn, wear } = car;
  const g = groundOf(car);
  const { l, w, hood, roof, z0, z1 } = SHAPES[model];
  /** A box of the car's own frame, in the city. */
  const at = (a0: number, a1: number, y0: number, y1: number, b0: number, b1: number): Box => {
    const s = turn === 1 || turn === 2 ? -1 : 1;
    const [p0, p1, q0, q1] =
      turn % 2
        ? [Math.min(-s * b0, -s * b1), Math.max(-s * b0, -s * b1), a0, a1]
        : [a0, a1, Math.min(s * b0, s * b1), Math.max(s * b0, s * b1)];
    return [x + p0, x + p1, g + y0, g + y1, z + q0, z + q1];
  };
  if (wear === 'side') {
    return [at(-roof / 2, roof / 2, 0, w, -l / 2, l / 2)];
  }
  return hood === roof
    ? [at(-w / 2, w / 2, 0, roof, -l / 2, l / 2)]
    : [at(-w / 2, w / 2, 0, hood, -l / 2, l / 2), at(-w / 2, w / 2, hood, roof, z0, z1)];
};
