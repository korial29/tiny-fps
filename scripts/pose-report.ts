// pose-report: plays a move for a class with the real physics and the real runner code, and
// prints the joints out of a body's range and the contacts off (src/client/pose/report/), so a
// pose is fixed from text before a render is spent on it. See docs/CHARACTERS.md#pose-report.
//
//   npm run pose-report -- --role hunter --move run [--weapon rifle] [--build female]
//                          [--frames 60] [--fps 60] [--json] [--twist]
//   npm run pose-report -- --role xeno --measure [--targets <file.json>]
//   npm run pose-report -- --role xeno --move idle --clearance chest:arm_l[,c:d] [--min 0.005] [--lod 1]
//
// --measure prints the standing pose's proportions (height, head, limbs, widths); --targets holds
// them to a file of {name: [target, tolerance]} and exits 1 on a FAIL (docs/CHARACTERS.md#pose-report).
// --clearance prints, per pair of the skin's parts, the least distance between them over every frame
// of the move and the frame it came on, a FAIL under --min (exit 1); `--clearance list` names the
// parts. A --targets file's "clearance": {"a:b": min} runs the same over --move (idle by default).
//
// The marine's shoulder bells have pairs of their own, bell_r:sleeve_r and bell_l:sleeve_l: how deep
// the upper arm stays under the bell (negative: out through it), the rim's gap to it
// and the inner edge's to the trunk.
//
// --role and --move take a comma list or `all`. Exits 1 when something is out of range.
// --known prints known.ts afresh from the test's runs (matrix.ts), for when a fix or an accepted
// change moves the frozen list: npm run -s pose-report -- --known > src/client/pose/report/known.ts
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import {
  clearance,
  clearanceLines,
  pairsOf,
  partsOf,
  skinOf,
} from '../src/client/pose/report/clearance';
import { BELL_PAIRS, bellClearance } from '../src/client/pose/report/bells';
import type { Clearance } from '../src/client/pose/report/clearance';
import { CLEARANCE } from '../src/client/pose/report/data';
import { json, table } from '../src/client/pose/report/format';
import { MATRIX, keyOf, worsts } from '../src/client/pose/report/matrix';
import { MOVES } from '../src/client/pose/report/moves';
import { HEAD, check, lines } from '../src/client/pose/report/proportions';
import type { Targets } from '../src/client/pose/report/proportions';
import { proportions } from '../src/client/pose/report/proportions';
import { ROLES, WEAPONS, lastPose, load, play } from '../src/client/pose/report/run';

