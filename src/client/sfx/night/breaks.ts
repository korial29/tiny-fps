// The weak spots the player breaks, heard (docs/INFILTRATION.md, The weak spots; the user, 2026-12-28):
// cracked masonry, a pane, a rusted grate. Every number of them: what each is made of, and how loud.
import { BLOW_HEARD } from '../../../shared/weak/data';
import type { Air, Blow, Partial } from '../katana/forge';
import { SOUND } from '../sounds';
import { mulberry } from '../synth';

/** Small things that fall or fly: `n` of them between `from` and `to` (s), thinning out, of `hz` at least and at most. */
interface Bits {
  n: number;
  from: number;
  to: number;
  hz: readonly [number, number];
  /** Seconds each takes to die away, and how loud the first is; the last has a third of it. */
  fall: number;
  vol: number;
  seed: number;
}

/** Each of `b`: when it falls, its pitch and its strength. */
const strew = ({ n, from, to, hz: [low, high], vol, seed }: Bits): [number, number, number][] => {
  const rand = mulberry(seed);
  const share = () => 0.5 + 0.5 * rand();
  return Array.from({ length: n }, (_, i) => {
    const k = ((i + share()) / n) ** 1.4;
    return [
      from + (to - from) * k,
      low * (high / low) ** share(),
      vol * (1 - 0.67 * k) * (0.5 + 0.5 * share()),
    ];
  });
};
/** Bits of stone: dry clicks. */
const grit = (b: Bits): Air[] =>
  strew(b).map(([at, hz, vol]) => [hz * 1.2, hz, hz * 0.8, 2.5, at, 0.002, b.fall, vol]);
/** Bits of glass: they ring. */
const splinters = (b: Bits): Partial[] =>
  strew(b).map(([at, hz, vol]) => [hz, 0, at, 0.001, b.fall, vol, hz / 90]);

