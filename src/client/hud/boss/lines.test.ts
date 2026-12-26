// Every line under the bosses' bars holds on one row. jsdom lays nothing out, so the bound is in
// letters, measured in Chrome at 800 px (2026-12-25): the bar is 360 px, 340 on the hunted player's
// strip, and its 11 px spaced capitals take 8.5 px a letter at most.
import { describe, expect, it } from 'vitest';
import {
  ACT_LINES,
  BARE_LINE,
  BROKEN_LINE,
  EYE_LINE,
  HELD_LINE,
  HER_LINES,
  HUNT_LINE,
  IT_LINES,
  PHASE_NAMES,
  PLATE_LINES,
  RIDE_LINE,
  holdsLine,
  shrinesLine,
} from './data';

/** The letters a line holds under the hunted strip. */
const FITS = 40;

describe('the lines under the bosses’ bars', () => {
  it('all hold on one row at 800 px', () => {
    const lines = [
      ...[ACT_LINES, HER_LINES, IT_LINES, PLATE_LINES, PHASE_NAMES].flatMap(t => Object.values(t)),
      BROKEN_LINE,
      HUNT_LINE,
      HELD_LINE,
      holdsLine('Player 667'),
      BARE_LINE,
      EYE_LINE,
      RIDE_LINE,
      shrinesLine(3),
    ];
    expect(lines.filter(l => l.length > FITS)).toEqual([]);
  });
});
