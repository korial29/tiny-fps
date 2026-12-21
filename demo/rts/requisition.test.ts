// @vitest-environment jsdom
// The requisition's Deploy button under the tactics' controls (control.ts): their capture
// listeners swallowed every click of the view, the screen's own too, and Deploy took none
// (2026-12-21: Enter alone deployed).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Box, Rts } from './camera';
import { createControl } from './control';
import { createRequisition } from './requisition';
import type { Tactics } from '../../src/shared/tactics/tactics';
import type { View } from './marks';
import type { World } from '../../src/shared/world';

const aborter = new AbortController();
afterEach(() => {
  aborter.abort();
  vi.unstubAllGlobals();
});

describe('the requisition under the tactics controls', () => {
  it('deploys on a click of Deploy, and the controls swallow the view’s clicks still', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const { signal } = aborter;
    const deploy = vi.fn();
    // Made first, as mount.ts makes it: its capture listeners come before the controls'.
    const req = createRequisition({ deploy, host: document.body, signal });
    createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: { squads: () => [], team: () => 0 } as unknown as Tactics,
      view: () => ({}) as View,
      toggle: () => {},
      send: () => {},
      signal,
      owns: req.owns,
    });
    req.show();
    const go = document.querySelector<HTMLButtonElement>('[data-go]')!;
    expect(go.disabled).toBe(false);
    go.click();
    expect(deploy).toHaveBeenCalledOnce();
    expect(req.isOpen()).toBe(false);
    // Closed, the screen owns nothing: a click is the view's, swallowed by the controls.
    const other = vi.fn();
    document.body.addEventListener('click', other);
    document.body.click();
    expect(other).not.toHaveBeenCalled();
  });
});
