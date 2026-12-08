// pose-report: plays a move for a class with the real physics and the real runner code, and
// prints the joints out of a body's range and the contacts off (src/client/pose/report/), so a
// pose is fixed from text before a render is spent on it. See docs/CHARACTERS.md#pose-report.
//
//   npm run pose-report -- --role hunter --move run [--weapon rifle] [--build female]
//                          [--frames 60] [--fps 60] [--json]
//
// --role and --move take a comma list or `all`. Exits 1 when something is out of range.
import { parseArgs } from 'node:util';
import { json, table } from '../src/client/pose/report/format';
import { MOVES } from '../src/client/pose/report/moves';
import { ROLES, WEAPONS, load, play } from '../src/client/pose/report/run';

const { values: o } = parseArgs({
  options: {
    role: { type: 'string', default: 'marine' },
    move: { type: 'string', default: 'idle' },
    weapon: { type: 'string', default: 'kit' },
    build: { type: 'string', default: 'male' },
    frames: { type: 'string' },
    fps: { type: 'string', default: '60' },
    json: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const list = (v: string, all: Record<string, unknown>) =>
  v == 'all' ? Object.keys(all) : v.split(',').map(s => s.trim());
const roles = list(o.role, ROLES);
const moves = list(o.move, MOVES);
const unknown = [
  ...roles.filter(r => !(r in ROLES)).map(r => `role ${r}`),
  ...moves.filter(m => !(m in MOVES)).map(m => `move ${m}`),
  ...(o.weapon in WEAPONS ? [] : [`weapon ${o.weapon}`]),
  ...(['male', 'female'].includes(o.build) ? [] : [`build ${o.build}`]),
];
if (o.help || unknown.length) {
  console.log(
    [
      ...unknown.map(u => `unknown ${u}`),
      'usage: npm run pose-report -- --role <r> --move <m> [--weapon <w>] [--build male|female]',
      '                              [--frames n] [--fps n] [--json]',
      `roles: ${Object.keys(ROLES).join(', ')}, all`,
      `moves: ${Object.keys(MOVES).join(', ')}, all`,
      `weapons: ${Object.keys(WEAPONS).join(', ')} (kit: the class's own)`,
    ].join('\n'),
  );
  process.exit(unknown.length ? 2 : 0);
}

await load();
const fps = Number(o.fps);
const frames = o.frames === undefined ? undefined : Number(o.frames);
const build = +(o.build == 'female');
let bad = false;
const out: string[] = [];
for (const role of roles) {
  for (const move of moves) {
    const checked = play({ role, move, frames, fps, build, weapon: o.weapon });
    bad ||= checked.some(f => f.out.length);
    const meta = { role, move, weapon: o.weapon, build: o.build, fps };
    out.push(
      o.json
        ? json(meta, checked)
        : table(`${role} ${move} (${o.weapon}, ${o.build}, ${fps} fps)`, checked),
    );
  }
}
console.log(o.json ? `[${out.join(',\n')}]` : out.join('\n\n'));
process.exitCode = bad ? 1 : 0;
