// `npm run perf`: frame times of a real bot match at fixed spots, the branch against a ref. See
// USAGE in args.mjs and docs/PERFORMANCE.md#how-to-measure.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, parseArgs, settle } from './args.mjs';
import { cacheFile, machine, readCache, writeCache } from './cache.mjs';
import { monkeyRun } from './monkey.mjs';
import { runCounters } from './counters.mjs';
import { text } from './report.mjs';
import { visit } from './run.mjs';
import { affectedMaps, eventsIn, plan, quick } from './spots.mjs';
import { aggregate, disagree, median, medianEvents } from './stats.mjs';
import { isDirty, resolveRef, shortSha } from '../shots/git.mjs';
import { ensureRef } from '../shots/ref.mjs';
import { serveStatic, startVite } from '../shots/server.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const onBattery = () =>
  !/AC Power/.test(execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8' }));

const describe = groups =>
  groups
    .flatMap(g =>
      g.spots.map(
        s =>
          `${g.map}.${s.name}  ${s.dist === undefined ? '' : `${s.dist.toFixed(1)} m  `}${s.lod ?? ''}${g.versus ? `  (against a ${g.versus} there)` : ''}`,
      ),
    )
    .join('\n');

/** The groups to visit, with --quick narrowing to the touched map's worst two spots. */
const groupsOf = (o, files) => {
  let groups = plan(o);
  if (o.quick) {
    if (!o.target && !o.mapsGiven) {
      const hit = affectedMaps(files);
      groups = groups.filter(g => hit.includes(g.map));
    }
    groups = quick(groups);
  }
  return groups;
};

/** --monkey: on AC power, under caffeinate, one Vite and one Chrome at a time (monkey.mjs). */
const monkey = async o => {
  if (onBattery()) {
    throw new Error('on battery: run on AC power (pmset -g batt), the GPU is throttled otherwise');
  }
  if (!process.env.PERF_AWAKE) {
    const r = spawnSync('caffeinate', ['-dimsu', process.execPath, ...process.argv.slice(1)], {
      stdio: 'inherit',
      env: { ...process.env, PERF_AWAKE: '1' },
    });
    process.exit(r.status ?? 1);
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const out = join(resolve(root, o.out), `${stamp}-monkey`);
  const tmp = join(resolve(root, o.out), 'tmp');
  mkdirSync(out, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  console.log(`monkey: seed ${o.seed}; a Chrome window will appear`);
  try {
    await monkeyRun(o, root, out, tmp);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

const main = async () => {
  const given = parseArgs(process.argv.slice(2));
  if (given.help) {
    console.log(USAGE);
    return;
  }
  const o = settle(given);
  if (o.monkey) {
    await monkey(o);
    return;
  }
  // No GPU, no timer, no power check: on any Linux or macOS (CI included).
  if (o.counters) {
    if (o.target || o.ref || o.pixel) {
      throw new Error('--counters measures the map sweep alone: no --target, --ref or --pixel');
    }
    process.exitCode = await runCounters(root, o);
    return;
  }
  const files = o.ref
    ? execFileSync('git', ['diff', '--name-only', `${resolveRef(root, o.ref)}...HEAD`], {
        cwd: root,
        encoding: 'utf8',
      })
        .split('\n')
        .filter(Boolean)
    : [];
  const groups = groupsOf(o, files);
  if (!groups.length) {
    throw new Error(
      'no spot to measure: those maps have none of those spots (Highline has no hot)',
    );
  }
  if (o.list) {
    console.log(describe(groups));
    return;
  }
  if (!o.headless && onBattery()) {
    throw new Error('on battery: run on AC power (pmset -g batt), the GPU is throttled otherwise');
  }
  // The whole run under caffeinate: a Mac that sleeps or dims clocks the GPU down (30 fps runs).
  if (!process.env.PERF_AWAKE) {
    const r = spawnSync('caffeinate', ['-dimsu', process.execPath, ...process.argv.slice(1)], {
      stdio: 'inherit',
      env: { ...process.env, PERF_AWAKE: '1' },
    });
    process.exit(r.status ?? 1);
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const out = join(resolve(root, o.out), stamp);
  const cacheDir = join(resolve(root, o.out), 'cache');
  const tmp = join(resolve(root, o.out), 'tmp');
  mkdirSync(out, { recursive: true });
  mkdirSync(tmp, { recursive: true });

  const stops = [];
  const cleanup = () => stops.splice(0).forEach(stop => stop());
  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });
  try {
    const servers = { branch: await startVite(root, o.port, 'perf.html') };
    stops.push(servers.branch.stop);
    let base;
    // A creature's reference is a runner on this same build (CREATURES, spots.mjs).
    const { versus } = groups[0] ?? {};
    if (versus) {
      servers.base = servers.branch;
    } else if (o.ref) {
      base = ensureRef(root, join(resolve(root, o.out), 'ref'), o.ref, 'perf');
      servers.base = await serveStatic(base.dir, o.port + 1);
      stops.push(servers.base.stop);
    }
    const mach = machine();
    const idOf = (g, s) => `${g.map}.${s.name}`;
    /** rounds[variant][spotId] = the round summaries; events[variant][map][name] = costs by round. */
    const rounds = { branch: {}, base: {} };
    const firsts = {};
    const events = { branch: {}, base: {} };
    const notes = [];
    const fromCache = new Set();
    if (base && o.cache) {
      for (const g of groups) {
        const hits = g.spots.map(s =>
          readCache(
            cacheFile(
              join(cacheDir),
              base.sha,
              mach,
              o.target,
              idOf(g, s),
              o.secs,
              o.pixel,
              o.baseArt,
              o.game,
              o.champion,
              o.rank,
            ),
          ),
        );
        if (hits.every(Boolean)) {
          g.spots.forEach((s, i) => (rounds.base[idOf(g, s)] = hits[i].rounds));
          events.base[g.map] = hits[0].events;
          fromCache.add(g.map);
          notes.push(`base ${shortSha(root, base.sha)} on ${g.map}: numbers from the cache`);
        }
      }
    }
    const play = async (variant, g, keep) => {
      for (let attempt = 0; ; attempt++) {
        const r = await visit({
          tmp,
          url: servers[variant].url,
          group: versus && variant === 'base' ? { ...g, spots: g.twin } : g,
          secs: o.secs,
          events: eventsIn(o.events, g) && keep && !(versus && variant === 'base'),
          headless: o.headless,
          pixel: o.pixel,
          champion: o.champion,
          rank: o.rank,
          art: variant === 'base' ? o.baseArt : o.art,
          aa: variant === 'base' ? 'base' : o.aa,
          port: o.port + 10,
          shots: o.shots && keep ? join(out, 'shots', variant) : undefined,
        });
        // A run locked at 30 fps is a sleeping Mac, not a result: once more.
        if (Object.values(r.spots).some(s => s.stuck) && attempt === 0) {
          notes.push(`${variant} ${g.map}: a run sat at 30 fps, redone`);
          continue;
        }
        if (keep) {
          g.spots.forEach(s => (rounds[variant][idOf(g, s)] ??= []).push(r.spots[s.name]));
          firsts[g.map] ??= [];
          firsts[g.map].push(r.first);
          const e = (events[variant][g.map] ??= { list: [] });
          if (Object.keys(r.events).length) {
            e.list.push(r.events);
          }
        }
        return r;
      }
    };
    const variants = ['base', 'branch'].filter(v => v === 'branch' || servers.base);
    const visitAll = async (keep, only) => {
      for (const v of variants) {
        for (const g of groups.filter(x => !only || only.has(x.map))) {
          if (v === 'base' && fromCache.has(g.map)) {
            continue;
          }
          const who = versus ? (v === 'base' ? versus : o.target) : v;
          console.log(`${keep ? 'round' : 'warm-up'}: ${who} ${g.map}...`);
          await play(v, g, keep);
        }
      }
    };
    for (let i = 0; i < o.warmup; i++) {
      await visitAll(false);
    }
    for (let i = 0; i < o.rounds; i++) {
      await visitAll(true);
    }
    // A third round for the maps whose rounds disagree by more than 0.5 ms.
    const unsteady = new Set(
      groups
        .filter(g =>
          g.spots.some(s =>
            ['base', 'branch'].some(
              v =>
                rounds[v][idOf(g, s)] &&
                !(v === 'base' && fromCache.has(g.map)) &&
                disagree(rounds[v][idOf(g, s)]),
            ),
          ),
        )
        .map(g => g.map),
    );
    if (unsteady.size) {
      notes.push(
        `a third round on ${[...unsteady].join(', ')}: two rounds disagreed by more than 0.5 ms`,
      );
      await visitAll(true, unsteady);
    }

    const spots = groups.flatMap(g =>
      g.spots.map(s => ({
        id: idOf(g, s),
        cam: s.cam,
        dist: s.dist,
        lod: s.lod,
        branch: aggregate(rounds.branch[idOf(g, s)]),
        ...(rounds.base[idOf(g, s)] ? { base: aggregate(rounds.base[idOf(g, s)]) } : {}),
      })),
    );
    if (base) {
      for (const g of groups) {
        if (!fromCache.has(g.map)) {
          const list = events.base[g.map]?.list ?? [];
          g.spots.forEach(s =>
            writeCache(
              cacheFile(
                cacheDir,
                base.sha,
                mach,
                o.target,
                idOf(g, s),
                o.secs,
                o.pixel,
                o.baseArt,
                o.game,
                o.champion,
                o.rank,
                o.rank,
              ),
              {
                rounds: rounds.base[idOf(g, s)],
                events: { list },
              },
            ),
          );
        }
      }
    }
    const run = {
      branch: `${shortSha(root)}${isDirty(root) ? '+dirty' : ''}`,
      ref: base && shortSha(root, base.sha),
      ...(versus && { versus: { target: o.target, runner: versus, skipped: o.ref } }),
      secs: o.secs,
      rounds: o.rounds,
      warmup: o.warmup,
      machine: mach,
      spots,
      events: Object.fromEntries(
        groups.map(g => [g.map, medianEvents(events.branch[g.map]?.list ?? [])]),
      ),
      // The base's events, measured or cached, to give each event's delta (report.mjs).
      ...(servers.base &&
        !versus && {
          baseEvents: Object.fromEntries(
            groups.map(g => [g.map, medianEvents(events.base[g.map]?.list ?? [])]),
          ),
        }),
      firstDraw: Object.fromEntries(Object.entries(firsts).map(([m, a]) => [m, median(a)])),
      notes,
      raw: rounds,
    };
    writeFileSync(join(out, 'report.json'), JSON.stringify(run, null, 1));
    console.log(`\n${text(run)}\n\nreport: ${join(out, 'report.json')}`);
  } finally {
    cleanup();
    rmSync(tmp, { recursive: true, force: true });
  }
};

main().catch(e => {
  console.error(e.message);
  process.exit(1);
});
