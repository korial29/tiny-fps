import { describe, expect, it } from 'vitest';
import { HUD_CSS } from '../css';
import { SHELL } from '../../play/shell';

describe('damage arcs overlay style', () => {
  it('clears the black background the shell gives every div', () => {
    expect(SHELL).toMatch(/div\{[^}]*background:#000/);
    const rule = /div\.hd\{([^}]*)\}/.exec(HUD_CSS)?.[1] ?? '';
    expect(rule).toContain('background:none');
    expect(rule).toContain('overflow:visible');
    expect(rule).toContain('text-shadow:none');
  });
});
