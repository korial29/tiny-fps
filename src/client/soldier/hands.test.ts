import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { spawn } from '../../shared/physics';
import { ROLE } from '../../shared/kit';
import { build } from '../../shared/world';
import { Verts } from '../verts';
import { soldier } from './draw';
import { rehearse } from './rehearse';
import { createRunner } from './runner';

const world = build(MAPS.highline);

/** The marine's frame vertices (his hands, the rest is the store's) with his fingers closed `curl`. */
const drawn = (curl: number) => {
  const r = createRunner(spawn(1, world, 1, 0), undefined, 0, { role: ROLE.MARINE });
  r.curls = [curl, curl];
  const out = new Verts();
  soldier(out, r, [0.9, 0.2, 0.1], 3, false, true, []);
  return out.slice(0, out.length);
};

describe('a marine’s hands', () => {
  it('are the same within a step of their curl, not built again every frame as they go limp', () => {
    const at = drawn(0.5);
    expect(at.length).toBeGreaterThan(0);
    expect(drawn(0.51)).toEqual(at);
    expect(drawn(0.6)).not.toEqual(at);
  });

  it('rehearse a beheading once, a slice at a time', () => {
    let slices = 1;
    while (rehearse()) {
      slices++;
    }
    expect(slices).toBeGreaterThan(1);
    expect(rehearse()).toBe(false);
  });
});
