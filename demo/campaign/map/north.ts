// The north of the map: Seraphfall's ruins, and the dictator's palace in its volcano's crater,
// ringed by lava, lava running down the gullies away from the roads.
import { NODES } from './data';
import type { Material, Pt } from './data';
import { hash, matAt, noise, raise, set, shade, tone } from './pixels';
import type { Pixels } from './pixels';
import { prism } from './relief';
import { ruins } from './ruins';
import { blob, heightAt, offPath, VOLCANO } from './terrain';
import type { Land } from './world';

/** Lava from a vent down the steepest way, till the slope eases: the lit core and its glow. */
const flow = (p: Pixels, start: Pt, seed: number, lava: Pt[]) => {
  let { x, y } = start;
  for (let step = 0; step < 160; step++) {
    const gx = heightAt(x + 1, y) - heightAt(x - 1, y);
    const gy = heightAt(x, y + 1) - heightAt(x, y - 1);
    const g = Math.hypot(gx, gy);
    if (g < 0.002 || blob(x, y, VOLCANO, 1) > 0.92) {
      break;
    }
    const wob = (noise(x, y, 8, seed) - 0.5) * 1.2;
    x -= (gx / g) * 0.7 + wob * (gy / g) * 0.7;
    y -= (gy / g) * 0.7 - wob * (gx / g) * 0.7;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const d = Math.hypot(i, j);
        const m = matAt(p, x + i, y + j);
        if (d < 0.6) {
          tone(p, x + i, y + j, 'lava', 0.5 + hash(Math.round(x), Math.round(y), 3) * 0.35);
          lava.push({ x: Math.round(x + i), y: Math.round(y + j) });
        } else if (d < 1.5 && m != 'lava') {
          set(
            p,
            x + i,
            y + j,
            'ember',
            1 + (hash(Math.round(x + i), Math.round(y + j), 4) < 0.5 ? 1 : 0),
          );
        } else if (d < 2.3 && m != 'lava' && m != 'ember') {
          shade(p, x + i, y + j, -1);
        }
      }
    }
  }
};

/** The crater round the palace: a moat of lava, bridged where the road comes in. */
const moat = (p: Pixels, lava: Pt[]) => {
  const n = NODES[4];
  const cx = n.x;
  const cy = n.y - 26;
  for (let y = cy - 40; y <= cy + 34; y++) {
    for (let x = cx - 56; x <= cx + 56; x++) {
      const d = Math.hypot((x - cx) / 46, (y - cy) / 31);
      if (d > 1.12 || (Math.atan2(y - cy, x - cx) > 0.6 && Math.atan2(y - cy, x - cx) < 2.55)) {
        continue;
      }
      const bridge = !offPath({ x, y }, 3);
      if (d < 0.97) {
        // The crater floor: dark basalt, cracked.
        tone(p, x, y, 'ash', 0.1 + noise(x, y, 3, 41) * 0.2);
      } else if (d < 1.03) {
        if (bridge) {
          tone(p, x, y, 'stone', 0.55);
          raise(p, x, y, 1);
        } else {
          tone(p, x, y, 'lava', 0.55 + hash(x, y, 42) * 0.4);
          lava.push({ x, y });
        }
      } else if (!bridge) {
        set(p, x, y, 'ember', d < 1.07 ? 2 : 1);
      }
    }
  }
};

/**
 * The dictator's palace: a curtain wall with four towers under bronze cones, a keep under a
 * bronze dome, a lit gate with red banners either side, torches on the towers.
 */
