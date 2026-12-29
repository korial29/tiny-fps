// The lights that drift in the air (the user, 2026-12-28: "light blue fireflies"), and the dust in the sun's beams: each
// a small cube, whose pixels find how near the view passes to a point that wanders in it (FLY_GLSL). No code a frame.
import { hash, spanAt } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import type { Lamp } from '../light';
import { motes } from '../dive/motes';
import { FLY, SHAFTS } from './data';

const f = (x: number) => (Number.isInteger(x) ? `${x}.` : `${x}`);

/**
 * N is the cube's middle, C.x the point's phase, C.y its kind (0 a firefly, 1 dust), C.w its strength. Added to the
 * scene (render/blend.ts smoke(): no alpha adds); none within arm's reach, nor smaller than a pixel.
 */
export const FLY_GLSL = `if(L<${f(FLY.layer + 0.5)}){if(Z>1.5){o=vec4(0);return;}vec3 t=vec3(.31,.23,.37)*T*(1.-.6*C.y)+C.x*vec3(1,1.7,2.3);
vec3 w=N+${f(FLY.half * 0.55)}*vec3(sin(t.x)+.4*sin(t.y*2.7),sin(t.y+1.)+.4*sin(t.z*2.1),sin(t.z+2.)+.4*sin(t.x*3.1))/1.4-E,d=normalize(P-E);
float z=dot(w,d),r=max(mix(${f(FLY.r)},${f(FLY.dust)},C.y),z*.0022),q=dot(w-d*z,w-d*z)/(r*r);if(q>30.||z<.8){o=vec4(0);return;}
float k=C.w*mix(.35+.65*smoothstep(-.3,.9,sin(T*1.3+C.x*9.)),1.,C.y);
o=vec4(mix(vec3(${FLY.color.map(f).join(',')}),vec3(${FLY.gold.map(f).join(',')}),C.y)*k*(exp(-q*1.6)*1.3+.16*(1.-C.y)*exp(-q*.14))*smoothstep(.8,2.5,z)*(1.-smoothstep(${f(FLY.far * 0.6)},${f(FLY.far)},z)),0);return;}
`;

/** A cube's six faces, two triangles each, as signs of its half side. */
const CUBE: Vec3[] = [0, 1, 2].flatMap(k =>
  [-1, 1].flatMap(s =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => {
      const p: Vec3 = [0, 0, 0];
      [p[k], p[(k + 1) % 3], p[(k + 2) % 3]] = [s, s * a, b];
      return p;
    }),
  ),
);

/** The cubes: some by the glowing things, in open air, and the dust of each beam. */
export const fliesOf = (lamps: readonly Lamp[]): number[] => {
  const out: number[] = [];
  const cube = (p: Vec3, seed: number, kind: number, k: number) => {
    for (const c of CUBE) {
      out.push(...p.map((v, i) => v + c[i] * FLY.half), ...p, 40 * seed, kind, FLY.layer, k);
    }
  };
  const free = ([x, y, z]: Vec3) =>
    CUBE.every(c => spanAt(x + c[0] * FLY.half, y + c[1] * FLY.half, z + c[2] * FLY.half));
  lamps.forEach(({ glow, foot, out: way, great }, i) => {
    if (great || glow.kind === 'egg') {
      return;
    }
    for (let n = 0; n < FLY.each; n++) {
      const r = (m: number) => hash(i, 7 * n + m, 91);
      const side = 5 * (r(1) - 0.5);
      const off = 0.9 + 2.6 * r(2);
      const p: Vec3 = [
        foot[0] + way[0] * off - way[2] * side,
        foot[1] + 0.8 + 2 * r(3),
        foot[2] + way[2] * off + way[0] * side,
      ];
      if (free(p)) {
        cube(p, r(4), 0, 0.6 + 0.6 * r(5));
      }
    }
  });
  SHAFTS.forEach(({ mouth, r: wide, foot, lean, dust }, i) => {
    for (let n = 0; n < dust; n++) {
      const r = (m: number) => hash(100 + i, 5 * n + m, 92);
      const [a, d] = [6.2832 * r(1), 0.85 * wide * Math.sqrt(r(2))];
      const y = foot + 0.6 + (mouth[1] - foot - 0.8) * r(3);
      const p: Vec3 = [
        mouth[0] + lean[0] * (y - mouth[1]) + d * Math.cos(a),
        y,
        mouth[2] + lean[1] * (y - mouth[1]) + d * Math.sin(a),
      ];
      if (free(p)) {
        cube(p, r(4), 1, 0.5 + 0.7 * r(5));
      }
    }
  });
  // What drifts in the water of the drowned tunnel.
  for (const [n, p] of motes().entries()) {
    if (free(p)) {
      const r = (m: number) => hash(200 + n, m, 93);
      cube(p, r(1), n % 4 ? 0.75 : 0, 0.3 + 0.4 * r(2));
    }
  }
  return out;
};
