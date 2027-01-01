// The world under the map: the picture (art.ts, a lazy chunk of its own, about 200 KB gzip), decoded
// once a page, and the spots of it the ambient life lights, found by their colour.
import { decode } from '../../art';
import { STORY_KEYS } from '../story/keys';
import { H, MOON, W } from './data';
import type { Pt } from './data';
import { hash } from './pixels';
import { inSpace, onLand } from './territories';
import { SPACE } from './shapes.data';

/** The spots that move. */
export interface Spots {
  /** Open sea that glints in turn. */
  glints: Pt[];
  /** Stars that twinkle. */
  stars: Pt[];
  /** Lit windows, going on and off. */
  windows: Pt[];
  /** Lava that flickers, and throws embers. */
  lava: Pt[];
}

export interface World extends Spots {
  canvas: HTMLCanvasElement;
}

/** One in so many of the pixels found moves: enough to live, too few to shimmer. */
const KEEP = { glints: 0.006, stars: 0.5, windows: 0.22, lava: 0.12 };

/** Clear of the planet's glowing air and of the moon's edge, in pixels. */
const AIR = 22;
const deep = (x: number, y: number): boolean =>
  Math.hypot(x - SPACE.x, y - SPACE.y) < SPACE.r - AIR &&
  Math.hypot(x - MOON.x, y - MOON.y) > MOON.r + 4;

/** The picture's pixels (RGBA) that the ambient life moves, a fixed draw of them. */
export const spotsOf = (px: Uint8ClampedArray): Spots => {
  const s: Spots = { glints: [], stars: [], windows: [], lava: [] };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4;
      const [r, g, b] = [px[k], px[k + 1], px[k + 2]];
      const into = (name: keyof Spots) => {
        if (hash(x, y, 9) < KEEP[name]) {
          s[name].push({ x, y });
        }
      };
      if (inSpace(x, y)) {
        // On the moon a bright pixel is its ground, along the planet's rim its air.
        if (deep(x, y) && Math.min(r, g, b) > 130) {
          into('stars');
        }
      } else if (!onLand(x, y)) {
        into('glints');
      } else if (y < 255 && r > 220 && g > 70 && g < 190 && b < 90) {
        into('lava');
      } else if (x < 500 && y > 200 && y < 430 && r > 200 && g > 170 && b < 190) {
        into('windows');
      }
    }
  }
  return s;
};

let loading: Promise<World> | undefined;

/** The world, loaded and decoded once a page; a failed load is tried again at the next call. */
export const loadWorld = (): Promise<World> =>
  (loading ??= import('./art').then(
    ({ WORLD }) => {
      const px = decode(WORLD, STORY_KEYS);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const g = canvas.getContext('2d')!;
      const img = g.createImageData(W, H);
      img.data.set(px);
      g.putImageData(img, 0, 0);
      return { canvas, ...spotsOf(px) };
    },
    (e: unknown) => {
      loading = undefined;
      throw e;
    },
  ));
