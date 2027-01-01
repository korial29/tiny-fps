import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MAPS } from '../../shared/maps';
import { STILL, spawn } from '../../shared/physics';
import { build } from '../../shared/world';
import type { PlayerState } from '../../shared/types';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { STRIDE } from '../mesh';
import { BODY } from './data/body';
import { MASK } from './data/mask';
import { fleshy, mass, melt } from './field';
import { LODS, axePart, counted } from './draw';
import { jarlKit, loadJarl } from './kit';
import { LOOKS, setJarl } from './state';

const world = build(MAPS.highline);
/** Runner 1 drawn standing at the level `lod`, as the Jarl in his look `n` or as himself: his vertices from his feet. */
const drawn = (lod: number, n?: number) => {
  setJarl(n === undefined ? undefined : 1, LOOKS[n ?? 0]);
  const p: PlayerState = { ...STILL, ...spawn(0, world, 0, 0), id: 1, yaw: 0 };
  const book = new Map<number, Runner>();
  const roles = new Map([[1, { role: ROLE.MARINE }]]);
  animate(book, [p], 1 / 60, world, undefined, [], new Map([[1, 0]]), roles);
  const r = book.get(1)!;
  if (n !== undefined) {
    const { rot, hips } = jarlKit.stand!(LOOKS[n].arms);
    r.pin = pose => ({ ...pose, rot, hips });
  }
  const out: number[] = [];
  soldier(out, r, [0.23, 0.42, 0.89], lod, false, false);
  const at = [r.p.x, r.p.y, r.p.z];
  return Array.from({ length: out.length / STRIDE }, (_, i) => {
    const v = out.slice(i * STRIDE, (i + 1) * STRIDE);
    return v.map((x, c) => (c < 3 ? x - at[c] : x));
  });
};

beforeAll(loadJarl);
afterEach(() => setJarl(undefined));

describe('the Jarl', () => {
  it('is drawn whole in each look at each level', () => {
    for (const lod of LODS) {
      for (const n of LOOKS.keys()) {
        const v = drawn(lod, n);
        expect(v.length % 3).toBe(0);
        expect(v.every(x => x.every(Number.isFinite))).toBe(true);
        expect(v.every(x => Math.hypot(x[3], x[4], x[5]) > 0.5)).toBe(true);
      }
    }
  });

  it('stands 2.5 m tall on his feet, to his scalp', () => {
    const y = drawn(1, 2).map(v => v[1]);
    const [top, foot] = [y.reduce((a, b) => Math.max(a, b)), y.reduce((a, b) => Math.min(a, b))];
    // 2.55 to the spikes of his crown, until he had none (2027-01-01).
    expect(top).toBeGreaterThan(2.45);
    expect(top).toBeLessThan(2.75);
    expect(Math.abs(foot)).toBeLessThan(0.05);
  });

  it('keeps his trunk and legs in the cylinder that is hit', () => {
    // Between the knees' fur and the belt, bare handed: neither arm is there.
    const v = drawn(1, 1).filter(([, y]) => y > 0.1 && y < 1.0);
    expect(v.length).toBeGreaterThan(1000);
    expect(v.every(([x, , z]) => Math.hypot(x, z) < 0.58)).toBe(true);
  });

  it('is nobody else', () => {
    const plain = drawn(3).flat();
    drawn(3, 0);
    expect(drawn(3).flat()).toEqual(plain);
  });

  it('throws an axe 2.2 m long', () => {
    const y = axePart(3).filter((_, i) => i % STRIDE === 1);
    const [top, butt] = [y.reduce((a, b) => Math.max(a, b)), y.reduce((a, b) => Math.min(a, b))];
    expect(Math.abs(top - butt - 2.2)).toBeLessThan(0.1);
  });

  it('is lighter the further he is', () => {
    const all = LODS.map(l => counted(l).reduce((n, [, a, b]) => n + a + b, 0));
    expect(all[0]).toBeLessThan(all[1] / 2);
    expect(all[1]).toBeLessThan(all[2]);
  });
});

describe('his distance (field.ts), which skips the masses too far to melt', () => {
  it('is the one all his masses give, to the bit', () => {
    for (const list of [BODY, MASK]) {
      const all = list.map(m => [fleshy(m), m.k] as const);
      const f = mass(list);
      for (let i = 0; i < 4000; i++) {
        const at = [0.7, 2.9, 0.8].map((v, c) => (((i * [37, 101, 59][c]) % 997) / 997 - 0.1) * v);
        const [x, y, z] = list === MASK ? at.map(v => v * 0.3) : at;
        let d = Infinity;
        for (const [g, k] of all) {
          d = d === Infinity ? g(x, y, z) : melt(d, g(x, y, z), k);
        }
        expect(f(x, y, z)).toBe(d);
      }
    }
  });
});
