import { describe, expect, it } from 'vitest';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { BEACH } from '../../shared/beach/level';
import type { Snapshot } from '../../shared/types';
import { build } from '../../shared/world';
import { ctfOf } from './ctf';

const lists = (w: ReturnType<typeof build>) => ({
  bases: w.def.teams.map(t => t.base),
  racks: [],
  blades: [],
  rails: [],
  rifles: [],
});
const snap = { flags: [], packs: [] } as unknown as Snapshot;

describe('ctfOf', () => {
  it('draws no base pad on the landing, which has no flag (the user, 2026-12-21)', () => {
    const w = build(BEACHHEAD);
    expect(ctfOf(w, snap, () => undefined, lists(w), 'gear').bases).toEqual([]);
  });
  it('keeps both bases on a flag map', () => {
    const w = build(BEACH);
    expect(ctfOf(w, snap, () => undefined, lists(w), 'gear').bases).toHaveLength(2);
  });
});
