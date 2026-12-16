// Draws the conquest map: the still world, the territories' colours (a layer repainted only when
// an owner changes, or a territory's colour spreads), and on top each frame the links, the
// crests, the palace's lock, the flashing targets, the replay's arrows and icons.
import {
  CAPITAL,
  FACTION_COLOURS,
  FACTION_CRESTS,
  FACTIONS,
} from '../../../src/client/conquest/data';
import type { Cause } from '../../../src/client/conquest/types';
import { CREST_CELL, CREST_PAD, H, PAL, W } from './data';
import type { Pt } from './data';
import { CAUSE_COLOURS, ICONS } from './icons';
import { imageOf } from './pixels';
import { areas, IDS, links } from './territories';
import { overlay, paint } from './tint';
import { world } from './world';

export const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

let still: HTMLCanvasElement | undefined;

/** The world as a canvas, painted once a page. */
export const stillCanvas = (): HTMLCanvasElement => {
  if (!still) {
    still = canvasOf(W, H);
    still.getContext('2d')!.putImageData(imageOf(world().base), 0, 0);
  }
  return still;
};

/** The territories' colours: an RGBA buffer and the canvas it is put on. */
export interface Layer {
  canvas: HTMLCanvasElement;
  img: ImageData;
}

export const layerOf = (): Layer => ({ canvas: canvasOf(W, H), img: overlay() });

/** Repaints territory `i` for `owner` (or per pixel) and puts its box on the canvas. */
export const repaint = (l: Layer, i: number, owner: number | ((k: number) => number)) => {
  const a = areas();
  paint(l.img, a, i, owner);
  const b = a.boxes[i];
  l.canvas
    .getContext('2d')!
    .putImageData(l.img, 0, 0, b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
};

const highlights = new Map<number, HTMLCanvasElement>();

/** A territory's highlight, made once: its edge lit and a light hatch across it. */
const highlight = (i: number): HTMLCanvasElement => {
  let c = highlights.get(i);
  if (!c) {
    const a = areas();
    const b = a.boxes[i];
    c = canvasOf(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
    const g = c.getContext('2d')!;
    for (const k of a.cells[i]) {
      const x = k % W;
      const y = (k / W) | 0;
      const d = a.depth[k];
      if (d <= 1 || (x + y) % 4 == 0) {
        g.fillStyle = d == 0 ? PAL.lit : d == 1 ? PAL.target : PAL.hatch;
        g.fillRect(x - b.x0, y - b.y0, 1, 1);
      }
    }
    highlights.set(i, c);
  }
  return c;
};

/** Lays territory `i`'s highlight at an opacity. */
export const drawHighlight = (g: CanvasRenderingContext2D, i: number, alpha: number) => {
  const b = areas().boxes[i];
  g.globalAlpha = alpha;
  g.drawImage(highlight(i), b.x0, b.y0);
  g.globalAlpha = 1;
};

/** Plots a pixel-art figure of rows, centred on a point, each character's colour from `colours`. */
const figure = (
  g: CanvasRenderingContext2D,
  rows: readonly string[],
  cx: number,
  cy: number,
  colours: Record<string, string>,
) => {
  const x0 = Math.round(cx - rows[0].length / 2);
  const y0 = Math.round(cy - rows.length / 2);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = colours[row[i]];
      if (c) {
        g.fillStyle = c;
        g.fillRect(x0 + i, y0 + j, 1, 1);
      }
    }
  });
};

const crests = new Map<string, HTMLCanvasElement>();

/**
 * A faction's crest on its plate, made once: the shield at CREST_CELL map pixels a cell on a dark
 * plate with cut corners, a capital's plate framed in light and a little larger.
 */
const crestCanvas = (f: number, capital: boolean): HTMLCanvasElement => {
  const key = `${f}${capital}`;
  let c = crests.get(key);
  if (!c) {
    const rows = FACTION_CRESTS[f];
    const col = FACTION_COLOURS[f];
    const pad = capital ? CREST_PAD + 2 : CREST_PAD;
    const w = rows[0].length * CREST_CELL + 2 * pad;
    const h = rows.length * CREST_CELL + 2 * pad;
    c = canvasOf(w + 1, h + 1);
    const g = c.getContext('2d')!;
    const plate = (x: number, y: number, ww: number, hh: number, fill: string) => {
      g.fillStyle = fill;
      g.fillRect(x + 1, y, ww - 2, hh);
      g.fillRect(x, y + 1, ww, hh - 2);
    };
    plate(1, 1, w, h, PAL.shadow);
    if (capital) {
      plate(0, 0, w, h, PAL.outline);
      plate(1, 1, w - 2, h - 2, PAL.frame);
      plate(2, 2, w - 4, h - 4, PAL.plate);
    } else {
      plate(0, 0, w, h, PAL.plate);
    }
    const colours: Record<string, string> = {
      k: PAL.outline,
      M: col.main,
      L: col.light,
      D: col.dark,
    };
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (colours[row[i]]) {
          g.fillStyle = colours[row[i]];
          g.fillRect(pad + i * CREST_CELL, pad + j * CREST_CELL, CREST_CELL, CREST_CELL);
        }
      }
    });
    crests.set(key, c);
  }
  return c;
};

