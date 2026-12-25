// @vitest-environment jsdom
// The tactics page on a server's room (multiplayer lot 7, 2026-12-21): mountTactics() through
// socketLink() over a stand-in socket, the game a stand-in too. The roster seats us, the
// page asks for our ready, sent over the socket by Enter; the page waits for the other commander with
// the room's countdown, and our team's MSG_TACTICS frames fill the boards; a room whose seats are
// taken sends us back to the lobby.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeTactics } from '../../src/shared/protocol/tactics';
import type { TacticsFrame } from '../../src/shared/protocol/tactics';
import type { ServerText } from '../../src/shared/protocol/text';
import type { PlayerInfo, SocketLike } from '../../src/shared/types';
import type { Match } from '../../src/shared/tactics/match';
import { SEATS_TAKEN } from '../../src/shared/tactics/seating';

const games = vi.hoisted(() => ({
  socket: undefined as SocketLike | undefined,
  roster: [] as PlayerInfo[],
}));
vi.mock('../../src/client/play/entry', () => ({
  tinyFps: (container: HTMLElement, opts: { socket: SocketLike }) => {
    games.socket = opts.socket;
    // The game's canvas in its shadow root, where mount.ts looks for it.
    const el = document.createElement('div');
    el.attachShadow({ mode: 'open' }).append(document.createElement('canvas'));
    container.append(el);
    opts.socket.onopen = () => opts.socket.send(JSON.stringify({ t: 'join', name: 'Ann' }));
    return { on: () => {}, players: () => games.roster, destroy: () => el.remove() };
  },
}));
vi.mock('../../src/client/classes/kit', () => ({ loadClasses: () => Promise.resolve() }));
vi.mock('../../src/client/weapons/kit', () => ({ loadWeapons: () => Promise.resolve() }));
const scenery = vi.hoisted(() => ({ load: () => Promise.resolve({}) as Promise<unknown> }));
vi.mock('../../src/client/render/scenery/decor', () => ({ decor: () => scenery.load() }));

// jsdom has no pointer lock: the probe (perf-probe.ts) keeps the browser's own at its import.
document.exitPointerLock ??= () => {};
Element.prototype.requestPointerLock ??= () => Promise.resolve();
if (!Object.getOwnPropertyDescriptor(Document.prototype, 'pointerLockElement')) {
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    get: () => null,
    configurable: true,
  });
}
const { mountTactics, socketLink } = await import('./mount');
const { tacticsDef } = await import('../../src/shared/tactics/match');
const { MAP_LOST } = await import('../../src/shared/tactics/open');
const { probe } = await import('../perf-probe');

/** The room's end of the socket: what our page sent, and a way to talk to it. */
const fakeServer = () => {
  const sent: string[] = [];
  const ws: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: d => void (typeof d === 'string' && sent.push(d)),
    close: () => {},
  };
  const say = (m: ServerText) => ws.onmessage?.({ data: JSON.stringify(m) });
  return { ws, sent, say, bin: (b: ArrayBuffer) => ws.onmessage?.({ data: b }) };
};

/** The room met (link/meet.ts) on the open Highline of seed 1, through `ws`. */
const metOn = (ws: SocketLike) => {
  const played = tacticsDef('highline', undefined, undefined, 1);
  return { ws, map: 'highline', open: 1, print: 7, played };
};

const ids = Array.from({ length: 32 }, (_, id) => id);
const players: PlayerInfo[] = ids.map(
  id => ({ id, name: `p${id}`, team: id < 16 ? 0 : 1, role: 0 }) as PlayerInfo,
);
const rosterOf = (tactics: { seat?: number; held?: true; wait?: number }): ServerText => ({
  t: 'roster',
  you: 16,
  players,
  map: 'highline',
  tactics,
});
const frame: TacticsFrame = {
  points: [
    { owner: 1, bar: -1 },
    { owner: -1, bar: 0 },
    { owner: 1, bar: -1 },
  ],
  squads: [
    {
      n: 0,
      wave: 0,
      order: 'move',
      aggressive: true,
      formation: 0,
      high: false,
      type: 0,
      ids: [16, 17, 18, 19],
      at: [5, 0, 5],
    },
    {
      n: 1,
      wave: 0,
      order: 'stop',
      aggressive: false,
      formation: 1,
      high: true,
      type: 1,
      ids: [20, 21, 22],
    },
  ],
  drops: [],
  bank: 77,
  seen: [3],
  seenTypes: [1],
  held: [0, 42.5],
  bought: [0, 1],
  up: [12, 7],
  of: [14, 7],
};

