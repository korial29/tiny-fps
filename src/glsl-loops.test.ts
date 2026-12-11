import { describe, expect, it } from 'vitest';
// @ts-expect-error: a plain .mjs script, untyped
import { constants, glslLoops } from '../scripts/glsl-loops.mjs';

const check = glslLoops as (
  text: string,
  known?: unknown,
) => { line: number; loop: string; why: string }[];
const consts = constants as (text: string) => unknown;

describe('glsl-loops lint', () => {
  it('accepts literal, template-constant, shader const and #define bounds', () => {
    const src = [
      'export const MAX = 16;',
      'const A = `',
      '#define N 4',
      'const int M = 8;',
      'for(int i=0;i<16;i++){if(i>=Vn-1)break;}',
      'for(int j=0;j<${MAX};j++){}',
      'for(int k=-3;k<=3;k++){}',
      'for(int a=0;a<N;a++){}',
      'for(int b=0;b<M*2+1;b++){}`;',
    ].join('\n');
    expect(check(src, consts(src))).toEqual([]);
  });

  it('flags a uniform bound, a call and an unknown template name', () => {
    const src = [
      'const MAX = 16;',
      'const A = `for(int i=0;i<Vn-1;i++){}',
      'for(int j=0;j<int(f.w);j++){}',
      'for(int k=0;k<${COUNT};k++){}`;',
    ].join('\n');
    const bad = check(src, consts(src));
    expect(bad.map(b => b.line)).toEqual([2, 3, 4]);
    expect(bad[0].why).toContain('"Vn"');
    expect(bad[2].why).toContain('COUNT');
  });
});
