import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { fly } from '../../../../test/routes';
import { end } from '../../nav/crossings';
import { build } from '../../world';
import { generated } from '..';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
/** Drawn once for all the tests: generated() keeps the last few only (KEPT). */
const maps = SEEDS.map(s => [s, generated('seraphfall', s)!] as const);
const ZED = 200;

describe("a generated Seraphfall's routes", () => {
  it('gives each lane a route, both teams their mirror, each run rushed', () => {
    for (const [s, def] of maps) {
      const r = def.routes ?? [];
      expect(r.length, `seed ${s}`).toBe(3);
      for (const chains of r) {
        expect(chains).toHaveLength(4);
        const [out, , blue] = chains;
        expect(blue.from[2]).toBeCloseTo(ZED - out.from[2]);
        expect(blue.legs).toHaveLength(out.legs.length);
        for (const l of chains.flatMap(c => c.legs).filter(l => l.k === 'go')) {
          expect(l.k === 'go' && l.rush, `seed ${s}`).toBe(true);
        }
      }
    }
  });

  it('flies every leg with the real physics from rest, both ways and both teams, unhurt', () => {
    let n = 0;
    const failed: string[] = [];
    for (const [s, def] of maps) {
      const w = build(def);
      for (const [k, chains] of (def.routes ?? []).entries()) {
        for (const { from, legs } of chains) {
          let at = from;
          for (const [i, l] of legs.entries()) {
            // A gated leap flies from its run-up's start: the run there is the leap's.
            const next = legs[i + 1];
            if (l.k === 'go' && next?.k === 'leap' && (next.dash || next.double || next.run)) {
              at = end(l);
              continue;
            }
            const sim = new Sim({ ...Sim.at(w).p }, w).put(...at);
            const aim = l.k === 'leap' ? l.at : l.to;
            sim.p.yaw = toward(at[0], at[2], aim[0], aim[1]);
            const f = fly(sim, [l]);
            if (!f.ok || sim.hard > 20) {
              failed.push(
                `seed ${s}, route ${k}, leg ${i} from ${at}: ${JSON.stringify(f.failed)} hard ${sim.hard.toFixed(1)}`,
              );
            }
            n++;
            at = end(l);
          }
        }
      }
    }
    expect(failed).toEqual([]);
    expect(n).toBeGreaterThan(5000);
  });
});

describe("a generated Seraphfall's terraces", () => {
  it('climbs every terrace with the real physics: onto the shelf from the stone, onto the pillar from the shelf', () => {
    let n = 0;
    const failed: string[] = [];
    for (const [s, def] of maps) {
      const w = build(def);
      for (const [k, { from, legs }] of (def.jumps ?? []).entries()) {
        const sim = new Sim({ ...Sim.at(w).p }, w).put(...from);
        const l = legs[0];
        if (l.k === 'leap') {
          sim.p.yaw = toward(from[0], from[2], l.at[0], l.at[1]);
        }
        const f = fly(sim, legs);
        if (!f.ok || sim.hard > 20) {
          failed.push(`seed ${s}, climb ${k} from ${from}: ${JSON.stringify(f.failed)}`);
        }
        n++;
      }
    }
    expect(failed).toEqual([]);
    expect(n).toBeGreaterThan(600);
  });
});
