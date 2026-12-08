// `npm run shots`: renders a target's fixed cameras from the working tree (and from a ref), then
// builds the contact sheet. See USAGE in args.mjs and docs/CHARACTERS.md#design-tools.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, parseArgs } from './args.mjs';
import { TARGETS } from './cameras/index.mjs';
import { Browser } from './chrome.mjs';
import { parseSet, renderStills } from './run.mjs';
import { serveStatic, startVite } from './server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const main = async () => {
  const o = parseArgs(process.argv.slice(2));
  if (o.help || !o.target) {
    console.log(USAGE);
    return;
  }
  const target = TARGETS[o.target];
  if (!target) {
    throw new Error(`unknown target ${o.target}; known: ${Object.keys(TARGETS).join(', ')}`);
  }
  const names = o.cams ? o.cams.split(',') : target.defaults;
  for (const n of names) {
    if (!target.cams[n]) {
      throw new Error(
        `${o.target} has no camera ${n}; known: ${Object.keys(target.cams).join(', ')}`,
      );
    }
  }
  const cache = resolve(root, o.out ?? process.env.SHOTS_OUT ?? 'node_modules/.cache/shots');
  const size = (o.size ?? '800x450').split('x').map(Number);
  const set = parseSet(o.set);
  const port = +(o.port ?? 5199);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
  const runDir = join(cache, o.target, stamp);
  mkdirSync(runDir, { recursive: true });

  // The Mac must not dim or sleep mid-run: it clocks the GPU down. Ends with this process.
  spawn('caffeinate', ['-dimsu', '-w', String(process.pid)], { stdio: 'ignore' }).on(
    'error',
    () => {},
  );

  const stops = [];
  const browser = new Browser(cache);
  try {
    const server = o.static
      ? await serveStatic(resolve(o.static), port)
      : await startVite(root, port);
    stops.push(server.stop);
    const t0 = Date.now();
    const shots = await renderStills(
      browser,
      server.url,
      target,
      names,
      size,
      set,
      join(runDir, 'branch'),
    );
    for (const [name, { file, ms }] of Object.entries(shots)) {
      console.log(`${name}: ${file} (${ms} ms)`);
    }
    console.log(`${Date.now() - t0} ms in all; run ${runDir}`);
  } finally {
    await browser.close();
    stops.forEach(stop => stop());
  }
};

main().then(
  () => process.exit(0),
  e => {
    console.error(e.message);
    process.exit(1);
  },
);
