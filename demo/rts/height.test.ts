import { describe, expect, it } from 'vitest';
import { HIGH_GROUND } from '../../src/shared/bot/height/data';
import { holdsHigh } from './height';

describe('the high ground a squad holds', () => {
  it('holds it when more than half its fighters up stand HIGH_GROUND over their enemy', () => {
    const up = { y: HIGH_GROUND, foeY: 0 };
    const low = { y: HIGH_GROUND - 0.5, foeY: 0 };
    const idle = { y: 10 };
    expect(holdsHigh([up, up, low])).toBe(true);
    expect(holdsHigh([up, up, low, idle])).toBe(false);
    expect(holdsHigh([up])).toBe(true);
    expect(holdsHigh([{ y: 0, foeY: 5 }])).toBe(false);
    expect(holdsHigh([])).toBe(false);
  });
});
