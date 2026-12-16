// How a generated Highline's buildings look, with Highline's kit (highline/brushes.ts): glass,
// painted or concrete faces and roofs drawn a building, the high route painted as the Spine,
// and the camp's tower in its team's colour, banners down its free faces as the Red Spire's.
// No DOM, no Node API.
import { pad, roof } from '../../highline/brushes';
import { RED } from '../../highline/constants';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import type { Draw } from '../random';
import { BANNER_L, BANNER_T, BANNER_W, HIGH } from './data';
import type { Palette } from './data';
import type { Block } from './types';

/** A building of red's half (not the plaza) as its brush, in its materials. */
export const building = (d: Draw, b: Block, palette: Palette): Brush => {
  const [x0, z0, x1, z1] = b.q;
  const looks = (side: number, top: number, tint: Brush['tint']): Brush => ({
    ...roof(x0, z0, x1, z1, b.h, side),
    top,
    tint,
  });
  if (b.kind === 'tower') {
    return looks(TEX.GLASS, TEX.CONCRETE, palette.glass);
  }
  // The high route: painted whole in the palette's `high`, as Highline's teal Spine, over a steel
  // deck (glass underfoot mirrors the sky): seen from afar against the glass and concrete below.
  if (b.h >= HIGH) {
    return looks(TEX.PAINT, TEX.STEEL, palette.high);
  }
  const kind = d.pick(['glass', 'paint', 'paint', 'concrete'] as const);
  return kind === 'glass'
    ? looks(TEX.GLASS, TEX.CONCRETE, palette.glass)
    : kind === 'paint'
      ? looks(TEX.PAINT, d.pick([TEX.PAINT, TEX.CONCRETE]), d.pick(palette.paints))
      : looks(TEX.CONCRETE, TEX.CONCRETE, d.pick(palette.facades));
};

/** Metres a banner keeps from any other brush across: no slot a body would stand stuck in. */
const ROOM = 1;

/** Whether `b`, ROOM wider each way across, overlaps `a`. */
const near = (a: Brush, b: Brush) =>
  [0, 1, 2].every(k => {
    const r = k === 1 ? 0 : ROOM;
    return a.min[k] < b.max[k] + r && b.min[k] - r < a.max[k];
  });

/**
 * The camp's banners in the team's colour, down the tower's faces from under its parapet, on each
 * face toward the map where no crossing, wall or roof stands in the street (its back is the map's end).
 */
/** `around`: every brush of the half but the tower's own. */
export const banners = (tower: Block, around: Brush[]): Brush[] => {
  const [x0, z0, x1, z1] = tower.q;
  const [y0, y1] = [tower.h - 0.6 - BANNER_L, tower.h - 0.6];
  const [xm, zm] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const w = BANNER_W / 2;
  const t = BANNER_T;
  return [
    pad(xm - w, y0, z0 - t, xm + w, y1, z0, RED),
    pad(x0 - t, y0, zm - w, x0, y1, zm + w, RED),
    pad(x1, y0, zm - w, x1 + t, y1, zm + w, RED),
  ].filter(b => !around.some(a => near(a, b)));
};
