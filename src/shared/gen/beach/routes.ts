// The routes of a generated Landfall, one by lane (the user, 2026-12-16: bots only captured on
// generated maps once they had route legs with rush): from red's camp front by the lane's two
// turns to the centre line, on by the mirrored turns to blue's camp front; and the same way back.
// Blue's are their mirror across z = 125. The bots' mesh links each as its route's
// (nav/build.ts), so a team's bots spread over the lanes. No DOM, no Node API.
import { ZED } from '../../beach/constants';
import { mirror } from '../../routes/legs';
import type { Leg } from '../../routes/legs';
import type { P2 } from './types';

type Vec3 = [number, number, number];
type Ground = (x: number, z: number) => number;

/** A rushed run to (x, z), ending on the ground there. */
const run = (gy: Ground, [x, z]: P2): Leg => ({
  k: 'go',
  to: [x, z],
  y: gy(x, z),
  sprint: true,
  rush: true,
});

/** By lane: red's way out and home, then blue's, their mirror across the centre line. */
export const routes = (lanes: P2[][], gy: Ground): { from: Vec3; legs: Leg[] }[][] =>
  lanes.map(lane => {
    const twin = ([x, z]: P2): P2 => [x, ZED - z];
    // Through the centre line's point once: the camp front, the turns, the line, the twin turns, the twin front.
    const way = [...lane, ...lane.slice(0, -1).reverse().map(twin)];
    const back = [...way].reverse();
    const at = ([x, z]: P2): Vec3 => [x, gy(x, z), z];
    const red = [
      { from: at(way[0]), legs: way.slice(1).map(p => run(gy, p)) },
      { from: at(back[0]), legs: back.slice(1).map(p => run(gy, p)) },
    ];
    return [
      ...red,
      ...red.map(({ from: [x, y, z], legs }) => ({
        from: [x, y, ZED - z] as Vec3,
        legs: legs.map(l => mirror(l, ZED)),
      })),
    ];
  });
