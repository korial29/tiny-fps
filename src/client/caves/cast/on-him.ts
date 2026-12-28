// Where the crawler is on the man it climbs (the scene `latched`).
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { kit } from '../../classes/kit';
import { ease } from '../../shape/ease';
import { WAY } from './latched.data';

/** Where the crawler is on the body posed as `pos`, `yaw` the way he faces: `c` of its way up (WAY), its back's way out and the way it heads. */
export const onHim = (pos: readonly Vec3[], yaw: number, c: number): { at: Vec3; up: Vec3 } => {
  const [r, , f] = basis(yaw, 0);
  const n = WAY.length - 1;
  const u = Math.min(Math.max(c, 0), 1) * n;
  const i = Math.min(Math.floor(u), n - 1);
  const k = ease(u - i);
  const [a, b] = [WAY[i], WAY[i + 1]].map(([from, to, along, off, back]) => ({
    at: kit.poses.off(
      pos[from].map((v, j) => v + (pos[to][j] - v) * along) as Vec3,
      r,
      f,
      off[0],
      -off[1],
      off[2],
    ),
    up: kit.poses.off([0, 0, 0], r, f, back[0], -back[1], back[2]),
  }));
  const mid = (p: Vec3, q: Vec3) => p.map((v, j) => v + (q[j] - v) * k) as Vec3;
  return { at: mid(a.at, b.at), up: mid(a.up, b.up) };
};
