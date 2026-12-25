import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../shared/kit';
import type * as Wear from '../armor/wear';
import type * as Pose from '../skin/pose';
import { Verts } from '../verts';
import { hold } from './kit.setup';
import { soldier } from './draw';

const plain = vi.hoisted(() => ({ skin: 0, armor: 0, calls: 0 }));
vi.mock('../skin/pose', async load => {
  const m = await load<typeof Pose>();
  const skin: typeof m.skin = (out, ...rest) => {
    plain.calls++;
    plain.skin += +Array.isArray(out);
    m.skin(out, ...rest);
  };
  return { ...m, skin };
});
vi.mock('../armor/wear', async load => {
  const m = await load<typeof Wear>();
  const armor: typeof m.armor = (out, ...rest) => {
    plain.calls++;
    plain.armor += +Array.isArray(out);
    m.armor(out, ...rest);
  };
  return { ...m, armor };
});

describe("the ninja's body under his clothes, drawn aside", () => {
  it('goes through skin() and armor() in a Verts, never a plain array: one slowed every class down (#1187)', () => {
    const r = hold({});
    r.look = { role: ROLE.NINJA, tone: 0, hair: 0, body: 0 };
    for (const lod of [0, 1, 3]) {
      plain.calls = 0;
      soldier(new Verts(), r, [0.9, 0.2, 0.1], lod, false, true);
      // His clothes, the body under them and its armour.
      expect(plain.calls, `level ${lod}`).toBeGreaterThanOrEqual(3);
    }
    expect([plain.skin, plain.armor]).toEqual([0, 0]);
  }, 60_000);
});
