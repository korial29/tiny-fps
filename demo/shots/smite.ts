// The `smites` script: an own melee blow landed at each [second, i] (i: 0 a hit, 1 a heavy one, 2 a
// kill; 3: an own parry, as net.ts tells it; 4 and 5: a cut his guard blocks, parries), told as a match tells it (melee/index.ts): the own striking hand held (Body.halt()), the
// `zap` foe held then thrown back (Tracer.smote()) and the camera's kick (Effects.smite()). The
// shots page runs no melee detection: the script says when the blow lands.
import { cfg } from './config';
import { rd } from './scene';
import { st, id, foeId } from './state';

/** The melee's numbers where the tree has them: a reference from before the hold has no HOLD. */
const melee = Object.values(
  import.meta.glob<{ HOLD?: number[]; SMITE_K: number[] }>('../../src/client/melee/constants.ts', {
    eager: true,
  }),
)[0];

/** The script's blows that land in this frame (from `was` to st.elapsed seconds). */
export const smiteFrame = (was: number) => {
  for (const [t, i] of cfg.smites ?? []) {
    if (!(was < t && t <= st.elapsed)) {
      continue;
    }
    if (i > 3) {
      const met = i === 5 ? 'parry' : 'block';
      st.own?.parried(met);
      rd.parried(id, 0, met);
      continue;
    }
    if (i === 3) {
      st.own?.parried();
      continue;
    }
    const hold = melee?.HOLD?.[i];
    if (hold === undefined) {
      continue;
    }
    (st.own as { halt?: (s: number) => void } | undefined)?.halt?.(hold);
    (st.tracer as { smote?: (id: number, way: [number, number], s: number) => void }).smote?.(
      foeId,
      [1, 1],
      hold,
    );
    st.feel.smite(1, melee!.SMITE_K[i]);
  }
};
