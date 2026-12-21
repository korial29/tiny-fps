// @vitest-environment jsdom
// The commander's keys go to the room as tactics messages (multiplayer lot 5, 2026-12-21), as a
// remote page's do: control.ts calls the sim no more.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Box, Rts } from './camera';
import { createControl } from './control';
import type { View } from './marks';
import { PAD } from '../../src/shared/tactics/hook';
import type { TacticsText } from '../../src/shared/protocol/tactics';
import type { Tactics } from '../../src/shared/tactics/tactics';
import type { World } from '../../src/shared/world';

const aborter = new AbortController();
afterEach(() => {
  aborter.abort();
  vi.unstubAllGlobals();
});

describe('the tactics controls over the wire', () => {
  it('send the selected squad’s orders and buys as messages', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const sent: TacticsText[] = [];
    const sq = { team: 0, n: 1, ids: [], role: 0 };
    const order = vi.fn();
    createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: {
        squads: () => [{ team: 0, n: 0, ids: [], role: 0 }, sq],
        team: () => 0,
        priceOf: () => 50,
        bank: () => [40, 0],
        order,
      } as unknown as Tactics,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: aborter.signal,
    });
    const key = (code: string, shiftKey = false) =>
      window.dispatchEvent(new KeyboardEvent('keydown', { code, shiftKey }));
    key('Digit2');
    key('KeyH');
    key('KeyV');
    key('KeyR', true);
    key('Digit3', true);
    expect(sent).toEqual([
      { t: 'order', squads: [1], kind: 'hold' },
      { t: 'order', squads: [1], kind: 'stance' },
      { t: 'order', squads: [1], kind: 'buy', arg: PAD },
      { t: 'recruit', kind: 2, pad: false },
    ]);
    expect(order).not.toHaveBeenCalled();
  });
});
