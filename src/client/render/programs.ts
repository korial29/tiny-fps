import type { World } from '../../shared/world';
import { orbed } from './scenery/registry';
import { DEPTH_UNIFORMS, UNIFORMS, VERT, fragOf, mirrors } from './shader';
import type { Setter, Variant } from './shader';
import type { Decor } from './scene';
import { linkProgram, startProgram, uniformsOf } from './program';
import { FLAT_PIECES } from './shader/flat';
import type { FlatMaterial } from './detail/flat';
import { sharpened } from './cascade/glsl';
import { LINE_FRAG, LINE_UNIFORMS } from './prey/glsl';

/**
 * The flags of a program's twins (Programs.use): each one a twin of a variant is linked with,
 * cached per variant and per set of flags. VISION: a xeno's or the Hunter's vision (VISION in
 * FRAG). PIXEL: the pixel-art mode, its code handed in by the mode's chunk (Programs.pix) and put at
 * the shaders' PIXEL_LIGHT and PIXEL_OUT (shader/pieces.ts).
 */
export const VISION = 1;
export const PIXEL = 2;
/**
 * CUT: the overhead view's cut-away (render/cut/, 2026-12-20), FRAG's and the palms' CUT, for the
 * map's programs only: never on what moves (the runners it shows), the shadow maps or the globe.
 */
export const CUT = 4;
/**
 * FINE: with PIXEL, a picture of several pixels to one of High's (Ultra, pixel/size.ts fineness()):
 * the regolith and the stars read at High's footprint (pixel/bands.ts). A twin of its own, so that
 * High's program is compiled without it: under a uniform's `if`, a few of its pixels rounded otherwise.
 */
export const FINE = 8;
/** SHARP: the sun's near shadow window over the wide one (render/cascade/, 2026-12-28), in every program the sun lights. */
export const SHARP = 16;
/** The flags a restored context and a vision frame keep: the frame's render. */
const LOOK = PIXEL | FINE | SHARP;

/**
 * The flags each kind never takes, whatever the frame's: the shadow maps' depth has no colour to
 * see or band; the moon's globe draws into its own target (Targets.orb) before the frame's colour,
 * with no vision there (as before the flags) and no G-buffer to write.
 */
const BARE: Record<string, number> = {
  DEPTH: VISION | LOOK | CUT,
  ORB: VISION | LOOK | CUT,
  OUTLINE: VISION | LOOK | CUT,
  // No ground and no sky: nothing of FINE's.
  FLESH: CUT | FINE,
  LEAVES: FINE,
  FLAT: FINE,
  // The animals' (fauna/): scenery that the overhead view, which has none, never cuts.
  FAUNA: CUT | FINE,
  FAUNA_DEPTH: VISION | LOOK | CUT,
  FAUNA_SHADE: VISION | LOOK | CUT,
};

/** A kind of program a lazy chunk brings (Programs.bring()): its shaders, from the simple program's pieces, with the vision's code or not. */
type Brought = (p: typeof FLAT_PIECES, sight: boolean) => [vert: string, frag: string];

