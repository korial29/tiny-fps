import { expect, it } from 'vitest';
import { level, meanOf, timesIn } from './durations.mjs';

it("reads each job's file times in a CI log as gh prints it", () => {
  const log = [
    `test (2/8)\tUNKNOWN STEP\t2026-12-23T14:29:00.7172935Z FILE_TIMES {"src/a.test.ts":144.968}`,
    `test (2/8)\tUNKNOWN STEP\t2026-12-23T14:29:00.7172935Z  ✓ src/a.test.ts (25 tests) 140000ms`,
    `test (1/8)\tUNKNOWN STEP\t2026-12-23T14:29:01.7172935Z FILE_TIMES {"scripts/b.test.mjs":0.3}`,
  ].join('\n');
  expect(timesIn(log)).toEqual([{ 'src/a.test.ts': 144.968 }, { 'scripts/b.test.mjs': 0.3 }]);
});

it("takes a slow runner's speed out of its files, new ones included", () => {
  const known = { a: 10, b: 20, c: 30, tiny: 0.1 };
  expect(level({ a: 20, b: 40, c: 90, tiny: 0.8, fresh: 8 }, known)).toEqual({
    a: 10,
    b: 20,
    c: 45,
    tiny: 0.4,
    fresh: 4,
  });
  expect(level({ fresh: 8 }, known)).toEqual({ fresh: 8 });
});

it('takes the mean of the runs that have a file, and drops one gone from the latest', () => {
  expect(
    meanOf([
      { a: 2, b: 5 },
      { a: 4, old: 9 },
    ]),
  ).toEqual({ a: 3, b: 5 });
});
