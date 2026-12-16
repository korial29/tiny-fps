// The way to the moon: the launch pad with its rocket, gantry and tanks, and the moon itself, a
// lit sphere with its seas, craters and terminator.
import { MOON, PAD } from './data';
import { dither, fbm, hash, noise, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { PAD_RECT } from './terrain';
import type { Land } from './world';

/** The light's direction, from the top left and above. */
const L = { x: -0.55, y: -0.55, z: 0.63 };

/** A sphere of radius r lit from the top left, in a material: returns nothing, sets pixels. */
const sphere = (
  p: Pixels,
  cx: number,
  cy: number,
  r: number,
  m: 'white' | 'bronze' | 'concrete',
  tall: number,
) => {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / (r + 0.3);
      if (d > 1) {
        continue;
      }
      const z = Math.sqrt(1 - d * d);
      const v = (x / (r + 0.3)) * L.x + (y / (r + 0.3)) * L.y + z * L.z;
      tone(p, cx + x, cy + y, m, v * 0.9 + 0.1);
      raise(p, cx + x, cy + y, tall);
    }
  }
};

const pad = (p: Pixels) => {
  const r = PAD_RECT;
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      const seam = (x - r.x) % 7 == 0 || (y - r.y) % 6 == 0;
      const edge =
        x == r.x || y == r.y ? 0.25 : x == r.x + r.w - 1 || y == r.y + r.h - 1 ? -0.2 : 0;
      // Scorch round the launch stand.
      const burn =
        Math.max(0, 1 - Math.hypot(x - (PAD.x - 12), y - (PAD.y - 6)) / 12) *
        (0.5 + noise(x, y, 3, 5) * 0.6);
      tone(
        p,
        x,
        y,
        'concrete',
        0.6 + edge - (seam ? 0.12 : 0) - burn * 0.6 + (hash(x, y, 3) - 0.5) * 0.08,
      );
    }
  }
  // A painted ring round the landing mark.
  for (let y = PAD.y - 10; y <= PAD.y + 10; y++) {
    for (let x = PAD.x - 10; x <= PAD.x + 10; x++) {
      if (Math.abs(Math.hypot(x - PAD.x, y - PAD.y) - 7.5) < 0.55) {
        set(p, x, y, 'light', 1);
      }
    }
  }
  // Two fuel tanks at the pad's east end, a pipe to the stand.
  sphere(p, r.x + r.w - 6, r.y + 6, 3, 'white', 4);
  sphere(p, r.x + r.w - 6, r.y + 14, 3, 'white', 4);
  for (let x = PAD.x - 10; x < r.x + r.w - 9; x++) {
    set(p, x, r.y + 10, 'steel', 2);
  }
  // The rocket standing on its stand, seen from high above and the south: a lit cylinder.
  const rx = PAD.x - 14;
  const top = PAD.y - 26;
  for (let y = top; y < PAD.y - 4; y++) {
    for (let i = 0; i < 5; i++) {
      const nose = y - top < 4;
      if (nose && Math.abs(i - 2) > (y - top) / 2 + 0.4) {
        continue;
      }
      const v = [0.85, 0.95, 0.75, 0.55, 0.3][i];
      const band = (y - top) % 9 == 5;
      tone(p, rx + i, y, nose ? 'steel' : 'white', nose ? v : band ? v - 0.35 : v);
    }
  }
  // Its shadow is cast by the stand: the rocket's height on its foot.
  for (let i = 0; i < 5; i++) {
    raise(p, rx + i, PAD.y - 5, 20);
  }
  for (const [fx, fy] of [
    [rx - 1, PAD.y - 6],
    [rx + 5, PAD.y - 6],
  ]) {
    set(p, fx, fy, 'steel', 1);
    set(p, fx, fy + 1, 'steel', 0);
  }
  // The gantry: a red lattice tower beside it.
  for (let y = top - 2; y < PAD.y - 4; y++) {
    set(p, rx + 6, y, 'steel', 1);
    set(p, rx + 8, y, 'steel', 2);
    set(p, rx + 7, y, 'steel', y % 3 == 0 ? 3 : 0);
  }
  for (let i = 0; i < 3; i++) {
    raise(p, rx + 6 + i, PAD.y - 5, 22);
  }
};

/** The moon: lit from the top left, darker seas, craters with a shaded and a lit wall. */
const moon = (p: Pixels) => {
  const { x: cx, y: cy, r } = MOON;
  const craters: [number, number, number][] = [];
  for (let k = 0; k < 26; k++) {
    const a = hash(k, 1, 7) * Math.PI * 2;
    const d = Math.sqrt(hash(k, 2, 7)) * (r - 3);
    craters.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2 + hash(k, 3, 7) ** 2 * 4.5]);
  }
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const nx = (x - cx) / (r + 0.4);
      const ny = (y - cy) / (r + 0.4);
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) {
        continue;
      }
      const nz = Math.sqrt(1 - d2);
      let v = nx * L.x + ny * L.y + nz * L.z;
      for (const [kx, ky, kr] of craters) {
        const dx = (x - kx) / kr;
        const dy = (y - ky) / kr;
        const dk = Math.hypot(dx, dy);
        if (dk < 1) {
          // Inside the bowl the wall facing the light is the far one, bottom right.
          v += 0.45 * (dx + dy) * 0.7 - 0.08;
        } else if (dk < 1.35) {
          v += 0.25 * -(dx + dy) * 0.7;
        }
      }
      const mare = fbm(x, y, 12, 9, 3) > 0.58;
      const m = mare ? 'mare' : 'moon';
      // A soft terminator: dithered into the dark side.
      const lvl = dither(Math.max(0, v) * 0.95 + 0.05, mare ? 5 : 8, x, y);
      set(p, x, y, m, lvl);
    }
  }
};

export const sky = ({ p }: Land) => {
  pad(p);
  moon(p);
};
