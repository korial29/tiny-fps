import { expect, test } from 'vitest';
import { MAPS } from '../../shared/maps';
import { STRIDE } from '../mesh';
import { MATTER } from './glsl';
import {
  BONY,
  cast,
  FLESHY,
  HORNY,
  IRONY,
  SLOT,
  unturned,
  VANES,
  vaned,
  WAYS,
  WIDTHS,
} from './matter';
import { fragAs } from '../../../test/shaders';

test('a feather stays in its slot whatever the offset, and its layers stay clear of the others', () => {
  for (const wide of WIDTHS) {
    for (let i = 0; i < WAYS; i++) {
      const a = (i / WAYS) * Math.PI * 2;
      const at = [-99, 0, 99].map(off => vaned([Math.cos(a), 0, Math.sin(a)], wide, off));
      const slot = i + WIDTHS.indexOf(wide) * WAYS;
      expect(at.map(l => Math.floor((l - VANES) / SLOT))).toEqual([slot, slot, slot]);
    }
  }
  expect(VANES + WAYS * WIDTHS.length * SLOT).toBeLessThan(-0.5);
  expect(Math.max(BONY, IRONY, FLESHY, HORNY)).toBeLessThan(VANES - 0.004);
});

test('a mirrored feather is the one whose shaft runs the other way along z', () => {
  const l = vaned([0.6, -0.1, 0.8], 3, 1.2);
  expect(unturned(l)).toBeCloseTo(vaned([0.6, -0.1, -0.8], 3, 1.2), 9);
  expect(unturned(BONY)).toBe(BONY);
});

test('a material is given once: what has one keeps it', () => {
  const o = [-1, -2, BONY].flatMap(l => Array.from({ length: STRIDE }, (_, i) => (i == 8 ? l : 0)));
  cast(o, 0, IRONY);
  expect([0, 1, 2].map(i => o[i * STRIDE + 8])).toEqual([IRONY, -2, BONY]);
});

test("the materials are in the map's program alone", () => {
  const of = (kind: string) => fragAs(MAPS.seraphfall, kind, '', false, '', '', '', MATTER);
  expect(of('LAND')).toContain('#define MATTER');
  expect(of('FLESH')).not.toContain('#define MATTER');
  expect(of('DEPTH')).not.toContain('#define MATTER');
  expect(fragAs(MAPS.highline, 'LAND')).not.toContain('#define MATTER');
});
