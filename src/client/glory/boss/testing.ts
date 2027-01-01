// A boss's execution played whole for its test and for tuning: on the boss as his own act has him, in his
// killer's eyes and as the others see it. load() (pose/report/run.ts) must have run.
import { TIP } from '../../katana/constants';
import { add, basis, dot, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Downed } from '../../pose/report/downed';
import { replay } from '../../pose/report/run';
import { rest, solve } from '../../rig';
import { soldier } from '../../soldier/draw';
import type { Runner } from '../../soldier/types';
import { STRIDE } from '../../mesh';
import { createGlory } from '../glory';
import type { View } from '../glory';
import { holding } from '../grip';
import { swordAt } from '../hilt';
import { moveOf } from '../played';
import { SABRE_TIP } from '../sabre/grip';
import type { Stage } from '../figure';
import { stageOn } from '../stage';
import { longOf, ownBlades } from '../steel';
import { at } from '../track';
import type { Arm, Move } from '../types';
import { marksOf, nearer } from './marks';
import type { Marks } from './marks';

const ACTS: Record<Arm, string> = { fists: 'smite', katana: 'fell', sabre: 'fell', claws: 'rake' };
const ROLES: Record<Arm, string> = {
  ...{ fists: 'marine', katana: 'ninja', sabre: 'marine', claws: 'hunter' },
};
type Solved = ReturnType<typeof solve>;

export interface Shot {
  e: number;
  move?: Move;
  mine: Solved;
  outer: Solved;
  his: Marks;
  stage: Stage;
  /** How far each limb that touches him is off its place, metres: [limb, in the killer's eyes, as the others see it]. */
  gaps: [number, number, number][];
  /** Where the move has the blade, from the hilt to its point; a Hunter's blades as they are drawn. */
  blade?: [Vec3, Vec3];
  view?: View;
  led: boolean;
}

/** `see` is told each shot with the boss's runner, posed as it is drawn. */
export const film = (
  kind: Downed,
  arm: Arm,
  until = 104,
  see?: (s: Shot, r: Runner) => void,
): Shot[] => {
  const out: Shot[] = [];
  let boss: Marks | undefined;
  const g = createGlory(
    id => arm === 'claws' && id === 1,
    undefined,
    () => arm === 'sabre',
    () => boss,
  );
  const o = { role: ROLES[arm], move: `${ACTS[arm]}${kind}`, frames: until + 16 };
  replay(o, ({ i, p, s, killer }) => {
    const e = i - 15;
    const foe = killer!.p;
    // In a match his killer's eyes have him as the last frame drew him.
    boss ??= marksOf(killer!.r);
    g.frame(p, [foe], 1 / 60);
    const own = rest([p.x, p.y, p.z], p.yaw);
    const mine = solve(g.laid()?.pose(own) ?? own);
    boss = marksOf(killer!.r);
    const move = moveOf(p, foe, arm === 'claws', arm === 'sabre');
    const outer = { pos: s.pos.map(v => [...v]), rot: s.rot.map(q => [...q]) } as Solved;
    const stage = stageOn(p, nearer(p, foe));
    const gaps = (move?.touches ?? [])
      .filter(t => at(t.on, e)[0] >= 0.99)
      .map((t): [number, number, number] => {
        const [to] = holding(t, e, stage, boss!);
        const off = (q: Solved) => Math.hypot(...sub(q.pos[t.limb + 2], to));
        return [t.limb, off(mine), off(outer)];
      });
    const [hold, way] = move?.hilt ? swordAt(move, e, stage, () => ({ ...boss!, kin: 'man' })) : [];
    const long = arm === 'sabre' ? SABRE_TIP : TIP;
    out.push({
      ...{ e, move, mine, outer, his: boss!, stage, gaps, led: g.led },
      blade: hold
        ? [hold, add(hold, mix([0, 0, 0], way!, long))]
        : arm === 'claws' && move
          ? ownBlades(mine, longOf(move, e, 'man'))
          : undefined,
      view: g.view({ at: [p.x, p.y + 1.6, p.z], yaw: p.yaw, pitch: 0, roll: 0, fov: 0 }),
    });
    see?.(out[out.length - 1], killer!.r);
  });
  return out;
};

/** Where `p` is in the picture of `v`: across and up, halves of its height, and metres ahead. */
export const inView = (v: View, p: Vec3): Vec3 => {
  const [r, u, f] = basis(v.yaw, v.pitch, v.roll);
  const d = sub(p, v.at);
  const z = dot(d, f);
  const h = Math.tan(((70 + v.fov) * Math.PI) / 360);
  return [dot(d, r) / z / h, dot(d, u) / z / h, z];
};

/** How near to `at` the nearest point of the skin of `r` is, metres, and where: his meshes as drawn. */
export const clearOf = (r: Runner, at: Vec3): [number, Vec3] => {
  const v: number[] = [];
  soldier(v, r, [0.1, 0.8, 0.2], 1);
  let [best, where] = [Infinity, at];
  for (let o = 0; o < v.length; o += STRIDE) {
    const d = Math.hypot(v[o] - at[0], v[o + 1] - at[1], v[o + 2] - at[2]);
    if (d < best) {
      [best, where] = [d, [v[o], v[o + 1], v[o + 2]]];
    }
  }
  return [best, where];
};
