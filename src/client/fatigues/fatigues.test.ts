import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { Pieces } from '../render/store';
import { beast, body } from '../skin/pose';
import { garb } from '../ninja/garb/garb';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { Verts } from '../verts';
import { DEEP, LOOSE, SHALLOW } from './data';
import { fatigues, fatiguesCut, loose } from './fatigues';
import { joined, sew } from './sew';
import { whole } from '../shape/slices';

const LODS = [0, 1, 2, 3];

describe('the uniform of the marine without armour', () => {
  it.each(LODS)('stays within a shallow depth of his body, pouches excepted (level %i)', lod => {
    for (const build of [0, 1]) {
      const { spots, under, names } = whole(sew(whole(loose(body(lod, build))), lod));
      const worn = names.map(([name]) => name);
      for (const name of ['belt', 'belt pouch', 'cargo pocket', 'knee', 'elbow', 'sole']) {
        expect(worn, name).toContain(name);
      }
      expect(worn.includes('collar')).toBe(lod != 2);
      for (const [name, from, to] of names) {
        const most = /pouch/.test(name) ? DEEP : name == 'collar' ? 0.05 : SHALLOW;
        for (let k = from; k < to; k++) {
          const far = Math.hypot(...spots[k].p.map((x, e) => x - under[k][e]));
          expect(far, name).toBeLessThanOrEqual(most + 1e-9);
        }
      }
    }
  });

  it('hangs loose by what LOOSE says, and leaves the bare body as it was', () => {
    const bare = body(1, 0);
    const [v, t] = [bare.v.slice(), bare.t.slice()];
    const s = fatigues(1, 0);
    const most = Math.max(...Object.values(LOOSE).flatMap(l => l.map(([, d]) => d)));
    for (let k = 0; k < bare.w.length; k++) {
      const d = Math.hypot(...[0, 1, 2].map(e => s.v[k * 6 + e] - v[k * 6 + e]));
      expect(d).toBeLessThanOrEqual(most + 1e-6);
    }
    expect(bare.v).toEqual(v);
    expect(bare.t).toEqual(t);
    expect(s).toBe(fatigues(1, 0));
  });

  it('comes off with a limb: each piece goes whole to its side of the cut', () => {
    const s = fatigues(1, 0);
    for (const limb of [1, 2, 3, 4, 5]) {
      const [rest, off] = fatiguesCut(1, limb, 0);
      const caps = (off.t.length - s.l!.filter(l => l == limb).length * 3) / 3;
      // The caps close the bare body's own cut: the pieces' open rims add none.
      const bare = body(1, 0);
      const plain = joined(bare, { spots: [], under: [], t: [], c: [], l: [], names: [] });
      expect(plain.t).toEqual(bare.t);
      expect(rest.t.length / 3).toBe(s.l!.filter(l => l != limb).length + caps);
      expect(caps).toBeLessThan(30);
    }
  });

  it('is worn by the marine without plates alone, none of it under the ones a rank brings', () => {
    /** The vertices of the skin a runner of `role` draws at `rank`, near. */
    const drawn = (role: number, rank?: number, build = 0) => {
      const p = { ...STILL, id: 7, x: 0, y: 0, z: 0, vx: 0, vy: 0, yaw: 0, pitch: 0, hp: 100 };
      const book = new Map<number, Runner>();
      const me = { ...p, ground: true };
      const look = { role, rank };
      animate(
        book,
        [me],
        1 / 60,
        undefined,
        undefined,
        [],
        new Map([[7, build]]),
        new Map([[7, look]]),
      );
      const gpu: Pieces = [];
      soldier(new Verts(), book.get(7)!, [0.9, 0.2, 0.1], 1, false, true, gpu);
      return gpu.find(d => d.f?.kind == 1)?.m.count;
    };
    for (const build of [0, 1]) {
      const [bare, clad] = [body(1, build).t.length, fatigues(1, build).t.length];
      expect(clad).toBeGreaterThan(bare);
      // The helmet of rank 2 leaves it on; the plates of 5 and 9 come with their own suit.
      expect([1, 2, 5, 9, undefined].map(r => drawn(ROLE.MARINE, r, build))).toEqual([
        clad,
        clad,
        bare,
        bare,
        bare,
      ]);
    }
    expect(drawn(ROLE.NINJA, 1)).toBe(garb(1).t.length);
    expect(drawn(ROLE.XENO, 1)).toBe(beast(1).t.length);
    expect(drawn(ROLE.HUNTER, 1)).toBeUndefined();
  });
});
