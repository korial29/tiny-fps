// The infiltration's night in motion (the user, 2026-12-28: "ça se passe de nuit dans le calme"): the timing of the
// poses scripts/art/conquest/night_moves.py draws. Everything comes round together after LOOP frames, so the picture
// repeats with no jump.
import type { Act } from './actors';

/** Frames of the whole round, at MOTION_FPS: twelve seconds. */
export const LOOP = 144;

/** The searchlight's: its places on the slope, and how long it rests at either end. */
const BEAM = { places: 20, rest: 10 };
/** The guard's: his poses one way, those of his about-turn, and the frames each shows. */
const ROUND = { strides: 24, stride: 2, turn: [9, 3, 3, 9] };

/** The poses `at` gives frame by frame, as a play: each with the frames it holds. */
const played = (at: (frame: number) => number): NonNullable<Act['play']> => {
  const poses: number[] = [];
  const frames: number[] = [];
  for (let n = 0; n < LOOP; n++) {
    const pose = at(n);
    if (pose == poses.at(-1)) {
      frames[frames.length - 1]++;
    } else {
      poses.push(pose);
      frames.push(1);
    }
  }
  return { poses, frames };
};

/** There and back, slow at both ends, as a man swings a lamp. */
const beamAt = (n: number) => {
  const half = LOOP / 2;
  const k = Math.min(1, (n % half) / (half - BEAM.rest));
  const s = (1 - Math.cos(Math.PI * k)) / 2;
  return Math.round((n < half ? s : 1 - s) * (BEAM.places - 1));
};

const { strides, stride, turn } = ROUND;
const paces = Array.from({ length: strides }, () => stride);

export const NIGHT: readonly Act[] = [
  { who: 'beam', play: played(beamAt) },
  {
    who: 'guard',
    play: {
      poses: Array.from({ length: 2 * (strides + turn.length) }, (_, i) => i),
      frames: [...paces, ...turn, ...paces, ...turn],
    },
  },
  // The gate's lamp: steady, then its current fails a moment, twice a round and never alike.
  {
    who: 'lamp',
    play: {
      poses: [0, 1, 0, 2, 1, 0, 1, 0, 2, 0],
      frames: [37, 1, 2, 2, 1, 58, 1, 3, 1, 38],
    },
  },
  // He breathes slowly, no two breaths the same.
  {
    who: 'fighter',
    play: { poses: [0, 1, 0, 1, 0, 1, 0, 1], frames: [19, 17, 21, 14, 18, 18, 22, 15] },
  },
];
