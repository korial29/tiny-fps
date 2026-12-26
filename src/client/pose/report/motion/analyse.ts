// motion-report's tests of a move's curves (data.ts MOTION): which joints are frozen, a single
// sine, locked to another of their chain, or a mirror of their other side. Pure numbers in, so
// scripts/motion-report.test.ts can feed it synthetic curves.
import { CHAINS, MOTION, SIDES } from './data';

export type Flag = 'frozen' | 'periodic' | 'lockstep' | 'mirror';

/** One joint's verdict: its range, the share of its energy in its strongest frequency, and flags. */
export interface Verdict {
  joint: string;
  /** Degrees. */
  range: number;
  /** 0 to 1; 0 when the joint hardly moves. */
  share: number;
  /** Hz of the strongest frequency. */
  hz: number;
  flags: Flag[];
  /** The partners behind a lockstep or mirror flag. */
  with: string[];
}

export interface Options {
  /** Chains and left/right pairs to test (the rig's by default). */
  chains?: string[][];
  sides?: [string, string][];
  /** The fewest times round in the frames judged for a curve to be `periodic` (0: any). */
  cycles?: number;
  /** Skip the mirror test: the move is symmetric by design. */
  allowSymmetric?: boolean;
}

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

/** The curve less its mean. */
const centred = (a: number[]) => {
  const m = mean(a);
  return a.map(v => v - m);
};

/** The correlation of `a` and `b` with `b` read `lag` frames later (a straight overlap). */
const corr = (a: number[], b: number[], lag: number): number => {
  const n = a.length - Math.abs(lag);
  if (n < 4) {
    return 0;
  }
  const x = centred(a.slice(Math.max(0, -lag), Math.max(0, -lag) + n));
  const y = centred(b.slice(Math.max(0, lag), Math.max(0, lag) + n));
  const d = Math.sqrt(x.reduce((s, v) => s + v * v, 0) * y.reduce((s, v) => s + v * v, 0));
  return d < 1e-12 ? 0 : x.reduce((s, v, i) => s + v * y[i], 0) / d;
};

/** The strongest frequency's share of the energy (Hann window, no DC) and where it is, Hz. */
export const spectrum = (a: number[], fps: number): { share: number; hz: number } => {
  const n = a.length;
  const m = mean(a);
  const w = a.map((v, i) => (v - m) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))));
  const power: number[] = [];
  for (let k = 1; k < Math.floor(n / 2); k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += w[i] * Math.cos((2 * Math.PI * k * i) / n);
      im -= w[i] * Math.sin((2 * Math.PI * k * i) / n);
    }
    power.push(re * re + im * im);
  }
  const total = power.reduce((s, v) => s + v, 0);
  if (total < 1e-12) {
    return { share: 0, hz: 0 };
  }
  let best = 0;
  let top = 0;
  power.forEach((p, i) => {
    const s = p + (power[i - 1] ?? 0) + (power[i + 1] ?? 0);
    if (s > top) {
      top = s;
      best = i;
    }
  });
  return { share: top / total, hz: ((best + 1) * fps) / n };
};

/** The best lag (frames, within `max`) of |correlation| between `a` and `b`, and its value at zero. */
const lagged = (a: number[], b: number[], max: number): { best: number; zero: number } => {
  let best = 0;
  let top = -1;
  for (let l = -max; l <= max; l++) {
    const c = Math.abs(corr(a, b, l));
    if (c > top + 1e-9 || (Math.abs(c - top) <= 1e-9 && Math.abs(l) < Math.abs(best))) {
      top = c;
      best = l;
    }
  }
  return { best, zero: corr(a, b, 0) };
};

/** The amplitude of a curve (peak to peak). */
const swing = (a: number[]) => Math.max(...a) - Math.min(...a);

/** Judges the curves (by joint) of a move at `fps`; `ranges` defaults to each curve's own swing. */
export const analyse = (
  curves: Record<string, number[]>,
  fps: number,
  ranges: Record<string, number> = {},
  o: Options = {},
): Verdict[] => {
  const { chains = CHAINS, sides = SIDES, cycles = 0 } = o;
  const range = (j: string) => ranges[j] ?? swing(curves[j]);
  const out = Object.keys(curves).map<Verdict>(joint => {
    const r = range(joint);
    const { share, hz } =
      r >= MOTION.periodicRange ? spectrum(curves[joint], fps) : { share: 0, hz: 0 };
    const flags: Flag[] = [];
    if (r < MOTION.frozen) {
      flags.push('frozen');
    }
    if (share > MOTION.periodic && (hz * curves[joint].length) / fps > cycles - 0.5) {
      flags.push('periodic');
    }
    return { joint, range: r, share, hz, flags, with: [] };
  });
  const by = new Map(out.map(v => [v.joint, v]));
  const flag = (a: string, b: string, f: Flag) => {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const v = by.get(x)!;
      if (!v.flags.includes(f)) {
        v.flags.push(f);
      }
      v.with.push(y);
    }
  };
  const max = Math.round(MOTION.lagMax * fps);
  const still = Math.round(MOTION.lag * fps);
  const both = (a: string, b: string) =>
    by.has(a) && by.has(b) && range(a) >= MOTION.pairRange && range(b) >= MOTION.pairRange;
  for (const chain of chains) {
    chain.forEach((a, i) =>
      chain.slice(i + 1).forEach(b => {
        if (!both(a, b)) {
          return;
        }
        const { best, zero } = lagged(curves[a], curves[b], max);
        if (Math.abs(zero) > MOTION.correlation && Math.abs(best) <= still) {
          flag(a, b, 'lockstep');
        }
      }),
    );
  }
  if (!o.allowSymmetric) {
    for (const [a, b] of sides) {
      if (!both(a, b)) {
        continue;
      }
      const [sa, sb] = [swing(curves[a]), swing(curves[b])];
      const alike = Math.min(sa, sb) / Math.max(sa, sb) > MOTION.alike;
      // At the same time, or half a cycle apart (a gait's alternation): either is a mirror.
      const { hz } = spectrum(curves[a], fps);
      const half = hz > 0 ? Math.round(fps / (2 * hz)) : 0;
      const c = Math.max(
        Math.abs(corr(curves[a], curves[b], 0)),
        Math.abs(corr(curves[a], curves[b], half)),
      );
      if (alike && c > MOTION.correlation) {
        flag(a, b, 'mirror');
      }
    }
  }
  return out;
};
