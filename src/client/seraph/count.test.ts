import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { STRIDE } from '../mesh';
import { COUNT, sculpture } from './index';

test('the sculpture holds its budget of vertices', () => {
  const g = sculpture();
  let n = g.next();
  const t = performance.now();
  while (!n.done) {
    n = g.next();
  }
  const total = n.value.length / STRIDE;
  if (process.env.SERAPH_COUNT) {
    writeFileSync(
      process.env.SERAPH_COUNT,
      `${JSON.stringify(COUNT)} ${total} ${Math.round(performance.now() - t)} ms\n`,
    );
  }
  expect(n.value.every(Number.isFinite)).toBe(true);
  expect(total).toBeLessThan(300_000);
});
