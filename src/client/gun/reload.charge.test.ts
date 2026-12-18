import { describe, expect, it } from 'vitest';
import { RAIL_CAP, RAIL_MAX } from '../../shared/constants/guns';
import { charge } from './reload';

describe('tesla capsule counter', () => {
  it('shows 60 for a full capsule and 99 for a full load', () => {
    expect(charge(RAIL_CAP)).toBe(60);
    expect(charge(RAIL_MAX)).toBe(99);
  });
});
