import { describe, expect, it, vi } from 'vitest';
import type * as Glove from '../body/glove';
import type * as Pose from '../skin/pose';

const seen = vi.hoisted(() => ({ plain: 0, calls: 0 }));

// A plain array through these hot builders leaves their loops megamorphic for the whole match
// (the own hands took 30 times longer); the static decor must draw through a Verts.
vi.mock('../body/glove', async importOriginal => {
  const m = await importOriginal<typeof Glove>();
  const hand = ((out: unknown, ...rest: unknown[]) => {
    seen.calls++;
    if (Array.isArray(out)) {
      seen.plain++;
    }
    return (m.hand as (...a: unknown[]) => unknown)(out, ...rest);
  }) as typeof m.hand;
  return { ...m, hand };
});
vi.mock('../skin/pose', async importOriginal => {
  const m = await importOriginal<typeof Pose>();
  const skin = ((out: unknown, ...rest: unknown[]) => {
    seen.calls++;
    if (Array.isArray(out)) {
      seen.plain++;
    }
    return (m.skin as (...a: unknown[]) => unknown)(out, ...rest);
  }) as typeof m.skin;
  return { ...m, skin };
});

import { corpse } from '../bunker/corpse';
import { o } from './common';
import { captain } from './pilot';

describe('the static decor figures', () => {
  it('never hand a plain array to the frame builders', () => {
    const before = o.length;
    captain(98.36, 3, 1);
    expect(o.length).toBeGreaterThan(before);
    const c: number[] = [];
    corpse(c);
    expect(c.length).toBeGreaterThan(0);
    expect(seen.calls).toBeGreaterThan(0);
    expect(seen.plain).toBe(0);
  });
});
