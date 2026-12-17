// map-report: a map's numbers before its pictures (src/client/maps/report/), as pose-report is a
// pose's: how far each half is from the mirror image of the other, the brushes into each other and
// the cracks, the room a body has at its spawns, flags, racks and pick-ups, each route leg flown
// with the real physics (where it landed and how far from its aim), the scenery's vertices by level
// of detail, and the racks it lacks. See docs/PLAN.md#map-report.
//
//   npm run map-report -- [--map highline|tranquility|landfall|seraphfall|rooftops|all] [--json]
//   npm run map-report -- --map seraphfall --measure sym,route.halo [--targets <file.json>]
//
// --measure prints only the measures it names (a name, its leading part, `*` for one part) and the
// notes of those; --targets holds the measures to a file of {name: [target, tolerance]} (for every
// map) or {<map>: {name: [target, tolerance]}}, over the defaults every map in MAPS is held to
// (src/client/maps/report/data.ts). Exits 1 when a measure leaves its target, 2 on a bad argument.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { measureLines } from '../src/client/maps/report/format';
import { report } from '../src/client/maps/report/measure';
import { defaults, fileTargets, hold, picks } from '../src/client/maps/report/targets';
import type { TargetFile } from '../src/client/maps/report/targets';
import { load } from '../src/client/pose/report/run';
import { ROOFTOPS } from '../src/shared/map';
import { MAPS } from '../src/shared/maps';
import type { WorldDef } from '../src/shared/world';

const { values: o } = parseArgs({
  options: {
    map: { type: 'string', default: 'all' },
    measure: { type: 'string' },
    targets: { type: 'string' },
    json: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

/** The maps by key: MAPS, and the Rooftops test course (no defaults: it is not mirrored). */
const ALL: Record<string, WorldDef> = { ...MAPS, rooftops: ROOFTOPS };
const keys = o.map == 'all' ? Object.keys(MAPS) : o.map.split(',').map(s => s.trim());
const unknown = keys.filter(k => !(k in ALL));
if (o.help || unknown.length) {
  console.log(
    [
      ...unknown.map(u => `unknown map ${u}`),
      'usage: npm run map-report -- [--map <m>[,<m>]|all] [--measure <names>] [--targets <file.json>] [--json]',
      `maps: ${Object.keys(ALL).join(', ')}, all (the maps in MAPS)`,
      '--measure: a comma list of names, leading parts (sym, route.halo) or patterns with * for one part',
      '--targets: {name: [target, tol]} or {<map>: {name: [target, tol]}}; exit 1 on a FAIL',
    ].join('\n'),
  );
  process.exit(unknown.length ? 2 : 0);
}

await load();
const file: TargetFile = o.targets ? JSON.parse(readFileSync(o.targets, 'utf8')) : {};
const asked = o.measure?.split(',').map(s => s.trim());
let fail = false;
const out: string[] = [];
for (const key of keys) {
  const r = await report(key, ALL[key]);
  const names = Object.keys(r.measure).filter(n => !asked || asked.some(a => picks(a, n)));
  const checks = hold(
    r.measure,
    { ...defaults(key, key in MAPS), ...fileTargets(file, key) },
    names,
  );
  fail ||= checks.some(c => !c.ok);
  // A note goes with the measures its leading name picks, or that pick it (route.halo.red for route.halo).
  const notes = r.notes.filter(n => {
    const lead = n.split(/[: ]/)[0];
    return !asked || asked.some(a => picks(a, lead) || picks(lead, a));
  });
  out.push(
    o.json
      ? JSON.stringify({
          map: key,
          measure: Object.fromEntries(names.map(n => [n, r.measure[n]])),
          checks,
          notes,
        })
      : [
          `${key} (${ALL[key].name ?? key})`,
          ...measureLines(r, names, checks),
          ...notes.map(n => `  ${n}`),
        ].join('\n'),
  );
}
console.log(o.json ? `[${out.join(',\n')}]` : out.join('\n\n'));
process.exitCode = fail ? 1 : 0;
