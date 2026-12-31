// What a scene may add to the pass of the chief's special attacks (pass.ts), drawn by its programs and from its meshes: his teleport out of the
// caves (going/). The palace adds nothing, and does not load it.

/** GLSL put in each of the three programs (glsl.ts): `head` before main(), the rest where it is named; each ends its own lines. */
export interface Added {
  wave: { head: string; vert: string; frag: string };
  flat: { vert: string; frag: string };
  bits: {
    head: string;
    /** First of all, of `p` and `s` alone. */
    vert: string;
    /** More kinds that are a square facing the eye (a condition on K, from its ||), and what is theirs in it. */
    facing: string;
    square: string;
    /** More kinds that fly: a branch each, `else if` first. */
    flies: string;
    /** Half the width of a spark, metres. */
    thick: string;
    frag: string;
  };
}

/** What the pass lends: `lay` starts one of a program's kinds at a place, so much of its light left; `b` and `c` its numbers; the rest draw a mesh of its. */
export interface Lent {
  lay(of: 'wave' | 'flat' | 'bit', k: number, x: number, y: number, z: number, left: number): void;
  b(x: number, y: number, z: number, w: number): void;
  c(x: number, y: number, z: number, w: number): void;
  square(): void;
  ribbons(): void;
  sparks(n?: number): void;
}

export interface Scene {
  shaders: Added;
  /** Whether it has anything to draw this frame. */
  on(): boolean;
  /** Draws it; `mask`: what the pixel mode's lines stay off, alone. */
  draw(by: Lent, mask: boolean): void;
  /** The frame is over: what was told for it is forgotten. */
  over(): void;
}
