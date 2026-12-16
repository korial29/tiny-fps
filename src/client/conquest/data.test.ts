import { describe, expect, it } from 'vitest';
import { CAPITAL, FACTIONS, FACTION_NAMES, NEIGHBOURS, REGIONS, TERRITORIES } from './data';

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
});
