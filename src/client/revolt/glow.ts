// What lights the insurgent city's streets besides its lamps: its fires, the beams of the cars left running, the
// shops' signs and their windows. Each a bare bulb in the colour of what it stands for.
import { CARS, SHAPES, groundOf } from '../../shared/revolt/cars';
import type { LampAt } from '../fort/data';
import type { Vec3 } from '../mesh';
import { GLOW } from './data';
import { SHOPFRONTS, TRADES } from './shops/data';
import { frontOf } from './shops/frame';
import { FIRES } from './street/data';

const bulb = ([x, y, z]: Vec3, { color, range }: { color: Vec3; range: number }): LampAt => ({
  at: [x, y + 0.01, z],
  low: 0.01,
  color,
  range,
});

/** Those up on the towers light nobody. */
const STREET_TOP = 8;

export const glows = (): LampAt[] => [
  ...FIRES.filter(f => f[1] < STREET_TOP).map(([x, y, z]) =>
    bulb([x, y + GLOW.fire.up, z], GLOW.fire),
  ),
  ...CARS.filter(c => c.wear === 'open').map(c => {
    const { beam } = GLOW;
    const a = (c.turn * Math.PI) / 2;
    const o = SHAPES[c.model].l / 2 + beam.out;
    return bulb([c.x - Math.sin(a) * o, groundOf(c) + beam.up, c.z - Math.cos(a) * o], beam);
  }),
  ...SHOPFRONTS.flatMap(it =>
    it.bays
      .filter(b => b.sign || (b.room && b.state !== 'burnt'))
      .map(b => {
        const { sign, room } = GLOW;
        const to = frontOf(it);
        const mid = (b.a + b.b) / 2;
        return b.room
          ? bulb(to([mid, room.up, room.out]), room)
          : bulb(to([mid, sign.up, sign.out]), {
              range: sign.range,
              color: TRADES[b.trade].neon.map(v => v * sign.k) as Vec3,
            });
      }),
  ),
];
