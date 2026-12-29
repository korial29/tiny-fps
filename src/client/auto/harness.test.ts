// The perf and shots harnesses, and CI's counters, measure fixed settings: Auto is off unless a page
// asks (TinyFpsOptions.auto), and their pages never do.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const demo = `${import.meta.dirname}/../../../demo`;
const read = (file: string) => readFileSync(`${demo}/${file}`, 'utf8');

it("is never asked for by the harnesses' pages", () => {
  const pages = readdirSync(demo).filter(f => /^(perf|shots).*\.ts$/.test(f));
  expect(pages).toContain('perf.ts');
  for (const f of pages) {
    expect(read(f), f).not.toMatch(/\bauto: true|setAuto/);
  }
  // Tactics asks for it for the game; its harness takes it back.
  expect(read('rts/mount.ts')).toContain('auto: true');
  expect(read('perf-rts.ts')).toContain('auto: false');
  expect(read('main.ts').match(/auto: true/g)!.length).toBe(2);
});
