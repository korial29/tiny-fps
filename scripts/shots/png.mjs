// A minimal PNG codec on node:zlib: 8-bit RGB or RGBA, no interlace. Images are
// { w, h, data } with data an RGBA Uint8Array. Also the few pixel operations the sheets need.
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const chunk = (type, body) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
};

/** Encodes an RGBA image as a PNG (filter 0 on every row). */
export const encodePng = ({ w, h, data }) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

/** Decodes an 8-bit RGB or RGBA PNG into an RGBA image. */
export const decodePng = buf => {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) {
    throw new Error('not a PNG');
  }
  let [w, h, channels] = [0, 0, 0];
  const idat = [];
  for (let at = 8; at < buf.length;) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString('latin1', at + 4, at + 8);
    const body = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      [w, h] = [body.readUInt32BE(0), body.readUInt32BE(4)];
      const [depth, color, , , interlace] = body.subarray(8, 13);
      if (depth !== 8 || (color !== 2 && color !== 6) || interlace) {
        throw new Error(
          `unsupported PNG (depth ${depth}, colour ${color}, interlace ${interlace})`,
        );
      }
      channels = color === 6 ? 4 : 3;
    } else if (type === 'IDAT') {
      idat.push(body);
    }
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * channels;
  const rows = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? rows[y * stride + i - channels] : 0;
      const b = y ? rows[(y - 1) * stride + i] : 0;
      const c = y && i >= channels ? rows[(y - 1) * stride + i - channels] : 0;
      let add = 0;
      if (filter === 1) {
        add = a;
      } else if (filter === 2) {
        add = b;
      } else if (filter === 3) {
        add = (a + b) >> 1;
      } else if (filter === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      rows[y * stride + i] = (src[i] + add) & 255;
    }
  }
  if (channels === 4) {
    return { w, h, data: new Uint8Array(rows) };
  }
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data.set(rows.subarray(i * 3, i * 3 + 3), i * 4);
    data[i * 4 + 3] = 255;
  }
  return { w, h, data };
};

/** A blank image of one colour. */
export const blank = (w, h, [r, g, b] = [0, 0, 0]) => {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data.set([r, g, b, 255], i * 4);
  }
  return { w, h, data };
};

/** Scales an image to `w` x `h` by averaging the source pixels each one covers (down) or copying (up). */
export const resize = (img, w, h) => {
  if (img.w === w && img.h === h) {
    return img;
  }
  const out = new Uint8Array(w * h * 4);
  const [sx, sy] = [img.w / w, img.h / h];
  for (let y = 0; y < h; y++) {
    const [y0, y1] = [
      Math.floor(y * sy),
      Math.max(Math.ceil((y + 1) * sy), Math.floor(y * sy) + 1),
    ];
    for (let x = 0; x < w; x++) {
      const [x0, x1] = [
        Math.floor(x * sx),
        Math.max(Math.ceil((x + 1) * sx), Math.floor(x * sx) + 1),
      ];
      const sum = [0, 0, 0, 0];
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const k = (Math.min(j, img.h - 1) * img.w + Math.min(i, img.w - 1)) * 4;
          sum[0] += img.data[k];
          sum[1] += img.data[k + 1];
          sum[2] += img.data[k + 2];
          sum[3] += img.data[k + 3];
        }
      }
      const n = (y1 - y0) * (x1 - x0);
      out.set(
        sum.map(s => Math.round(s / n)),
        (y * w + x) * 4,
      );
    }
  }
  return { w, h, data: out };
};

/** Copies `src` into `dst` with its top left corner at (x, y), clipped. */
export const paste = (dst, src, x, y) => {
  for (let j = 0; j < src.h; j++) {
    if (y + j < 0 || y + j >= dst.h) {
      continue;
    }
    for (let i = 0; i < src.w; i++) {
      if (x + i >= 0 && x + i < dst.w) {
        const [a, b] = [((y + j) * dst.w + x + i) * 4, (j * src.w + i) * 4];
        dst.data.set(src.data.subarray(b, b + 4), a);
      }
    }
  }
};

/**
 * The part of `img` at `box` ([x, y, w, h], fractions of the frame, 0-1), scaled up to the frame's
 * size with its aspect kept (centred on black, so a hand stays a hand), as one cell of a sheet.
 */
