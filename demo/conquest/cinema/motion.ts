// A few moving pixels on a story picture (the user, 2026-12-16): drawn from the decoded pixels,
// no image of its own. Each region picks its pixels by colour once, then each frame rewrites
// only those: bright warm light that glows, pulses or flickers, a holo-globe's scan line, a
// crowd whose heads bob a pixel, and ash that falls. Pure: picture.ts puts the frames on the canvas.
import { ASH, CROWD, EMBER, FLASH, PALE, PERIOD, RAIN, SCAN, SWING } from './data';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type MotionKind =
  | 'glow'
  | 'pulse'
  | 'flicker'
  | 'scan'
  | 'crowd'
  | 'fall'
  | 'flash'
  | 'rain';

export interface Region extends Rect {
  kind: MotionKind;
  /** A crowd's: a patch of it alone, whose colours tell the crowd from what stands before it. */
  sample?: Rect;
  /** A pulse's: it fades out to the region's inscribed ellipse, for a light in an open sky, whose
   * region would show as a square (the frontier's sun, 2026-12-21). */
  round?: boolean;
  /** A pulse's: it only brightens, for a fire whose yellow heart turns green when dimmed (the raid's
   * rift on the user's picture, 2026-12-24). */
  lift?: boolean;
  /** A round pulse's: it pales towards white, for a yellow sky whose red is already full: brighter, only its
   * green rose (the frontier's sun on the user's picture, 2026-12-24). */
  pale?: boolean;
  /** A flicker's: it reddens as it dims and hardly yellows as it brightens, for a large yellow fire: dimmed
   * evenly, it turned olive (the uprising on the user's picture, 2026-12-24). */
  ember?: boolean;
}

/** A round pulse's strength at a pixel: 1 at the region's centre, 0 from its ellipse out. */
const roundness = (r: Rect, x: number, y: number) => {
  const dx = (x + 0.5 - r.x) / (r.w / 2) - 1;
  const dy = (y + 0.5 - r.y) / (r.h / 2) - 1;
  return Math.max(0, 1 - dx * dx - dy * dy) ** 2;
};

const rgb = (d: Uint8ClampedArray, i: number) =>
  (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
const luma = (d: Uint8ClampedArray, i: number) =>
  0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
/** Light: bright and warm (beams, halos, flames, the gate's gold). */
const warm = (d: Uint8ClampedArray, i: number) => luma(d, i) > 140 && d[i * 4] > d[i * 4 + 2] + 50;
/** A hologram: bright and blue. */
const holo = (d: Uint8ClampedArray, i: number) => luma(d, i) > 70 && d[i * 4 + 2] > d[i * 4] + 40;

/** A small integer hash, for the crowd's bobbing and the flicker's grain. */
const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  return Math.imul(h, 0x2c1b3c6d) >>> 0;
};

interface Layer {
  region: Region;
  /** The pixels it moves (a fall's: its flecks' paths, one after the other, from the top). */
  at: Int32Array;
}

export interface Motion {
  /** The pixels the motion may change, each once. */
  readonly count: number;
  /** Writes the frame at `t` seconds into `out` (RGBA, the picture's size): only the moving pixels. */
  step(t: number, out: Uint8ClampedArray): void;
}

