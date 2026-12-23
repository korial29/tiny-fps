import type { Reporter, TestModule } from 'vitest/node';

/** What starts the line of a run's file times in its log; scripts/durations.mjs reads it. */
const MARK = 'FILE_TIMES';

/**
 * Prints, once a run ends, the seconds each file kept a worker busy: its tests, but also its imports
 * and setup, which Vitest's own lines leave out. They are 17 to 34 % of a CI shard, so a split by
 * the tests' time alone left one shard always the longest (2026-12-23).
 */
export default class Times implements Reporter {
  times: Record<string, number> = {};

  onTestModuleEnd(module: TestModule) {
    const d = module.diagnostic();
    const ms =
      d.environmentSetupDuration +
      d.prepareDuration +
      d.setupDuration +
      d.collectDuration +
      d.duration;
    this.times[module.relativeModuleId] = Math.round(ms) / 1000;
  }

  onTestRunEnd() {
    console.log(`${MARK} ${JSON.stringify(this.times)}`);
  }
}
