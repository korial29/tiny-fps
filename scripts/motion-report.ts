// motion-report: plays a move as pose-report does and flags what makes it stiff, from the joints'
// curves (src/client/pose/report/motion/): a joint frozen, a single sine, two joints of a chain
// moving as one with no lag, a left and a right that mirror. pose-report says a pose is possible;
// this says whether the motion is alive (the user, 2026-12-19: always add imperfections, move the
// whole body, stagger the joints). See docs/CHARACTERS.md#motion-report.
//
//   npm run motion-report -- --role marine --move idle [--weapon kit] [--build male]
//                            [--frames 240] [--fps 60] [--allow-symmetric] [--json]
//
// --role and --move take a comma list or `all`. Exits 1 when any joint is flagged.
import { parseArgs } from 'node:util';
import { MOVES } from '../src/client/pose/report/moves';
import { analyse } from '../src/client/pose/report/motion/analyse';
import type { Verdict } from '../src/client/pose/report/motion/analyse';
import { MOTION } from '../src/client/pose/report/motion/data';
import { signals } from '../src/client/pose/report/motion/signals';
import { DIVINE, DIVINED, solvedKaze } from '../src/client/pose/report/goddess';
import { JUDGED, NAMED, solved } from '../src/client/pose/report/machine';
import { ROLES, WEAPONS, load, replay } from '../src/client/pose/report/run';
import type { Solved } from '../src/client/pose/report/angles';

const { values: o } = parseArgs({
  options: {
    role: { type: 'string', default: 'marine' },
    move: { type: 'string', default: 'idle' },
    weapon: { type: 'string', default: 'kit' },
    build: { type: 'string', default: 'male' },
    frames: { type: 'string' },
    fps: { type: 'string', default: '60' },
    json: { type: 'boolean', default: false },
    'allow-symmetric': { type: 'boolean', default: false },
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
      'usage: npm run motion-report -- --role <r> --move <m> [--weapon <w>] [--build male|female]',
      '                                [--frames n] [--fps n] [--allow-symmetric] [--json]',
      `flags: frozen (range under ${MOTION.frozen} deg), periodic (over ${MOTION.periodic * 100} % of the energy in one frequency),`,
      `       lockstep (two joints of a chain at correlation over ${MOTION.correlation}, no lag), mirror (left and right alike)`,
      `roles: ${Object.keys(ROLES).join(', ')}, all`,
      `moves: ${Object.keys(MOVES).join(', ')}, all`,
    ].join('\n'),
  );
  process.exit(unknown.length ? 2 : 0);
}

await load();
const fps = Number(o.fps);
let bad = false;
const out: string[] = [];
for (const role of roles) {
  for (const move of moves) {
    // The runner's pose is reused from frame to frame: keep a copy of each.
    const frames: Solved[] = [];
    replay(
      {
        role,
        move,
        frames: o.frames === undefined ? undefined : Number(o.frames),
        fps,
        build: +(o.build == 'female'),
        weapon: o.weapon,
      },
      f => {
        const s = f.r.machine
          ? solved(f.r.machine, f.p)
          : f.r.goddess
            ? solvedKaze(f.r.goddess, f.p)
            : f.s;
        frames.push({
          pos: s.pos.map(v => [...v]) as Solved['pos'],
          rot: s.rot.map(q => [...q]) as Solved['rot'],
        });
      },
    );
    // The Dreadnought and Kazehime are judged on their own joints (machine.ts, goddess.ts).
    const [names, own] =
      role === 'dread' ? [NAMED, JUDGED] : role === 'kaze' ? [DIVINE, DIVINED] : [];
    const { curves, ranges } = signals(frames, names);
    for (const j of own?.skip ?? []) {
      delete curves[j];
    }
    const verdicts = analyse(curves, fps, ranges, {
      allowSymmetric: o['allow-symmetric'],
      ...(MOVES[move].once ? { cycles: JUDGED.cycles } : {}),
      ...(own ? { chains: own.chains, sides: own.sides, cycles: own.cycles } : {}),
    });
    bad ||= verdicts.some(v => v.flags.length);
    const meta = `${role} ${move} (${o.weapon}, ${o.build}, ${fps} fps, ${frames.length} frames)`;
    out.push(o.json ? JSON.stringify({ role, move, verdicts }) : table(meta, verdicts));
  }
}
console.log(o.json ? `[${out.join(',\n')}]` : out.join('\n\n'));
process.exitCode = bad ? 1 : 0;

function table(meta: string, vs: Verdict[]): string {
  const w = Math.max(...vs.map(v => v.joint.length));
  const flagged = vs.filter(v => v.flags.length).length;
  return [
    `${meta}: ${flagged ? `${flagged} joints flagged` : 'clean'}`,
    ...vs.map(
      v =>
        `  ${v.joint.padEnd(w)}  range ${v.range.toFixed(1).padStart(6)} deg  top freq ${v.hz.toFixed(2)} Hz ${(v.share * 100).toFixed(0).padStart(3)} %  ${v.flags.join(' ')}${v.with.length ? ` (${[...new Set(v.with)].join(', ')})` : ''}`,
    ),
  ].join('\n');
}
