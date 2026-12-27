// Where the killer's eye is and what it looks at through the xeno's glory kill (data.ts): led off its
// prey's face as he is drawn, never off its own head, which goes into his. Pure, no DOM.
import { clamp } from '../../../../shared/maths/clamp';
import { spot, way } from '../../../glory/figure';
import type { Stage } from '../../../glory/figure';
import { at, knocked, over } from '../../../glory/track';
import { add, dot, mix, sub, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { drift, swell, tremble } from '../flex';
import { pull, shove } from '../wrestle';
import { COILED, DODGE, DOWN, HUNG, KNOCKS, LAG, LEAPT, LENS, LOOSE, ROCK, UNDER } from './data';

const D = Math.PI / 180;

/** The eye and its look this frame, radians and degrees of lens. */
export interface Led {
  at: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

/** What it follows, a little late: his face for the eye, and what it looks at. */
export interface Trail {
  eye: Vec3;
  look: Vec3;
  /** Where the eye was, and how far it is aside of his arms. */
  was?: Vec3;
  off: Vec3;
}

/** The prey as drawn: the middle of his face, his chest, and how much bigger than a man. */
export interface Drawn {
  face: Vec3;
  chest: Vec3;
  size: number;
  /** His elbows, wrists and fists. */
  arms: readonly Vec3[];
}

/** How far the eye goes aside from his arms, from `eye`: across the way it looks, never at him or off him. */
const aside = ({ face, arms, size }: Drawn, eye: Vec3): Vec3 => {
  const f = unit(sub(face, eye));
  let to: Vec3 = [0, 0, 0];
  for (const p of arms) {
    const d = sub(eye, p);
    const near = DODGE.from * size - Math.hypot(...d);
    if (near > 0) {
      const across = sub(d, mix([0, 0, 0], f, dot(d, f)));
      to = add(to, mix([0, 0, 0], unit(across), DODGE.k * near));
    }
  }
  const long = Math.hypot(...to);
  return long > DODGE.most ? mix([0, 0, 0], to, DODGE.most / long) : to;
};

/** `t` a frame of `dt` seconds later: once his head is gone the eye stays with where it was. */
export const follow = (t: Trail | undefined, him: Drawn, e: number, gone: boolean, dt: number) => {
  const look = gone ? mix(t?.look ?? him.face, him.chest, over(DOWN, e)) : him.face;
  if (!t) {
    return { eye: him.face, look, off: [0, 0, 0] as Vec3 };
  }
  const k = (tau: number) => 1 - Math.exp(-dt / tau);
  return {
    eye: gone ? t.eye : mix(t.eye, him.face, k(LAG.eye)),
    look: mix(t.look, look, k(LAG.look)),
    off: mix(t.off, t.was && !gone ? aside(him, t.was) : [0, 0, 0], k(LAG.eye)),
  };
};

/** The view `e` ticks in, `v` the kill's seed; `feet` its own, `g` the way to him. */
export const led = (t: Trail, e: number, v: number, g: Stage, feet: Vec3, size: number): Led => {
  const on = over(LEAPT, e);
  const [side, down] = pull(e, v);
  const push = shove(e, v);
  const calm = 1 - over(DOWN, e);
  const [x, y, z] = at(HUNG, e);
  // The bigger he is the further off, for the same picture of him.
  const hung = add(
    add(t.eye, t.off),
    way(g, [
      x + calm * ROCK.side * side + LOOSE.eye * drift(e, v, 90),
      (y - calm * ROCK.off * push) * size,
      z - calm * ROCK.down * down + LOOSE.eye * drift(e, v, 91),
    ]),
  );
  const eye = mix(spot({ o: feet, yaw: g.yaw }, at(COILED, e)), hung, on);
  t.was = eye;
  const d = sub(add(t.look, at(UNDER, e) as Vec3), eye);
  const [ky, kp, kr, kf] = knocked(KNOCKS, e);
  const chew = LOOSE.chew * swell(e, 114, 118, 121, 130);
  const roll =
    calm * ROCK.roll * clamp(side, -1, 1) +
    LOOSE.roll * drift(e, v, 94) +
    kr +
    chew * tremble(e, v, 3);
  return {
    at: eye,
    yaw:
      Math.atan2(-d[0], -d[2]) + (LOOSE.look * drift(e, v, 92) + ky + chew * tremble(e, v, 1)) * D,
    pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) + (LOOSE.look * drift(e, v, 93) + kp) * D,
    roll: roll * on * D,
    fov: at(LENS, e)[0] + kf,
  };
};
