import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodePng } from './png.mjs';

// Pixel difference between two renders: the share of pixels whose largest channel moved by more
// than `threshold` (0-255). A size change counts as 100 %.

/** The percentage of changed pixels, 0 to 100. */
export const diffPercent = (a, b, threshold = 8) => {
  if (a.w !== b.w || a.h !== b.h) {
    return 100;
  }
  let changed = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    const k = i * 4;
    const d = Math.max(
      Math.abs(a.data[k] - b.data[k]),
      Math.abs(a.data[k + 1] - b.data[k + 1]),
      Math.abs(a.data[k + 2] - b.data[k + 2]),
    );
    if (d > threshold) {
      changed++;
    }
  }
  return (changed / (a.w * a.h)) * 100;
};

/**
 * Compares each camera's PNG in folder `a` with the one in folder `b`; returns the lines to print.
 * A camera at 0 % reads "unchanged, skip" (nothing to look at there).
 */
export const diffDirs = (a, b, names, threshold = 8) =>
  names.map(cam => {
    const [fa, fb] = [join(a, `${cam}.png`), join(b, `${cam}.png`)];
    if (!existsSync(fa) || !existsSync(fb)) {
      return `${cam}: not in both runs`;
    }
    const pct = diffPercent(decodePng(readFileSync(fa)), decodePng(readFileSync(fb)), threshold);
    return pct === 0
      ? `${cam}: 0.00 % changed, unchanged, skip`
      : `${cam}: ${pct.toFixed(2)} % changed (threshold ${threshold})`;
  });
