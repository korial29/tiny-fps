// `npm run shots`: renders a target's fixed cameras from the working tree (and from a ref), then
// builds the contact sheet. See USAGE in args.mjs and docs/CHARACTERS.md#design-tools.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, parseArgs, parseKeys } from './args.mjs';
import { TARGETS } from './cameras/index.mjs';
import { Browser } from './chrome.mjs';
import { isDirty, shortSha } from './git.mjs';
import { ensureRef } from './ref.mjs';
import { diffDirs } from './diff.mjs';
import { buildSheet } from './sheet.mjs';
import { composeMotion, renderFrames } from './motion.mjs';
import { parseSet, renderStills } from './run.mjs';
import { serveStatic, startVite } from './server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const main = async () => {
  const o = parseArgs(process.argv.slice(2));
  if (o.help || (!o.target && !o['sheet-only'])) {
    console.log(USAGE);
    return;
  }
  if (o['sheet-only']) {
    const dir = resolve(o['sheet-only']);
    console.log(`sheet: ${buildSheet(dir, root, { width: +(o['sheet-width'] ?? 800) })}`);
    return;
  }
  const base = TARGETS[o.target];
  // A played move (demo/shots.ts `move`): the runner in the pose-report yard, the physics running.
  const target = base && o.move ? { ...base, page: { ...base.page, move: o.move } } : base;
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
    if (o.frames) {
      const opts = {
        count: +o.frames,
        fps: +(o.fps ?? 60),
        speed: +(o.speed ?? 7),
        warmup: +(o.warmup ?? 60),
        size,
        set,
        keys: parseKeys(o.keys),
      };
      const info = { sha: shortSha(root), dirty: isDirty(root) };
      let refSide;
      if (o.ref) {
        const ref = ensureRef(root, cache, o.ref);
        console.log(
          `ref ${o.ref} ${ref.sha.slice(0, 7)}: ${ref.cached ? 'cached' : `built in ${ref.ms} ms`}`,
        );
        refSide = {
          server: await serveStatic(ref.dir, port + 1),
          info: { name: o.ref, sha: ref.sha },
        };
        stops.push(refSide.server.stop);
      }
      for (const name of names) {
        const dir = join(runDir, 'motion', name);
        const sides = [];
        if (refSide) {
          const r = await renderFrames(browser, refSide.server.url, target, name, {
            ...opts,
            dir: join(dir, 'ref'),
          });
          sides.push({ kind: 'ref', info: refSide.info, files: r.files });
          console.log(`${name} (ref): ${opts.count} frames in ${r.ms} ms`);
        }
        const b = await renderFrames(browser, server.url, target, name, {
          ...opts,
          dir: join(dir, 'branch'),
        });
        sides.push({ kind: 'branch', info, files: b.files });
        console.log(`${name}: ${opts.count} frames in ${b.ms} ms`);
        for (const p of composeMotion(sides, join(runDir, name), {
          fps: opts.fps,
          width: +(o['sheet-width'] ?? 800),
        })) {
          console.log(p);
        }
      }
      console.log(`${Date.now() - t0} ms in all; run ${runDir}`);
      return;
    }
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
    const ms = shots => Object.fromEntries(Object.entries(shots).map(([n, r]) => [n, r.ms]));
    const run = {
      target: o.target,
      size,
      renderedAt: Date.now(),
      branch: { sha: shortSha(root), dirty: isDirty(root), ms: ms(shots) },
    };
    let ref;
    if (o.ref) {
      ref = ensureRef(root, cache, o.ref);
      console.log(
        `ref ${o.ref} ${ref.sha.slice(0, 7)}: ${ref.cached ? 'cached' : `built in ${ref.ms} ms`}`,
      );
      const refServer = await serveStatic(ref.dir, port + 1);
      stops.push(refServer.stop);
      const refShots = await renderStills(
        browser,
        refServer.url,
        target,
        names,
        size,
        set,
        join(runDir, 'ref'),
      );
      for (const [name, { file, ms }] of Object.entries(refShots)) {
        console.log(`${name} (ref): ${file} (${ms} ms)`);
      }
      run.ref = { name: o.ref, sha: ref.sha, ms: ms(refShots) };
    }
    if (ref) {
      console.log('ref against branch:');
      console.log(
        diffDirs(join(runDir, 'ref'), join(runDir, 'branch'), names, +(o.threshold ?? 8)).join(
          '\n',
        ),
      );
    }
    writeFileSync(join(runDir, 'run.json'), JSON.stringify(run, null, 2));
    console.log(`sheet: ${buildSheet(runDir, root, { width: +(o['sheet-width'] ?? 800) })}`);
    if (o.diff) {
      console.log(`against ${o.diff}:`);
      console.log(
        diffDirs(
          join(resolve(o.diff), 'branch'),
          join(runDir, 'branch'),
          names,
          +(o.threshold ?? 8),
        ).join('\n'),
      );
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
