// Who holds the fort (the user, 2026-12-23: the factions' emblems at their bases), drawn only: the
// statue of his emblem on the plinth in the yard's middle, his banners by the officer's door and
// inside the gate, and painted on his lorries' doors (2026-12-28). None where no faction is told (emblem/crests.ts).
import { PROPS } from '../../shared/fort/data';
import type { Crests } from '../emblem/crests';
import { banner } from '../emblem/banner';
import { HALO_RGB, LAYER } from '../emblem/data';
import { piece } from '../emblem/emit';
import { flats } from '../emblem/relief';
import { statue } from '../emblem/statue';
import { CREST_CLOTHS } from '../highline/data';
import { cross } from '../mesh';
import type { Vec3 } from '../mesh';
import { ring } from '../shape/rounded';
import type { Dress } from './dress/types';
import { doorsOf } from './props/lorry/lorry';

/** How bright they glow of themselves: a night's worth (CREST_LAMP is a day's). */
const GLOW = 0.34;

/** His emblem painted flat on a lorry's door, `r` its radius: matt paint, lit by the night as the door is. */
const painted = (
  out: number[],
  role: number,
  { at, out: n, r }: { at: Vec3; out: Vec3; r: number },
) => {
  const side = cross(n, [0, 1, 0]);
  // An emblem's y points down; only the upright winding matters, piece() turns each to face n.
  const flat = (q: readonly (readonly number[])[], off: number, rgb: number[]) =>
    piece(
      out,
      q.map(([x, y]): Vec3 => [
        at[0] - side[0] * x * r + n[0] * off,
        at[1] - y * r,
        at[2] - side[2] * x * r + n[2] * off,
      ]),
      n,
      rgb,
    );
  // A dark roundel under it.
  flat(ring(0, 0, 1.12, 12).slice(0, -1), 0, HALO_RGB);
  for (const { at: q, rgb, part } of flats(role)) {
    flat(q, (1 + part) * LAYER * 0.6, rgb);
  }
};

export const holder = (out: number[], [, [role]]: Crests, dress: Dress) => {
  if (role === undefined) {
    return;
  }
  // The plinth is the block shared/fort/data.ts stands there, 1.2 m high; its emblem looks to the gate.
  statue(out, { role, foot: [-4, 1.2, -5], yaw: Math.PI, scale: 1.05, glow: GLOW });
  const cloth = CREST_CLOTHS[1];
  for (const x of [16, 22]) {
    banner(out, {
      role,
      cloth,
      top: [x, 6.3, -12.8],
      yaw: Math.PI,
      width: 1.5,
      height: 3.6,
      reach: 0.2,
      lamp: GLOW,
    });
  }
  banner(out, {
    role,
    cloth,
    top: [5.2, 5.2, 33.8],
    yaw: 0,
    width: 1.4,
    height: 3,
    reach: 0.2,
    lamp: GLOW,
  });
  if (dress.props?.truck) {
    return;
  }
  for (const p of PROPS.filter(({ kind }) => kind === 'truck')) {
    for (const door of doorsOf(p)) {
      painted(out, role, door);
    }
  }
};
