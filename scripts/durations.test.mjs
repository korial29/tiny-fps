import { expect, it } from 'vitest';
import { meanOf, timesIn } from './durations.mjs';

const at = 'test (2/8)\tUNKNOWN STEP\t2026-12-23T14:29:00.7172935Z ';

it("reads each file's seconds in a CI log as gh prints it", () => {
  const log = [
    `${at} ^[[32m✓^[[39m src/a.test.ts ^[[2m(^[[22m^[[2m25 tests^[[22m^[[2m)^[[22m^[[33m 144968^[[2mms^[[22m^[[39m`,
    `${at}    ^[[32m✓^[[39m a test of it^[[33m 8952^[[2mms^[[22m^[[39m`,
    `${at} \x1b[32m✓\x1b[39m \x1b[30m\x1b[42m plain \x1b[49m\x1b[39m scripts/b.test.mjs (2 tests | 1 skipped) 300ms`,
    `GPU work counters\tCount and compare\t2026-12-23T14:22:59Z  ✓ src/c.test.ts (2 tests) 900ms`,
  ].join('\n');
  expect(timesIn(log)).toEqual({ 'src/a.test.ts': 144.968, 'scripts/b.test.mjs': 0.3 });
});

it('takes the mean of the runs that have a file, and drops one gone from the latest', () => {
  expect(
    meanOf([
      { a: 2, b: 5 },
      { a: 4, old: 9 },
    ]),
  ).toEqual({ a: 3, b: 5 });
});
