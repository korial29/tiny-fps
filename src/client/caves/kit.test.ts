// What only the caves play comes in their scenery's chunk (kit.ts): there before a match of theirs draws its
// first frame, and in no other.
import { describe, expect, it } from 'vitest';
import { CAVES_MAP } from '../../shared/caves/data';
import { loadCaves } from '../../shared/caves/load';
import { MAPS, mapOf } from '../../shared/maps';
import { decor } from '../render/scenery/decor';
import { createFours } from '../xeno/fours';
import { cavesKit } from './kit';

describe('the caves’ own code', () => {
  it('comes with their scenery, and a xenomorph hangs under a rock from then on alone', async () => {
    await decor(MAPS.highline);
    expect(cavesKit).toEqual({});
    expect(createFours().hang).toBeUndefined();
    await loadCaves();
    await decor(mapOf(CAVES_MAP));
    expect(Object.keys(cavesKit).sort()).toEqual([
      'createCall',
      'createCoach',
      'createDen',
      'createHang',
      'createStage',
      'readyShip',
      'rockOver',
      'warmBodies',
      'warmScenes',
    ]);
    expect(createFours().hang?.on).toBe(false);
  });
});
