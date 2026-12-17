// A generated Seraphfall's lanes (index.ts): from where a lane starts to its floor on the centre
// line, plain sprint jumps and one gated gap (data.ts GAPS) with the stones between them, sized
// so that every gap is one the legs cross (routes.test.ts). Red's half, toward -z. No DOM, no Node API.
import { piece } from '../../seraph/boxes';
import type { Kind, Piece } from '../../seraph/constants';
import type { Draw } from '../random';
import {
  GAPS,
  LANES,
  MID_FEATHERS,
  RUN_WALL,
  STONE,
  WANDER,
  type GapKind,
  type LaneKind,
} from './data';
import type { Gap, Lane, Stone } from './types';

/** What a lane's own stones are made of: the high lane feathers, the middle two feathers then bones, the low iron. */
const kindOf = (lane: LaneKind, i: number): Kind =>
  lane === 'high' ? 'feather' : lane === 'low' ? 'link' : i < MID_FEATHERS ? 'feather' : 'bone';

/** Whether a gap needs a run-up (all but a plain jump). */
export const gated = (k: GapKind): boolean => k !== 'step';

/**
 * The rise of each gap, drawn in its range, then moved within its range, the plain ones first in
 * a drawn order, till they climb `total`; none when they cannot.
 */
const risesOf = (d: Draw, kinds: GapKind[], plain: readonly [number, number], total: number) => {
  const range = (k: GapKind) => (gated(k) ? GAPS[k].rise : plain);
  const rises = kinds.map(k => d.step(range(k), 0.25));
  let off = total - rises.reduce((a, b) => a + b, 0);
  const order = d.shuffle(kinds.map((_, i) => i));
  for (const pass of [false, true]) {
    for (const i of order) {
      if (gated(kinds[i]) !== pass || Math.abs(off) < 1e-9) {
        continue;
      }
      const [lo, hi] = range(kinds[i]);
      const to = Math.min(hi, Math.max(lo, rises[i] + off));
      off -= to - rises[i];
      rises[i] = to;
    }
  }
  return Math.abs(off) < 1e-9 ? rises : undefined;
};

/** The stones' lengths between the gaps: each its least, the rest shared at random; none when it does not fit. */
const lengthsOf = (d: Draw, kinds: GapKind[], rest: number) => {
  const least = kinds
    .slice(1)
    .map((k, i) => (gated(k) || gated(kinds[i]) ? STONE.runUp : STONE.least));
  const room = rest - least.reduce((a, b) => a + b, 0);
  if (room < 0 || rest > least.length * STONE.most) {
    return undefined;
  }
  const w = least.map(() => 0.5 + d.next());
  const sum = w.reduce((a, b) => a + b, 0);
  const out = least.map((l, i) => l + (room * w[i]) / sum);
  return out.every(l => l <= STONE.most) ? out : undefined;
};

/**
 * A lane of `kind` along x `x`, from the stone `from` to the floor `end` on the centre line;
 * none when no draw of its gaps fits between them (TRIES of them).
 */
export const layLane = (
  d: Draw,
  kind: LaneKind,
  x: number,
  from: Stone,
  end: Stone,
  tries: number,
): Lane | undefined => {
  const L = LANES[kind];
  const span = from.z[0] - end.z[1];
  for (let t = 0; t < tries; t++) {
    const kinds: GapKind[] = Array.from({ length: d.int(L.plain) }, () => 'step');
    // The gated gap: the last, onto the centre line, or anywhere before it.
    const at = L.last ? kinds.length : d.int([0, kinds.length - 1]);
    kinds.splice(at, 0, d.pick(L.gated));
    const longs = kinds.map(k => d.step(GAPS[k].long, 0.25));
    const lengths = lengthsOf(d, kinds, span - longs.reduce((a, b) => a + b, 0));
    const rises = lengths && risesOf(d, kinds, L.rise, end.y - from.y);
    if (!lengths || !rises) {
      continue;
    }
    const gaps: Gap[] = kinds.map(k =>
      k === 'run' ? { kind: k, side: d.chance(0.5) ? 1 : -1 } : { kind: k },
    );
    const stones: Stone[] = [from];
    let z = from.z[0];
    let y = from.y;
    for (const [i, l] of lengths.entries()) {
      z -= longs[i];
      y += rises[i];
      // A run's two stones on one line: its wall stands along it.
      const wander = kinds[i] === 'run' || kinds[i + 1] === 'run' ? 0 : d.step(WANDER, 0.25);
      const prev = stones.at(-1)!;
      stones.push({
        x: kinds[i] === 'run' && i > 0 ? prev.x : x + wander,
        y,
        z: [z - l, z],
        half: d.step(L.half, 0.25),
        kind: kindOf(kind, i),
      });
      z -= l;
    }
    stones.push(end);
    return { kind, x, stones, gaps };
  }
  return undefined;
};

/** A lane's own pieces: its stones but the first and the last, and the feather on edge of a run. */
export const lanePieces = ({ stones, gaps }: Lane): Piece[] => [
  ...stones
    .slice(1, -1)
    .map(s => piece(s.kind, s.x - s.half, s.y - 1, s.z[0], s.x + s.half, s.y, s.z[1], 'z')),
  ...gaps.flatMap((g, i) => {
    if (g.kind !== 'run') {
      return [];
    }
    const [a, b] = [stones[i], stones[i + 1]];
    const x0 = a.x + g.side! * RUN_WALL.off;
    const x1 = x0 + g.side! * RUN_WALL.thick;
    return [
      piece(
        'feather',
        Math.min(x0, x1),
        a.y - RUN_WALL.under,
        b.z[1],
        Math.max(x0, x1),
        a.y + RUN_WALL.over,
        a.z[0],
        'z',
      ),
    ];
  }),
];
