import { afterEach, expect, test, vi } from 'vitest';

const argv = process.argv;

afterEach(() => {
  process.argv = argv;
});

const load = async (command: string) => {
  process.argv = ['node', 'vitest', command, '--run'];
  vi.resetModules();
  return (await import('../vite.config')).default.test;
};

test('vitest bench runs without projects, which hide the benchmarks from CodSpeed', async () => {
  const config = await load('bench');
  expect(config?.projects).toBeUndefined();
  expect(config?.benchmark?.include).toEqual(['bench/**/*.bench.ts']);
});

test('the tests keep their two projects', async () => {
  expect((await load('run'))?.projects).toHaveLength(2);
});
