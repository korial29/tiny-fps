// The figures that move on a story picture, the scenery frozen (the user, 2026-12-21): each has a
// few drawn poses (scripts/art/conquest/actors.py), small rectangles of the picture's own pixels,
// shown a few a second, and a muzzle flash that shows for one frame in short uneven bursts. Any
// picture can have some: its cels in story/<name>-actors.ts, their timing in data.ts (ACTING).
// Pure: picture.ts puts the frames on the canvas.
import { DRIFT, MOTION_FPS } from './data';

/** A rectangle of the picture: x, y, w, h and a character a pixel (its palette's keys), a space where the pixel stays. */
export type Cel = readonly [number, number, number, number, string];

export interface ActorCels {
  /** The picture with no shot in the air, over the still one (which shows them all). */
  quiet: Cel;
  /**
   * Each figure's poses over the quiet picture, the first the picture's own. Its shot is its tracer
   * (what it lights in every pose alike) and the flash and recoil in each pose, over that pose.
   */
  figures: Readonly<Record<string, { poses: readonly Cel[]; tracer: Cel; shots: readonly Cel[] }>>;
}

export interface Act {
  /** The figure's name in the picture's cels. */
  who: string;
  /** Through its poses in a ring: poses a second, and where in the ring it starts. */
  run?: { rate: number; from: number };
  /**
   * Through `poses` in the order given, each held for its count of `frames`, then over again: a
   * gesture with its own rhythm, there and back (a fist pumped, a pause). Used instead of `run`.
   */
  play?: { poses: readonly number[]; frames: readonly number[] };
  /**
   * One burst a `slot` of so many frames (MOTION_FPS a second), at a place in it drawn from `seed`:
   * 1 to `shots` shots, `gap` frames apart.
   */
  fire?: { slot: number; shots: number; gap: number; seed: number };
}

const TAU = 2 * Math.PI;

/** A small integer hash of a burst's place and its shooter's seed. */
const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
};

/** The pose shown on frame `n`, of `count`. */
export const poseAt = ({ run, play }: Act, n: number, count: number) => {
  if (play) {
    let left = n % play.frames.reduce((sum, f) => sum + f, 0);
    return play.poses[play.frames.findIndex(f => (left -= f) < 0)];
  }
  if (!run) {
    return 0;
  }
  const t = n / MOTION_FPS;
  const at =
    run.from + t * run.rate + DRIFT.poses * Math.sin((t * TAU) / DRIFT.period + run.from * 2);
  return ((Math.floor(at) % count) + count) % count;
};

/** Whether the figure's shot shows on frame `n`. */
export const firesAt = ({ fire }: Act, n: number) => {
  if (!fire) {
    return false;
  }
  const k = Math.floor(n / fire.slot);
  const h = hash(k, fire.seed);
  const shots = 1 + (h % fire.shots);
  // It ends inside its slot and leaves the slot's first frames dark, so two bursts never join.
  const start = fire.gap + ((h >>> 8) % Math.max(1, fire.slot - fire.gap - (shots - 1) * fire.gap));
  const d = (n % fire.slot) - start;
  return d >= 0 && d % fire.gap == 0 && d / fire.gap < shots;
};

/** A cel's pixels: their places in the picture and their colours. */
interface Patch {
  at: Int32Array;
  rgb: Uint8Array;
}

const patch = ([x, y, cw, , pixels]: Cel, w: number, colours: Map<string, number>): Patch => {
  const at: number[] = [];
  const rgb: number[] = [];
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] != ' ') {
      const c = colours.get(pixels[i]) ?? 0;
      at.push((y + Math.floor(i / cw)) * w + x + (i % cw));
      rgb.push(c >> 16, (c >> 8) & 255, c & 255);
    }
  }
  return { at: Int32Array.from(at), rgb: Uint8Array.from(rgb) };
};

const lay = ({ at, rgb }: Patch, out: Uint8ClampedArray) => {
  for (let k = 0; k < at.length; k++) {
    const i = at[k] * 4;
    out[i] = rgb[k * 3];
    out[i + 1] = rgb[k * 3 + 1];
    out[i + 2] = rgb[k * 3 + 2];
  }
};

export interface Actors {
  /** The picture with no shot in the air: what the lights (motion.ts) are picked on and drawn from. */
  readonly quiet: Uint8ClampedArray;
  /** Puts the quiet picture back wherever a figure may draw: before the lights' frame. */
  clear(out: Uint8ClampedArray): void;
  /** Draws every figure as it is on frame `n`, over the lights. */
  step(n: number, out: Uint8ClampedArray): void;
}

/**
 * The figures of the decoded picture `still`, `w` pixels wide. `colours`: the palette the picture is
 * shown in (recoloured in the factions' colours, so its figures are too) and its keys.
 */
export const createActors = (
  still: Uint8ClampedArray,
  w: number,
  [palette, keys]: readonly [string, string],
  cels: ActorCels,
  acts: readonly Act[],
): Actors => {
  const colours = new Map<string, number>();
  for (let k = 0; k * 6 < palette.length; k++) {
    colours.set(keys[k], parseInt(palette.slice(k * 6, k * 6 + 6), 16));
  }
  const quiet = still.slice();
  const hush = patch(cels.quiet, w, colours);
  lay(hush, quiet);
  const cast = acts.map(act => {
    const { poses, tracer, shots } = cels.figures[act.who];
    return {
      act,
      poses: poses.map(c => patch(c, w, colours)),
      tracer: patch(tracer, w, colours),
      shots: shots.map(c => patch(c, w, colours)),
    };
  });
  const touched = Int32Array.from(
    new Set(
      [hush, ...cast.flatMap(f => [...f.poses, f.tracer, ...f.shots])].flatMap(p =>
        Array.from(p.at),
      ),
    ),
  );
  return {
    quiet,
    clear(out) {
      for (const i of touched) {
        out[i * 4] = quiet[i * 4];
        out[i * 4 + 1] = quiet[i * 4 + 1];
        out[i * 4 + 2] = quiet[i * 4 + 2];
      }
    },
    step(n, out) {
      for (const { act, poses, tracer, shots } of cast) {
        const pose = poseAt(act, n, poses.length);
        lay(poses[pose], out);
        if (shots.length && firesAt(act, n)) {
          lay(tracer, out);
          lay(shots[pose], out);
        }
      }
    },
  };
};
