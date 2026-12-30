// The beams of sun through windows drawn on solid walls (Decor.beams: the moon bases'): their part of the march, and the few of them
// a frame draws.
import { NOTHING } from '../render/constants';
import type { Beam } from '../render/scene';
import { BEAM, EYE } from './data';
import { f } from './number';

const { most: MOST, steps: POINTS } = BEAM;

/** For the march's head: at: a window's middle and radius; ax: its axis (x or z, as a mask) and its strength; the box of its light. */
export const BEAMS_HEAD = `uniform vec4 Ba[${MOST}],Bx[${MOST}];uniform vec3 Bl[${MOST}],Bh[${MOST}];`;
/**
 * Each a round cylinder along the sun's way whose section in the window's own plane is the window: q, the place there of a point slid
 * back up the sun's way. Bounded by its box, so by the floor, the wall or the deck it lands on, where what it falls on is lit too.
 */
export const BEAMS = `
vec3 U=E+d*g.z;for(int j=0;j<${MOST};j++){vec4 P=Ba[j];vec3 n=vec3(Bx[j].x,0,Bx[j].z),R=E-P.xyz,S=O/dot(O,n);if(Bx[j].w<=0.)continue;
vec3 a=R-S*dot(R,n),b=d-S*dot(d,n),m0=(Bl[j]-E)/d,m1=(Bh[j]-E)/d,lo=min(m0,m1),hi=max(m0,m1);
float A=max(dot(b,b),1e-5),B=dot(a,b),C=B*B-A*(dot(a,a)-P.w*P.w),s=max(max(lo.x,lo.y),max(lo.z,0.)),e=min(min(hi.x,hi.y),min(hi.z,far)),m=0.;
if(C>0.){C=sqrt(C);s=max(s,(-B-C)/A);e=min(e,(C-B)/A);if(e>s){float l=(e-s)/${f(POINTS)};
for(int i=0;i<${POINTS};i++){float t=s+l*(float(i)+(float(r)+.5)/16.);m+=(1.-smoothstep(${f(BEAM.core)},1.,length(a+b*t)/P.w))*smoothstep(${f(EYE[0])},${f(EYE[1])},t);}
o.x+=m*l*Bx[j].w;}}
if(g.w>=${f(NOTHING)}&&all(greaterThan(U,Bl[j]-.12))&&all(lessThan(U,Bh[j]+.12)))o.x+=${f(BEAM.pool)}*Bx[j].w*(1.-smoothstep(${f(BEAM.core)},1.,length(a+b*g.z)/P.w));}`;

/** How far the eye is from a beam's middle line, metres, and further for what lies behind it: v, the view rays, forward last. */
const away = (eye: ArrayLike<number>, v: ArrayLike<number>, { at, end }: Beam) => {
  const [x, y, z] = [eye[0], eye[1], eye[2]];
  const [a, b, c] = [end[0] - at[0], end[1] - at[1], end[2] - at[2]];
  const k = ((x - at[0]) * a + (y - at[1]) * b + (z - at[2]) * c) / (a * a + b * b + c * c);
  const t = Math.min(1, Math.max(0, k));
  const ahead = Math.max(
    (at[0] - x) * v[6] + (at[1] - y) * v[7] + (at[2] - z) * v[8],
    (end[0] - x) * v[6] + (end[1] - y) * v[7] + (end[2] - z) * v[8],
  );
  const off = Math.hypot(x - at[0] - a * t, y - at[1] - b * t, z - at[2] - c * t);
  return off + BEAM.behind * Math.max(0, -ahead);
};

/**
 * The beams a frame draws: the BEAM.most nearest to the eye, each fainter as the next one left out is hardly further, so that one
 * comes in or goes out at nothing. Fills arrays of its own: no garbage.
 */
export const createBeams = (all: readonly Beam[]) => {
  const n = MOST;
  const far = new Float64Array(all.length);
  /** The nearest found, in order, and one more. */
  const near = new Int32Array(n + 1);
  const [at, axis] = [new Float32Array(4 * n), new Float32Array(4 * n)];
  const [low, high] = [new Float32Array(3 * n), new Float32Array(3 * n)];
  return {
    ...{ at, axis, low, high },
    /** Takes the nearest to the eye; how many are to be drawn. */
    pick: (eye: ArrayLike<number>, rays: ArrayLike<number>): number => {
      let count = 0;
      for (let i = 0; i < all.length; i++) {
        far[i] = away(eye, rays, all[i]);
        if (far[i] >= BEAM.reach) {
          continue;
        }
        let k = Math.min(count, n + 1);
        for (; k > 0 && far[near[k - 1]] > far[i]; k--) {
          if (k <= n) {
            near[k] = near[k - 1];
          }
        }
        if (k <= n) {
          near[k] = i;
          count = Math.min(count + 1, n + 1);
        }
      }
      const edge = count > n ? far[near[n]] : BEAM.reach;
      for (let k = 0; k < n; k++) {
        axis[4 * k + 3] = 0;
        if (k < count) {
          const b = all[near[k]];
          at.set(b.at, 4 * k);
          at[4 * k + 3] = b.r;
          axis[4 * k] = b.axis ? 0 : 1;
          axis[4 * k + 2] = b.axis ? 1 : 0;
          axis[4 * k + 3] = BEAM.gain * b.share * Math.min(1, (edge - far[near[k]]) / BEAM.fade);
          low.set(b.box[0], 3 * k);
          high.set(b.box[1], 3 * k);
        }
      }
      return Math.min(count, n);
    },
  };
};
