// caves-report: the caves played from the first second to the boarding by the machine of test/caves-run.ts, each class
// and seed on the real room and map, to tune the level (docs/CAVES.md "Played by a machine").
//
//   npm run caves-report -- [--roles marine,ninja,hunter] [--seeds 8] [--from 0] [--most 30] [--leave] [--verbose]
// --leave: the third weapon stays where it is
import { parseArgs } from 'node:util';
import { ROLE } from '../src/shared/kit';
import { playCaves } from '../test/caves-run';
import type { Run } from '../test/caves-run';

const { values: o } = parseArgs({
  options: {
    roles: { type: 'string', default: 'marine,ninja,hunter' },
    seeds: { type: 'string', default: '8' },
    first: { type: 'string', default: '1' },
    from: { type: 'string', default: '0' },
    most: { type: 'string', default: '30' },
    leave: { type: 'boolean', default: false },
    verbose: { type: 'boolean', default: false },
  },
});
const PARTS = ['pit', 'tunnels', 'river', 'crystals', 'nest', 'ascent'];
const by = (r: Run) => PARTS.map((_, k) => r.deaths.filter(d => d.part === k).length);
const line = (name: string, cells: (string | number)[]) =>
  console.log(name.padEnd(10), cells.map(c => String(c).padStart(9)).join(' '));
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

line('', [
  'won',
  'minutes',
  'deaths',
  ...PARTS,
  'kills',
  'ammo min',
  'dry s',
  'men s',
  'chief s',
  'lost',
  'stuck',
]);
for (const role of o.roles.split(',')) {
  const runs: Run[] = [];
  for (let k = 0; k < +o.seeds; k++) {
    const seed = +o.first + k;
    const r = playCaves(ROLE[role.toUpperCase() as 'MARINE'], seed, {
      from: +o.from,
      most: +o.most,
      leave: o.leave,
    });
    runs.push(r);
    line(`${role} ${seed}`, [
      r.won ? 'yes' : 'NO',
      r.minutes.toFixed(1),
      r.deaths.length,
      ...by(r),
      r.kills,
      `${Math.round(r.ammo * 100)}%`,
      r.dry.toFixed(0),
      r.men.toFixed(0),
      r.chief.toFixed(0),
      r.lost.join('+'),
      r.stuck.length,
    ]);
    if (o.verbose) {
      console.log('  minutes', r.parts.map(m => m.toFixed(1)).join(' '));
      r.deaths.forEach(d => console.log('  death', PARTS[d.part], d.at.join(' '), '|', d.foes));
      r.stuck.forEach(s => console.log('  stuck', PARTS[s.part], s.at.join(' '), '|', s.left));
    }
  }
  const all = runs.map(by);
  line(`${role} mean`, [
    `${runs.filter(r => r.won).length}/${runs.length}`,
    mean(runs.map(r => r.minutes)).toFixed(1),
    mean(runs.map(r => r.deaths.length)).toFixed(1),
    ...PARTS.map((_, k) => mean(all.map(a => a[k])).toFixed(1)),
    mean(runs.map(r => r.kills)).toFixed(0),
    `${Math.round(mean(runs.map(r => r.ammo)) * 100)}%`,
    mean(runs.map(r => r.dry)).toFixed(0),
    mean(runs.map(r => r.men)).toFixed(0),
    mean(runs.map(r => r.chief)).toFixed(0),
    [0, 1].map(k => mean(runs.map(r => r.lost[k])).toFixed(1)).join('+'),
    mean(runs.map(r => r.stuck.length)).toFixed(1),
  ]);
}
