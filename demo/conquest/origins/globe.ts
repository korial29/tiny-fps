// A turning world in pixels: its ground and clouds baked once on a flat map, then looked up
// through the sphere each redraw, lit from the upper left and cut to a few dithered tones.
import type { WorldLook } from './data';
import { fbm, rgbOf, smooth } from './noise';

const W = 512;
const H = 256;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The light's direction: up, left, and towards us. */
const SUN = [-0.52, -0.5, 0.69] as const;
/** Tones from night to noon. */
const TONES = 14;

interface Baked {
  ground: Uint8Array;
  /** 0 to 255: the clouds' cover; the ground's relief as a shade; the lights; the sea. */
  cloud: Uint8Array;
  relief: Float32Array;
  lit: Uint8Array;
  sea: Uint8Array;
}

const bake = (l: WorldLook): Baked => {
  const height = new Float32Array(W * H);
  const out: Baked = {
    ground: new Uint8Array(W * H * 3),
    cloud: new Uint8Array(W * H),
    relief: new Float32Array(W * H),
    lit: new Uint8Array(W * H),
    sea: new Uint8Array(W * H),
  };
  const ramp = l.ramp.map(([at, c]) => [at, rgbOf(c)] as const);
  const cap = rgbOf(l.cap);
  for (let j = 0; j < H; j++) {
    const lat = ((j + 0.5) / H - 0.5) * Math.PI;
    const y = Math.sin(lat);
    const c = Math.cos(lat);
    for (let i = 0; i < W; i++) {
      const lon = (i / W) * 2 * Math.PI;
      const x = c * Math.cos(lon) * l.scale + 20;
      const z = c * Math.sin(lon) * l.scale + 20;
      const v = y * l.scale + 20;
      const at = j * W + i;
      // The coasts bend: the height is read at a place moved by a coarser noise.
      const bend = fbm(x, v, z, l.seed + 900, 2) * 1.4;
      const h = smooth(0.24, 0.76, fbm(x + bend, v - bend, z + bend, l.seed, 6));
      height[at] = h;
      const sea = h < l.sea;
      let n = 1;
      while (n < ramp.length - 1 && ramp[n][0] < h) {
        n++;
      }
      const [a, from] = ramp[n - 1];
      const [b, to] = ramp[n];
      const k = Math.max(0, Math.min(1, (h - a) / (b - a)));
      const ice = Math.abs(y) + (h - 0.5) * 0.18 > l.capAt;
      for (let q = 0; q < 3; q++) {
        out.ground[at * 3 + q] = ice ? cap[q] : from[q] + (to[q] - from[q]) * k;
      }
      out.sea[at] = sea && !ice ? 1 : 0;
      // The clouds: bands stretched along the parallels.
      const f = fbm(x * 1.3 + bend * 1.6, v * 2.9, z * 1.3, l.seed + 300, 5);
      out.cloud[at] = 255 * smooth(l.clear - 0.04, l.clear + 0.14, f);
      out.lit[at] =
        l.lights && !sea && !ice && fbm(x * 9, v * 9, z * 9, l.seed + 700, 2) > 0.62 ? 1 : 0;
    }
  }
  for (let at = 0; at < W * H; at++) {
    // The relief: the slope towards the light, flat on the sea.
    const left = height[at % W ? at - 1 : at + W - 1];
    const up = height[at >= W ? at - W : at];
    out.relief[at] = out.sea[at]
      ? 0
      : Math.max(-0.35, Math.min(0.35, (height[at] * 2 - left - up) * 6));
  }
  return out;
};

export interface Globe {
  /** The canvas to draw, the globe's centre in its middle. */
  readonly canvas: HTMLCanvasElement;
  /** Redraws it with the world turned by `turn` (in turns). */
  draw(turn: number): void;
}

/** The map of a world, baked once a page. */
const maps = new Map<WorldLook, Baked>();
export const bakeWorld = (look: WorldLook): Baked => {
  let b = maps.get(look);
  if (!b) {
    maps.set(look, (b = bake(look)));
  }
  return b;
};

export const createGlobe = (look: WorldLook, radius: number): Globe => {
  const map = bakeWorld(look);
  const r = Math.max(8, Math.round(radius));
  const size = r * 2 + 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const img = g?.createImageData(size, size);
  const cloud = rgbOf(look.cloud);
  const air = rgbOf(look.air);
  const lights = look.lights ? rgbOf(look.lights) : undefined;
  // Each pixel's place on the map and its light, worked out once: a tilted axis, a round shade.
  const n = size * size;
  const row = new Int32Array(n).fill(-1);
  const col = new Float32Array(n);
  const light = new Float32Array(n);
  const rim = new Float32Array(n);
  const glint = new Float32Array(n);
  const tilt = 0.38;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5 - size / 2) / r;
      const y = (j + 0.5 - size / 2) / r;
      const d = x * x + y * y;
      if (d >= 1) {
        continue;
      }
      const z = Math.sqrt(1 - d);
      const at = j * size + i;
      const u = x * Math.cos(tilt) + y * Math.sin(tilt);
      const v = y * Math.cos(tilt) - x * Math.sin(tilt);
      row[at] = Math.min(H - 1, Math.floor((Math.asin(v) / Math.PI + 0.5) * H));
      col[at] = (Math.atan2(u, z) / (2 * Math.PI) + 1) * W;
      const dot = x * SUN[0] + y * SUN[1] + z * SUN[2];
      light[at] = smooth(-0.22, 0.95, dot);
      rim[at] = (1 - z) ** 2.2;
      glint[at] = Math.max(0, 2 * dot * z - SUN[2]) ** 18;
    }
  }
  return {
    canvas,
    draw(turn) {
      if (!g || !img) {
        return;
      }
      const d = img.data;
      const spin = (((turn % 1) + 1) % 1) * W;
      // The clouds drift a little faster than the ground.
      const wind = (((turn * 1.35) % 1) + 1) * W;
      for (let at = 0; at < n; at++) {
        if (row[at] < 0) {
          continue;
        }
        const line = row[at] * W;
        const p = line + (Math.floor(col[at] + spin) % W);
        const c = map.cloud[line + (Math.floor(col[at] + wind) % W)] / 255;
        const dither = (BAYER[(((at / size) & 3) << 2) | ((at % size) & 3)] + 0.5) / 16;
        const raw = light[at] * (1 + map.relief[p] * (1 - c));
        const tone = Math.floor(raw * TONES + dither) / TONES;
        const shade = 0.035 + tone * 1.02;
        const shine = map.sea[p] ? glint[at] * (1 - c) * 150 : 0;
        const edge = rim[at] * (0.15 + tone) * 0.85;
        const night = lights && map.lit[p] && light[at] < 0.2 ? (1 - c) * (1 - light[at] * 5) : 0;
        for (let q = 0; q < 3; q++) {
          const ground = map.ground[p * 3 + q];
          let v = (ground + (cloud[q] - ground) * c * 0.9) * shade + shine;
          v += (air[q] - v) * Math.min(1, edge);
          if (night) {
            v += lights![q] * night;
          }
          d[at * 4 + q] = v;
        }
        d[at * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    },
  };
};
