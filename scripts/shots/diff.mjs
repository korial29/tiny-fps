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