export const createMotion = (
  base: Uint8ClampedArray,
  w: number,
  regions: readonly Region[],
): Motion => {
  const h = base.length / 4 / w;
  // The crowd's and the glow's steps are tuned at 960 wide: a picture given wider takes them as much larger.
  const grain = Math.max(1, Math.round(w / 960));
  const layers: Layer[] = regions.map(region => {
    const crowd = new Set<number>();
    if (region.sample) {
      const s = region.sample;
      for (let y = s.y; y < s.y + s.h; y++) {
        for (let x = s.x; x < s.x + s.w; x++) {
          crowd.add(rgb(base, y * w + x));
        }
      }
    }
    const pick =
      region.kind == 'crowd'
        ? (i: number) =>
            crowd.has(rgb(base, i)) && i >= w * grain && crowd.has(rgb(base, i - w * grain))
        : region.kind == 'scan'
          ? (i: number) => holo(base, i)
          : region.kind == 'flash'
            ? () => true
            : (i: number) => warm(base, i);
    const at: number[] = [];
    // Falling ash: each fleck keeps to a path of its own, swaying a little as it comes down.
    for (let k = 0; region.kind == 'fall' && k < Math.round(region.w / ASH.apart); k++) {
      const x = region.x + 2 + (hash(k, 3) % (region.w - 4));
      for (let y = 0; y < region.h; y++) {
        at.push((region.y + y) * w + x + Math.round(ASH.sway * Math.sin(y / 23 + k)));
      }
    }
    if (region.kind == 'fall' || region.kind == 'rain') {
      return { region, at: Int32Array.from(at) };
    }
    for (let y = Math.max(0, region.y); y < Math.min(h, region.y + region.h); y++) {
      for (let x = Math.max(0, region.x); x < Math.min(w, region.x + region.w); x++) {
        if (pick(y * w + x)) {
          at.push(y * w + x);
        }
      }
    }
    return { region, at: Int32Array.from(at) };
  });
  const shade = (out: Uint8ClampedArray, i: number, f: number) => {
    out[i * 4] = base[i * 4] * f;
    out[i * 4 + 1] = base[i * 4 + 1] * f;
    out[i * 4 + 2] = base[i * 4 + 2] * f;
  };
  /** The pixels the last frame's rain wet, dried before the next. */
  let wet: number[] = [];
  return {
    count: new Set(layers.flatMap(l => [...l.at])).size,
    step(t, out) {
      for (const i of wet) {
        shade(out, i, 1);
      }
      wet = [];
      for (const { region: r, at } of layers) {
        if (r.kind == 'crowd') {
          const tick = Math.floor(t * CROWD.rate);
          // One draw a block and tick, kept from pixel to pixel along a row.
          let key = -1;
          let up = 0;
          for (const i of at) {
            const x = i % w;
            const col = Math.floor(x / (CROWD.block * grain));
            const row = Math.floor((i / w - r.y) / (CROWD.row * grain));
            const own = col * 131 + row;
            if (own != key) {
              key = own;
              // A head a step down: the colour a step above.
              up = hash(key, tick + (hash(key, 7) & 3)) % CROWD.odds == 0 ? w * grain * 4 : 0;
            }
            const to = i * 4;
            out[to] = base[to - up];
            out[to + 1] = base[to - up + 1];
            out[to + 2] = base[to - up + 2];
          }
        } else if (r.kind == 'fall') {
          for (const i of at) {
            shade(out, i, 1);
          }
          for (let k = 0; k * r.h < at.length; k++) {
            const seed = hash(k, 11);
            const y = Math.floor(seed + t * (ASH.slow + (seed % ASH.spread))) % r.h;
            const i = at[k * r.h + y] * 4;
            for (let j = 0; j < 3; j++) {
              out[i + j] += (ASH.grey - out[i + j]) * ASH.light;
            }
          }
        } else if (r.kind == 'rain') {
          // Streaks that slant as the painted ones, one in two longer and nearer.
          for (let k = 0; k < Math.round((r.w * r.h) / (RAIN.each * grain * grain)); k++) {
            const near = 1 + (k & 1);
            const long = RAIN.long * near * grain;
            const fallen = (hash(k, 17) % 9973) + t * RAIN.speed * near * grain;
            const top = Math.floor(fallen % (r.h + long)) - long;
            // Another column each time it comes back to the top.
            const x0 = hash(k, Math.floor(fallen / (r.h + long))) % r.w;
            for (let y = Math.max(0, top); y < Math.min(r.h, top + long); y++) {
              const x = (x0 + r.w - (Math.floor(y * RAIN.slant) % r.w)) % r.w;
              const i = (r.y + y) * w + r.x + x;
              wet.push(i);
              for (let c = 0; c < 3; c++) {
                out[i * 4 + c] += (RAIN.colour[c] - out[i * 4 + c]) * RAIN.light * near;
              }
            }
          }
        } else if (r.kind == 'flash') {
          const beat = Math.floor(t / FLASH.every);
          const since = t - beat * FLASH.every - (hash(beat, 5) % 100) * FLASH.late;
          // Two strokes, the second weaker and fading, as lightning flutters.
          const again = since - 2 * FLASH.stroke;
          const lit =
            since < 0
              ? 0
              : since < FLASH.stroke
                ? 1
                : again < 0
                  ? 0.2
                  : Math.max(0, 0.7 - again / FLASH.fade);
          for (const i of at) {
            shade(out, i, 1 + FLASH.gain * lit * roundness(r, i % w, Math.floor(i / w)));
          }
        } else if (r.kind == 'glow' || r.kind == 'pulse') {
          const k = (2 * Math.PI) / PERIOD[r.kind];
          for (const i of at) {
            // A glow's wave runs along the beams; a pulse breathes as one, rising up the gate.
            const phase = r.kind == 'glow' ? (((i % w) + i / w) * 0.06) / grain : (i / w) * 0.012;
            const wave = Math.sin(t * k - phase);
            // A round one only brightens: dimmed, a yellow sky turns to a green ring round its sun.
            const swing = r.round
              ? roundness(r, i % w, Math.floor(i / w)) * (0.5 + wave / 2)
              : r.lift
                ? 0.5 + wave / 2
                : wave;
            if (r.pale) {
              for (let j = i * 4; j < i * 4 + 3; j++) {
                out[j] = base[j] + (255 - base[j]) * PALE * swing;
              }
            } else {
              shade(out, i, 1 + SWING[r.kind] * swing);
            }
          }
        } else if (r.kind == 'flicker') {
          const tick = Math.floor(t * 12);
          const n = Math.sin(t * 13) * 0.6 + Math.sin(t * 29 + 1.3) * 0.4;
          for (const i of at) {
            // The flame's tip flickers most; a few pixels go out a frame.
            const up = 1 - (Math.floor(i / w) - r.y) / r.h;
            const grain = hash(i, tick) % 9 == 0 ? -0.25 : 0;
            const f = 1 + SWING.flicker * n * (0.4 + up) + grain * up;
            shade(out, i, f);
            if (r.ember) {
              // The red keeps most of its light when it dims, the green gains little when it brightens.
              const [channel, share] = f < 1 ? [0, EMBER.red] : [1, EMBER.green];
              out[i * 4 + channel] = base[i * 4 + channel] * (1 + (f - 1) * share);
            }
          }
        } else {
          const span = r.h + SCAN.half * 4;
          const line = r.y - SCAN.half * 2 + ((t * SCAN.speed) % span);
          const tick = Math.floor(t * 10);
          for (const i of at) {
            const near = Math.max(0, 1 - Math.abs(Math.floor(i / w) - line) / SCAN.half);
            const grain = hash(i, tick) % 11 == 0 ? -0.12 : 0;
            shade(out, i, 1 + SWING.scan * near + grain);
          }
        }
      }
    },
  };
};
