import { expect, it } from 'vitest';
import { JARL_AT } from '../../shared/den/data';
import { LITTER } from './data';
import { strewn } from './index';

it('strews no scrap where the Jarl stands', () => {
  const off = strewn().map(({ x, z }) => Math.hypot(x - JARL_AT[0], z - JARL_AT[1]));
  expect(off.length).toBeGreaterThan(LITTER.n / 2);
  expect(Math.min(...off)).toBeGreaterThanOrEqual(1.2);
});
