// Writes test/durations.json, the seconds each test file keeps a CI worker busy, imports and setup
// included: the weights test/sequencer.ts shards by. Refresh it when a CI shard runs much longer
// than the others, run after run: one run's gap is mostly its runners' speed.
//   npm run test:durations:ci   from the logs of the last green CI runs on master, through `gh`
//                               (runs nothing here); run ids as arguments read those runs instead
//   npm run test:durations      from a full local run's log
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

/** Runs averaged. */
const RUNS = 3;

/** Seconds under which a file's time is too noisy to tell a runner's speed by. */
const STEADY = 1;

/** The seconds of each file for each job of a run's log: one line of test/times.ts each. */
export const timesIn = log =>
  log.split('\n').flatMap(line => {
    const m = /FILE_TIMES (\{.*\})/.exec(line);
    return m ? [JSON.parse(m[1])] : [];
  });

const median = a => a.sort((x, y) => x - y)[a.length >> 1];

/**
 * A job's times at the speed the known weights were taken at. The same files take from 0.7 to 1.3
 * times their usual time from one runner to the next (2026-12-23); left in, a slow runner's files
 * would all weigh too much.
 */
export const level = (job, known) => {
  const ratios = Object.entries(job).flatMap(([f, t]) =>
    t >= STEADY && known[f] >= STEADY ? [t / known[f]] : [],
  );
  const speed = ratios.length ? median(ratios) : 1;
  return Object.fromEntries(Object.entries(job).map(([f, t]) => [f, t / speed]));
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
  if (!runs.length || runs.some(jobs => !jobs.length)) {
    throw new Error(`no test times in the logs of runs ${ids.join(', ')}`);
  }
  return runs;
};

if (import.meta.main) {
  const [from, ...ids] = process.argv.slice(2);
  const known = JSON.parse(readFileSync('test/durations.json', 'utf8'));
  const runs = from === '--ci' ? await fromCi(ids) : [timesIn(readFileSync(from, 'utf8'))];
  const times = meanOf(runs.map(jobs => Object.assign({}, ...jobs.map(j => level(j, known)))));
  const weights = Object.fromEntries(
    Object.entries(times)
      .map(([f, t]) => [f, Math.round(t * 10) / 10])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
  writeFileSync('test/durations.json', JSON.stringify(weights, null, 2) + '\n');
  console.log(`test/durations.json: ${Object.keys(weights).length} files`);
}
