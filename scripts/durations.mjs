// Writes test/durations.json, the seconds of each test file: the weights test/sequencer.ts shards
// by. Refresh it when a CI shard runs much longer than the others.
//   npm run test:durations:ci   from the logs of the last green CI runs on master, through `gh`
//                               (runs nothing here); run ids as arguments read those runs instead
//   npm run test:durations      from a full local run's Vitest JSON report
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { promisify } from 'node:util';

/** Runs averaged: a runner may be half as fast again as another. */
const RUNS = 3;

/**
 * The seconds of each file in a CI run's log: Vitest's `✓ src/a.test.ts (3 tests) 1234ms` lines, a
 * project's name before the file. `gh` prints the colours' escape character as `^[`.
 */
export const timesIn = log => {
  const out = {};
  // oxlint-disable-next-line no-control-regex
  for (const line of log.replace(/(?:\x1b|\^\[)\[[0-9;]*m/g, '').split('\n')) {
    const m =
      /^test \(.*[✓↓] .*?(\S+\.test\.(?:ts|mjs)) \(\d+ tests?[^)]*\)(?: ([\d.]+)(ms|s))?/.exec(
        line,
      );
    if (m) {
      out[m[1]] = Number(m[2] ?? 0) / (m[3] === 's' ? 1 : 1000);
    }
  }
  return out;
};

/** The mean of each file's seconds over the runs that have it; a file gone from the latest (the first) is dropped. */
export const meanOf = runs =>
  Object.fromEntries(
    Object.keys(runs[0]).map(f => {
      const t = runs.flatMap(r => (f in r ? [r[f]] : []));
      return [f, t.reduce((a, b) => a + b, 0) / t.length];
    }),
  );

const fromCi = async ids => {
  const gh = async (...args) =>
    (await promisify(execFile)('gh', args, { maxBuffer: 1 << 28 })).stdout;
  if (!ids.length) {
    const list = ['--workflow', 'ci.yml', '--branch', 'master', '--event', 'push'];
    const last = ['--status', 'success', '--limit', `${RUNS}`, '--json', 'databaseId'];
    ids = JSON.parse(await gh('run', 'list', ...list, ...last)).map(r => `${r.databaseId}`);
  }
  const runs = await Promise.all(
    ids.map(async id => timesIn(await gh('run', 'view', id, '--log'))),
  );
  if (!runs.length || runs.some(r => !Object.keys(r).length)) {
    throw new Error(`no test times in the logs of runs ${ids.join(', ')}`);
  }
  return meanOf(runs);
};

const fromReport = report => {
  const { testResults } = JSON.parse(readFileSync(report, 'utf8'));
  return Object.fromEntries(
    testResults.map(f => [
      relative(process.cwd(), f.name).split('\\').join('/'),
      (f.endTime - f.startTime) / 1000,
    ]),
  );
};

if (import.meta.main) {
  const [from, ...ids] = process.argv.slice(2);
  const times = from === '--ci' ? await fromCi(ids) : fromReport(from);
  const weights = Object.fromEntries(
    Object.entries(times)
      .map(([f, t]) => [f, Math.round(t * 10) / 10])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
  writeFileSync('test/durations.json', JSON.stringify(weights, null, 2) + '\n');
  console.log(`test/durations.json: ${Object.keys(weights).length} files`);
}
