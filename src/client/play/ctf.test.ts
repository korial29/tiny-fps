import { describe, expect, it } from 'vitest';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { BEACH } from '../../shared/beach/level';
import { DEN } from '../../shared/den/level';
import { FORT } from '../../shared/fort/level';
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
  it('draws none in the Jarl’s den, where a red disc on the sand is a warning', () => {
    const w = build(DEN);
    expect(ctfOf(w, snap, () => undefined, lists(w), 'gear').bases).toEqual([]);
  });
  it('draws none in the night fort, where a glow would tell the officer’s building', () => {
    const w = build(FORT);
    expect(ctfOf(w, snap, () => undefined, lists(w), 'gear').bases).toEqual([]);
  });
  it('keeps both bases on a flag map', () => {
    const w = build(BEACH);
    expect(ctfOf(w, snap, () => undefined, lists(w), 'gear').bases).toHaveLength(2);
  });
  it('leaves the racks and the packs out of a bare view, the flags and bases kept', () => {
    const w = build(BEACH);
    const full = { ...snap, packs: 2 ** 40 } as Snapshot;
    const all = { ...lists(w), racks: [[1, 0, 2] as [number, number, number]] };
    const seen = ctfOf(w, full, () => undefined, all, 'gear', undefined, false);
    expect('racks' in seen && seen.racks).toHaveLength(1);
    const bare = ctfOf(w, full, () => undefined, all, 'gear', undefined, true);
    expect(Object.keys(bare)).toEqual(expect.arrayContaining(['bases', 'flags']));
    for (const key of [
      'racks',
      'blades',
      'rails',
      'rifles',
      'flaks',
      'rockets',
      'packs',
      'ammo',
      'cells',
      'vests',
      'furies',
      'plates',
    ]) {
      expect(bare, key).not.toHaveProperty(key);
    }
  });
});
