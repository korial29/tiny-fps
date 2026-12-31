// What bursts round the first barge (data.ts BURST, KNOCK; the user, 2026-12-31: "explosions close to the boat, and jolts"): a shell
// in the water beside the hull, and the hull knocked by it. Noise alone, nothing that rings. No DOM, no Web Audio.
import { level } from '../air';
import { glued } from '../glue';
import { MUSIC_RATE } from '../music';
import { mulberry } from '../synth';
import { band, patter } from './beds';
import { BURST, KNOCK } from './data';

/** A swell from `from` s, up over `rise`, that dies in `dies`. */
const swell = (t: number, { from, rise, dies }: { from: number; rise: number; dies: number }) => {
  const u = t - from;
  return u < 0 ? 0 : Math.min(1, u / rise) ** 1.5 * Math.exp(-Math.max(0, u - rise) / dies);
};
/** The water's or the hull's one give, `secs` long: a single swing, over before it is a note. */
const shove = (t: number, secs: number) => {
  const u = t / secs;
  return u * (2 - u) * Math.exp(1 - u);
};
const ended = (s: Float32Array, fades: number, peak: number) => {
  const end = fades * MUSIC_RATE;
  return level(
    s.map((x, i) => x * Math.min(1, (s.length - 1 - i) / end) ** 2),
    peak,
  );
};

/** A shell in the water: a dull boom, the column thrown up, then its mass and its spray back on the water and the deck. */
export const burst = (seed: number): Float32Array => {
  const { secs, boom, column, falls, spray, glue, peak } = BURST;
  const rand = mulberry(seed);
  const some = () => (rand() + 1) / 2;
  // No two takes alike: how deep it bursts, how high it throws.
  const [deep, high] = [0.85 + 0.3 * some(), 0.8 + 0.4 * some()];
  const [low, up, mass] = [boom, column, falls].map(({ hz }) =>
    band(rand, [hz[0] * deep, hz[1] * deep]),
  );
  const n = Math.round(secs * MUSIC_RATE);
  const drops = new Float32Array(n);
  patter(drops, spray.drops, seed + 1);
  const back = { ...falls, from: falls.from * high };
  const rains = { ...spray, from: spray.from * high };
  const out = Float32Array.from({ length: n }, (_, i) => {
    const t = i / MUSIC_RATE;
    return (
      boom.share * (low() * swell(t, boom) + boom.shove * shove(t, boom.give * deep)) +
      column.share * high * up() * swell(t, column) +
      falls.share * mass() * swell(t, back) +
      drops[i] * swell(t, rains)
    );
  });
  return ended(glued(level(out, 1), glue), 0.5, peak);
};

/** The hull knocked: a low thud through the deck, then its plates that give, a creak too uneven to be a note. */
export const knock = (seed: number): Float32Array => {
  const { secs, thud, groan, peak } = KNOCK;
  const rand = mulberry(seed);
  const [low, plate] = [band(rand, thud.hz), band(rand, groan.hz)];
  let [slip, left] = [0, 0];
  const out = Float32Array.from({ length: Math.round(secs * MUSIC_RATE) }, (_, i) => {
    const t = i / MUSIC_RATE;
    // The steel sticks and slips, slower and slower, never twice at the same pace.
    if (t > groan.from && --left < 0) {
      slip = 0.4 + 0.6 * Math.abs(rand());
      left = (MUSIC_RATE / (groan.slips * (1.3 - 0.5 * (t / secs)))) * (1 + 0.6 * rand());
    }
    slip *= 1 - 1 / (groan.dies * MUSIC_RATE);
    return (
      low() * swell(t, thud) +
      thud.shove * shove(t, thud.give) +
      groan.share * plate() * slip * swell(t, groan.over)
    );
  });
  return ended(out, 0.25, peak);
};
