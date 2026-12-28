// What a faction's fort changes of the Terrans' (docs/INFILTRATION.md, A fort for each faction; the user,
// 2026-12-28: "variants of scenery and textures for the Hyoko and the Krigare"). The boxes, the ways in, the
// lamps and the weak spots stay: a dress is colours, textures, the sky, and the pieces it draws in place of the first ones.
import type { Stretch } from '../../../shared/fort/curtain';
import type { Kind } from '../../../shared/fort/data';
import type { House } from '../../../shared/fort/houses';
import type { Tower } from '../../../shared/fort/towers';
import type { Weak } from '../../../shared/infiltration/types';
import type { WorldDef } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Ink } from '../../yard/kit';
import type { Piece } from '../props/piece';
import type { Hanging, Room } from '../rooms';
import type { Stuff, Tint } from '../stuff';

/** The air a map is drawn in instead of its own (Decor.air): the sun keeps its direction. */
export type Air = Required<Pick<WorldDef, 'tints' | 'sky' | 'fog' | 'sun'>>;

/** The small pieces a dress gives another material, their shape kept. */
export type Part =
  | 'pipe'
  | 'collar'
  | 'flue'
  | 'mast'
  | 'door'
  | 'hoop'
  | 'shore'
  | 'pool'
  | 'cover'
  | 'rebar'
  | 'frame'
  | 'pane'
  | 'shard'
  | 'grate'
  | 'plate';
export type Wear = readonly [tint: Tint, light: number, tex: number];

/** A weak spot of the dress's own; each part left out is the Terrans'. */
export interface OwnWeak {
  /** Standing after `n` blows, and broken. */
  shut?: (s: Stuff, w: Weak, n: number) => void;
  open?: (s: Stuff, w: Weak) => void;
  /** What gleams of it: quads. */
  gleam?: (w: Weak, n: number, put: (q: readonly Vec3[]) => void) => void;
}

/** Each hook draws a piece in place of the Terrans'; without it, theirs. */
export interface Dress {
  /** Its name in the store's keys: '' the Terrans'. */
  name: string;
  /** Its colours, those of TINT in their order, then two of its own at most (MAX_TINTS), and its night. */
  air?: Air;
  /** The texture of a tint in place of its own. */
  cloth?: Partial<Record<Tint, number>>;
  /** The texture of the ground where it is cut: the ditch, the sewer's sides. */
  bank?: number;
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
  inks?: Partial<Record<Part, Wear>>;
  /** The gate's leaves and its frame; the motor pool's roof on its posts; the bridge's sides and pillars. */
  gate?: (out: number[], s: Stuff) => void;
  shed?: (s: Stuff) => void;
  bridge?: (s: Stuff) => void;
  /** A room's floor on the yard's ground; its ceiling's glow and its joists'; what hangs on its walls, its back at z = 0, `w` wide. */
  floor?: (s: Stuff, room: Room) => void;
  glow?: { ceiling: Vec3; joist: Vec3; every: number; deep: number };
  hung?: Partial<Record<Hanging, (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) => void>>;
  weak?: {
    wall?: OwnWeak;
    /** What shows where the cracked wall's coat is off, in place of blocks. */
    core?: (s: Stuff, w: Weak, n: number) => void;
    /** The window's bars across and level, half their width; what goes on its frame. */
    window?: { z: number; y: number; t: number; more?: (s: Stuff, w: Weak) => void };
    /** What the grate has over its bars, in its own frame: `h` high, `w` half its width. */
    grate?: (k: Ink, h: number, w: number) => void;
    /** The chips' colour. */
    chips?: Partial<Record<Weak['kind'], Vec3>>;
  };
  /** What it adds. */
  more?: (out: number[], s: Stuff) => void;
}

export const TERRAN: Dress = { name: '' };
