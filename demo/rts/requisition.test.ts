// @vitest-environment jsdom
// The requisition's Deploy button under the tactics' controls (control.ts): their capture
// listeners swallowed every click of the view, the screen's own too, and Deploy took none
// (2026-12-21: Enter alone deployed).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Box, Rts } from './camera';
import { createControl } from './control/control';
import { createRequisition, screenHtml } from './requisition';
import { SHOP } from '../../src/shared/tactics/force';
import { PLANE, VEHICLE_KINDS } from '../../src/shared/tactics/vehicles/data';
import type { Side } from './link/types';
import type { View } from './marks';
import type { World } from '../../src/shared/world';

// One a test: made with a signal already aborted, the controls would never go.
let aborter = new AbortController();
afterEach(() => {
  aborter.abort();
  aborter = new AbortController();
  vi.unstubAllGlobals();
});

describe('the requisition screen', () => {
  it('adds with +, removes with − and the cross, and tells each change', () => {
    const local = new AbortController();
    const req = createRequisition({ deploy: () => {}, host: document.body, signal: local.signal });
    req.show([1]);
    const click = (query: string, type = 'click') =>
      document.querySelector(query)!.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    const said = () => document.querySelector('#rts-req .said b')?.textContent;
    expect(said()).toBeUndefined();
    click('button[data-add="0"]');
    expect(req.force()).toEqual([1, 0]);
    expect(said()).toBe('+ Assault added: 80 points spent');
    click('button[data-drop="1"]');
    expect(req.force()).toEqual([0]);
    expect(said()).toBe('− Scouts removed: 60 points back');
    click('.add[data-add="2"]');
    click('button[data-slot="0"]');
    expect(req.force()).toEqual([2]);
    click('.add[data-add="2"]', 'contextmenu');
    expect(req.force()).toEqual([]);
    local.abort();
  });

  it('greys what cannot be added or removed', () => {
    const html = screenHtml([2, 2]);
    expect(html).toMatch(/data-add="2" title="Add one" disabled/);
    expect(html).toMatch(/data-drop="0" title="Remove one" disabled/);
    expect(html).toMatch(/data-add="0" title="Add one" >/);
  });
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
      tactics: { squads: () => [], team: () => 0, vehicles: () => [] } as unknown as Side,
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

/** The demo's shop on a map with motor pools. */
const MOTOR = { ...SHOP, vehicles: VEHICLE_KINDS };

describe('the requisition’s vehicles', () => {
  const press = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code }));
  const click = (query: string) => document.querySelector<HTMLElement>(query)!.click();

  it('adds jeeps from the same points, two at most, and hands them over on Deploy', () => {
    const deploy = vi.fn();
    const local = new AbortController();
    const req = createRequisition({
      deploy,
      host: document.body,
      signal: local.signal,
      shop: MOTOR,
    });
    req.show([1]);
    const left = () => document.querySelector('#rts-req .budget .left')!.textContent;
    click('[data-car="0"]');
    press('Digit4');
    expect(req.vehicles()).toEqual([0, 0]);
    expect(left()).toBe(`${MOTOR.budget - MOTOR.kinds[1].cost - 2 * 50}`);
    // A third is refused.
    click('[data-car="0"]');
    expect(req.vehicles()).toEqual([0, 0]);
    click('[data-park="0"]');
    expect(req.vehicles()).toEqual([0]);
    expect(document.querySelector('#rts-req .said b')!.textContent).toBe(
      '− Jeep removed: 50 points back',
    );
    click('[data-go]');
    expect(deploy).toHaveBeenCalledWith([1], [0]);
    local.abort();
  });

  it('never offers the plane for sale', () => {
    expect(VEHICLE_KINDS[PLANE]).toBeUndefined();
    expect(screenHtml([], MOTOR)).not.toMatch(/plane/i);
    expect(screenHtml([], MOTOR).match(/data-car=/g)).toHaveLength(2);
  });

  it('shows the squads alone on a map without motor pools', () => {
    const html = screenHtml([0], SHOP);
    expect(html).not.toMatch(/data-car|data-park|jeep|Vehicles/i);
  });
});
