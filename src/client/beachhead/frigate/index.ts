// The frigate far out at sea, scenery alone: no collision, no light, no motion (docs/ASSAULT.md "The
// frigate"). Built once, with the landing's other pieces.
import { basis, place, type Vec3 } from '../../mesh';
import { lathe, rod } from '../../shape/lathe';
import { section, skin } from '../../shape/sweep';
import { flat } from '../paint';
import { block } from './block';
import { BLOCKS, DOMES, HELICOPTER, HELICOPTER_BLOCKS, HULL, MOORED, POLES, TONES } from './data';
import { hull } from './hull';

/** The helicopter on the flight deck. */
const helicopter = (o: number[]) => {
  const { at, body, sides, glass } = HELICOPTER;
  const rings = body.map(([x, y, up, wide]) =>
    section([at + x, HULL.deck + y, 0], [0, 0, 1], [0, 1, 0], wide, up, sides),
  );
  skin(o, rings.slice(0, glass + 1), flat(TONES.dark));
  skin(o, rings.slice(glass), flat(TONES.mast));
  HELICOPTER_BLOCKS.forEach(b => block(o, b, [at, HULL.deck, 0]));
};

export const frigate = (): number[] => {
  const o: number[] = [];
  hull(o);
  BLOCKS.forEach(b => block(o, b));
  for (const { at, r, tall } of DOMES) {
    const half = Array.from({ length: 7 }, (_, i): [number, number] => {
      const a = (i / 6) * Math.PI;
      return [r * Math.sin(a), -r * Math.cos(a)];
    });
    lathe(o, half, 1, at, TONES.house, -1, basis(0, 0), [1, tall, 1]);
  }
  for (const { from, to, r, tone } of POLES) {
    const side: Vec3 = from[2] == to[2] ? [0, 0, 1] : [1, 0, 0];
    rod(o, 1, from, to, side, r[0], TONES[tone], -1, [1, r[1] / r[0]]);
  }
  helicopter(o);
  const out: number[] = [];
  place(out, o, MOORED.at, basis(MOORED.yaw, 0), [0, 0, 0], 1);
  return out;
};
