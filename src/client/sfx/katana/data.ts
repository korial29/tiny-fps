// The katana heard (the user, 2026-12-26: serious, sharp, thin): fine steel, where its cuts were a
// broad whoosh shared with the fists and its hits an electric buzz. Each sound's air and partials
// (forge.ts). The current stays a faint accent.
import type { Blow } from './forge';

/**
 * The cuts through the air. Each peaks some 20 to 45 ms in, on the blade's fast part (CUT_LEAD,
 * combat/constants.ts): a narrow band that whips up and falls away, the edge's hiss over it, and a
 * whisper of steel left behind. The two takes of each stray from one another.
 */
/** Straight ahead: a dart, the highest and the shortest. */
export const THRUST: Blow = {
  stray: 0.05,
  air: [
    [3800, 7200, 5200, 3.2, 0, 0.012, 0.085, 2],
    [8000, 12500, 10500, 2, 0, 0.008, 0.045, 0.7],
  ],
  steel: [
    [7350, -0.3, 0.012, 0.01, 0.2, 0.05, 23],
    [10900, -0.3, 0.012, 0.01, 0.14, 0.035, 31],
  ],
};
/** Across: the band sweeps up and back down past the ear. */
export const ACROSS: Blow = {
  stray: 0.07,
  air: [
    [2100, 5300, 2900, 2.6, 0, 0.022, 0.15, 1.9],
    [6500, 11500, 7800, 2, 0.004, 0.016, 0.08, 0.8],
  ],
  steel: [
    [5480, -0.35, 0.02, 0.015, 0.26, 0.055, 17],
    [8270, -0.35, 0.02, 0.015, 0.2, 0.04, 26],
  ],
};
/** Down from above: longer, with a little more air under the same edge. */
export const SLASH: Blow = {
  stray: 0.06,
  air: [
    [1600, 4500, 2000, 2.3, 0, 0.028, 0.21, 2],
    [6000, 11000, 6500, 1.9, 0.008, 0.018, 0.1, 0.9],
  ],
  steel: [
    [4610, -0.4, 0.026, 0.015, 0.32, 0.06, 13],
    [7120, -0.4, 0.026, 0.015, 0.24, 0.045, 21],
  ],
};
/** A charged cut: a body of air drawn in under the edge and a longer tail; the edge as high as ever. */
export const HEAVY: Blow = {
  stray: 0.05,
  air: [
    [420, 1150, 480, 1.3, 0, 0.045, 0.3, 1.15],
    [1400, 4100, 1600, 2.2, 0.008, 0.034, 0.27, 2],
    [6500, 11500, 6000, 1.8, 0.02, 0.02, 0.15, 1.15],
  ],
  steel: [
    [3870, -0.3, 0.04, 0.02, 0.48, 0.075, 9],
    [6050, -0.3, 0.04, 0.02, 0.38, 0.055, 15],
    [9400, -0.3, 0.04, 0.02, 0.26, 0.035, 24],
  ],
};

/**
 * The blade in flesh: a razor's snick over in 20 ms, alone, then a short wet cut under it and a
 * restrained thump; at the end of it the current, a crackle hardly heard.
 */
export const HIT: Blow = {
  stray: 0.06,
  air: [
    [9500, 9500, 6500, 0.8, 0, 0.0008, 0.024, 2.4],
    [4600, 4200, 1500, 1.2, 0.012, 0.004, 0.1, 2.3, 0.6],
    [1500, 1300, 650, 1.6, 0.03, 0.006, 0.075, 1, 0.8],
    [6800, 6800, 7600, 4, 0.05, 0.004, 0.06, 0.35, 1],
  ],
  steel: [
    [6240, 0, 0, 0.0008, 0.07, 0.24, 37],
    [165, -4, 0.012, 0.003, 0.08, 0.45],
  ],
};
/** A heavy cut's or the last one's: the same snick, a longer tear through and more weight, under it. */
export const DEEP: Blow = {
  stray: 0.05,
  air: [
    [10000, 10000, 6000, 0.8, 0, 0.0008, 0.03, 2.8],
    [7000, 5600, 1300, 1.1, 0.01, 0.006, 0.2, 2.5, 0.55],
    [1500, 1200, 480, 1.4, 0.03, 0.008, 0.14, 1.3, 0.8],
    [6800, 6800, 7600, 4, 0.07, 0.004, 0.07, 0.35, 1],
  ],
  steel: [
    [5830, 0, 0, 0.0008, 0.12, 0.24, 29],
    [4270, -0.1, 0.012, 0.004, 0.36, 0.07, 14],
    [118, -2.5, 0.012, 0.004, 0.15, 0.68],
  ],
};
/** The cut that kills, over DEEP: a short drop into the chest and the blade ringing clean above it. */
export const KILL: Blow = {
  air: [[900, 700, 260, 1.2, 0.03, 0.02, 0.26, 0.8]],
  steel: [
    [92, -1.8, 0.022, 0.004, 0.36, 0.85],
    [3140, -0.04, 0.024, 0.002, 0.75, 0.13, 7],
    [4930, -0.04, 0.024, 0.002, 0.6, 0.1, 11],
    [7690, -0.04, 0.024, 0.002, 0.42, 0.06, 19],
  ],
};

