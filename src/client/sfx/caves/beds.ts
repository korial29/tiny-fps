// What the caves sound like round him with nobody in them (docs/CAVES.md "Sound"): the shafts' wind, the stream and its fall, the
// drops, then the clearing's insects and birds. Numbers in mix.ts.
import { HOLES } from '../../../shared/caves/map.data';
import { RIVER } from '../../caves/rock/data';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { BEDS, BIRDS, DROPS, SKY } from './mix';

const share = (x: number) => Math.min(1, Math.max(0, x));
const between = (x: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, x));

/** How much he is under the sky, 0 to 1. */
export const skyAt = ([x, y]: Vec3): number =>
  y > SKY.y ? share((x - SKY.x0) / (SKY.x1 - SKY.x0)) : 0;

/** The level of a bed `d` metres off: the inverse law past its `near`, eased to nothing at its `far`. */
const levelOf = (
  { most, near, far }: { most: number; near: number; far: number },
  d: number,
): number => (d >= far ? 0 : ((most * near) / Math.max(near, d)) * share((2 * (far - d)) / far));

/** The place round `eye` nearest the stream's bed, and its fall's foot. */
const streamFrom = ([x, , z]: Vec3): Vec3 => [
  between(x, RIVER.x),
  RIVER.level,
  between(z, RIVER.z),
];
const FOOT: Vec3 = [RIVER.foot, 2, RIVER.fall.z];

export const createBeds = (audio: Pick<Audio, 'play' | 'loop'>, random: () => number) => {
  const wind = audio.loop(SOUND.CAVES_WIND);
  const insects = audio.loop(SOUND.CAVES_INSECTS);
  const stream = audio.loop(SOUND.CAVES_STREAM);
  const fall = audio.loop(SOUND.CAVES_FALL);
  let [drop, bird] = [0, 0];
  let last = -1;
  const off = (at: Vec3, eye: Vec3, tall: number) =>
    Math.hypot(at[0] - eye[0], tall * (at[1] - eye[1]), at[2] - eye[2]);
  /** Somewhere round `eye`, `up` over it. */
  const round = (eye: Vec3, near: number, span: number, up: number): Vec3 => {
    const [way, r] = [2 * Math.PI * random(), near + span * random()];
    return [eye[0] + r * Math.sin(way), eye[1] + up, eye[2] + r * Math.cos(way)];
  };
  const strayed = (stray: number) => 1 + stray * (2 * random() - 1);
  /** `t` s, his eyes, and whether small sounds are let in: none over a fight nor a scene. */
  return (t: number, eye: Vec3, calm: boolean) => {
    const sky = skyAt(eye);
    const shaft = Math.min(
      ...HOLES.map(({ at: [x, z], r }) => Math.max(0, Math.hypot(x - eye[0], z - eye[2]) - r)),
    );
    const gust = 0.8 + 0.2 * Math.sin(t / 2.9) * Math.sin(t / 4.7);
    const { all, most, far } = BEDS.wind;
    const under = all + (most - all) * share(1 - shaft / far) ** 2;
    wind.set(gust * (under + (BEDS.day.wind - under) * sky), 1 + 0.05 * Math.sin(t / 5.3));
    insects.set(BEDS.day.insects * sky, 1);
    const by = streamFrom(eye);
    stream.set((1 - sky) * levelOf(BEDS.stream, off(by, eye, BEDS.stream.tall)), 1, by);
    fall.set((1 - sky) * levelOf(BEDS.fall, off(FOOT, eye, BEDS.fall.tall)), 1, FOOT);
    if (!calm) {
      [drop, bird] = [Math.max(drop, t + DROPS.every), Math.max(bird, t + BIRDS.every)];
      return;
    }
    if (t >= drop) {
      drop = t + DROPS.every + DROPS.more * random();
      if (random() >= sky) {
        const pool = random() < DROPS.pool;
        audio.play(
          pool ? SOUND.CAVES_PLINK : SOUND.CAVES_DRIP,
          round(eye, DROPS.near, DROPS.span, -1),
          DROPS.db,
          strayed(DROPS.stray),
        );
      }
    }
    if (t >= bird) {
      bird = t + BIRDS.every + BIRDS.more * random();
      if (random() < sky) {
        last = last === SOUND.CAVES_BIRD ? SOUND.CAVES_CHIRP : SOUND.CAVES_BIRD;
        audio.play(
          last,
          round(eye, BIRDS.near, BIRDS.span, BIRDS.up),
          BIRDS.db,
          strayed(BIRDS.stray),
        );
      }
    }
  };
};
