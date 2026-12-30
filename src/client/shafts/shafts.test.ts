// The light in the air: which maps show it and how, and loops the GPU can unroll.
import { describe, expect, it, vi } from 'vitest';
import type { World } from '../../shared/world';
import { createAir, hasShafts } from '../render/air';
import { SHAFTS } from '../caves/day/data';
import { STEPS, airOf } from './data';
import { BLUR, LAY, marchOf } from './glsl';

const fetched = vi.hoisted(() => vi.fn());
vi.mock('./index', () => ({ createShafts: fetched }));

const def = (d: object) => d as World['def'];

describe('light shafts (2026-12-30)', () => {
  it('are Landfall’s, Seraphfall’s, the caves’ and Tranquility’s, not Highline’s', () => {
    const on = [undefined, 'city', 'moon', 'beach', 'seraph', 'palace', 'fort', 'caves'].filter(
      scenery => hasShafts(def({ scenery })),
    );
    expect(on).toEqual(['moon', 'beach', 'seraph', 'caves']);
    // The tactics' open site has no base.
    expect(hasShafts(def({ scenery: 'moon', open: {} }))).toBe(false);
    const moon = def({ scenery: 'moon', station: { hull: [80, 560, 140], deck: 600 } });
    expect(hasShafts(moon)).toBe(true);
    // In its command room, not out on the regolith.
    expect(airOf(moon)?.box?.[0][1]).toBe(600);
  });

  it('make nothing on another map', async () => {
    const make = (scenery: string) =>
      createAir({} as never, { def: def({ scenery }) } as World, {} as never, {} as never);
    await make('city').set(true);
    await make('beach').set(false);
    expect(fetched).not.toHaveBeenCalled();
    await make('beach').set(true);
    expect(fetched).toHaveBeenCalledOnce();
    // Asked for twice, linked once.
    const air = make('beach');
    void air.set(true);
    await air.set(true);
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it('want shade on both sides under the angel alone, whose shadows are wide', () => {
    expect(airOf(def({ scenery: 'seraph' }))?.between).toBe(true);
    expect(airOf(def({ scenery: 'seraph', remains: {} }))?.between).toBeUndefined();
    expect(airOf(def({ scenery: 'beach' }))?.between).toBeUndefined();
  });

  it('loops a constant number of times', () => {
    expect(marchOf()).toContain(`i<${STEPS};`);
    for (const m of (marchOf(true, SHAFTS.slice(0, 2), true) + BLUR + LAY).matchAll(
      /for\(([^)]*)\)/g,
    )) {
      expect(m[1]).toMatch(/^int ([ij])=0;\1<\d+;\1\+\+$/);
    }
  });
});
