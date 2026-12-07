import { describe, expect, it } from 'vitest';
// @ts-expect-error: a plain .mjs script, untyped
import { shadowedDefaults } from '../scripts/shadowed-defaults.mjs';

const check = shadowedDefaults as (text: string, file?: string) => { line: number; name: string }[];

describe('shadowed-defaults lint', () => {
  it('flags a default read from a name the body redeclares', () => {
    const src =
      'const S = [1];\nexport const f = (t: number[] = S) => {\n  if (t) {\n    const S = t;\n    return S;\n  }\n};';
    expect(check(src)).toEqual([{ line: 2, name: 'S' }]);
  });

  it('passes when the body uses another name', () => {
    const src =
      'const S = [1];\nexport const f = (t: number[] = S) => {\n  const skin = t;\n  return skin;\n};';
    expect(check(src)).toEqual([]);
  });
});