/** Drawn: the hilt's click, the edge hissing up out of the scabbard, then a long fine ring as it clears it. */
export const DRAW: Blow = {
  air: [
    [5000, 5000, 4000, 1, 0, 0.001, 0.02, 1.1],
    [2900, 8800, 9600, 3, 0.012, 0.17, 0.09, 1.7, 0.35],
    [7000, 7000, 7600, 4, 0.2, 0.004, 0.12, 0.22, 1],
  ],
  steel: [
    [2870, 0.02, 0.15, 0.03, 0.75, 0.13, 5],
    [4610, 0.02, 0.16, 0.025, 0.72, 0.15, 8],
    [6930, 0.02, 0.17, 0.02, 0.6, 0.11, 13],
    [9710, 0.02, 0.17, 0.02, 0.42, 0.06, 21],
  ],
};
/** Put away: the steel sliding back down into the wood, its ring choked, and the guard home. */
export const SHEATHE: Blow = {
  air: [
    [9000, 7600, 3300, 3, 0, 0.03, 0.34, 1.6, 0.35],
    [2600, 2400, 1500, 1.2, 0.27, 0.001, 0.03, 1.5],
  ],
  steel: [
    [4610, -0.25, 0.01, 0.02, 0.3, 0.12, 8],
    [6930, -0.25, 0.01, 0.02, 0.26, 0.09, 13],
    [3350, 0, 0.27, 0.001, 0.16, 0.12, 17],
    [310, -1, 0.27, 0.001, 0.045, 0.4],
  ],
};

/** A blade struck by steel: its inharmonic modes [hz, how long, how loud], the lowest gone first. */
const MODES = [
  [1730, 0.13, 0.22],
  [2590, 0.24, 0.2],
  [3870, 0.42, 0.2],
  [5340, 0.55, 0.17],
  [7210, 0.46, 0.12],
  [9630, 0.3, 0.08],
];
/** A blade's ring: pitched `k` times, `late`, `vol` as loud and `long` as long. */
const struck = (k: number, late: number, vol: number, long: number): Blow['steel'] =>
  MODES.map(([hz, fall, v], i) => [hz * k, 0, late, 0.0008, fall * long, v * vol, 7 + 5 * i]);

/** A shot struck back off the flat: one hard bright tick of steel, its ring thin. */
export const PARRY: Blow = {
  stray: 0.04,
  air: [
    [8500, 8500, 6000, 0.7, 0, 0.0006, 0.028, 2.6],
    [3200, 3000, 2200, 1.2, 0, 0.0008, 0.03, 1.2],
  ],
  steel: struck(1.12, 0, 1.1, 0.95),
};
/** The blades meet (a saber lock): two edges, the second a moment after, biting on each other. */
export const CLASH: Blow = {
  air: [
    [7500, 7500, 5000, 0.7, 0, 0.0006, 0.035, 2.8],
    [2800, 2600, 1700, 1, 0, 0.0008, 0.05, 1.6],
    [9000, 8200, 5600, 3, 0.03, 0.015, 0.2, 0.9, 0.7],
  ],
  steel: [
    ...struck(1, 0, 1, 1.2),
    ...struck(1.19, 0.013, 0.7, 1),
    [210, -2.5, 0, 0.001, 0.09, 0.5],
  ],
};

/**
 * A cut stopped on the guard (the user, 2026-12-26): two edges knock `gap` seconds apart, the second
 * pitched `k`, and the hands choke them: dense, hardly a ring. Its two takes knock apart.
 */
const blocked = (gap: number, k: number): Blow => ({
  stray: 0.05,
  air: [
    [6800, 6400, 3600, 0.7, 0, 0.0006, 0.03, 2.4],
    [2700, 2500, 1500, 1, 0, 0.0008, 0.045, 1.8],
    [5600, 5200, 3400, 1, gap, 0.0008, 0.035, 1.5],
  ],
  steel: [
    ...struck(0.9, 0, 1.1, 0.34),
    ...struck(0.9 * k, gap, 0.9, 0.4),
    [260, -3, 0, 0.001, 0.05, 0.4],
  ],
});
export const BLOCK_A = blocked(0.011, 1.21);
export const BLOCK_B = blocked(0.019, 1.13);
/**
 * A cut parried, well timed: a needle of a tick, the foe's edge flung off up the blade, and a clean
 * high ring, thin and long, that no other sound of the blade has.
 */
export const PARRIED: Blow = {
  air: [
    [11000, 11000, 8500, 0.8, 0, 0.0005, 0.022, 2.8],
    [5200, 9800, 11500, 4, 0.006, 0.05, 0.12, 1.3, 0.3],
  ],
  steel: [
    [3280, 0, 0, 0.0006, 0.5, 0.1, 5],
    [4920, 0, 0, 0.0006, 0.98, 0.24, 4],
    [7430, 0, 0.004, 0.0008, 0.85, 0.19, 7],
    [10260, 0, 0.004, 0.0008, 0.6, 0.11, 11],
    [13100, 0, 0, 0.0006, 0.25, 0.07, 17],
  ],
};
/** The own guard going up: the blade turned in the hands, a touch of steel and no more. */
export const GUARD: Blow = {
  air: [
    [4200, 7600, 6200, 3, 0, 0.018, 0.06, 0.8, 0.3],
    [6000, 6000, 4800, 1, 0.022, 0.0008, 0.014, 0.7],
  ],
  steel: [
    [4180, 0, 0.022, 0.001, 0.1, 0.09, 13],
    [6650, 0, 0.022, 0.001, 0.13, 0.08, 19],
  ],
};
