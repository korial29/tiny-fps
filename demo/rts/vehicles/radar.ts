// A vehicle on the radar (radar.ts), apart from the squads' square dots: a jeep a broad diamond, a
// plane an arrowhead with wings, in its side's colour.
import { PLANE } from '../../../src/shared/tactics/vehicles/data';

/** Its outline's points round its middle, radar pixels. */
const JEEP_SHAPE: [number, number][] = [
  [0, -6],
  [6, 0],
  [0, 6],
  [-6, 0],
];
const PLANE_SHAPE: [number, number][] = [
  [0, -10],
  [2, -3],
  [10, 2],
  [10, 4],
  [2, 2],
  [1.5, 6],
  [4, 9],
  [-4, 9],
  [-1.5, 6],
  [-2, 2],
  [-10, 4],
  [-10, 2],
  [-2, -3],
];

export const radarVehicle = (
  pen: CanvasRenderingContext2D,
  kind: number,
  [u, v]: [number, number],
  fill: string,
  edge: string,
): void => {
  pen.beginPath();
  for (const [x, y] of kind === PLANE ? PLANE_SHAPE : JEEP_SHAPE) {
    pen.lineTo(u + x, v + y);
  }
  pen.closePath();
  pen.lineWidth = 2;
  pen.strokeStyle = edge;
  pen.stroke();
  pen.fillStyle = fill;
  pen.fill();
};