const palace = (p: Pixels, lava: Pt[]) => {
  const n = NODES[4];
  const cx = n.x;
  const front = n.y - 10;
  const back = front - 30;
  const west = cx - 28;
  const east = cx + 26;
  // The courtyard.
  for (let y = back; y < front; y++) {
    for (let x = west; x < east; x++) {
      tone(p, x, y, 'stone', 0.4 + ((x + y) % 4 == 0 ? -0.15 : 0) + (hash(x, y, 43) - 0.5) * 0.1);
    }
  }
  const boxes: [number, number, number, number, number, Material][] = [];
  boxes.push([west, back, east - west + 2, 3, 9, 'basalt']);
  for (let y = back; y < front; y += 4) {
    boxes.push([west - 1, y, 3, 4, 9, 'basalt']);
    boxes.push([east - 1, y, 3, 4, 9, 'basalt']);
  }
  boxes.push([cx - 14, back + 7, 28, 14, 15, 'basalt']);
  for (const [x, y] of [
    [west - 4, back - 4],
    [east - 4, back - 4],
    [west - 4, front - 5],
    [east - 4, front - 5],
  ]) {
    boxes.push([x, y, 9, 9, 13, 'basalt']);
  }
  boxes.push([west, front, cx - 5 - west, 3, 9, 'basalt']);
  boxes.push([cx + 5, front, east + 2 - cx - 5, 3, 9, 'basalt']);
  boxes.push([cx - 7, front - 1, 3, 5, 13, 'basalt']);
  boxes.push([cx + 4, front - 1, 3, 5, 13, 'basalt']);
  boxes.sort((a, b) => a[1] + a[3] - (b[1] + b[3]));
  for (const [x, y, w, d, h, m] of boxes) {
    prism(p, x, y, w, d, h, m);
    if (w == 9 && d == 9) {
      // A tower: a bronze cone, a torch.
      cone(p, x + 4, y + 4 - h, 4, 6, false, 'bronze');
      set(p, x + 4, y + 4 - h, 'lava', 4);
      lava.push({ x: x + 4, y: y + 4 - h });
    } else if (h == 15) {
      cone(p, cx, y + 7 - h, 7, 8, true, 'bronze');
    }
  }
  // The gate, lit from within, under a bronze lintel.
  for (let j = 0; j < 8; j++) {
    for (let i = -4; i <= 4; i++) {
      const v = 0.95 - j * 0.07;
      tone(
        p,
        cx + i,
        front + 2 - j,
        i % 2 == 0 && j < 7 ? 'bronze' : 'light',
        i % 2 == 0 ? 0.3 : v,
      );
    }
  }
  for (let i = -5; i <= 5; i++) {
    tone(p, cx + i, front - 6, 'bronze', 0.85);
  }
  // Red banners down the front wall.
  for (const bx of [west + 5, west + 13, east - 14, east - 6]) {
    for (let j = 0; j < 7; j++) {
      set(p, bx, front - 5 + j, 'steel', j == 0 ? 3 : 2);
      set(p, bx + 1, front - 5 + j, 'steel', j == 6 ? 0 : 1);
    }
  }
};

/** A round tower's roof or the keep's dome: a disc shaded as a cone or a sphere. */
const cone = (
  p: Pixels,
  cx: number,
  cy: number,
  r: number,
  tall: number,
  dome: boolean,
  m: Material,
) => {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / (r + 0.3);
      if (d > 1) {
        continue;
      }
      const z = dome ? Math.sqrt(1 - d * d) : 1 - d;
      const v = d == 0 ? 1 : ((-x - y) / (Math.hypot(x, y) * 1.414)) * (dome ? d : 0.8) + z * 0.6;
      tone(p, cx + x, cy + y, m, v * 0.8 + 0.15);
      raise(p, cx + x, cy + y, Math.round(tall * (dome ? z : 1 - d * 0.5)));
    }
  }
};

/** Paints the ruins, the lava and the palace; returns the lava's core pixels, which flicker. */
export const north = (land: Land): Pt[] => {
  const p = land.p;
  ruins(p);
  const lava: Pt[] = [];
  // Vents round the crater's west, north and south west, so the lava runs clear of the roads.
  for (const a of [-2.75, -1.6, 2.35]) {
    const start = { x: VOLCANO.x + 4 + Math.cos(a) * 48, y: VOLCANO.y - 16 + Math.sin(a) * 32 };
    flow(p, start, Math.round(a * 100), lava);
  }
  moat(p, lava);
  palace(p, lava);
  // A dark scar of old flows on the slopes.
  for (let k = 0; k < 400; k++) {
    const x = VOLCANO.x - 70 + hash(k, 1, 77) * 140;
    const y = VOLCANO.y - 45 + hash(k, 2, 77) * 90;
    if (matAt(p, x, y) == 'ash' && noise(x, y, 5, 78) > 0.7) {
      shade(p, x, y, -1);
    }
  }
  return lava.filter((_, i) => hash(i, 11) < 0.5);
};