const { values: o } = parseArgs({
  options: {
    role: { type: 'string', default: 'marine' },
    move: { type: 'string', default: 'idle' },
    weapon: { type: 'string' },
    build: { type: 'string', default: 'male' },
    frames: { type: 'string' },
    fps: { type: 'string', default: '60' },
    json: { type: 'boolean', default: false },
    known: { type: 'boolean', default: false },
    twist: { type: 'boolean', default: false },
    measure: { type: 'boolean', default: false },
    targets: { type: 'string' },
    clearance: { type: 'string' },
    min: { type: 'string' },
    lod: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const list = (v: string, all: Record<string, unknown>) =>
  v == 'all' ? Object.keys(all) : v.split(',').map(s => s.trim());
const weaponName = o.weapon ?? (o.measure ? 'none' : 'kit');
const roles = list(o.role, ROLES);
const moves = list(o.move, MOVES);
const unknown = [
  ...roles.filter(r => !(r in ROLES)).map(r => `role ${r}`),
  ...moves.filter(m => !(m in MOVES)).map(m => `move ${m}`),
  ...(weaponName in WEAPONS ? [] : [`weapon ${weaponName}`]),
  ...(['male', 'female'].includes(o.build) ? [] : [`build ${o.build}`]),
];
if (o.help || unknown.length) {
  console.log(
    [
      ...unknown.map(u => `unknown ${u}`),
      'usage: npm run pose-report -- --role <r> --move <m> [--weapon <w>] [--build male|female]',
      '                              [--frames n] [--fps n] [--json] [--twist]',
      '                              [--measure [--targets <file.json>]]',
      "--measure: the standing pose's proportions (idle, no weapon unless --weapon); --targets: {name: [target, tol]}, exit 1 on a FAIL",
      '                              [--clearance a:b[,c:d]|list [--min m] [--lod 0-3]]',
      `--clearance: per pair of the skin's parts, the least distance over the move (m) and its frame; FAIL under --min (default ${CLEARANCE.min}); \`--clearance list\` names the parts; on the skin at --lod (default ${CLEARANCE.lod}); --targets takes {"clearance": {"a:b": min}}`,
      "--twist: also the elbows' and knees' bend off their parent bone's frame (the rig's twist)",
      `roles: ${Object.keys(ROLES).join(', ')}, all`,
      `moves: ${Object.keys(MOVES).join(', ')}, all`,
      `weapons: ${Object.keys(WEAPONS).join(', ')} (kit: the class's own)`,
    ].join('\n'),
  );
  process.exit(unknown.length ? 2 : 0);
}

await load();
const lod = o.lod === undefined ? CLEARANCE.lod : Number(o.lod);
/** The clearances of `pairs` (a:b,c:d with their mins) over each move, for `role`. */
const clearances = (role: string, pairs: Record<string, number>): Clearance[][] => {
  const parts = partsOf(skinOf(role, lod, +(o.build == 'female')));
  // `a:b,c:d` keys, one pair each; the shoulder bells' are read by bells.ts, the skin's by clearance.ts.
  const each = Object.entries(pairs).flatMap(([k, min]) =>
    k.split(',').map(t => [t.trim(), min] as const),
  );
  const ofBells = each.filter(([k]) => k in BELL_PAIRS);
  const worn = ofBells.map(([k, min]) => ({ a: k.split(':')[0], b: k.split(':')[1], min }));
  if (worn.length && ROLES[role] !== ROLES.marine && ROLES[role] !== ROLES.astronaut) {
    throw new Error(`${role} wears no shoulder bells`);
  }
  const asked = each
    .filter(([k]) => !(k in BELL_PAIRS))
    .flatMap(([k, min]) => pairsOf(k, min, parts));
  return moves.map(move => {
    const run = {
      role,
      move,
      frames: o.frames === undefined ? undefined : Number(o.frames),
      fps: Number(o.fps),
      build: +(o.build == 'female'),
      weapon: weaponName,
    };
    return [
      ...(asked.length ? clearance(run, asked, lod) : []),
      ...(worn.length ? bellClearance(run, worn, lod) : []),
    ];
  });
};
if (o.clearance !== undefined && !o.measure && !o.targets) {
  if (o.clearance == 'list') {
    for (const role of roles) {
      console.log(
        `${role} parts: ${partsOf(skinOf(role, lod, +(o.build == 'female'))).join(', ')}`,
      );
    }
    process.exit(0);
  }
  const min = o.min === undefined ? CLEARANCE.min : Number(o.min);
  let fail = false;
  const text: string[] = [];
  for (const role of roles) {
    clearances(role, { [o.clearance]: min }).forEach((cs, k) => {
      fail ||= cs.some(c => !c.ok);
      const meta = `${role} ${moves[k]} (${weaponName}, ${o.build}, ${o.fps} fps, lod ${lod})`;
      text.push(
        o.json
          ? JSON.stringify({ role, move: moves[k], lod, clearance: cs })
          : [meta, ...clearanceLines(cs)].join('\n'),
      );
    });
  }
  console.log(o.json ? `[${text.join(',\n')}]` : text.join('\n\n'));
  process.exit(fail ? 1 : 0);
}
if (o.measure || o.targets) {
  const file: (Targets & { clearance?: Record<string, number> }) | undefined = o.targets
    ? JSON.parse(readFileSync(o.targets, 'utf8'))
    : undefined;
  // The pairs' clearance is held over the moves, not on the standing pose's proportions.
  const { clearance: pairs, ...targets } = file ?? {};
  let fail = false;
  const text: string[] = [];
  for (const role of roles) {
    const { s, ground } = lastPose({
      role,
      move: 'idle',
      frames: 30,
      fps: Number(o.fps),
      build: +(o.build == 'female'),
      weapon: weaponName,
      // The body's own, whatever stance its class stands in (ready/, 2026-12-21).
      plain: true,
    });
    const m = proportions(s, ground, HEAD[role == 'xeno' ? 'xeno' : 'human']);
    const checks = file ? check(m, targets as Targets) : [];
    const held = pairs ? clearances(role, pairs) : [];
    fail ||= checks.some(c => !c.ok) || held.flat().some(c => !c.ok);
    text.push(
      o.json
        ? JSON.stringify({
            role,
            measure: m,
            checks,
            ...(pairs ? { clearance: held.map((cs, k) => ({ move: moves[k], pairs: cs })) } : {}),
          })
        : [
            `${role} standing (${weaponName}, ${o.build})`,
            ...lines(m, checks),
            ...held.flatMap((cs, k) => [`${moves[k]}, lod ${lod}:`, ...clearanceLines(cs)]),
          ].join('\n'),
    );
  }
  console.log(o.json ? `[${text.join(',\n')}]` : text.join('\n\n'));
  process.exit(fail ? 1 : 0);
}
if (o.known) {
  const known = MATRIX.map(c => [keyOf(c), worsts(play(c))] as const).filter(
    ([, w]) => Object.keys(w).length,
  );
  console.log(
    [
      '// Generated by `npm run -s pose-report -- --known` (scripts/pose-report.ts): what each run of',
      '// the test (matrix.ts) has out of range today, the worst of each, in degrees or centimetres,',
      "// rounded up, as 'joint what over; ...'. report.test.ts fails on anything new or worse.",
      '// Fix them, then regenerate.',
      '',
      'export const KNOWN: Record<string, string> = {',
      ...known.map(
        ([k, w]) =>
          `  '${k}': '${Object.entries(w)
            .map(([j, v]) => `${j} ${v}`)
            .join('; ')}',`,
      ),
      '};',
    ].join('\n'),
  );
  process.exit(0);
}
const fps = Number(o.fps);
const frames = o.frames === undefined ? undefined : Number(o.frames);
const build = +(o.build == 'female');
let bad = false;
const out: string[] = [];
for (const role of roles) {
  for (const move of moves) {
    const checked = play({ role, move, frames, fps, build, weapon: weaponName, twist: o.twist });
    bad ||= checked.some(f => f.out.length);
    const meta = { role, move, weapon: weaponName, build: o.build, fps };
    out.push(
      o.json
        ? json(meta, checked)
        : table(`${role} ${move} (${weaponName}, ${o.build}, ${fps} fps)`, checked),
    );
  }
}
console.log(o.json ? `[${out.join(',\n')}]` : out.join('\n\n'));
process.exitCode = bad ? 1 : 0;
