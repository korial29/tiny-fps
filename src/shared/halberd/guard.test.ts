import { expect, it } from 'vitest';
import { KITS, ROLE } from '../kit';
import { guardKit } from './guard';

it('gives a guard his halberd alone: neither the sabre nor the shield of his class', () => {
  const kit = guardKit(KITS[ROLE.MARINE], 6);
  expect(KITS[ROLE.MARINE].sabre).toBe(true);
  expect(kit).toMatchObject({ halberd: true, katana: true, sabre: false, parry: 0, hp: 6 });
  expect(kit.rank).toBeUndefined();
});
