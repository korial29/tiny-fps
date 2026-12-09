// A GIF89a encoder in plain JS: one global 256-colour palette (median cut over a 5-bit histogram of
// every frame), LZW with variable code sizes, looping, centisecond delays. No dependencies.

/** Median cut of the frames' colours (5 bits a channel) into at most 256: a Uint8Array of r, g, b. */
const palette = frames => {
  const hist = new Uint32Array(32768);
  for (const { data } of frames) {
    for (let i = 0; i < data.length; i += 4) {
      hist[((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3)]++;
    }
  }
  const keys = [];
  hist.forEach((n, k) => n && keys.push(k));
  const chan = (k, c) => (k >> (10 - 5 * c)) & 31;
  const boxes = [keys];
  while (boxes.length < 256) {
    // The box with the widest spread of colour, weighted by its pixels, is cut at its median.
    let [best, bestScore, bestC] = [-1, 0, 0];
    boxes.forEach((b, i) => {
      if (b.length < 2) {
        return;
      }
      for (let c = 0; c < 3; c++) {
        // A loop, not a spread: a busy picture has more colours than a call takes arguments.
        let [lo, hi] = [Infinity, -Infinity];
        for (const k of b) {
          const v = chan(k, c);
          [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
        }
        const score = (hi - lo) * b.reduce((n, k) => n + hist[k], 0);
        if (score > bestScore) {
          [best, bestScore, bestC] = [i, score, c];
        }
      }
    });
    if (best < 0) {
      break;
    }
    const b = boxes[best].sort((x, y) => chan(x, bestC) - chan(y, bestC));
    const half = b.reduce((n, k) => n + hist[k], 0) / 2;
    let [acc, cut] = [0, 1];
    for (let i = 0; i < b.length - 1; i++) {
      acc += hist[b[i]];
      cut = i + 1;
      if (acc >= half) {
        break;
      }
    }
    boxes.splice(best, 1, b.slice(0, cut), b.slice(cut));
  }
  const out = new Uint8Array(768);
  boxes.forEach((b, i) => {
    const total = b.reduce((n, k) => n + hist[k], 0) || 1;
    for (let c = 0; c < 3; c++) {
      const v = Math.round(b.reduce((n, k) => n + chan(k, c) * hist[k], 0) / total);
      out[i * 3 + c] = (v << 3) | (v >> 2);
    }
  });
  return out;
};

/** The palette index for each 5-bit colour: the nearest palette entry. */
const lookup = pal => {
  const map = new Uint8Array(32768);
  const n = pal.length / 3;
  for (let k = 0; k < 32768; k++) {
    const [r, g, b] = [(k >> 10) << 3, ((k >> 5) & 31) << 3, (k & 31) << 3];
    let [best, bd] = [0, Infinity];
    for (let i = 0; i < n; i++) {
      const d = (pal[i * 3] - r) ** 2 + (pal[i * 3 + 1] - g) ** 2 + (pal[i * 3 + 2] - b) ** 2;
      if (d < bd) {
        [best, bd] = [i, d];
      }
    }
    map[k] = best;
  }
  return map;
};

/** LZW-compresses palette indices into GIF data sub-blocks (min code size 8). */
export const lzw = indices => {
  const [clear, eoi] = [256, 257];
  const bytes = [];
  let [bits, nbits] = [0, 0];
  let [size, next] = [9, 258];
  let dict = new Map();
  const emit = code => {
    bits |= code << nbits;
    nbits += size;
    while (nbits >= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
      nbits -= 8;
    }
  };
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const key = (prefix << 8) | indices[i];
    const code = dict.get(key);
    if (code !== undefined) {
      prefix = code;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(clear);
      [size, next] = [9, 258];
      dict = new Map();
    } else {
      if (next >= 1 << size) {
        size++;
      }
      dict.set(key, next++);
    }
    prefix = indices[i];
  }
  emit(prefix);
  emit(eoi);
  if (nbits) {
    bytes.push(bits & 255);
  }
  const blocks = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const part = bytes.slice(i, i + 255);
    blocks.push(part.length, ...part);
  }
  return blocks;
};

/** Encodes RGBA frames (all `w` x `h`) with `delays` in centiseconds into a looping GIF Buffer. */
export const encodeGif = (frames, delays) => {
  const { w, h } = frames[0];
  const pal = palette(frames);
  const map = lookup(pal);
  const out = [
    ...Buffer.from('GIF89a'),
    w & 255,
    w >> 8,
    h & 255,
    h >> 8,
    0xf7,
    0,
    0,
    ...pal,
    // Loop forever.
    ...[0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0],
  ];
  frames.forEach((f, n) => {
    const idx = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      idx[i] =
        map[
          ((f.data[i * 4] >> 3) << 10) | ((f.data[i * 4 + 1] >> 3) << 5) | (f.data[i * 4 + 2] >> 3)
        ];
    }
    const d = delays[n];
    out.push(0x21, 0xf9, 4, 4, d & 255, d >> 8, 0, 0);
    out.push(0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 8);
    // Pushed byte by byte: a busy frame's data is more than a call takes arguments.
    for (const b of lzw(idx)) {
      out.push(b);
    }
    out.push(0);
  });
  out.push(0x3b);
  return Buffer.from(out);
};

/**
 * Which of `n` frames shot at `fps` a GIF shows, and for how long, at `speed` (1 real time, 0.25 a
 * quarter). GIF delays are whole centiseconds and browsers read under 2 as 10, so a frame shorter
 * than 2 cs (60 fps at real speed) is not possible: the sequence is then sampled at 50 fps.
 * Returns [{ src, delay }].
 */
export const planGif = (n, fps, speed) => {
  const per = 100 / fps / speed;
  const plan = [];
  if (per >= 2) {
    for (let i = 0; i < n; i++) {
      plan.push({ src: i, delay: Math.round((i + 1) * per) - Math.round(i * per) });
    }
  } else {
    for (let k = 0; k * 2 < n * per; k++) {
      plan.push({ src: Math.min(n - 1, Math.floor((k * 2) / per)), delay: 2 });
    }
  }
  return plan;
};