beforeEach(() => {
  games.roster = players;
  probe.drawn = 30;
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('the tactics page on a server’s room', () => {
  it('seats us from the roster, sends our ready, waits for the other commander, fills the boards', async () => {
    const s = fakeServer();
    const host = document.createElement('div');
    document.body.append(host);
    const match = mountTactics(host, { map: 'highline' }, socketLink(metOn(s.ws)));
    // The game's join goes with the print of the map we drew.
    await vi.waitFor(() => expect(s.sent).toHaveLength(1));
    expect(JSON.parse(s.sent[0])).toEqual({ t: 'join', name: 'Ann', world: 7 });
    s.say(rosterOf({ seat: 1, held: true, wait: 60 }));
    await match.ready;
    const note = host.querySelector<HTMLElement>('#rts-note')!;
    expect(note.textContent).toMatch(/READY\?.*Enter.* · (60|59) s/);
    const readies = () => s.sent.filter(m => JSON.parse(m).t === 'ready').map(m => JSON.parse(m));
    expect(readies()).toEqual([]);
    const enter = () =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true }));
    enter();
    enter();
    expect(readies()).toEqual([{ t: 'ready' }]);
    await vi.waitFor(() => expect(note.hidden).toBe(false));
    expect(note.textContent).toMatch(/WAITING.*other commander · (60|59) s/);
    // The other commander is ready: the room no longer waits.
    s.say(rosterOf({ seat: 1 }));
    s.bin(encodeTactics(frame));
    await vi.waitFor(() => expect(note.hidden).toBe(true));
    const score = host.querySelector<HTMLElement>('#rts-score')!;
    await vi.waitFor(() => expect(score.hidden).toBe(false));
    // Blue's hold, its fighters up of all, its bank and income; red's bank is not ours to know.
    expect(score.textContent).toMatch(/42\/240 s.*7\/7 up.*77 pts \+/);
    expect(score.textContent).toMatch(/12\/14 up\+[\d.]+\/s/);
    const side = match.debug.side as {
      squads(): { team: number; ids: number[] }[];
      sees(t: number, id: number): boolean;
    };
    expect(
      side
        .squads()
        .filter(q => q.team === 1)
        .map(q => q.ids),
    ).toEqual([
      [16, 17, 18, 19],
      [20, 21, 22],
    ]);
    // We see our own and the enemy the frame names, no other.
    expect([side.sees(1, 20), side.sees(1, 3), side.sees(1, 4)]).toEqual([true, true, false]);
    match.destroy();
  });

  it('goes back to the lobby when both seats are taken, saying why', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'] });
    try {
      const s = fakeServer();
      const host = document.createElement('div');
      document.body.append(host);
      const match = mountTactics(host, {}, socketLink(metOn(s.ws)));
      const quit = vi.fn();
      match.on('quit', quit);
      await vi.advanceTimersByTimeAsync(100);
      s.say({ t: 'full', why: SEATS_TAKEN });
      await vi.advanceTimersByTimeAsync(500);
      const note = host.querySelector<HTMLElement>('#rts-note')!;
      expect(note.hidden).toBe(false);
      expect(note.textContent).toContain(SEATS_TAKEN);
      await vi.advanceTimersByTimeAsync(4000);
      expect(quit).toHaveBeenCalledTimes(1);
      match.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('says so and starts no game when the map’s scenery does not load, no defeat told', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'] });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    scenery.load = () => Promise.reject(new Error('offline'));
    games.socket = undefined;
    try {
      const host = document.createElement('div');
      document.body.append(host);
      const match = mountTactics(host, {}, socketLink(metOn(fakeServer().ws)));
      const [quit, fail] = [vi.fn(), vi.fn()];
      match.on('quit', quit);
      match.on('fail', fail);
      await vi.advanceTimersByTimeAsync(500);
      expect(host.querySelector<HTMLElement>('#rts-note')!.textContent).toContain(MAP_LOST);
      await vi.advanceTimersByTimeAsync(4000);
      expect([fail.mock.calls.length, quit.mock.calls.length]).toEqual([1, 0]);
      expect(games.socket).toBeUndefined();
      match.destroy();
    } finally {
      scenery.load = () => Promise.resolve({});
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  });
});

describe('the tactics page in its own tab', () => {
  it('starts at once, and keeps the panel with nobody of ours up', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const match = mountTactics(host, { map: 'highline', seed: 3, side: 0 });
    await match.ready;
    const { layer, room } = match.debug as {
      layer: Match['tactics'];
      room: Match['room'];
    };
    expect(room.held).toBe(false);
    expect(host.querySelector<HTMLElement>('#rts-note')!.textContent).not.toContain('READY');
    const side = host.querySelector<HTMLElement>('#rts-side')!;
    expect(side.hidden).toBe(false);
    for (const p of room.players().filter(q => layer.alive(q.info.id) && !q.info.team)) {
      Object.assign(p.state, { hp: 0, down: 600 });
    }
    await vi.waitFor(() => expect(layer.heroStatus()).toBe('none'), { timeout: 8000 });
    expect([layer.sides()[0], layer.result()]).toEqual([0, undefined]);
    await new Promise(r => setTimeout(r, 300));
    expect(side.hidden).toBe(false);
    expect(host.querySelector<HTMLElement>('#rts-score')!.hidden).toBe(false);
    match.destroy();
  }, 15_000);
});
