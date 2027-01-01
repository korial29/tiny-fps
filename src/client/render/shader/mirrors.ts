import { TEX } from '../../../shared/types';
import type { Brush } from '../../../shared/world';

export const MIRROR_BOXES = 256;

/** Metres round the eye whose boxes the mirrors reflect, and how far the eye goes before they are chosen again. */
export const MIRROR_REACH = 90;
export const MIRROR_STEP = 10;

/** Square metres of a box's largest face. */
const faceOf = ({ min, max }: Brush): number => {
  const [a, b, c] = [0, 1, 2].map(k => max[k] - min[k]);
  return Math.max(a * b, b * c, c * a);
};

/**
 * The boxes the glass and the steel reflect near (x, z): the map's solid brushes within MIRROR_REACH of it, in the plan; the
 * `most` largest of them (Decor.mirrored), in the map's order.
 */
export const mirrorBoxes = (
  brushes: readonly Brush[] = [],
  x: number,
  z: number,
  most = MIRROR_BOXES,
): Brush[] => {
  const near = brushes.filter(
    b =>
      !b.ghost &&
      Math.hypot(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[2] - z, 0, z - b.max[2])) <
        MIRROR_REACH,
  );
  if (most >= MIRROR_BOXES || near.length <= most) {
    return near.slice(0, MIRROR_BOXES);
  }
  const kept = new Set([...near].sort((a, b) => faceOf(b) - faceOf(a)).slice(0, most));
  return near.filter(b => kept.has(b));
};

/** A map that has glass or steel, so a program that mirrors the boxes (MIRROR). */
export const mirrors = (brushes: readonly Brush[] = []): boolean =>
  brushes.some(b => [b.top, b.side].some(t => t === TEX.GLASS || t === TEX.STEEL));

/**
 * The scene's fragment shader for a map and for what it draws: the moon's globe, stars, craters and
 * orbit fade only where the map has them, the ninja's cloth, boots and brushed metal only
 * where he is offered (rolesOf()). `LAND` is the map and the sky
 * (the regolith, no skin, armour, hair or chitin), `FLESH` the runners, the vehicles and the
 * effects (no regolith), `ORB` the globe alone, `DEPTH` the shadow maps' depth (a few lines: the
 * colour's registers kept every shadow map's pixels from running as many at once); with none, all of it. Left in where it never runs,
 * code still costs every pixel through the shader's registers: the moon 2.4 ms of GPU a frame on
 * Highline, the ninja's 1.9 ms on three astronauts at 3 m on the moon. `rock` is the GLSL of the
 * map's rocks under BEACH (Decor.rock: Landfall's granite, from its chunk), `glaze` that of its indoor
 * windows under MOON (Decor.glaze: Tranquility's traced reflections, from its chunk), `forest` that of
 * the forest's own layers under BEACH (Decor.forest: Landfall's burnt earth, from its chunk), `fade`
 * the pixel code of what is drawn by instance under FADE (Decor.fade: Landfall's ferns), `matter` the map's own materials, before main() (Decor.matter:
 * Seraphfall's bone, iron and feathers). `sight` adds the
 * vision's filter and its glowing prey (VISION), for a frame in a xeno's or the Hunter's
 * vision: its loop and palettes were 4.6 ms a frame on Highline with none ever drawn, 1.4 on
 * Tranquility and none on Landfall, through the registers they take from every pixel.
 */