/** A dull blow on cracked masonry. */
const BLOW: Blow = {
  air: [
    [420, 260, 130, 0.9, 0, 0.003, 0.13, 1.6, 0.2],
    [1300, 900, 500, 0.8, 0, 0.002, 0.05, 0.6, 0.4],
  ],
  steel: [[92, -2, 0, 0.004, 0.16, 0.7]],
};
/** What it shakes out of the joints. */
const CRUMBS: Blow = {
  air: [
    ...grit({ n: 16, from: 0.05, to: 0.55, hz: [700, 2600], fall: 0.035, vol: 1.3, seed: 303 }),
    [1500, 1100, 700, 0.7, 0.05, 0.05, 0.4, 0.16, 0.6],
  ],
  steel: [],
};
/** The wall gives way: a few heavy blocks one on the other, then the dust. */
const FALL: Blow = {
  air: [
    [300, 220, 120, 0.9, 0, 0.004, 0.16, 1.5, 0.3],
    [260, 180, 110, 0.9, 0.13, 0.004, 0.17, 1.7, 0.3],
    [340, 240, 130, 0.9, 0.22, 0.004, 0.14, 1.2, 0.3],
    [240, 160, 95, 0.9, 0.34, 0.004, 0.2, 1.5, 0.3],
    [280, 200, 120, 0.9, 0.5, 0.004, 0.14, 0.7, 0.3],
    ...grit({ n: 20, from: 0.06, to: 0.8, hz: [500, 2000], fall: 0.05, vol: 0.8, seed: 304 }),
    [900, 1300, 500, 0.6, 0.1, 0.16, 0.65, 0.3, 0.5],
  ],
  steel: [
    [84, -1.5, 0, 0.004, 0.18, 0.5],
    [70, -1.5, 0.13, 0.004, 0.2, 0.6],
    [62, -1.2, 0.34, 0.004, 0.24, 0.6],
  ],
};
/** A pane pressed in under a sleeve: a muffled crack, a few splinters laid down. */
const CRACK: Blow = {
  air: [
    [900, 620, 380, 0.9, 0, 0.003, 0.07, 1.3, 0.3],
    [2100, 1700, 1200, 1.6, 0.012, 0.001, 0.03, 1, 0.5],
    [2300, 1900, 1400, 1.8, 0.05, 0.001, 0.025, 0.7, 0.5],
  ],
  steel: [
    [1480, 0, 0.01, 0.001, 0.05, 0.1, 21],
    ...splinters({ n: 5, from: 0.2, to: 0.75, hz: [2300, 3900], fall: 0.07, vol: 0.1, seed: 305 }),
  ],
};
/** A pane struck standing, or shot: it bursts and rains down. */
const SHATTER: Blow = {
  air: [
    [3200, 4600, 3000, 0.7, 0, 0.002, 0.16, 1.5, 0.7],
    [700, 500, 300, 0.9, 0, 0.002, 0.07, 1, 0.2],
    [5200, 6200, 4800, 0.9, 0.08, 0.04, 0.5, 0.5, 0.9],
  ],
  steel: splinters({ n: 30, from: 0, to: 0.8, hz: [2200, 7600], fall: 0.12, vol: 0.2, seed: 306 }),
};
/** A blow on the rusted grate: bars that rattle in their stone, no bell. */
const CLANK: Blow = {
  air: [
    [1700, 1200, 700, 1, 0, 0.002, 0.06, 1, 0.4],
    [2100, 1700, 1300, 2, 0.05, 0.02, 0.16, 0.6, 0.95],
  ],
  steel: [
    [163, -0.3, 0, 0.002, 0.2, 0.4],
    [387, 0, 0, 0.001, 0.46, 0.3, 11],
    [911, 0, 0, 0.001, 0.38, 0.22, 17],
    [1627, 0, 0, 0.001, 0.24, 0.14, 23],
    [2543, 0, 0, 0.001, 0.08, 0.08, 31],
    // It knocks back against its frame.
    [421, 0, 0.09, 0.001, 0.3, 0.14, 13],
    [1010, 0, 0.09, 0.001, 0.1, 0.1, 19],
  ],
};
/** The bars tear out of the stone and drop on the wet floor. */
const BARS: Blow = {
  air: [
    [700, 1150, 900, 4, 0, 0.12, 0.12, 1.6, 0.95],
    [1500, 2300, 1900, 5, 0.03, 0.1, 0.1, 0.8, 0.95],
    [360, 240, 140, 0.9, 0.34, 0.003, 0.14, 1.4, 0.2],
    // The water it lands in.
    [900, 2100, 1100, 0.8, 0.35, 0.03, 0.26, 0.7, 0.7],
    ...grit({ n: 7, from: 0.45, to: 0.8, hz: [900, 1900], fall: 0.03, vol: 0.4, seed: 308 }),
  ],
  steel: [
    [98, -1, 0.34, 0.003, 0.18, 0.5],
    [342, 0, 0.34, 0.001, 0.26, 0.28, 9],
    [823, 0, 0.34, 0.001, 0.2, 0.2, 15],
    [1493, 0, 0.35, 0.001, 0.14, 0.12, 22],
    [365, 0, 0.52, 0.001, 0.18, 0.16, 12],
    [877, 0, 0.52, 0.001, 0.13, 0.1, 18],
  ],
};
/** What each is made of; the chunk renders them (render.ts), all at one peak. */
export const BREAKS: Readonly<Record<number, Blow>> = {
  [SOUND.NIGHT_BLOW]: BLOW,
  [SOUND.NIGHT_CRUMBS]: CRUMBS,
  [SOUND.NIGHT_FALL]: FALL,
  [SOUND.NIGHT_CRACK]: CRACK,
  [SOUND.NIGHT_SHATTER]: SHATTER,
  [SOUND.NIGHT_CLANK]: CLANK,
  [SOUND.NIGHT_BARS]: BARS,
};
export const BREAK_PEAK = 0.7;

/**
 * dB of a noise the guards hear `reach` metres off, so that the player hears how far he is heard: the
 * inverse law, 0 at the wall's 14 m, 5 less at the grate's 8, 11 less for a pane broken quietly.
 */
export const noisy = (reach: number): number => 20 * Math.log10(reach / BLOW_HEARD.wall[0]);
/**
 * dB that bring each to the same loudness (A-weighted) at the same reach: heard 14 m off, some 9 dB over the
 * player's own sprint and 10 under the siren; a pane broken quietly, a little over his walk.
 */
export const EVEN: Readonly<Record<number, number>> = {
  [SOUND.NIGHT_BLOW]: -1.5,
  [SOUND.NIGHT_CRUMBS]: -13.5,
  [SOUND.NIGHT_FALL]: -6,
  [SOUND.NIGHT_CRACK]: -13.5,
  [SOUND.NIGHT_SHATTER]: -15,
  [SOUND.NIGHT_CLANK]: -9.5,
  [SOUND.NIGHT_BARS]: -11,
};
/** The crumbs under each blow in turn (dB): the wall comes looser. The last goes under its fall. */
export const LOOSER = [-14, -8, -4];
/** How far each blow lowers what it strikes in pitch, how far any strays in pitch, and by how many dB. */
export const SLACK = 0.06;
export const STRAY = 0.05;
export const STRAY_DB = 1;
