// The third weapon of the caves (docs/CAVES.md "The chief"; the user, 2026-12-31), by the dead guard at the edge of the plain: nothing tells of
// it but its own light, on it and on the grass round it, there from when the guards' chief is alone until it is found.
import type { CavesWire } from '../../../shared/caves/state';
import { GLOW, glow, ring } from '../../flag/flag';
import type { Vec3 } from '../../mesh';
import { LIGHT } from '../../render/lights';
import type { Light } from '../../render/lights';
import { rackWeapon } from '../../render/props';
import type { RackSet } from '../../render/props';
import type { Pieces } from '../../render/store';
import { ease } from '../../shape/ease';
import type { Out } from '../../verts';
import { arms } from '../../weapons/kit';
import { THIRD } from './data';

/** How it stands now: refilled each frame, read by the frame's lights and by its shaft (shaft.ts). */
export const prizeNow = { at: [0, 0, 0] as Vec3, k: 0, rgb: THIRD.gear.rgb as readonly number[] };
/** Since when it is offered, on the page's clock; undefined while it is not, -Infinity for a page that finds it so. */
let since: number | undefined;
let known = false;

/** Before the finds are drawn each frame: nothing of it unless layPrize() comes. */
export const awaits = (caves: CavesWire | undefined, t: number): void => {
  prizeNow.k = 0;
  if (!caves || caves.offered) {
    since ??= known && caves ? t : -Infinity;
  } else {
    since = undefined;
  }
  known = !!caves;
};

export const layPrize = (out: Out, pieces: Pieces, at: Vec3, t: number, set: RackSet): void => {
  const look = THIRD[set === 'none' ? 'gear' : set];
  const k = ease((t - (since ?? t)) / THIRD.comes);
  prizeNow.at = at;
  prizeNow.k = k * (0.85 + 0.15 * Math.sin(t * THIRD.beats));
  prizeNow.rgb = look.rgb;
  if (k <= 0) {
    return;
  }
  const from = out.length;
  const r = THIRD.r * k;
  ring(out, [at[0], at[1] + THIRD.ring, at[2]], r - THIRD.wide, r, [...look.rgb]);
  glow(out, from, THIRD.glow * GLOW * prizeNow.k);
  const up = at[1] + THIRD.up * k + THIRD.bob * Math.sin(t * 2);
  const turned = t * THIRD.turns;
  if (look.kind === undefined) {
    // The sabre upright, lit as far as it has come: its grip under its middle.
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const axes: Vec3[] = [
      [c, 0, -s],
      [s, 0, c],
      [0, 1, 0],
    ];
    arms.sabreAt(out, [at[0], up - THIRD.mid, at[2]], axes, 1, k, THIRD.away);
    return;
  }
  pieces.push({
    m: rackWeapon(look.kind, set),
    q: [0, Math.sin(turned / 2), 0, Math.cos(turned / 2)],
    t: [at[0], up, at[2]],
    k: look.size * k,
  });
};

const light: Light = {
  ...{ kind: LIGHT.POINT, p: [0, 0, 0], d: [0, -1, 0], cone: 0 },
  ...{ range: THIRD.range, color: [0, 0, 0], shadow: false },
};
const lights: Light[] = [];

/** The frame's lights with its own, in the place of the farthest glow (eggs/index.ts lit()). */
export const prizeLit =
  (lamps: (eye: Vec3) => readonly Light[]) =>
  (eye: Vec3): readonly Light[] => {
    const own = lamps(eye);
    if (prizeNow.k <= 0) {
      return own;
    }
    for (let i = 0; i < 3; i++) {
      light.p[i] = prizeNow.at[i] + (i === 1 ? THIRD.up : 0);
      light.color[i] = prizeNow.rgb[i] * THIRD.power * prizeNow.k;
    }
    lights.length = 0;
    for (let i = 0; i < own.length - 1; i++) {
      lights.push(own[i]);
    }
    lights.push(light);
    return lights;
  };
