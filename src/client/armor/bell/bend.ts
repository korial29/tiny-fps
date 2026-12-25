// The marine's shoulder bell, and the ninja's pad, bent between the trunk and the arm: their vertices stay on the GPU
// (render/store.ts), each turned as the trunk is there and by its own share (Hang) of the arm's swing
// from it. The scene's vertex shader does the same sums (mode 7, BEND_GLSL): change both.
import type { Vec3 } from '../../mesh';
import { PRESS } from './data';
import type { Hang } from './data';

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
  /** What the piece hangs on. */
  hang: Hang;
  /** How far a rifle's butt presses the front of its rim in (metres, press.ts); none when absent. */
  press?: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** How near a fold the bent face may come: under it the normal's tilt is held. */
export const FOLD = 0.25;

/**
 * The bell's point (px, py, pz) at rest (his size, from the arm's joint) and its normal (nx, ny, nz),
 * bent, in the trunk's frame: written into `out` from `o` on, the point then the normal. Scalars all
 * through, no array: a runner drawn on the CPU bends thousands of corners a frame.
 */
export const bendTo = (
  out: Float64Array,
  o: number,
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  e: Bend,
) => {
  const { axis, angle, side, lag, hang, press } = e;
  if (press) {
    // The front of its rim pressed in by `press`: up and back toward the arm, by the share PRESS
    // gives it. The normal is not made one long again.
    const { z, y, way } = PRESS;
    const dy = press * way[0];
    const dz = press * way[1];
    const kz = 1 / (z[1] - z[0]);
    const ky = 1 / (y[1] - y[0]);
    const tz = clamp((pz - z[0]) * kz);
    const ty = clamp((py - y[0]) * ky);
    const ez = tz * tz * (3 - 2 * tz);
    const ey = ty * ty * (3 - 2 * ty);
    const gy = 6 * ty * (1 - ty) * ez * ky;
    const gz = 6 * tz * (1 - tz) * ey * kz;
    const t = (dy * ny + dz * nz) / Math.max(1 + dy * gy + dz * gz, FOLD);
    py += dy * ez * ey;
    pz += dz * ez * ey;
    ny -= gy * t;
    nz -= gz * t;
  }
  const kx = axis[0];
  const ky = axis[1];
  const kz = axis[2];
  const lx = lag[0];
  const ly = lag[1];
  const lz = lag[2];
  const y0 = hang.y[0];
  const dy = y0 - hang.y[1];
  const x0 = hang.x[0];
  const dx = hang.x[1] - x0;
  const x = side * px - x0;
  const wy = clamp((y0 - py + hang.tilt * x) / dy);
  const wx = clamp(x / dx);
  // Eased, so no crease shows where the share starts and stops.
  const ey = wy * wy * (3 - 2 * wy);
  const ex = wx * wx * (3 - 2 * wx);
  const w = ey * ex;
  const a = angle * w;
  const c = Math.cos(a);
  const s = Math.sin(a);
  // The share's slope, and how a point moves as it grows: the bent face's normal is the rest one
  // sheared by both.
  const gy = (-6 * wy * (1 - wy) * ex) / dy;
  const gx = side * ((6 * wx * (1 - wx) * ey) / dx - hang.tilt * gy);
  // The lag turned back about the axis, then the point and the normal turned about it.
  const dl = (kx * lx + ky * ly + kz * lz) * (1 - c);
  const mx = angle * (ky * pz - kz * py) - (lx * c + (ky * lz - kz * ly) * -s + kx * dl);
  const my = angle * (kz * px - kx * pz) - (ly * c + (kz * lx - kx * lz) * -s + ky * dl);
  const mz = angle * (kx * py - ky * px) - (lz * c + (kx * ly - ky * lx) * -s + kz * dl);
  const t = (mx * nx + my * ny + mz * nz) / Math.max(1 + mx * gx + my * gy, FOLD);
  let ux = nx - gx * t;
  let uy = ny - gy * t;
  let uz = nz;
  const l = Math.hypot(ux, uy, uz) || 1;
  ux /= l;
  uy /= l;
  uz /= l;
  const dp = (kx * px + ky * py + kz * pz) * (1 - c);
  const r = 1 - w;
  out[o] = px * c + (ky * pz - kz * py) * s + kx * dp + lx * r;
  out[o + 1] = py * c + (kz * px - kx * pz) * s + ky * dp + ly * r;
  out[o + 2] = pz * c + (kx * py - ky * px) * s + kz * dp + lz * r;
  const du = (kx * ux + ky * uy + kz * uz) * (1 - c);
  out[o + 3] = ux * c + (ky * uz - kz * uy) * s + kx * du;
  out[o + 4] = uy * c + (kz * ux - kx * uz) * s + ky * du;
  out[o + 5] = uz * c + (kx * uy - ky * ux) * s + kz * du;
};