/** The height of a crest's plate above its centre: a cause's icon goes above it. */
export const crestTop = (capital: boolean): number =>
  Math.ceil((12 * CREST_CELL) / 2) + CREST_PAD + (capital ? 2 : 0);

/** The crest of each territory's owner on it, the capitals' framed; none on neutral ground. */
export const drawCrests = (g: CanvasRenderingContext2D, owners: Record<string, number>) => {
  const a = areas();
  const capitals = new Set(FACTIONS.map(f => CAPITAL[f]));
  IDS.forEach((id, i) => {
    const f = owners[id];
    if (!FACTION_CRESTS[f]) {
      return;
    }
    const c = crestCanvas(f, capitals.has(id));
    const p = a.anchors[i];
    g.drawImage(c, Math.round(p.x - (c.width - 1) / 2), Math.round(p.y - (c.height - 1) / 2));
  });
};

/** A cause's icon on its badge: dark, rimmed in the cause's colour, 11 x 11. */
export const drawIcon = (g: CanvasRenderingContext2D, cause: Cause | 'lock', at: Pt) => {
  const rim = CAUSE_COLOURS[cause];
  const x = Math.round(at.x) - 5;
  const y = Math.round(at.y) - 5;
  g.fillStyle = PAL.outline;
  g.fillRect(x + 1, y, 9, 11);
  g.fillRect(x, y + 1, 11, 9);
  g.fillStyle = rim;
  g.fillRect(x + 2, y + 1, 7, 1);
  g.fillRect(x + 2, y + 9, 7, 1);
  g.fillRect(x + 1, y + 2, 1, 7);
  g.fillRect(x + 9, y + 2, 1, 7);
  figure(g, ICONS[cause], x + 5.5, y + 5.5, { w: PAL.lit, a: rim, k: PAL.outline });
};

/** The links between territories that share no border: dotted routes, the dots creeping along. */
export const drawLinks = (g: CanvasRenderingContext2D, t: number) => {
  for (const l of links()) {
    const dx = l.to.x - l.from.x;
    const dy = l.to.y - l.from.y;
    const len = Math.hypot(dx, dy);
    const shift = (t * 6) % 5;
    for (let d = shift + 3; d < len - 3; d += 5) {
      const x = Math.round(l.from.x + (dx * d) / len);
      const y = Math.round(l.from.y + (dy * d) / len);
      g.fillStyle = PAL.outline;
      g.fillRect(x - 1, y - 1, 3, 3);
      g.fillStyle = PAL.route;
      g.fillRect(x, y, 1, 1);
    }
    for (const end of [l.from, l.to]) {
      g.fillStyle = PAL.outline;
      g.fillRect(end.x - 2, end.y - 2, 5, 5);
      g.fillStyle = PAL.route;
      g.fillRect(end.x - 1, end.y - 1, 3, 3);
      g.fillStyle = PAL.outline;
      g.fillRect(end.x, end.y, 1, 1);
    }
  }
};

/** The palace: its lock while the conquest goes on, lit and flashing once every territory is held. */
export const drawPalace = (g: CanvasRenderingContext2D, open: boolean, alpha: number) => {
  const i = IDS.length - 1;
  if (open) {
    drawHighlight(g, i, alpha);
  } else {
    drawIcon(g, 'lock', areas().anchors[i]);
  }
};

/**
 * An arrow from one point towards another, `k` of the way, 2 pixels thick in a colour with a
 * dark outline, its head at the tip.
 */
export const drawArrow = (
  g: CanvasRenderingContext2D,
  from: Pt,
  to: Pt,
  k: number,
  colour: string,
) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1 || k <= 0) {
    return;
  }
  const ux = dx / len;
  const uy = dy / len;
  // Stop short of the target's icon.
  const reach = Math.max(0, len - 9) * k;
  const tip = { x: from.x + ux * reach, y: from.y + uy * reach };
  const head = (fill: string, grow: number) => {
    g.fillStyle = fill;
    // A point at the tip, widening back to its base 6 pixels behind.
    for (let s = -grow; s <= 6 + grow; s += 0.5) {
      const w = Math.max(0, (s + grow) * 0.6);
      for (let q = -w; q <= w; q += 0.5) {
        g.fillRect(Math.round(tip.x - ux * s - uy * q), Math.round(tip.y - uy * s + ux * q), 1, 1);
      }
    }
  };
  const shaft = (fill: string, r: number) => {
    g.fillStyle = fill;
    for (let d = 0; d <= reach - 4; d += 0.5) {
      const x = Math.round(from.x + ux * d);
      const y = Math.round(from.y + uy * d);
      g.fillRect(x - r, y - r, 2 * r + 1, 2 * r + 1);
    }
  };
  shaft(PAL.outline, 2);
  head(PAL.outline, 1.5);
  shaft(colour, 1);
  head(colour, 0);
};