/** The scene's programs and the uniforms they share, set once and given to each as it is used. */
export interface Programs {
  /** The scene's programs (fragOf()): the map and the sky, the bodies, the moon's globe. */
  land: Variant;
  /** The land's program with the palms' and the undergrowth's dither (FRAG's FADE): only their draws pay for its discard. */
  faded: Variant | undefined;
  /** The palms' own program (Decor.leaves, palms/leaves.ts), where the map brings one: their paint lit by the sun and the sky, and no more of the land's work. */
  leaves: Variant | undefined;
  /** The simple program of the map's small detail (render/detail/flat.ts), where it hands one: its tone, the light and the haze, and no more of the land's work. */
  flat: Variant | undefined;
  bodies: Variant;
  globed: Variant | undefined;
  /** The shadow maps' program: depth only. */
  shade: Variant;
  /** The contour of a xeno's prey up close (prey/glsl.ts), linked with the visions' twins (prime()), else on first use. */
  outline: () => Variant;
  /** The programs lazy chunks brought, by kind, and bring(): one more, linked now with the twins the frame draws with, or (without its code) gone. */
  brought: Map<string, Variant>;
  bring: (kind: string, code?: Brought) => void;
  /** Forgets the scene program in use and draws with the land's: after what left another bound. */
  fresh: () => void;
  link: (vert: string, frag: string, names: string[]) => ReturnType<typeof linkProgram>;
  /** Makes the programs again: on creation, and on a restored context. */
  build: () => void;
  /** The twin of `v` with the vision's code (and the pixel mode's while it is on), linked the first time it is asked for. */
  sightOf: (v: Variant) => Variant;
  /** The twin of `v` with the code of the `flags` (VISION, PIXEL), linked the first time it is asked for; `v` itself for none. */
  twinOf: (v: Variant, flags: number) => Variant;
  /** Links the twins of every scene variant with the flags (VISION) now, and again for each new render. */
  prime: (flags: number) => void;
  /**
   * prime() in a match under way (a xeno or a Hunter who joins it): nothing is linked here, but one
   * program at a time by the calls of behind(). A vision switched on before they are all in links
   * what it still needs, as ever.
   */
  primeLater: (flags: number) => void;
  /**
   * One step of the links primeLater() left, a frame: a program started, then once the driver says
   * it is linked (KHR_parallel_shader_compile, asked without waiting) its uniforms read; without
   * the extension, one program linked. True while there is more.
   */
  behind: () => boolean;
  /** Switches to the programs of a vision frame (or back): the one in use is swapped at once. */
  see: (on: boolean) => void;
  /** Turns the frame's `flag` (VISION, PIXEL, or several at once) on or off: the program in use is swapped at once for its twin. With `later`, the others are linked by the flag() that comes next, before a frame. */
  flag: (flag: number, on: boolean, later?: boolean) => void;
  /** The map's SceneryShader.bareRock: no line of the pixel mode on the map's own things. */
  bare: boolean;
  /** Its bareGround: none on its loose ground. */
  ground: boolean;
  /**
   * The PIXEL twins' code, handed in by the pixel mode's chunk (render/pixel/): the fragment
   * shader's source made into the twin's for the map `def` and the twin's `flags`, and the
   * uniforms that code adds.
   */
  pix:
    | [code: (frag: string, def: World['def'], flags: number) => string, names: string[]]
    | undefined;
  /** Sets a scene uniform: in the program in use now, and in each other one when it is next used. */
  uni: (f: Setter, n: string, ...a: unknown[]) => void;
  /** Draws with `v` from now on, given what the uniforms were set to meanwhile. */
  use: (plain: Variant) => void;
  /**
   * The colour pass of what moves: smoke (layer -3) and hair are see-through, their alpha covers that
   * share of the samples. Not the map's: on with nothing to cover, it kept the GPU from skipping the
   * hidden pixels (an M2's hidden surface removal), 1.5 to 2.8 ms of a frame.
   */
  moving: () => void;
  still: () => void;
}

