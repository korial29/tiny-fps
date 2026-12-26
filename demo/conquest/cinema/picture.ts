// A story picture filling a scene's frame (the user, 2026-12-16): the 480 x 180 pixel art (the
// Krigare intro at 960 x 360, the realistic pilot, the user, 2026-12-19) scaled up with no
// smoothing, letterboxed at 8:3, a slow pan and zoom over it (CSS, cinema.css) and its few moving
// pixels (motion.ts) at a console's frame rate. Reduced motion keeps it still.
import { decode } from '../../art';
import type { ModePicture } from '../../mode-art';
import { createActors } from './actors';
import type { ActorCels } from './actors';
import { LAYOUT_W, MOTION_FPS } from './data';
import { actingOf, framingOf, motionOf } from './fighters';
import { createMotion } from './motion';
import type { Rect, Region } from './motion';

export interface StoryArt {
  STORY_KEYS: string;
  pick: ModePicture | undefined;
  /** The picture's width and height (its file's SIZE: 480 x 180, 960 x 360 redrawn, or a given one's own). */
  size: readonly [number, number];
  /** Loads the poses of its figures, a picture whose figures move (ACTING). */
  actors?: () => Promise<ActorCels>;
}

const at = (r: Rect, k: number): Rect => ({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k });

/** A motion region laid out at LAYOUT_W, on a picture k times as wide. */
const scaled = (r: Region, k: number): Region =>
  k == 1 ? r : { ...r, ...at(r, k), sample: r.sample && at(r.sample, k) };

export const reducedMotion = () =>
  typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Shows the picture `load` gives in `frame`, moving as MOTION and ACTING say of `motion` (fighters.ts); returns its stop. */
export const showPicture = (
  frame: HTMLElement,
  label: string,
  load: () => Promise<StoryArt>,
  motion: string,
): (() => void) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'picture';
  canvas.width = 480;
  canvas.height = 180;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const still = reducedMotion();
  canvas.classList.toggle('pan', !still);
  const { keep, corner } = framingOf(motion);
  canvas.classList.toggle('corner', corner);
  if (keep) {
    canvas.classList.add('keep');
    canvas.style.setProperty('--aspect', String(960 / keep));
  }
  frame.append(canvas);
  let raf = 0;
  let gone = false;
  void load().then(async art => {
    const g = canvas.getContext('2d');
    if (gone || !g || !art.pick) {
      return;
    }
    const [w, h] = art.size;
    canvas.width = w;
    canvas.height = h;
    const base = decode(art.pick, art.STORY_KEYS);
    const img = g.createImageData(w, h);
    img.data.set(base);
    g.putImageData(img, 0, 0);
    const regions = motionOf(motion)?.map(r => scaled(r, w / LAYOUT_W));
    const acts = actingOf(motion);
    if (still || !(regions?.length || acts)) {
      return;
    }
    // Without their poses (a failed load) the figures stand as painted, the lights still move.
    const cels = acts && (await art.actors?.().catch(() => undefined));
    if (gone) {
      return;
    }
    const figures =
      acts && cels && createActors(base, w, [art.pick[0], art.STORY_KEYS], cels, acts);
    // The lights are picked on the picture with no shot in the air: a tracer is its shooter's.
    const m = createMotion(figures?.quiet ?? base, w, regions ?? []);
    figures?.clear(img.data);
    const t0 = performance.now();
    let last = -1;
    const frameOf = (now: number) => {
      raf = requestAnimationFrame(frameOf);
      const n = Math.floor(((now - t0) / 1000) * MOTION_FPS);
      if (n != last) {
        last = n;
        figures?.clear(img.data);
        m.step(n / MOTION_FPS, img.data);
        figures?.step(n, img.data);
        g.putImageData(img, 0, 0);
      }
    };
    raf = requestAnimationFrame(frameOf);
  });
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
  };
};
