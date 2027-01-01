// The fort's lamps: their drawn heads, and the light each throws, handed to the renderer each frame
// (Decor.lamps) as the lights of render/lights.ts, the nearest to the eye.
import type { Light } from '../render/lights';
import { LIGHT } from '../render/lights';
import type { Vec3 } from '../mesh';
import { frame, lampBox, rod, slab } from '../yard/kit';
import {
  BARE_LIGHT,
  BULB,
  DROP,
  FADE,
  FAR,
  LAMPS,
  LEAN,
  LIT,
  REACH,
  ROOM_LIGHT,
  SMALL,
  YARD_LIGHT,
} from './data';
import type { LampAt } from './data';
import type { Stuff } from './stuff';

/** Where a lamp's bulb is. */
export const bulbOf = ({ at: [x, y, z], yaw, low = DROP }: LampAt): Vec3 =>
  yaw === undefined
    ? [x, y - low, z]
    : [x - Math.sin(yaw) * REACH, y - DROP, z - Math.cos(yaw) * REACH];

/** The way its light goes: down, a wall's leant out from it. */
const aimOf = ({ yaw }: LampAt): Vec3 =>
  yaw === undefined
    ? [0, -1, 0]
    : [-Math.sin(yaw) * Math.sin(LEAN), -Math.cos(LEAN), -Math.cos(yaw) * Math.sin(LEAN)];

/** The lights of `lamps` (the fort's) near the eye, refilled each frame: the list and its lights are the same from one to the next. */
export const createLamps = (
  lamps: readonly LampAt[] = LAMPS,
): ((eye: Vec3) => readonly Light[]) => {
  const all = lamps.map(l => {
    const own = l.low ? BARE_LIGHT : l.room ? ROOM_LIGHT : YARD_LIGHT;
    const { range = own.range, color = own.color } = l;
    const light: Light = {
      kind: l.low ? LIGHT.POINT : LIGHT.SPOT,
      p: bulbOf(l),
      d: aimOf(l),
      cone: (l.room ? ROOM_LIGHT : YARD_LIGHT).cone,
      range,
      color: [...color],
      shadow: false,
    };
    return { light, full: color, far: l.room || (l.range ?? Infinity) < SMALL ? FAR : 1, d: 0 };
  });
  const out: Light[] = [];
  return eye => {
    for (const l of all) {
      const [x, y, z] = l.light.p;
      l.d = l.far * Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
    }
    all.sort((a, b) => a.d - b.d);
    out.length = 0;
    const end = all[LIT]?.d ?? Infinity;
    for (let i = 0; i < LIT && i < all.length; i++) {
      const { light, full, d } = all[i];
      const k = Math.min(1, (end - d) / FADE);
      if (k > 0) {
        for (let c = 0; c < 3; c++) {
          light.color[c] = full[c] * k;
        }
        out.push(light);
      }
    }
    return out;
  };
};

/** The lamps' heads: a bracket and a tin shade over a bulb on a wall, a caged tube under a ceiling. */
export const heads = (out: number[], s: Stuff) => {
  const tin = s.of('soot', 1.2);
  for (const l of LAMPS) {
    const [bx, by, bz] = bulbOf(l);
    if (l.yaw === undefined) {
      const to = frame([bx, by, bz], 0);
      slab({ ...tin, to }, [-0.62, 0.05, -0.12], [0.62, DROP, 0.12], 0.03);
      lampBox(out, [-0.55, -0.02, -0.07], [0.55, 0.05, 0.07], BULB, to);
      continue;
    }
    const to = frame([bx, by, bz], l.yaw);
    if (s.dress.lamp) {
      s.dress.lamp(out, s, to, REACH);
      continue;
    }
    const k = { ...tin, to };
    slab(k, [-0.12, -0.02, REACH - 0.06], [0.12, 0.42, REACH], 0.02);
    rod(k, [0, 0.3, REACH - 0.05], [0, 0.22, 0], 0.035);
    rod(k, [0, 0.24, 0], [0, 0.02, 0], 0.09, 10, 0.28);
    lampBox(out, [-0.11, -0.06, -0.11], [0.11, 0.03, 0.11], BULB, to);
  }
};
