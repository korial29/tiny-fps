// The pixel mode's shaders as they were before the comic mode (the user, 2026-12-17: the pixel
// mode unchanged byte for byte): the sources of its lines, its scale-up and its scene twins hashed.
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
    expect([hash(EDGES_FRAG), hash(UPSCALE_FRAG)]).toEqual([
      'eb4ff5f533a538d8',
      '966cf10e77a77c61',
    ]);
  });
  it('keeps its scene twins', () => {
    const sources = [frag(highline()), LEAVES, flatFrag(FLAT_PIECES)];
    const maps = [MAPS.highline, MAPS.landfall, MAPS.seraphfall];
    expect(sources.flatMap(f => maps.map(m => hash(twin(bands(f, m)))))).toEqual([
      'd56d59b6c902c5b1',
      'd56d59b6c902c5b1',
      '825d619b55d5abfb',
      '6e55051e78f9cc1f',
      '6e55051e78f9cc1f',
      '6e55051e78f9cc1f',
      'd8431755afca0d0d',
      'd8431755afca0d0d',
      'd8431755afca0d0d',
    ]);
  });
});
