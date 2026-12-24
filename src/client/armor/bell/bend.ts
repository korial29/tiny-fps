// The marine's shoulder bell bent between the trunk and the arm: its vertices stay on the GPU
// (render/store.ts), each turned as the trunk is there and by its own share (HANG) of the arm's swing
// from it. The scene's vertex shader does the same sums (mode 7, BEND_GLSL): change both.
import type { Vec3 } from '../../mesh';
import { HANG } from './data';

/**
 * In the trunk's frame at the shoulder (bellAt()): the arm's swing from it, its axis and its angle
 * (rad); the shoulder, 1 the right; and how far the trunk lags the arm's joint there (in the bell's
 * own size).
 */
export interface Bend {
  axis: Vec3;
  angle: number;
  side: number;
  lag: Vec3;
}

const {
  y: [Y0, Y1],
  x: [X0, X1],
  tilt: T,
} = HANG;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** How near a fold the bent face may come: under it the normal's tilt is held. */
export const FOLD = 0.25;

/** `v` turned about the unit axis `k` by the angle whose cosine and sine are `c` and `s`. */
const spin = (v: Vec3, k: Vec3, c: number, s: number): Vec3 => {
  const d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
  return [
    v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d,
    v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d,
    v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d,
  ];
};

/** The bell's point `p` at rest (his size, from the arm's joint) and its normal `n`, bent, in the trunk's frame. */
export const bend = (p: Vec3, n: Vec3, { axis: k, angle, side, lag }: Bend): [Vec3, Vec3] => {
  const x = side * p[0] - X0;
  const [fy, fx] = [(Y0 - p[1] + T * x) / (Y0 - Y1), x / (X1 - X0)];
  const [wy, wx] = [clamp(fy), clamp(fx)];
  // Eased, so no crease shows where the share starts and stops.
  const [ey, ex] = [wy * wy * (3 - 2 * wy), wx * wx * (3 - 2 * wx)];
  const w = ey * ex;
  const a = angle * w;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  // The share's slope, and how a point moves as it grows: the bent face's normal is the rest one
  // sheared by both.
  const gy = (-6 * wy * (1 - wy) * ex) / (Y0 - Y1);
  const gx = side * ((6 * wx * (1 - wx) * ey) / (X1 - X0) - T * gy);
  const l0 = spin(lag, k, c, -s);
  const mx = angle * (k[1] * p[2] - k[2] * p[1]) - l0[0];
  const my = angle * (k[2] * p[0] - k[0] * p[2]) - l0[1];
  const mz = angle * (k[0] * p[1] - k[1] * p[0]) - l0[2];
  const t = (mx * n[0] + my * n[1] + mz * n[2]) / Math.max(1 + mx * gx + my * gy, FOLD);
  const m: Vec3 = [n[0] - gx * t, n[1] - gy * t, n[2]];
  const l = Math.hypot(...m) || 1;
  const q = spin(p, k, c, s);
  const o = 1 - w;
  return [
    [q[0] + lag[0] * o, q[1] + lag[1] * o, q[2] + lag[2] * o],
    spin([m[0] / l, m[1] / l, m[2] / l], k, c, s),
  ];
};

const f = (v: number) => v.toFixed(5);
/** bend() in the vertex shader: Sq[0] the axis and the angle, Sq[1] the shoulder and the lag; `p` and `n` in, `P` and `N` out, in the trunk's frame. */
export const BEND_GLSL = `vec3 A7=Sq[0].xyz,L7=Sq[1].yzw;float sd=Sq[1].x,x7=sd*p.x-(${f(X0)}),fy=(${f(Y0)}-p.y+${f(T)}*x7)*${f(1 / (Y0 - Y1))},fx=x7*${f(1 / (X1 - X0))},wy=clamp(fy,0.,1.),wx=clamp(fx,0.,1.),ey=wy*wy*(3.-2.*wy),ex=wx*wx*(3.-2.*wx),a7=Sq[0].w*ey*ex,c7=cos(a7),s7=sin(a7);
float gy=-6.*wy*(1.-wy)*ex*${f(1 / (Y0 - Y1))};vec2 g7=vec2(sd*(6.*wx*(1.-wx)*ey*${f(1 / (X1 - X0))}-${f(T)}*gy),gy);vec3 m7=Sq[0].w*cross(A7,p)-(L7*c7-cross(A7,L7)*s7+A7*dot(A7,L7)*(1.-c7)),n7=normalize(n-vec3(g7,0)*(dot(m7,n)/max(1.+dot(m7.xy,g7),${f(FOLD)})));
P=p*c7+cross(A7,p)*s7+A7*dot(A7,p)*(1.-c7)+L7*(1.-ey*ex);N=n7*c7+cross(A7,n7)*s7+A7*dot(A7,n7)*(1.-c7);`;
