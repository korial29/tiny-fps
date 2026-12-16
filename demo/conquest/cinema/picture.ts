// A story picture filling a scene's frame (the user, 2026-12-16): the 480 x 180 pixel art scaled
// up with no smoothing, letterboxed at 8:3, a slow pan and zoom over it (CSS, cinema.css) and its
// few moving pixels (motion.ts) at a console's frame rate. Reduced motion keeps it still.
import { decode } from '../../art';
import type { ModePicture } from '../../mode-art';
import { MOTION, MOTION_FPS } from './data';
import { createMotion } from './motion';

export interface StoryArt {
  STORY_W: number;
  STORY_H: number;
  STORY_KEYS: string;
  pick: ModePicture | undefined;
}

export const reducedMotion = () =>
  typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Shows the picture `load` gives in `frame`, moving as MOTION[motion] says; returns its stop. */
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
  frame.append(canvas);
  let raf = 0;
  let gone = false;
  void load().then(art => {
    const g = canvas.getContext('2d');
    if (gone || !g || !art.pick) {
      return;
    }
    canvas.width = art.STORY_W;
    canvas.height = art.STORY_H;
    const base = decode(art.pick, art.STORY_KEYS);
    const img = g.createImageData(art.STORY_W, art.STORY_H);
    img.data.set(base);
    g.putImageData(img, 0, 0);
    const regions = MOTION[motion];
    if (still || !regions?.length) {
      return;
    }
    const m = createMotion(base, art.STORY_W, regions);
    const t0 = performance.now();
    let last = -1;
    const frameOf = (now: number) => {
      raf = requestAnimationFrame(frameOf);
      const n = Math.floor(((now - t0) / 1000) * MOTION_FPS);
      if (n != last) {
        last = n;
        m.step(n / MOTION_FPS, img.data);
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