export const crop = (img, box) => {
  const [x, y, w, h] = box;
  const px = Math.max(0, Math.min(img.w - 1, Math.round(x * img.w)));
  const py = Math.max(0, Math.min(img.h - 1, Math.round(y * img.h)));
  const cw = Math.max(1, Math.min(img.w - px, Math.round(w * img.w)));
  const ch = Math.max(1, Math.min(img.h - py, Math.round(h * img.h)));
  const part = blank(cw, ch);
  for (let j = 0; j < ch; j++) {
    const from = ((py + j) * img.w + px) * 4;
    part.data.set(img.data.subarray(from, from + cw * 4), j * cw * 4);
  }
  const k = Math.min(img.w / cw, img.h / ch);
  const [tw, th] = [Math.max(1, Math.round(cw * k)), Math.max(1, Math.round(ch * k))];
  const out = blank(img.w, img.h);
  paste(out, resize(part, tw, th), Math.floor((img.w - tw) / 2), Math.floor((img.h - th) / 2));
  return out;
};

/**
 * `img` with `over` blended on top at `alpha` (0-1), `over` scaled to `box` ([x, y, w, h], fractions
 * of the frame; default the whole frame). Returns a new image; `over`'s own alpha channel counts too.
 */
export const overlay = (img, over, alpha = 0.4, box = [0, 0, 1, 1]) => {
  const [bx, by] = [Math.round(box[0] * img.w), Math.round(box[1] * img.h)];
  const [bw, bh] = [
    Math.max(1, Math.round(box[2] * img.w)),
    Math.max(1, Math.round(box[3] * img.h)),
  ];
  const o = resize(over, bw, bh);
  const out = { w: img.w, h: img.h, data: Uint8Array.from(img.data) };
  for (let j = 0; j < bh; j++) {
    for (let i = 0; i < bw; i++) {
      const [x, y] = [bx + i, by + j];
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) {
        continue;
      }
      const [a, b] = [(y * img.w + x) * 4, (j * bw + i) * 4];
      const k = alpha * (o.data[b + 3] / 255);
      for (let c = 0; c < 3; c++) {
        out.data[a + c] = Math.round(img.data[a + c] * (1 - k) + o.data[b + c] * k);
      }
    }
  }
  return out;
};

/** Parses `x,y,w,h` (fractions 0-1) as a box; throws on anything else. */
export const parseBox = (text, flag) => {
  const box = text.split(',').map(Number);
  if (
    box.length !== 4 ||
    box.some(v => !Number.isFinite(v) || v < 0 || v > 1) ||
    !box[2] ||
    !box[3]
  ) {
    throw new Error(`--${flag} wants x,y,w,h as fractions of the frame (0-1), not ${text}`);
  }
  return box;
};

/**
 * Resolves `--crop`: a name of the target's `crops` (see cameras/model.mjs) or `x,y,w,h`. Throws,
 * naming the valid crops, on an unknown name, and on a box out of 0-1 or of no area.
 */
export const parseCrop = (text, crops = {}) => {
  const names = Object.keys(crops);
  const valid = `${names.length ? names.join(', ') : 'none for this target'}, or x,y,w,h`;
  if (/^[a-z]+$/i.test(text)) {
    if (!crops[text]) {
      throw new Error(`unknown crop ${text}; valid crops: ${valid}`);
    }
    return crops[text];
  }
  try {
    return parseBox(text, 'crop');
  } catch (e) {
    throw new Error(`${e.message}; valid crops: ${valid}`);
  }
};

/**
 * Throws, before any render, when `text` is a named crop and one of `cams` is not among `fitting`
 * (the cameras the names were measured on): a named box on another camera crops the wrong part
 * without a word. Numbers (x,y,w,h) fit every camera.
 */
export const checkCropCams = (text, cams, fitting) => {
  if (!/^[a-z]+$/i.test(text)) {
    return;
  }
  const bad = cams.filter(c => !fitting.includes(c));
  if (bad.length) {
    throw new Error(
      `the named crop ${text} does not fit camera ${bad.join(', ')} (named crops fit ${fitting.join(', ')}); use x,y,w,h fractions of the frame`,
    );
  }
};
