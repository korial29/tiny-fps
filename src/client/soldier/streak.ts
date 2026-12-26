// The ribbon of light a runner's blade leaves (katana/trail.ts), sampled along its way since the last frame.
import { stroking } from '../katana/progress';
import type { Blade } from '../katana/trail';
import type { solve } from '../rig';
import { stance } from './stance';
import type { Runner } from './types';

type Solved = ReturnType<typeof solve>;

/** Marks `r`'s trail with the blade `ends` gives of the pose `s` drawn; `held`: the pose is not the cut's own this frame (halt.ts). */
export const streak = (r: Runner, s: Solved, ends: (s: Solved) => Blade, held = false) => {
  const [at, span] = stroking(r.p.cut ?? 0, r.prog, r.parry, r.flow);
  const posed = (p: number) => {
    const now = r.prog;
    r.prog = p;
    const by = stance(r).s;
    r.prog = now;
    return ends(by);
  };
  r.trail.mark(...ends(s), at, span, at === r.prog && !held ? posed : undefined);
};
