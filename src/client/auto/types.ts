import type { Detail } from '../details/data';
import type { ShadowLevel } from '../render/cascade/levels';

/** The settings Auto picks. */
export interface Picks {
  /** One of PIXEL_SIZES (options/pixel.ts). */
  quality: number;
  shadows: ShadowLevel;
  /** Never Ultra, a choice by hand. */
  details: Exclude<Detail, 'ultra'>;
}

/** What was measured: ms a frame with every detail, on the heaviest map (HEAVIER), by quality; and the pixels each quality shades. */
export interface Costs {
  /** Undefined for a quality not measured. */
  ms: { low?: number; high: number; ultra?: number };
  /** Pixels by quality, in PIXEL_SIZES' order from Low; Ultra only where the screen offers it. */
  px: { low: number; medium: number; high: number; ultra?: number };
}

/** Why the picks are what they are: measured, drawn by the processor, out of time, or lowered after a match that lagged. */
export type Why = 'measured' | 'software' | 'slow' | 'late';

/** What is kept on this machine, and never leaves it. */
export interface Saved {
  /** What it was measured on: another of any asks for a new measure (state.ts due()). */
  version: number;
  screen: string;
  gpu: string;
  /** None until a measure came to something. */
  picks?: Picks;
  why?: Why;
  costs?: Costs;
  /**
   * A first reading that asks for less than the picks, not applied: a measure's, or a match's that lagged.
   * The next in a row applies it (settle.ts). `checked`: a measure found nothing wrong since that lag.
   */
  pending?: { costs: Costs; by: 'measured' | 'late'; checked?: boolean };
  /** Measures in a row that came to nothing. */
  fails?: number;
}
