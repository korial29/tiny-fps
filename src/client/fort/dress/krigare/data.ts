// The Krigare's fort (Jaktmark, the hunting ground; docs/INFILTRATION.md, A fort for each faction): its colours
// by night, none brighter than the Terrans', and its sky. Metres.
import { FORT } from '../../../../shared/fort/level';
import { TINT } from '../../../../shared/fort/tints';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import type { Tint } from '../../stuff';
import type { Air, Part, Wear } from '../types';

const TINTS: Record<Tint, Vec3> = {
  ...TINT,
  /** Great logs weathered to silver: more blue than red over a brown texture. Under them dark field stone. */
  wall: [1.9, 2.5, 3.6],
  bunker: [1.3, 1.28, 1.32],
  brick: [1.2, 1.55, 2.2],
  render: [1.9, 2.45, 3.4],
  /** The Hunter's forged alloy, dark: graphite, a tone under the logs. */
  iron: [0.36, 0.36, 0.33],
  /** Frozen mud, the hunting ground's moss, its stone. */
  yard: [1.36, 1.32, 1.34],
  earth: [0.95, 0.95, 0.84],
  rock: [0.95, 0.97, 1.06],
  /** Moss; dyed hide and blood-red leaves, then raw hide. */
  olive: [0.52, 0.55, 0.35],
  rust: [0.58, 0.15, 0.11],
  sack: [0.78, 0.64, 0.47],
  wood: [2, 2.6, 3.7],
  room: [0.8, 0.88, 1.1],
};
export const AIR: Air = {
  // Its own, the last: turf on the roofs.
  tints: [...Object.values(TINTS), [0.72, 0.84, 0.52]],
  sun: { dir: FORT.sun.dir, color: [0.4, 0.49, 0.72] },
  sky: [
    [0.022, 0.021, 0.052],
    [0.095, 0.08, 0.14],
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

/** Hides, raw or dyed: mottled, without HIDE's sewn panels, which read as masonry this large. */
export const PELT = TEX.STONE;

/** The alloy's coat: satin, no seams. */
export const FORGED = TEX.WALL;
/** The engraved lines: his laser's red, dim, unlit; how wide one is, metres. Far from the weak spots' yellow. */
export const GLOW: Vec3 = [0.46, 0.038, 0.027];
export const LINE = 0.045;
/**
 * The marks cut among them, strokes alone [x, y, angle, length] in a square of 1: a claw's cuts, never a script, a rune
 * nor a cross.
 */
export const MARKS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [
    [0.2, 0.56, 1.25, 0.8],
    [0.44, 0.5, 1.25, 0.62],
    [0.66, 0.43, 1.25, 0.4],
    [0.86, 0.26, 1.25, 0.16],
  ],
  [
    [0.42, 0.8, 0.12, 0.66],
    [0.3, 0.52, 0.12, 0.34],
    [0.72, 0.58, 0.12, 0.2],
    [0.52, 0.24, 0.12, 0.56],
  ],
  [
    [0.2, 0.3, 1.9, 0.3],
    [0.24, 0.62, 1.2, 0.3],
    [0.48, 0.84, 0.35, 0.3],
    [0.8, 0.8, -0.5, 0.26],
    [0.58, 0.42, 0.9, 0.24],
  ],
  [
    [0.16, 0.5, 1.5, 0.84],
    [0.42, 0.66, 1.5, 0.46],
    [0.42, 0.2, 1.5, 0.16],
    [0.74, 0.42, 1.1, 0.5],
  ],
];

/** Coals, a flame's heart and its tongues, linear. */
export const COALS: Vec3 = [1.1, 0.26, 0.05];
export const FLAME: Vec3 = [2, 0.95, 0.28];

/** The cut ground's texture, and the small pieces' materials. */
export const BANK = TEX.WOOD;
export const INKS: Partial<Record<Part, Wear>> = {
  // Forged mains lashed with hide, forged flues, hoops and mast; wood for the doors and covers.
  pipe: ['iron', 1.05, FORGED],
  collar: ['sack', 1.2, PELT],
  flue: ['iron', 0.95, FORGED],
  mast: ['iron', 1.3, FORGED],
  door: ['wood', 0.85, TEX.WOOD],
  hoop: ['iron', 1.1, FORGED],
  cover: ['wood', 0.8, TEX.WOOD],
  frame: ['iron', 1.2, FORGED],
  pane: ['sack', 0.55, TEX.GLASS],
  shard: ['sack', 1.5, TEX.GLASS],
  grate: ['iron', 1.25, FORGED],
  plate: ['iron', 0.9, FORGED],
};
