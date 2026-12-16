// The rille of a generated Tranquility: its crossings (the bridge, the long jump, the stepping
// stones, the hand-made map's three, each where it lands there) at x drawn along it in a shuffled
// order, the spires with the power-ups between them, and the stretches of lip kept straight round
// each. The legs over each are the hand-made map's (nav/crossings.ts), moved along x: the lip is
// straight and the ground level round them, so they fly as they do there. No DOM, no Node API.
import { leap } from '../../routes/legs';
import type { Leg } from '../../routes/legs';
import type { Draw } from '../random';
import { CROSSINGS, CROSSING_GAP, ENDS, SECOND_JUMP, SPIRE_ROOM } from './data';
import type { Crossing, P2, Rille } from './types';

/** A lane's run: rushed, the bot running it does not stop to fight (Leg.rush). */
export const run = (x: number, z: number, y = 0): Leg => ({
  k: 'go',
  to: [x, z],
  y,
  sprint: true,
  rush: true,
});

/** The crossing of `kind` at x, its legs from its lane's end to blue's side. */
const crossing = (kind: Crossing['kind'], x: number): Crossing => {
  const { span, lane } = CROSSINGS[kind];
  const start: P2 = [x + lane[0], lane[1]];
  const [sx, sz] = start;
  const legs: Leg[] =
    kind === 'bridge'
      ? // Over the deck, level with the floor, to as far past the line as the lane starts before it.
        [run(sx, 280 - sz)]
      : kind === 'jump'
        ? // A sprint from 22 m back, jumped at the lip, a dash late in the air (nav/crossings.ts).
          [leap([sx, 147], [sx, 125], 0, { dash: 20 })]
        : // The stones at 1.2, 2.4 and 1.2 m, each a jump that comes down on it.
          [
            [sx, 150, sx, 145, 1.2],
            [sx, 145, sx + 4, 140, 2.4],
            [sx + 4, 140, sx, 135, 1.2],
            [sx, 135, sx, 130, 0],
          ].map(([ax, az, tx, tz, y]) =>
            leap([ax, az], [tx, tz], y, { sprint: false, land: true }),
          );
  const last = legs.at(-1)!;
  return { kind, x, span: [x - span[0], x + span[1]], start, legs, end: last.to };
};

/**
 * The rille drawn: its crossings in a shuffled order (a second long jump where it has room, by
 * chance), the gaps between them drawn, the spires in the widest room left. None when the spires
 * find no room.
 */
export const rille = (d: Draw): Rille | undefined => {
  const kinds = d.shuffle<Crossing['kind']>([
    'bridge',
    'jump',
    'stones',
    ...(d.chance(SECOND_JUMP) ? (['jump'] as const) : []),
  ]);
  const widths = kinds.map(k => CROSSINGS[k].span[0] + CROSSINGS[k].span[1]);
  const room =
    ENDS[1] - ENDS[0] - widths.reduce((s, w) => s + w, 0) - (kinds.length - 1) * CROSSING_GAP;
  if (room < 0) {
    return undefined;
  }
  // The room left shared among the gaps (the ends' and those between) by drawn weights.
  const weights = Array.from({ length: kinds.length + 1 }, () => 0.2 + d.next());
  const sum = weights.reduce((s, w) => s + w, 0);
  let at = ENDS[0];
  const crossings = kinds.map((k, i) => {
    at += Math.round((2 * room * weights[i]) / sum) / 2 + (i ? CROSSING_GAP : 0);
    const c = crossing(k, at + CROSSINGS[k].span[0]);
    at = c.span[1];
    return c;
  });
  if (at > ENDS[1]) {
    return undefined;
  }
  // The spires: places on the half metre SPIRE_ROOM clear of every span, two far apart.
  const free: number[] = [];
  for (let x = ENDS[0]; x <= ENDS[1]; x += 0.5) {
    if (crossings.every(({ span: [a, b] }) => x < a - SPIRE_ROOM || x > b + SPIRE_ROOM)) {
      free.push(x);
    }
  }
  const first = free.length ? d.pick(free) : undefined;
  const far = free.filter(x => first !== undefined && Math.abs(x - first) >= 24);
  if (first === undefined || !far.length) {
    return undefined;
  }
  const spires = [first, d.pick(far)].sort((a, b) => a - b);
  return {
    crossings,
    spires,
    straight: [
      ...crossings.map(({ span }): [number, number] => [span[0], span[1]]),
      ...spires.map((x): [number, number] => [Math.floor(x) - 3, Math.ceil(x) + 3]),
    ],
  };
};
