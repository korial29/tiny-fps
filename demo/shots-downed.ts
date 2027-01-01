// A boss broken for the glory cameras (cfg.glory.boss): his acts, from the report's own
// (src/client/pose/report/downed.ts, which a ref's build takes from this checkout), and where his killer's
// move meets him, as he was last drawn: a ref from before its moves has none.
import type { Marks } from '../src/client/glory/boss/marks';
import { rd } from './shots/scene';
import { st } from './shots/state';
import type { Vec3 } from './shots-types';

export * as onBoss from '../src/client/pose/report/downed';
export const marked = (id: number): Marks | undefined => (rd as Partial<typeof rd>).struck?.(id);
/** What the Dreadnought bleeds: sparks, as a match throws them (beams/sparking.ts, which a ref may not have). */
export const sparks = (at: Vec3, n: number) => {
  for (let i = 0; i < n; i++) {
    st.tracer.spit([...at]);
  }
};
