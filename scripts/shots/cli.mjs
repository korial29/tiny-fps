// `npm run shots`: renders a target's fixed cameras from the working tree (and from a ref), then
// builds the contact sheet. See USAGE in args.mjs and docs/CHARACTERS.md#design-tools.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, outDir, parseArgs, parseKeys } from './args.mjs';
import { TARGETS } from './cameras/index.mjs';
import { Browser } from './chrome.mjs';
import { isDirty, shortSha } from './git.mjs';
import { ensureRef } from './ref.mjs';
import { diffDirs } from './diff.mjs';
import { buildSheet, buildSweepSheet, overlayOf } from './sheet.mjs';
import { checkCropCams, parseBox, parseCrop } from './png.mjs';
import { CROP_CAMS } from './cameras/model.mjs';
import { locateConstant, parseSweep, sweepConstant } from './sweep.mjs';
import { composeMotion, recomposeMotion, renderFrames } from './motion.mjs';
import { parseSet, renderStills } from './run.mjs';
import { expandScene, listScenes } from './scene.mjs';
import { serveStatic, startVite } from './server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** The sheet options of the command line (`crops`: the target's named crops): --sheet-width, --crop and the --overlay trio. */
const sheetOptions = (o, crops) => ({
  width: o['sheet-width'] && +o['sheet-width'],
  crop: o.crop && parseCrop(o.crop, crops),
  over: overlayOf(
    o.overlay && resolve(o.overlay),
    o['overlay-alpha'],
    o['overlay-box'] ? parseBox(o['overlay-box'], 'overlay-box') : undefined,
  ),
});

const sleep = ms => new Promise(r => setTimeout(r, ms));

