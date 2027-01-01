import type { MarkBudget } from '../details/data';
import type { Fauna, FaunaBudget } from '../fauna/types';
import type { Marks as Struck } from '../glory/boss/marks';
import type { Marks } from '../marks/types';
import type { RainBudget } from '../weather/types';
import type { Own } from './late/wardrobe';
import type { Fend } from '../katana/ward/state';
import type { Pieces } from './store';
import type { Choice, PlayerState, Rover } from '../../shared/types';
import type { Look } from '../soldier/types';
import type { Body } from '../body/types';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import type { CtfScene } from '../flag/flag';
import type { Light } from './lights';
import type { Vec3 } from '../mesh';
import type { Held as Trophy } from '../glory/trophy';
import type { Pose } from '../rig';
import type { Out } from '../verts';

import type { Shot } from './shots';
import type { Aa } from './aa/data';
import type { ShadowLevel } from './cascade/levels';

/** A texture and the framebuffer that draws into it. */
/** What targets() builds, and how to delete it. */
export interface Targets {
  made: number[];
  hdr: Target;
  orb: Target | undefined;
  bloom: [Target, Target][];
  msaa: WebGLFramebuffer;
  /**
   * The colour attachments of `msaa` the opaque draws write (drawBuffers()): 1, the colour alone.
   * The pixel mode's G-buffer adds its normal and depth.
   */
  layers: number;
  /**
   * The size the scene draws at for a canvas of w x h CSS pixels, when it draws at a lower
   * resolution than the canvas (the pixel mode, render/pixel/): undefined, the canvas's own. Such a
   * set has MSAA only by the anti-aliasing mode (render/aa/), and the post program draws its picture into `out`, at the scene's size, for the
   * resolve post() put in place to scale up.
   */
  low: ((w: number, h: number) => [number, number]) | undefined;
  /**
   * Where the post program draws the picture: the canvas when undefined (a set without `low` and
   * no anti-aliasing pass).
   */
  out: Target | undefined;
  /** The pixel mode's take on the effects, which it sets with `low`: undefined, the classic one. */
  art: Art | undefined;
  /**
   * Where a set with `low` is blown up onto the canvas, [x0, y0, x1, y1] in device pixels from the
   * bottom left: a picture's (portrait()) corner. Undefined: the whole canvas, past its edges by the
   * margins (render/pixel/turn.ts).
   */
  at: [number, number, number, number] | undefined;
  owned: (() => void)[];
  /** The samples of `msaa`'s attachments (render/aa/data.ts samplesOf()): 0 for none. */
  samples: number;
  /**
   * A `low` set's picture after the anti-aliasing pass (Offscreen.smooth), at the scene's size,
   * which its resolve scales up instead of `out`: undefined without a pass.
   */
  soft: Target | undefined;
  /** The anti-aliasing pass's own targets (Smooth.scratch), made with the set. */
  scratch: Target[];
}

/** An anti-aliasing pass over a finished picture (render/aa/, FXAA or SMAA). */
export interface Smooth {
  /** The targets it draws its steps into for a w x h set, made by `target` (freed with the set). */
  scratch: (
    w: number,
    h: number,
    target: (w: number, h: number, format: number) => Target,
  ) => Target[];
  /** The pass from `from` into `to` (the canvas when undefined, at `from`'s size). */
  draw: (from: Target, to: Target | undefined, scratch: Target[]) => void;
}

/** How the pixel mode draws the effects (render/pixel/data.ts EFFECTS). */
export interface Art {
  /** What glows (beams/geometry.ts ribbons and discs) is this many of the scene's pixels wide at least (beams/floor.ts). */
  trace: number;
  /** The bloom's weight, the steps its brightness is cut into and the share of its grey taken out (the post program's Bl). */
  bloom: [number, number, number];
  /** How many of its pixels stand for one of the High quality's (pixel/size.ts fineness()): 1 when absent. */
  fine?: number;
  /** The steps the puffs' opacity is cut into, dithered, and their smoke's gain (rocket/glsl.ts Pd). */
  puffs: [number, number];
  /**
   * The mode's camera (pixel/turn.ts): for the true look, the tangent of half the field of view and
   * the target's height in pixels (its margins in), the look to draw at, snapped to whole art
   * pixels, and the tangent widened to the margins. The resolve shifts the picture by what the snap
   * left over.
   */
  lens?: (yaw: number, pitch: number, roll: number, tan: number, h: number) => Vec3;
}

