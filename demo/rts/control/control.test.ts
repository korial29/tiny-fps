// @vitest-environment jsdom
// The commander's keys go to the room as tactics messages (multiplayer lot 5, 2026-12-21), as a
// remote page's do: control.ts calls the sim no more.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Box, Rts } from '../camera';
import { createControl } from './control';
import { GROUP_GAP, groupSpots } from '../group';
import type { View } from '../marks';
import { POINT_R } from '../../../src/shared/tactics/data';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import type { Side } from '../link/types';
import type { World } from '../../../src/shared/world';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the tactics controls over the wire', () => {
  it('give every squad selected at once (0) each order, and each its own spot', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const sent: TacticsText[] = [];
    const squads = [0, 1, 2].map(n => ({
      team: 0,
      n,
      ids: [],
      role: 0,
      aggressive: true,
      formation: 'wedge',
      command: { kind: 'hold', spots: new Map() },
    }));
    const local = new AbortController();
    const control = createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: {
        squads: () => squads,
        team: () => 0,
        alive: () => undefined,
        vehicles: () => [],
      } as unknown as Side,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
    });
    const key = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    key('Digit0');
    expect(control.selected()).toEqual(squads);
    key('KeyX');
    expect(sent).toEqual([0, 1, 2].map(n => ({ t: 'order', squads: [n], kind: 'retreat' })));
    sent.length = 0;
    // The same formation and stance for them all.
    key('KeyF');
    key('KeyV');
    expect(sent.slice(0, 3)).toEqual(
      [0, 1, 2].map(n => ({ t: 'order', squads: [n], kind: 'formation', arg: 'line' })),
    );
    expect(sent[3]).toEqual({ t: 'order', squads: [0], kind: 'stance', arg: 0 });
    local.abort();
    const spots = groupSpots([0, 5, 0], 0, 3, []);
    expect(spots.map(v => v[0])).toEqual([-GROUP_GAP, 0, GROUP_GAP]);
    // On a control point, all of them in it.
    for (const v of groupSpots([0, 5, 0], 1, 4, [{ at: [0, 5, 0] }])) {
      expect(Math.hypot(v[0], v[2])).toBeLessThan(POINT_R);
    }
  });

  it('send the selected squad’s orders and new squads as messages, R nothing', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const sent: TacticsText[] = [];
    const sq = { team: 0, n: 1, ids: [], role: 0, aggressive: true };
    const order = vi.fn();
    const local = new AbortController();
    createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: {
        squads: () => [{ team: 0, n: 0, ids: [], role: 0 }, sq],
        team: () => 0,
        order,
        vehicles: () => [],
      } as unknown as Side,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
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
      { t: 'order', squads: [1], kind: 'stance', arg: 0 },
      { t: 'recruit', kind: 2, pad: false },
    ]);
    expect(order).not.toHaveBeenCalled();
    local.abort();
  });
});

describe('the selection', () => {
  it('picks a squad by its number, and lets go of one lost, not of its number’s next', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const sq = (n: number) => ({ team: 0, n, ids: [], role: 0, aggressive: true });
    let squads = [sq(0), sq(2)];
    const sent: TacticsText[] = [];
    const local = new AbortController();
    const control = createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: { squads: () => squads, team: () => 0, vehicles: () => [] } as unknown as Side,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
    });
    const key = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    key('Digit3');
    expect(control.selected()).toEqual([squads[1]]);
    key('Digit0');
    squads = [squads[0], sq(2)];
    expect(control.selected()).toEqual([squads[0]]);
    key('KeyH');
    expect(sent).toEqual([{ t: 'order', squads: [0], kind: 'hold' }]);
    // None has the number: nothing is selected.
    key('Digit2');
    expect(control.selected()).toEqual([]);
    local.abort();
  });
});

describe('the tactics controls over the vehicles', () => {
  const car = (slot: number, kind: number) => ({
    team: 0,
    slot,
    kind,
    state: 'up',
    hp: 10,
    left: 0,
    rover: 0,
    driver: 16 + slot,
    at: [0, 0, 0],
  });
  const setup = (squads: unknown[]) => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const sent: TacticsText[] = [];
    const local = new AbortController();
    const control = createControl({
      cam: {} as Rts,
      box: {} as Box,
      world: {} as World,
      tactics: {
        squads: () => squads,
        team: () => 0,
        alive: () => undefined,
        vehicles: () => [car(0, 0), car(2, 1)],
      } as unknown as Side,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
    });
    const key = (code: string) => window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    return { control, sent, key, local };
  };

  it('gives each of a mixed selection its own order, and the squads’ keys to the squads alone', () => {
    const sq = { team: 0, n: 0, ids: [], role: 0, aggressive: true, formation: 'wedge' };
    const { control, sent, key, local } = setup([sq]);
    control.select([sq as never], [0, 2]);
    key('KeyX');
    expect(sent).toEqual([
      { t: 'order', squads: [0], kind: 'retreat' },
      { t: 'vehicle', slots: [0], kind: 'retreat' },
      { t: 'vehicle', slots: [2], kind: 'retreat' },
    ]);
    sent.length = 0;
    key('KeyC');
    key('KeyV');
    expect(sent.map(m => m.t)).toEqual(['order', 'order']);
    local.abort();
  });

  it('keeps to a selection of vehicles: hold and stop to them, no cover nor stance', () => {
    const { control, sent, key, local } = setup([]);
    control.select([], [0]);
    key('KeyH');
    key('KeyS');
    key('KeyC');
    key('KeyF');
    key('KeyG');
    expect(sent).toEqual([
      { t: 'vehicle', slots: [0], kind: 'hold' },
      { t: 'vehicle', slots: [0], kind: 'stop' },
    ]);
    // A jeep does not patrol: the plane alone.
    expect(control.patrolling()).toBe(false);
    control.select([], [2]);
    key('KeyG');
    expect(control.patrolling()).toBe(true);
    local.abort();
  });
});
