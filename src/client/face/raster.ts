/**
 * Drawing a face finer than the 24 by 29 design (the Hunter and the xenomorph at 36 by 44, the
 * user, 2026-12-20): shapes placed in the design's coordinates (a pixel's centre at its integer
 * index) and rasterised at `s` pixels a design pixel into a w by h sprite of palette indices.
 */
export const raster = (w: number, h: number, s: number) => {
  const p = new Uint8Array(w * h);
  /** A pixel's centre in the design's coordinates. */
  const at = (i: number) => (i + 0.5) / s - 0.5;
  /** The pixel of design coordinate v. */
  const pix = (v: number) => Math.trunc((v + 0.5) * s);
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && x < w && y >= 0 && y < h) {
      p[y * w + x] = c;
    }
  };
  /** Each pixel near the design's box [x0, x1] by [y0, y1], a pixel of margin round it: fn(pixel x, y, design X, Y). */
  const each = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    fn: (px: number, py: number, X: number, Y: number) => void,
  ) => {
    for (let py = Math.max(0, pix(y0) - 1); py < Math.min(h, pix(y1) + 2); py++) {
      for (let px = Math.max(0, pix(x0) - 1); px < Math.min(w, pix(x1) + 2); px++) {
        fn(px, py, at(px), at(py));
      }
    }
  };
  /** The design's box of bw by bh design pixels from (x, y). */
  const box = (x: number, y: number, bw: number, bh: number, c: number) =>
    each(x - 0.5, y - 0.5, x + bw - 0.5, y + bh - 0.5, (px, py, X, Y) => {
      if (X >= x - 0.5 && X < x + bw - 0.5 && Y >= y - 0.5 && Y < y + bh - 0.5) {
        p[py * w + px] = c;
      }
    });
  /** An ellipse, its colour c or c(the colour under it). */
  const ell = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    c: number | ((o: number) => number),
  ) =>
    each(cx - rx, cy - ry, cx + rx, cy + ry, (px, py, X, Y) => {
      if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1) {
        const i = py * w + px;
        p[i] = typeof c == 'number' ? c : c(p[i]);
      }
    });
  /** A line from (x0, y0) to (x1, y1), lw pixels wide; one pixel wide, walked to the nearest pixels. */
  const seg = (x0: number, y0: number, x1: number, y1: number, c: number, lw = 1) => {
    if (lw <= 1.01) {
      const steps = Math.trunc(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * s * 3) + 1;
      for (let j = 0; j <= steps; j++) {
        put(pix(x0 + ((x1 - x0) * j) / steps), pix(y0 + ((y1 - y0) * j) / steps), c);
      }
      return;
    }
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len = dx * dx + dy * dy || 1;
    each(
      Math.min(x0, x1) - 1,
      Math.min(y0, y1) - 1,
      Math.max(x0, x1) + 1,
      Math.max(y0, y1) + 1,
      (px, py, X, Y) => {
        const u = Math.max(0, Math.min(1, ((X - x0) * dx + (Y - y0) * dy) / len));
        if (Math.hypot(X - x0 - u * dx, Y - y0 - u * dy) * s < lw / 2) {
          p[py * w + px] = c;
        }
      },
    );
  };
  /** A line through the points, one segment after the other. */
  const path = (pts: readonly (readonly [number, number])[], c: number) => {
    for (let k = 1; k < pts.length; k++) {
      seg(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], c);
    }
  };
  /**
   * A pointed tooth from its root at row y0 to its tip at y1, fw design pixels wide at the root, in
   * `steps` slices: its colour c, or c(how far along it, 0 at the root).
   */
  const fang = (
    x: number,
    y0: number,
    y1: number,
    fw: number,
    c: number | ((u: number) => number),
    steps: number,
  ) => {
    for (let j = 0; j <= steps; j++) {
      const [Y, hw] = [y0 + ((y1 - y0) * j) / steps, (fw / 2) * (1 - j / steps)];
      const colour = typeof c == 'number' ? c : c(j / steps);
      each(x - fw, Math.min(y0, y1), x + fw, Math.max(y0, y1), (px, py, X, YY) => {
        if (
          Math.abs(X - x) <= Math.max(hw, 0.5 / s) &&
          Math.abs(YY - Y) <= Math.abs(y1 - y0) / steps
        ) {
          p[py * w + px] = colour;
        }
      });
    }
  };
  return { p, at, pix, put, each, box, ell, seg, path, fang };
};