/** The step that turns the scene's target into the picture on the canvas (Offscreen.resolve). */
export type Resolve = (w: number, h: number, lines: number, under: number) => void;

export interface Target {
  t: WebGLTexture;
  f: WebGLFramebuffer;
  w: number;
  h: number;
}

export interface FrameView {
  width: number;
  height: number;
  now: number;
  /** A double damage runs on the own player: his own body is tinted red, as the others see him. */
  fury?: boolean;
  /** The own body stands in the scene's own depth instead of over it: a blade of his through a head shows on its two sides (glory/steel.ts). */
  amid?: boolean;
}

export interface Renderer {
  /**
   * Lays `f` over the drawn runner `id`'s pose from its next frame on (none: lets go of it), and
   * `curls` over its hands', left and right, `trophy` where its cut head is held: a glory kill's foe in his killer's eyes (glory/), the
   * shots harness's posed scenes (demo/shots-pins.ts).
   */
  pin?(id: number, f?: (pose: Pose) => Pose, curls?: number[], trophy?: Trophy): void;
  /**
   * Draws one frame: the sky, the brushes and the others as seen from eye, then the own `body` over
   * a cleared depth, lit but casting no shadow. colors maps player id to CSS.
   */
  frame(
    eye: Vec3,
    yaw: number,
    pitch: number,
    others: PlayerState[],
    colors: ReadonlyMap<number, string>,
    fx: Effects,
    /** gather() in lights.ts: at most MAX_LIGHTS, the first MAX_SHADOWS shadowed spots mapped, besides the sun. */
    lights: Light[],
    body?: Body,
    /** The bases, the flags, the racks and the health packs: drawn lit, casting shadows, with the other players. */
    ctf?: CtfScene,
    /** The plasma balls, the flashes and the sparks: they glow and cast no shadow. */
    tracer?: Tracer,
    /** The map's rovers (Predictor.rovers()): drawn lit, casting shadows, with the other players. */
    rovers?: Rover[],
    /** The own player when the camera is not in his head (seated in a rover): drawn whole, like the others; with `body` too, only posed among them (the xeno on its prey, xeno/feast/eyes/). */
    self?: PlayerState,
    /**
     * Adds what else moves in the map (the doors): drawn lit, casting shadows, with the other
     * players; rigid parts may go as `pieces` of the store (store.ts) instead of vertices.
     */
    more?: (v: Out, pieces: Pieces) => void,
    view?: FrameView,
  ): boolean;
  /** A world point on screen as of the last frame, in [0, 1] from the top left. */
  project(x: number, y: number, z: number): [number, number] | undefined;
  /** The footsteps of the player `id`'s runner so far (Gait.steps), undefined before it is drawn. */
  steps(id: number): number | undefined;
  /** The muzzle of the long gun of the player `id`'s runner as last drawn, from his feet (Runner.tip). */
  muzzle(id: number): Vec3 | undefined;
  /** The head joint of the player `id`'s runner as last drawn, in the world, undefined when he is not drawn. */
  head(id: number): Vec3 | undefined;
  /** Whether the dead player `id` burns away, or has (soldier/ember/): no name over him. */
  burnt?(id: number): boolean;
  /** The middle of the same body, between its head, its pelvis and its feet, standing or lying. */
  middle(id: number): Vec3 | undefined;
  /** Where the boss of that id is struck and held, as he was last drawn (glory/boss/marks.ts); undefined for anyone else. */
  struck(id: number): Struck | undefined;
  /** The runners of the players `ids` grin for a moment: their team has captured. */
  cheer(ids: number[]): void;
  /** The katana of player `id` struck a ball back, or his guard met a cut (`met`), seen `late` s before he is drawn there. */
  parried(id: number, late: number, met?: Fend): void;
  /** The cut of the runner `id` is blocked by a guard (katana/stop.ts), told of before it is drawn. */
  blocked(id: number): void;
  /** The xeno's vision (the own player is one): a grey-blue world, the enemies in sight glowing. */
  vision(on: boolean): void;
  /** The Hunter's local vision filter and the players it can detect. */
  hunterVision(mode: number, targets: PlayerState[], cold?: PlayerState[]): void;
  /** Let eligible glory kill targets flash during play. */
  edge(on: boolean): void;
  /** The body of each player (PlayerInfo.body, BODY), from the roster: the man's for one not in it; and the skin and haircut he picked, his id's for one not in `looks`. */
  wear(
    builds: ReadonlyMap<number, number>,
    looks?: ReadonlyMap<number, Choice>,
    /** The roster's colours (CSS): with them, each runner's own pieces are made too (fitting()). */
    colors?: ReadonlyMap<number, string>,
    /**
     * A match's own player. With him, what a player who joins once the match runs needs is built a
     * slice a frame (late/wardrobe.ts), the player drawn as he was, or as the map's man, until
     * then; `worn` is called once the own body can be drawn in his look. Without, all at once.
     */
    own?: Own,
  ): void;
  /**
   * The map's crowd from the next frame on (Decor.crowd, the palace's stands): its excitement, 0 to
   * 1 (CROWD_CALM until told), and when its wave round the stands started, in seconds on the frame's
   * clock (FrameView.now / 1000, else performance.now() / 1000), none before. Numbers, not an object:
   * called each frame, it allocates nothing. Optional: a renderer of a tree from before has none.
   */
  setCrowd?(excite: number, olaStart?: number): void;
  /**
   * Runs `draw`, whose frames are timed and not seen (auto/burst.ts): the match's runners, clock and
   * visions are put back after, as if it had drawn none. Optional: a renderer of a tree from before has none.
   */
  trial?(draw: () => void): void;
  /** The players drawn in gold, from the roster (PlayerInfo.champion): none by default. */
  gild(ids: ReadonlySet<number>): void;
  /**
   * A picture of the player `p` as the character `build` in `color`, with the skin and haircut
   * `look`, framed by `shot` (PORTRAIT, or HEAD for the head alone), into the 2D canvas `into`: a frame of him alone in the map's sky, which the next
   * frame() replaces on the screen. False when nothing could be drawn yet.
   */
  portrait(
    into: HTMLCanvasElement,
    p: PlayerState,
    build: number,
    color: string,
    look?: Look,
    shot?: Shot,
  ): boolean;
  /**
   * The pixel-art mode on or off (render/pixel/, its own chunk, loaded on the first call): the scene
   * drawn at one art pixel to 2 CSS pixels, without MSAA, and scaled up to the canvas unfiltered.
   * Off puts the classic targets and resolve back. Resolves once it is in place.
   */
  pixel(on: boolean): Promise<void>;
  /**
   * The anti-aliasing mode (options/aa.ts, render/aa/): MSAA's samples on the scene's target, or
   * FXAA's or SMAA's pass (their own chunk, loaded on the first call) over the picture. Undefined
   * keeps the renderer's default from before the option: MSAA 4x in the classic render, none in
   * the pixel mode. The targets are built again on the next frame; the calls land in their order.
   */
  aa(mode: Aa | undefined): Promise<void>;
  /**
   * The sun's shadows (render/cascade/): 'standard', the wide window alone, or 'fine', a near one
   * round the player over it, four times as sharp, drawn once more a frame. The first change links
   * the programs' twins at once; with `later`, pixel() does, called next: both renders' code in one link.
   */
  shadows(level: ShadowLevel, later?: boolean): void;
  /**
   * The marks of shots on the world, as many as the Details option gives (options/detail.ts), or
   * none: their own chunk (marks/), loaded and warmed on the first call. Resolves to where the hits
   * are told (Tracer.marks); those already laid go when the number changes.
   */
  marks(budget: MarkBudget | undefined): Promise<Marks | undefined>;
  /**
   * The sun's light seen in the air (Details' High), or not: its own chunk (shafts/), loaded and linked on the first call.
   * In the pixel mode alone, which keeps the distance of each pixel.
   */
  shafts(on: boolean): Promise<void>;
  /**
   * The map's animals, as many as the Details option gives (render/wild.ts hasFauna()), or none: their own chunk
   * (fauna/), loaded and built on the first call. Resolves to where the match tells what startles them.
   */
  fauna(budget: FaunaBudget | undefined): Promise<Fauna | undefined>;
  /** How much of the map's rain is drawn, by the Details option (render/weather.ts), or none: nothing on a map without a storm. */
  rain(budget: RainBudget | undefined): void;
  destroy(): void;
}
