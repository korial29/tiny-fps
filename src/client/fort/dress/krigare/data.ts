// The Krigare's fort (Jaktmark, the hunting ground; docs/INFILTRATION.md, A fort for each faction): its colours
// by night, none brighter than the Terrans', and its sky. Metres.
import { FORT } from '../../../../shared/fort/level';
import { TINT } from '../../../../shared/fort/tints';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import type { Tint } from '../../stuff';
import type { Air } from '../types';

const TINTS: Record<Tint, Vec3> = {
  ...TINT,
  /** Great weathered planks and logs, over dark field stone. */
  wall: [0.84, 0.71, 0.59],
  bunker: [0.72, 0.69, 0.7],
  brick: [0.56, 0.44, 0.35],
  render: [0.8, 0.63, 0.49],
  /** Black iron. */
  iron: [0.42, 0.41, 0.42],
  /** Mud, the hunting ground's moss, its stone. */
  yard: [0.62, 0.53, 0.46],
  earth: [0.55, 0.52, 0.42],
  rock: [0.6, 0.58, 0.62],
  /** Moss; dyed hide and blood-red leaves, then raw hide. */
  olive: [0.3, 0.29, 0.17],
  rust: [0.42, 0.12, 0.09],
  sack: [0.55, 0.42, 0.29],
  wood: [0.92, 0.69, 0.51],
  room: [0.55, 0.42, 0.32],
};
export const AIR: Air = {
  // Its own, the last: turf on the roofs.
  tints: [...Object.values(TINTS), [0.36, 0.41, 0.25]],
  sun: { dir: FORT.sun.dir, color: [0.4, 0.42, 0.56] },
  sky: [
    [0.018, 0.014, 0.036],
    [0.085, 0.06, 0.095],
  ],
  fog: [0.055, 0.04, 0.06, 0.004],
};
export const CLOTH: Partial<Record<Tint, number>> = {
  wall: TEX.WOOD,
  render: TEX.WOOD,
  brick: TEX.WOOD,
  bunker: TEX.ROCK,
};

/** The broken moon low in the east, over the officer's hall: a cracked disc, a shard come off it, its dust. */
export const MOON = `{const vec3 M=vec3(.43,.34,-.836);float r=.075;vec3 mx=normalize(cross(vec3(0,1,0),M)),my=cross(M,mx);
vec2 q=vec2(dot(d,mx),dot(d,my))/r;if(dot(d,M)>0.&&dot(q,q)<6.){
float c=q.x*.8+q.y*.6+.12*sin(q.y*5.)+.06*sin(q.x*11.),t=q.y*.9-q.x*.5+.1*sin(q.x*7.);
float m=smoothstep(1.,.95,length(q))*smoothstep(.62,.58,c);
vec2 w=q-vec2(.26,.2);m+=smoothstep(1.,.95,length(w))*smoothstep(.62,.66,w.x*.8+w.y*.6+.12*sin(w.y*5.)+.06*sin(w.x*11.));
m*=1.-.75*smoothstep(.05,.02,abs(t))*step(-.2,c);
s+=vec3(.3,.33,.42)*m*(.72+.28*sin(q.x*4.+2.*sin(q.y*3.)))+vec3(.02,.02,.03)*exp(-1.4*dot(q,q)*.4);}}
`;

/** Coals, a flame's heart and its tongues, linear. */
export const COALS: Vec3 = [1.1, 0.26, 0.05];
export const FLAME: Vec3 = [2, 0.95, 0.28];
