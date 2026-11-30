// The bunker's lamps (the user, 2026-11-29): a light under each fluorescent tube (bunker/rooms.ts
// draws them), the nearest few to the eye, cold white; red and pulsing while a strike counts down,
// with a red beam sweeping round the computer room. In the main bundle: no mesh here.
import { BUNKER, CEIL, ZED, turn, veer } from '../../shared/beach';
import { LIGHT } from '../lights';
import type { Light } from '../lights';
import type { Vec3 } from '../mesh';

const MID = ZED / 2;
/** How many of the tubes light the eye's surroundings at once. */
const NEAREST = 6;

/** The middle of each tube under the ceiling, x and z in the world: the corridor's, the side rooms', the computer room's. */
export const TUBES: [number, number][] = (() => {
  const { STAIR, SIDE, ROOM } = BUNKER;
  const out: [number, number][] = [];
  for (let x = STAIR + 2; x < ROOM[0]; x += 4) {
    out.push([x, MID]);
  }
  const mx = (SIDE[0] + SIDE[1]) / 2;
  for (const s of [-1, 1]) {
    const z = MID + (s * (SIDE[2] + SIDE[3])) / 2;
    out.push([mx - 2.5, z], [mx + 2.5, z]);
  }
  for (const dz of [-4, 4]) {
    for (const dx of [2.5, 5.5, 8.5]) {
      out.push([ROOM[0] + dx, MID + dz]);
    }
  }
  return out.map(([x, z]) => turn(x, z));
})();

/** The lamps lighting the eye in the bunker, none outside it (`inside` false). */
export const bunkerLamps = (eye: Vec3, inside: boolean, alarm: boolean, t: number): Light[] => {
  if (!inside) {
    return [];
  }
  const k = alarm ? 0.55 + 0.45 * Math.sin(t * 6) : 1;
  const color = (alarm ? [2.2, 0.2, 0.12] : [1.25, 1.25, 1.1]).map(c => c * k) as Vec3;
  const near = TUBES.map(([x, z]) => [x, z, Math.hypot(x - eye[0], z - eye[2])])
    .sort((a, b) => a[2] - b[2])
    .slice(0, NEAREST);
  const lights: Light[] = near.map(([x, z]) => ({
    kind: LIGHT.POINT,
    p: [x, CEIL - 0.3, z],
    d: [0, -1, 0],
    cone: 0,
    range: 9,
    color,
    shadow: false,
  }));
  if (alarm) {
    const [r0, r1] = BUNKER.ROOM;
    const a = t * 3;
    const [mx, mz] = turn((r0 + r1) / 2, MID);
    const [dx, dz] = veer(Math.cos(a), Math.sin(a));
    lights.push({
      kind: LIGHT.SPOT,
      p: [mx, CEIL - 0.4, mz],
      d: [dx * 0.9, -0.35, dz * 0.9],
      cone: 0.7,
      range: 16,
      color: [3, 0.2, 0.1],
      shadow: false,
    });
  }
  return lights;
};
