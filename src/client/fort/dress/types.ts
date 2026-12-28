// What a faction's fort changes of the Terrans' (docs/INFILTRATION.md, A fort for each faction; the user,
// 2026-12-28: "variants of scenery and textures for the Hyoko and the Krigare"). The boxes, the ways in, the
// lamps and the weak spots stay: a dress is colours, textures, the sky, and the pieces it draws in place of the first ones.
import type { Stretch } from '../../../shared/fort/curtain';
import type { Kind } from '../../../shared/fort/data';
import type { House } from '../../../shared/fort/houses';
import type { Tower } from '../../../shared/fort/towers';
import type { WorldDef } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Piece } from '../props/piece';
import type { Stuff, Tint } from '../stuff';

/** The air a map is drawn in instead of its own (Decor.air): the sun keeps its direction. */
export type Air = Required<Pick<WorldDef, 'tints' | 'sky' | 'fog' | 'sun'>>;

/** Each hook draws a piece in place of the Terrans'; without it, theirs. */
export interface Dress {
  /** Its name in the store's keys: '' the Terrans'. */
  name: string;
  /** Its colours, those of TINT in their order, then two of its own at most (MAX_TINTS), and its night. */
  air?: Air;
  /** The texture of a tint in place of its own. */
  cloth?: Partial<Record<Tint, number>>;
  /** GLSL added to the sky `s` toward `d`. */
  sky?: string;
  house?: (out: number[], s: Stuff, h: House) => boolean;
  tower?: (s: Stuff, t: Tower) => void;
  /** A stretch of the curtain wall over its bare boxes. */
  stretch?: (s: Stuff, t: Stretch) => void;
  drum?: (s: Stuff, at: { x: number; z: number; half?: boolean }) => void;
  props?: Partial<Record<Kind, (out: number[], s: Stuff, p: Piece) => void>>;
  /** A wall's lamp round its bulb, in its frame: the wall at z = `back`. */
  lamp?: (out: number[], s: Stuff, to: (p: Vec3) => Vec3, back: number) => void;
  tree?: (out: number[], s: Stuff, at: Vec3, h: number) => void;
  /** What it adds. */
  more?: (out: number[], s: Stuff) => void;
}

export const TERRAN: Dress = { name: '' };