/** Where bend() has bendTo() write: always a typed store, as its other callers' (docs/PERFORMANCE.md, rule 9). */
const o = new Float64Array(6);
/** The bell's point `p` at rest and its normal `n`, bent, as bendTo(). */
export const bend = (p: Vec3, n: Vec3, e: Bend): [Vec3, Vec3] => {
  bendTo(o, 0, p[0], p[1], p[2], n[0], n[1], n[2], e);
  return [
    [o[0], o[1], o[2]],
    [o[3], o[4], o[5]],
  ];
};

const f = (v: number) => v.toFixed(5);
const {
  way: [WY, WZ],
  z: [PZ0, PZ1],
  y: [PY0, PY1],
} = PRESS;
/** A bend as BEND_GLSL's uniforms Sq take it. */
export const packed = ({ axis, angle, side, lag, hang, press = 0 }: Bend): number[] => {
  const { y, x, tilt } = hang;
  return [
    ...[...axis, angle, side, ...lag],
    ...[y[0], 1 / (y[0] - y[1]), x[0], 1 / (x[1] - x[0]), tilt, press, 0, 0],
  ];
};
/** bend() in the vertex shader: Sq[0] the axis and the angle, Sq[1] the shoulder and the lag, Sq[2] and Sq[3].x what it hangs on, Sq[3].y the press (packed()); `p` and `n` in, `P` and `N` out, in the trunk's frame. */
export const BEND_GLSL = `vec2 d8=Sq[3].y*vec2(${f(WY)},${f(WZ)}),k8=vec2(${f(1 / (PY1 - PY0))},${f(1 / (PZ1 - PZ0))}),t8=clamp((p.yz-vec2(${f(PY0)},${f(PZ0)}))*k8,0.,1.),e8=t8*t8*(3.-2.*t8),g8=6.*t8*(1.-t8)*e8.yx*k8;
vec3 p7=p+vec3(0,d8*e8.x*e8.y),n8=n-vec3(0,g8)*(dot(d8,n.yz)/max(1.+dot(d8,g8),${f(FOLD)}));
vec3 A7=Sq[0].xyz,L7=Sq[1].yzw;float sd=Sq[1].x,T7=Sq[3].x,x7=sd*p7.x-Sq[2].z,fy=(Sq[2].x-p7.y+T7*x7)*Sq[2].y,fx=x7*Sq[2].w,wy=clamp(fy,0.,1.),wx=clamp(fx,0.,1.),ey=wy*wy*(3.-2.*wy),ex=wx*wx*(3.-2.*wx),a7=Sq[0].w*ey*ex,c7=cos(a7),s7=sin(a7);
float gy=-6.*wy*(1.-wy)*ex*Sq[2].y;vec2 g7=vec2(sd*(6.*wx*(1.-wx)*ey*Sq[2].w-T7*gy),gy);vec3 m7=Sq[0].w*cross(A7,p7)-(L7*c7-cross(A7,L7)*s7+A7*dot(A7,L7)*(1.-c7)),n7=normalize(n8-vec3(g7,0)*(dot(m7,n8)/max(1.+dot(m7.xy,g7),${f(FOLD)})));
P=p7*c7+cross(A7,p7)*s7+A7*dot(A7,p7)*(1.-c7)+L7*(1.-ey*ex);N=n7*c7+cross(A7,n7)*s7+A7*dot(A7,n7)*(1.-c7);`;
