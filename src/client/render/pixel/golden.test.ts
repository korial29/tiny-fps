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
    expect([hash(EDGES_FRAG), hash(UPSCALE_FRAG)]).toEqual([
      'f0db25d4b6d5859c',
      '30569ba21210f0eb',
    ]);
  });
  // Re-hashed 2026-12-18 for the champion's `Au` gold uniform (declared in every body shader; the
  // gold is 0 for everyone else, so the picture is unchanged).
  it('keeps its scene twins', () => {
    const sources = [frag(highline()), LEAVES, flatFrag(FLAT_PIECES)];
    const maps = [MAPS.highline, MAPS.landfall, MAPS.seraphfall];
    expect(sources.flatMap(f => maps.map(m => hash(twin(bands(f, m)))))).toEqual([
      'ff274b0d24b7566a',
      'ff274b0d24b7566a',
      '70fe04122ee0c88e',
      '1dee583eb8bde5ef',
      '1dee583eb8bde5ef',
      '1dee583eb8bde5ef',
      '8af957e7d9d0fd94',
      '8af957e7d9d0fd94',
      '8af957e7d9d0fd94',
    ]);
  });
});
