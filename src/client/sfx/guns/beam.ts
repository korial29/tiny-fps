// The laser side of the marine's shots (the user, 2026-12-30: they are meant to be lasers): a layer summed
// clean over the gun's own sound (render.ts), which stays whole under it.
import { RATE, mulberry } from '../synth';
import { filter } from './filter';
import { renderGun, takeSeed } from './render';
import type { Beam, Recipe } from './types';

/** How far each take is from its pitch: close shots are no melody, nor one held note. */
const TUNES = [0, 0.035, -0.03, 0.017] as const;
/** Faded with the gun's own end, seconds. */
const FADE = 0.04;
/** Samples between two moves of the air's band. */
const STEP = 16;

/** The pitch of `b` `t` seconds after its start, Hz: eased onto its low note. */
export const fallAt = ({ hz: [from, to], fall }: Beam, t: number) =>
  to * (from / to) ** Math.exp(-t / fall);

const swell = ([rise, tau]: readonly [number, number], t: number) =>
  Math.min(1, t / rise) * Math.exp(-Math.max(0, t - rise) / tau);

/** The beam alone, `secs` long, as loud as in the shot, for the take `take` seeded by `seed`. */
export const renderBeam = (b: Beam, secs: number, seed: number, take: number): Float32Array => {
  const out = new Float32Array(Math.ceil(secs * RATE));
  const rand = mulberry(seed + 77);
  const { air } = b;
  const tune = 1 + TUNES[take % TUNES.length];
  const start = Math.round(b.late * RATE);
  const phases = b.tones.map(() => Math.PI * rand());
  const [band, shut] = [filter(RATE), filter(RATE)];
  shut.tune(b.top, 0.6);
  let turns = 0;
  for (let i = start; i < out.length; i++) {
    const t = (i - start) / RATE;
    turns += (tune * fallAt(b, t)) / RATE;
    let x = 0;
    b.tones.forEach(([ratio, vol], k) => {
      x += vol * Math.sin(2 * Math.PI * ratio * turns + phases[k]);
    });
    if ((i - start) % STEP === 0) {
      const [from, to] = air.hz;
      band.tune(tune * (to + (from - to) * Math.exp(-t / air.env[1])), air.q);
    }
    x = Math.fround(x * swell(b.env, t)) + air.vol * swell(air.env, t) * band.band(rand());
    const end = Math.min(1, (out.length - 1 - i) / (FADE * RATE));
    out[i] = b.vol * shut.low(Math.fround(x)) * end ** 2;
  }
  return out;
};

/** The take `take` of the shot `r` first seeded by `first`, with its beam. */
export const renderShot = (r: Recipe, first: number, take: number): Float32Array => {
  const seed = takeSeed(first, take);
  const gun = renderGun(r, seed);
  const { beam } = r;
  if (!beam) {
    return gun;
  }
  const laser = renderBeam(beam, r.secs, seed, take);
  return gun.map((x, i) => beam.gun * x + laser[i]);
};