/** The scene's programs for `world` and its scenery `d`; `flat`: the level's code in the simple program of its small detail, if it has one (render/detail/). */
export const createPrograms = (
  gl: WebGL2RenderingContext,
  world: World,
  d: Decor,
  flat?: FlatMaterial,
): Programs => {
  /** The scene program in use, the values given to the scene's uniforms by name (setter, arguments). */
  let live: Variant | undefined;
  /**
   * The frame's flags. VISION: a frame in a xeno's or the Hunter's vision, where the map and
   * the runners are drawn with the programs that have its code, made the first time, and the rest
   * of the time with the ones that do not.
   */
  let mask = 0;
  /** Each variant's twins, by their flags (index 0 unused: a variant is its own twin of none). */
  const twins = new Map<Variant, Variant[]>();
  const given = new Map<string, [Setter, unknown[]]>();
  /** The prey's contour's program (outline()) and its uniforms. */
  const LINED = [...DEPTH_UNIFORMS, ...LINE_UNIFORMS];
  let line: Variant | undefined;
  /** The code of the kinds brought (bring()). */
  const codes = new Map<string, Brought>();
  const link = (vert: string, frag: string, names: string[]) => linkProgram(gl, vert, frag, names);
  /** The code of a scene program of `kind` for this map, with that of the `flags` (PIXEL's from P.pix), and its uniforms. */
  const codeOf = (
    kind: string,
    names = UNIFORMS,
    flags = 0,
  ): [vert: string, frag: string, names: string[]] => {
    const sight = !!(flags & VISION);
    // Instances only where the map has them (INSTANCES), its own code for them spliced in.
    const has = (src: string) => (d.instances ? src.replace('\n', '\n#define INSTANCES\n') : src);
    // A crowd's motion (Decor.crowd) only on the map that brings one: elsewhere VERT compiles as before.
    const lined = kind === 'OUTLINE';
    const vert = has(
      (lined ? VERT.replace('\n', '\n#define OUTLINE\n') : VERT)
        .replace('//INSTANCE', d.instanced ?? '')
        .replace('//CROWD', d.crowd ?? d.swell ?? ''),
    );
    const own = codes.get(kind)?.(FLAT_PIECES, sight);
    const frag = own
      ? own[1]
      : lined
        ? LINE_FRAG
        : kind == 'FLAT'
          ? d.city!.flat(FLAT_PIECES, flat!, sight, mirrors(world.def.brushes))
          : kind == 'LEAVES'
            ? // The palms' own (Decor.leaves): the map's bark code at //FOREST, the vision's under VISION.
              d
                .leaves!.replace('//FOREST', d.forest ?? '')
                .replace('\n', sight ? '\n#define VISION\n' : '\n')
            : fragOf(
                world.def,
                kind,
                d.rock,
                sight,
                d.glaze,
                d.forest,
                d.fade,
                d.matter,
                d.city?.glsl,
                d,
              );
    const [code, more] = (flags & PIXEL && P.pix) || [(x: string) => x, []];
    // The cut-away's code (render/cut/glsl.ts) under its define, after the #version line.
    const cut = (src: string) => (flags & CUT ? src.replace('\n', '\n#define CUT\n') : src);
    const fine = (src: string) => (flags & FINE ? src.replace('\n', '\n#define FINE\n') : src);
    const sharp = (src: string) => (flags & SHARP ? sharpened(src) : src);
    return [
      own?.[0] ?? vert,
      has(code(fine(cut(sharp(frag))), world.def, flags)),
      [...names, ...(d.shader?.uniforms ?? []), ...more],
    ];
  };
  /** Makes a scene program (codeOf()). */
  const make = (kind: string, names = UNIFORMS, flags = 0): Variant => {
    const [p, u] = link(...codeOf(kind, names, flags));
    return { p, u, sent: new Map(), kind };
  };
  /** The driver links on threads of its own and says when it is done; asked for once a link is left for later. */
  let parallel: KHR_parallel_shader_compile | null | undefined;
  /** The link behind() has started: the variant it is a twin of (none: the prey's contour), its flags, the program and its uniforms' names. */
  let begun: { of?: Variant; flags: number; p: WebGLProgram; names: string[] } | undefined;
  /** One uniform into its place in `v`, unless `v` already has these arguments. */
  const send = (v: Variant, n: string, f: Setter, a: unknown[]) => {
    if (v.sent.get(n) !== a && v.u[n]) {
      (gl[f] as (...x: unknown[]) => void)(v.u[n], ...a);
    }
    v.sent.set(n, a);
  };
  /** The program behind() has started, finished: waits for it if it is not linked yet. */
  const ended = (): Variant => {
    const { of, p, names } = begun!;
    begun = undefined;
    return { p, u: uniformsOf(gl, p, names), sent: new Map(), kind: of?.kind ?? 'OUTLINE' };
  };
  /** The twin of `v` with the code of the `flags`, linked the first time it is asked for. */
  const twinOf = (v: Variant, flags: number) => {
    if (!flags) {
      return v;
    }
    let of = twins.get(v);
    if (!of) {
      twins.set(v, (of = []));
    }
    let w = of[flags];
    if (!w) {
      const early = begun?.of === v && begun.flags === flags ? ended() : undefined;
      // The scene's uniforms: the depth program, the one made with others, never has a twin (BARE).
      w = of[flags] = { ...(early ?? make(v.kind, UNIFORMS, flags)), base: v };
      // link() left the new program in use: back to the one the draws go on with.
      gl.useProgram(live?.p ?? null);
    }
    return w;
  };
  /**
   * The twin of `v` with the vision's code, linked the first time it is asked for: with the pixel
   * mode's too while it is on, the one a vision frame then draws with (VISION | PIXEL).
   */
  const sightOf = (v: Variant) => twinOf(v, VISION | (mask & LOOK & ~(BARE[v.kind] ?? 0)));
  const outline = () => {
    if (!line) {
      line = begun && !begun.of ? ended() : make('OUTLINE', LINED);
      // As in twinOf(): back to the program the draws go on with.
      gl.useProgram(live?.p ?? null);
    }
    return line;
  };
  /** Draws with `v` from now on, given what the uniforms were set to meanwhile. */
  const use = (plain: Variant) => {
    const v = twinOf(plain, mask & ~(BARE[plain.kind] ?? 0));
    if (v != live) {
      gl.useProgram(v.p);
      live = v;
      given.forEach(([f, a], n) => send(v, n, f, a));
    }
  };
  /** The flags whose twins are linked ahead (prime()): VISION once a runner of the roster sees. */
  let wanted = 0;
  /**
   * Links the twins of every scene variant for the frame's render (PIXEL) and, with the
   * flags `f` (VISION), the visions' for it: now and whenever the render changes (flag()), never
   * on the frame they are first drawn with.
   */
  const prime = (f: number) => {
    wanted |= f;
    if (wanted & VISION) {
      outline();
    }
    ahead().forEach(([v, flags]) => twinOf(v, flags));
  };
  /** The twins prime() links: every scene variant's, by their flags. */
  const ahead = (): [Variant, number][] => {
    const all: [Variant, number][] = [];
    for (const v of [
      P.land,
      P.faded,
      P.leaves,
      P.flat,
      P.bodies,
      P.globed,
      P.shade,
      ...P.brought.values(),
    ]) {
      // The render's own twins (PIXEL: row 5 of the warm-up audit) and the visions' with them:
      // every set of the wanted flags (VISION, CUT), each with the render's.
      for (let flags = 0; flags <= wanted; flags++) {
        if (v && (flags & wanted) === flags) {
          all.push([v, (flags | (mask & LOOK)) & ~(BARE[v.kind] ?? 0)]);
        }
      }
    }
    return all;
  };
  /** Whether links are left for later (primeLater()). */
  let due = false;
  const behind = () => {
    if (!due) {
      return false;
    }
    if (begun) {
      const { of, flags, p } = begun;
      if (gl.getProgramParameter(p, parallel!.COMPLETION_STATUS_KHR)) {
        if (of) {
          twinOf(of, flags);
        } else {
          outline();
        }
      }
      return true;
    }
    const next = ahead().find(([v, flags]) => flags && !twins.get(v)?.[flags]);
    const contour = !!(wanted & VISION) && !line;
    if (!contour && !next) {
      return (due = false);
    }
    parallel ??= gl.getExtension('KHR_parallel_shader_compile');
    if (parallel) {
      const [of, flags] = contour ? [undefined, 0] : next!;
      const [vert, frag, names] = of ? codeOf(of.kind, UNIFORMS, flags) : codeOf('OUTLINE', LINED);
      begun = { of, flags, p: startProgram(gl, vert, frag), names };
    } else if (contour) {
      outline();
    } else {
      twinOf(...next!);
    }
    return true;
  };
  /** Turns the frame's `flag` on or off, swapping the program in use for its twin at once. */
  const flag = (f: number, on: boolean, later = false) => {
    const next = on ? mask | f : mask & ~f;
    if (next != mask) {
      mask = next;
      if (live) {
        const plain = live.base ?? live;
        live = undefined;
        use(plain);
      }
      // A new render (the pixel mode): the visions' twins for it too.
      if (f & LOOK && !later) {
        prime(0);
      }
    }
  };
  const P = {
    bare: !!d.shader?.bareRock,
    ground: !!d.shader?.bareGround,
    link,
    prime,
    primeLater: (f: number) => {
      wanted |= f;
      due = true;
    },
    behind,
    sightOf,
    twinOf,
    outline,
    use,
    brought: new Map(),
    bring: (kind, code) => {
      const old = P.brought.get(kind);
      if (old) {
        [old, ...(twins.get(old) ?? [])].forEach(v => v && gl.deleteProgram(v.p));
        twins.delete(old);
        P.brought.delete(kind);
        codes.delete(kind);
      }
      if (code) {
        codes.set(kind, code);
        P.brought.set(kind, make(kind));
        prime(0);
        gl.useProgram(live?.p ?? null);
      }
    },
    flag,
    build: () => {
      twins.forEach(of => of.forEach(v => gl.deleteProgram(v.p)));
      twins.clear();
      // A restored context keeps the pixel mode (its flags); a vision is set again each frame.
      mask &= LOOK;
      const variant = (kind: string, names = UNIFORMS) => make(kind, names);
      [P.land, P.bodies, P.globed, P.shade] = [
        variant('LAND'),
        variant('FLESH'),
        orbed(world.def, d) ? variant('ORB') : undefined,
        // The vertex shader's uniforms alone: the depth's fragment shader reads none.
        variant('DEPTH', DEPTH_UNIFORMS),
      ];
      P.faded = d.instances ? variant('LAND\n#define FADE') : undefined;
      P.leaves = d.instances && d.leaves ? variant('LEAVES') : undefined;
      P.flat = flat ? variant('FLAT') : undefined;
      codes.forEach((_, kind) => P.brought.set(kind, variant(kind)));
      live = undefined;
      // The link under way went with the context, and the extension is asked for again.
      if (begun) {
        gl.deleteProgram(begun.p);
      }
      begun = parallel = undefined;
      if (line) {
        gl.deleteProgram(line.p);
        line = undefined;
      }
      // A restored context: the twins linked ahead are linked again.
      prime(0);
    },
    fresh: () => {
      live = undefined;
      use(P.land);
    },
    see: (on: boolean) => flag(VISION, on),
    uni: (f: Setter, n: string, ...a: unknown[]) => {
      given.set(n, [f, a]);
      send(live!, n, f, a);
    },
    moving: () => {
      use(P.bodies);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    },
    still: () => {
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      use(P.land);
    },
  } as Programs;
  return P;
};
