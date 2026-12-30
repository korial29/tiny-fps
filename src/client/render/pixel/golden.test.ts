// The pixel mode's shaders as they were before the comic mode (the user, 2026-12-17: the pixel
// mode unchanged byte for byte): the sources of its lines, its scale-up and its scene twins hashed.
// Moved on purpose 2026-12-18 (the muted palette, the warm shadows and the brown ink, data.ts).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { frag } from '../shader/frag';
import { FLAT_PIECES } from '../shader/flat';
import { flatFrag } from '../detail/flat';
import { LEAVES } from '../../palms/leaves';
import highline from '../../highline/highline';
import { EDGES_FRAG } from './edges';
import { UPSCALE_FRAG } from './upscale';
import { bands } from './bands';
import { twin } from './gbuffer';

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

describe('the pixel mode, unchanged', () => {
  it('keeps the sources of its passes', () => {
    // The lines' pass changed on purpose (the user, 2026-12-18): it adds the soft ambient occlusion.
    // And 2026-12-27: how far a foe's line is two pixels wide comes in by foe (Pw), for a xeno's prey.
    // And 2026-12-29 (the user's soft light): the occlusion even, from 12 taps.
    expect([hash(EDGES_FRAG), hash(UPSCALE_FRAG)]).toEqual([
      '4ad40bc6c4ebe54a',
      '30569ba21210f0eb',
    ]);
  });
  // Re-hashed 2026-12-18 for the champion's `Au` gold uniform (declared in every body shader; the
  // gold is 0 for everyone else, so the picture is unchanged).
  // Re-hashed 2026-12-20 for the tactics view's cut-away: the body and leaves shaders gain an
  // `#ifdef CUT` block, off in every program but the map twins' (pixels checked identical).
  // Re-hashed 2026-12-21 for the skin's shadow (bands.ts SKIN_LIGHT), an `#ifdef FLESH` block on
  // skin alone in the shadow band; the lines' pass and the scale-up are the same.
  // Re-hashed 2026-12-24 for the skin's planes (bands.ts SKIN_LIGHT), the same `#ifdef FLESH` block, on
  // skin and the shaved scalp alone; the lines' pass and the scale-up are the same.
  // Re-hashed 2026-12-25 without the ninja's lacquered bands and quilting (`#ifdef NINJA`): his
  // plates of light steel are smooth.
  // Re-hashed 2026-12-27 for the xeno's prey up close (`Vk`, in the `#ifdef VISION` block alone).
  // Re-hashed 2026-12-28 for Ultra's soft regolith and stars (`#ifdef FINE`), in its own twins alone: Low,
  // Medium and High checked pixel for pixel on the four maps.
  // Re-hashed 2026-12-29 for the soft light the user chose over the 4 bands (data.ts SUN_GAIN).
  it('keeps its scene twins', () => {
    const sources = [frag(highline()), LEAVES, flatFrag(FLAT_PIECES)];
    const maps = [MAPS.highline, MAPS.landfall, MAPS.seraphfall];
    expect(sources.flatMap(f => maps.map(m => hash(twin(bands(f, m)))))).toEqual([
      'f8a9255256e51f30',
      'f8a9255256e51f30',
      '7085f1c8c276ee9c',
      'e7e5d39352cf9b21',
      'e7e5d39352cf9b21',
      'e7e5d39352cf9b21',
      'b2008139991f71bf',
      'b2008139991f71bf',
      'b2008139991f71bf',
    ]);
  });
});
