// The Hyoko's fort (Shirayuki: "temples carved in the ice"; docs/INFILTRATION.md, A fort for each faction):
// its colours by night, none brighter than the Terrans', and the numbers of its shapes. Metres.
import { FORT } from '../../../../shared/fort/level';
import { TINT } from '../../../../shared/fort/tints';
import { TEX } from '../../../../shared/types';
import type { Tint } from '../../stuff';
import type { Air, Part, Wear } from '../types';
import type { Vec3 } from '../../../mesh';

const TINTS: Record<Tint, Vec3> = {
  ...TINT,
  /** Lime plaster, over a base of dark fitted stone. */
  wall: [0.6, 0.63, 0.68],
  bunker: [0.85, 0.93, 1.06],
  brick: [0.62, 0.62, 0.64],
  render: [0.66, 0.67, 0.68],
  /** Glazed tiles, blue and black. */
  iron: [0.3, 0.34, 0.42],
  /** Trodden snow, then the deep one. */
  yard: [0.325, 0.365, 0.445],
  earth: [0.31, 0.35, 0.43],
  rock: [0.74, 0.84, 1],
  /** Frosted needles, red lacquer, straw, dark timber. */
  olive: [0.2, 0.3, 0.28],
  rust: [0.46, 0.09, 0.07],
  sack: [0.6, 0.5, 0.33],
  wood: [0.46, 0.34, 0.28],
  room: [0.6, 0.52, 0.4],
};
/** Its own: fresh snow on what stands. */
export const snowInk = [1, TEX.WALL] as const;

export const AIR: Air = {
  tints: [...Object.values(TINTS), [0.56, 0.62, 0.74]],
  sun: { dir: FORT.sun.dir, color: [0.32, 0.46, 0.66] },
  sky: [
    [0.008, 0.024, 0.055],
    [0.042, 0.082, 0.128],
  ],
  fog: [0.03, 0.055, 0.09, 0.004],
};
export const CLOTH: Partial<Record<Tint, number>> = {
  wall: TEX.WALL,
  render: TEX.WALL,
  brick: TEX.WALL,
  bunker: TEX.STONE,
  yard: TEX.WALL,
  earth: TEX.WALL,
};

/** A faint green curtain low in the north, that drifts. */
export const AURORA = `{float a=atan(d.x,-d.z),y=d.y-.2-.07*sin(a*2.3+T*.03)-.03*sin(a*6.1-T*.05);
s+=vec3(.018,.095,.062)*step(0.,d.y)*smoothstep(-.02,.03,y)*exp(-max(y,0.)*8.)*(.55+.45*sin(a*31.+3.*sin(a*4.+T*.07)))*smoothstep(2.6,1.2,abs(a));}
`;

/** A lit paper screen, a lantern: their own light, linear. */
export const PAPER: Vec3 = [0.4, 0.23, 0.085];
export const LANTERN: Vec3 = [1.7, 0.95, 0.38];

/** The cut ground's texture, and the small pieces' materials. */
export const BANK = TEX.WALL;
export const INKS: Partial<Record<Part, Wear>> = {
  // Bamboo and copper for the pipes, bronze for the grate, timber for the rest.
  pipe: ['sack', 0.8, TEX.WOOD],
  collar: ['wood', 0.8, TEX.FABRIC],
  flue: ['bunker', 0.9, TEX.STONE],
  mast: ['wood', 0.9, TEX.WOOD],
  door: ['wood', 0.8, TEX.WOOD],
  hoop: ['wood', 0.9, TEX.WOOD],
  shore: ['earth', 0.75, TEX.WALL],
  pool: ['iron', 1, TEX.GLASS],
  rebar: ['sack', 0.9, TEX.WOOD],
  frame: ['wood', 1, TEX.WOOD],
  pane: ['iron', 0.8, TEX.GLASS],
  grate: ['sack', 0.62, TEX.STEEL],
  plate: ['sack', 0.45, TEX.STEEL],
};
