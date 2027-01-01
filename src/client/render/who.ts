// What the renderer tells of a drawn runner by his id, and what it is told of him: his steps, his
// muzzle, his head, a pose laid over him, a parry met (Renderer). No GL.
import { glory } from '../glory/kit';
import { block } from '../katana/stop';
import { fend } from '../katana/ward/state';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { GRIN } from '../soldier/data/runner';
import { arms } from '../weapons/kit';
import type { Session } from './state';
import type { Renderer } from './types';

export type Who = Pick<
  Renderer,
  | 'steps'
  | 'burnt'
  | 'muzzle'
  | 'head'
  | 'middle'
  | 'struck'
  | 'pin'
  | 'parried'
  | 'blocked'
  | 'cheer'
>;

export const createWho = (S: Session): Who => ({
  steps: id => S.runners.get(id)?.gait.steps,
  burnt: id => !!S.runners.get(id)?.ember,
  muzzle: id => S.runners.get(id)?.tip,
  head: id => S.runners.get(id)?.s?.pos[J.HEAD],
  middle: id => {
    const at = S.runners.get(id)?.s?.pos;
    return (
      at &&
      ([0, 1, 2].map(
        i => (at[J.HEAD][i] + at[J.PELVIS][i] + (at[J.FOOT_L][i] + at[J.FOOT_R][i]) / 2) / 3,
      ) as Vec3)
    );
  },
  struck: id => glory.marksOf?.(S.runners.get(id)),
  pin: (id, f, curls, trophy) => {
    const r = S.runners.get(id);
    if (r) {
      [r.pin, r.pinned, r.trophy] = [f, curls, trophy];
    }
  },
  parried: (id, late, met) => {
    const r = S.runners.get(id);
    if (r?.bout) {
      arms.shielded(r.bout, met ?? 'parry', late);
    } else if (r && met) {
      fend(r.ward, met, late);
    } else if (r) {
      // At its block as the ball meets the blade where he is drawn, `late` s behind.
      r.parry = arms.PARRY_IN - late;
    }
  },
  blocked: id => {
    const r = S.runners.get(id);
    if (r?.bout) {
      arms.rebuffed(r.bout);
    } else if (r) {
      block(r.flow, true);
    }
  },
  cheer: ids =>
    ids.forEach(id => {
      const r = S.runners.get(id);
      if (r) {
        r.grin = GRIN;
      }
    }),
});