const main = async () => {
  const given = parseArgs(process.argv.slice(2));
  if (given.scene === 'list') {
    console.log(listScenes(TARGETS));
    return;
  }
  const o = given.target && TARGETS[given.target] ? expandScene(given, TARGETS) : given;
  if (o.help || (!o.target && !o['sheet-only'])) {
    console.log(USAGE);
    return;
  }
  if (o['sheet-only']) {
    const dir = resolve(o['sheet-only']);
    if (!existsSync(join(dir, 'run.json'))) {
      throw new Error(
        `${dir} has no run.json: --sheet-only needs a run made by npm run shots (a motion run from before --crop made none; render it again)`,
      );
    }
    const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
    const crops = TARGETS[run.target]?.crops;
    if (o.crop && crops) {
      checkCropCams(o.crop, run.motion?.cams ?? Object.keys(run.branch?.ms ?? {}), CROP_CAMS);
    }
    if (run.motion) {
      const opts = sheetOptions(o, crops);
      for (const p of recomposeMotion(dir, run, { crop: opts.crop, width: opts.width })) {
        console.log(p);
      }
      return;
    }
    const sheet = run.sweep
      ? buildSweepSheet(dir, sheetOptions(o, crops))
      : buildSheet(dir, root, { ...sheetOptions(o, crops), width: +(o['sheet-width'] ?? 800) });
    console.log(`sheet: ${sheet}`);
    return;
  }
  const base = TARGETS[o.target];
  // A played move (demo/shots/main.ts `move`): the runner in the pose-report yard, the physics running;
  // a game mode's variant of the map (`mode`); the runner's colour (`color`); a generated one (`seed`); the pixel-art mode (`pixel`); a fixed pose (`pin`);
  // an anti-aliasing mode (`aa`); the pixel mode's quality (`art`); a page of 2 device pixels a CSS
  // pixel, captured as the screen shows it (`dpr`).
  const target =
    base &&
    (o.move ||
      o.mode ||
      o.color ||
      o.seed ||
      o.palette ||
      o.pixel ||
      o.art ||
      o.dpr ||
      o.pin ||
      o.aa ||
      o.detail ||
      o.shadows)
      ? {
          ...base,
          page: {
            ...base.page,
            ...(o.move && { move: o.move }),
            ...(o.mode && { mode: o.mode }),
            ...(o.color && { color: o.color }),
            ...(o.seed && { seed: Number(o.seed) }),
            ...(o.palette && { palette: Number(o.palette) }),
            ...(o.pixel && { pixel: true }),
            ...(o.art && { art: o.art }),
            ...(o.dpr && { screen: true }),
            ...(o.aa && { aa: o.aa }),
            ...(o.detail && { detail: o.detail }),
            ...(o.shadows && { shadows: o.shadows }),
            ...(o.pin && { pin: o.pin }),
          },
        }
      : base;
  if (!target) {
    throw new Error(`unknown target ${o.target}; known: ${Object.keys(TARGETS).join(', ')}`);
  }
  const crops = target.crops;
  if (o.crop) {
    parseCrop(o.crop, crops); // fail before rendering
  }
  const names = o.cams ? o.cams.split(',') : target.defaults;
  if (o.crop) {
    checkCropCams(o.crop, names, CROP_CAMS);
  }
  for (const n of names) {
    if (!target.cams[n]) {
      throw new Error(
        `${o.target} has no camera ${n}; known: ${Object.keys(target.cams).join(', ')}`,
      );
    }
  }
  if (o.sweep && o.frames) {
    throw new Error('--sweep renders stills; leave --frames out');
  }
  const sweep = o.sweep && parseSweep(o.sweep);
  const sweepFile = sweep && locateConstant(root, sweep.name, o.file);
  const cache = outDir(root, o, process.env);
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
  const browser = new Browser(
    cache,
    undefined,
    o.dpr ? { args: [`--force-device-scale-factor=${+o.dpr}`] } : {},
  );
  try {
    const server = o.static
      ? await serveStatic(resolve(o.static), port)
      : await startVite(root, port);
    stops.push(server.stop);
    const t0 = Date.now();
    if (sweep) {
      const abort = async () => {
        await browser.close();
        stops.forEach(stop => stop());
        process.exit(130);
      };
      process.once('SIGINT', abort);
      process.once('SIGTERM', abort);
      const run = {
        target: o.target,
        size,
        renderedAt: Date.now(),
        sweep,
        file: sweepFile,
        branch: { sha: shortSha(root), dirty: true, ms: {} },
      };
      console.log(`sweep ${sweep.name} in ${sweepFile}: ${sweep.values.join(' | ')}`);
      if (o.ref) {
        const ref = ensureRef(root, cache, o.ref);
        console.log(
          `ref ${o.ref} ${ref.sha.slice(0, 7)}: ${ref.cached ? 'cached' : `built in ${ref.ms} ms`}`,
        );
        const refServer = await serveStatic(ref.dir, port + 1);
        stops.push(refServer.stop);
        await renderStills(browser, refServer.url, target, names, size, set, join(runDir, 'ref'));
        run.ref = { name: o.ref, sha: ref.sha };
      }
      await sweepConstant(sweepFile, sweep.name, sweep.values, async (value, i) => {
        await sleep(500); // Vite's watcher must see the rewrite before the page loads
        const shots = await renderStills(
          browser,
          server.url,
          target,
          names,
          size,
          set,
          join(runDir, `v${i}`),
        );
        for (const [name, { file, ms }] of Object.entries(shots)) {
          run.branch.ms[name] = ms;
          console.log(`${sweep.name}=${value} ${name}: ${file} (${ms} ms)`);
        }
      });
      writeFileSync(join(runDir, 'run.json'), JSON.stringify(run, null, 2));
      console.log(`sheet: ${buildSweepSheet(runDir, sheetOptions(o, crops))}`);
      console.log(`${Date.now() - t0} ms in all; run ${runDir}`);
      return;
    }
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
          crop: o.crop && parseCrop(o.crop, crops),
        })) {
          console.log(p);
        }
      }
      // What --sheet-only needs to compose the run again (another --crop).
      writeFileSync(
        join(runDir, 'run.json'),
        JSON.stringify(
          {
            target: o.target,
            size,
            renderedAt: Date.now(),
            motion: { fps: opts.fps, cams: names },
            branch: info,
            ...(refSide && { ref: refSide.info }),
          },
          null,
          2,
        ),
      );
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
    console.log(
      `sheet: ${buildSheet(runDir, root, { ...sheetOptions(o, crops), width: +(o['sheet-width'] ?? 800) })}`,
    );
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
