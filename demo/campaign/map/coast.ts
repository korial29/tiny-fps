// Landfall's coast from above: steel obstacles on the wet sand, concrete
// bunkers in the dunes, landing craft beached in the shallows with their wakes.
import { hash, raise, rect, set, shade, tone } from './pixels';
import type { Pixels } from './pixels';
import { prism } from './relief';
import { coastY } from './terrain';
import type { Land } from './world';

/** A steel obstacle: a small cross of rails, 1 tall. */
const hedgehog = (p: Pixels, x: number, y: number) => {
  for (const [i, j] of [
    [0, 0],
    [1, 1],
    [2, 2],
    [2, 0],
    [0, 2],
  ]) {
    set(p, x + i, y + j, 'rock', i == j ? 2 : 1);
    raise(p, x + i, y + j, 1);
  }
};

/** A bunker: a squat concrete block with a dark slit facing the sea. */
const bunker = (p: Pixels, x: number, y: number) => {
  // A low concrete casemate: a rounded roof lit from the top left, a firing slit in its face.
  prism(p, x, y, 10, 5, 3, 'concrete');
  for (let i = 1; i < 9; i++) {
    tone(p, x + i, y - 3, 'concrete', 0.98);
  }
  for (let j = 0; j < 5; j++) {
    tone(p, x + 9, y - 3 + j, 'concrete', 0.5);
  }
  rect(p, x + 2, y + 3, 6, 1, 'asphalt', 0);
  set(p, x + 1, y + 3, 'concrete', 1);
};

/** A landing craft beached bow first, its ramp down, a wake of foam behind it. */
const craft = (p: Pixels, x: number, y: number) => {
  for (let j = 0; j < 12; j++) {
    for (let i = 0; i < 6; i++) {
      const hull = i == 0 || i == 5 || j == 11;
      set(p, x + i, y + j, 'concrete', hull ? (i == 0 ? 5 : 2) : 1);
      raise(p, x + i, y + j, 1);
    }
  }
  rect(p, x + 1, y - 2, 4, 2, 'concrete', 3);
  rect(p, x + 2, y + 8, 2, 2, 'concrete', 4);
  for (let j = 12; j < 20; j++) {
    for (let i = -1; i < 7; i++) {
      if (hash(x + i, y + j, 5) < 0.35 - (j - 12) * 0.04) {
        tone(p, x + i, y + j, 'foam', 0.4);
      }
    }
  }
};

export const coast = ({ p }: Land) => {
  for (let k = 0; k < 14; k++) {
    const x = 160 + k * 9 + Math.floor(hash(k, 1) * 5);
    const y = Math.round(coastY(x)) - 3 - Math.floor(hash(k, 2) * 3);
    hedgehog(p, x, y);
  }
  bunker(p, 200, 210);
  bunker(p, 274, 213);
  craft(p, 186, Math.round(coastY(188)) - 1);
  craft(p, 240, Math.round(coastY(242)) + 1);
  // Scorched sand round the beach's craters.
  for (const [cx, cy] of [
    [214, 228],
    [258, 226],
  ]) {
    for (let j = -3; j <= 3; j++) {
      for (let i = -4; i <= 4; i++) {
        if (Math.hypot(i, j * 1.3) < 3.5) {
          shade(p, cx + i, cy + j, i + j < 0 ? -2 : -1);
        }
      }
    }
  }
};
