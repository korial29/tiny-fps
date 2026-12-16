import { describe, expect, it } from 'vitest';
import {
  CAPITAL,
  FACTION_COLOURS,
  FACTION_CRESTS,
  FACTION_NAMES,
  FACTIONS,
  NEIGHBOURS,
  REGIONS,
  TERRITORIES,
} from './data';

describe('conquest world', () => {
  it('has 12 territories, 3 in each of the 4 regions, with unique ids and names', () => {
    expect(TERRITORIES).toHaveLength(12);
    expect(new Set(TERRITORIES.map(t => t.id)).size).toBe(12);
    expect(new Set(TERRITORIES.map(t => t.name)).size).toBe(12);
    for (const r of REGIONS) {
      expect(TERRITORIES.filter(t => t.region == r)).toHaveLength(3);
    }
  });

  it('has a symmetric adjacency with no self link', () => {
    for (const t of TERRITORIES) {
      expect(NEIGHBOURS[t.id]).not.toContain(t.id);
      expect(new Set(NEIGHBOURS[t.id]).size).toBe(NEIGHBOURS[t.id].length);
      for (const n of NEIGHBOURS[t.id]) {
        expect(NEIGHBOURS[n]).toContain(t.id);
      }
    }
  });

  it('is connected, each region is linked inside and borders the next of the ring', () => {
    const seen = new Set([TERRITORIES[0].id]);
    for (const id of seen) {
      NEIGHBOURS[id].forEach(n => seen.add(n));
    }
    expect(seen.size).toBe(12);
    const region = (id: string) => TERRITORIES.find(t => t.id == id)!.region;
    for (const r of REGIONS) {
      const ids = TERRITORIES.filter(t => t.region == r).map(t => t.id);
      for (const a of ids) {
        expect(NEIGHBOURS[a].filter(n => region(n) == r)).toHaveLength(2);
      }
    }
    REGIONS.forEach((r, i) => {
      const next = REGIONS[(i + 1) % REGIONS.length];
      const links = TERRITORIES.filter(t => t.region == r).flatMap(t =>
        NEIGHBOURS[t.id].filter(n => region(n) == next),
      );
      expect(links.length).toBeGreaterThanOrEqual(1);
      expect(links.length).toBeLessThanOrEqual(2);
    });
  });

  it('puts each capital in its own region, one region apiece', () => {
    expect(FACTIONS.map(f => TERRITORIES.find(t => t.id == CAPITAL[f])!.region).sort()).toEqual([
      'highline',
      'landfall',
      'seraphfall',
    ]);
  });

  it('names each faction as the user did', () => {
    expect(FACTIONS.map(f => FACTION_NAMES[f])).toEqual(['Terran', 'Hyōkō', 'Krigare']);
  });

  it('gives each faction its own colours and an 11 x 12 crest', () => {
    const mains = FACTIONS.map(f => FACTION_COLOURS[f].main);
    expect(new Set(mains).size).toBe(3);
    for (const f of FACTIONS) {
      for (const c of Object.values(FACTION_COLOURS[f])) {
        expect(c).toMatch(/^#[0-9a-f]{6}$/);
      }
      const crest = FACTION_CRESTS[f];
      expect(crest).toHaveLength(12);
      for (const row of crest) {
        expect(row).toMatch(/^[.kMLD]{11}$/);
      }
    }
    expect(new Set(FACTIONS.map(f => FACTION_CRESTS[f].join())).size).toBe(3);
  });
});
