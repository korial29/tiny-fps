// @vitest-environment jsdom
// The tactics page on a server's room (multiplayer lot 7, 2026-12-21): mountTactics() through
// socketLink() over a stand-in socket, the game a stand-in too. The roster seats us, the
// requisition shows, our ready goes over the socket, the page waits for the other commander with
// the room's countdown, and our team's MSG_TACTICS frames fill the boards; a room whose seats are
// taken sends us back to the lobby.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeTactics } from '../../src/shared/protocol/tactics';
import type { TacticsFrame } from '../../src/shared/protocol/tactics';
import type { ServerText } from '../../src/shared/protocol/text';
import type { PlayerInfo, SocketLike } from '../../src/shared/types';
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
      order: 'move',
      aggressive: true,
      formation: 0,
      high: false,
      type: 0,
      ids: [16, 17, 18, 19],
      at: [5, 0, 5],
    },
    { order: 'stop', aggressive: false, formation: 1, high: true, type: 1, ids: [20, 21, 22] },
  ],
  drops: [],
  bank: 77,
  seen: [3],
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
    const match = mountTactics(
      host,
      { map: 'highline' },
      socketLink({ url: 'ws://x/r', map: 'highline', connect: () => s.ws }),
    );
    await vi.waitFor(() => expect(games.socket).toBeDefined());
    s.ws.onopen?.();
    expect(JSON.parse(s.sent[0])).toMatchObject({ t: 'join', name: 'Ann' });
    s.say(rosterOf({ seat: 1, held: true, wait: 60 }));
    await match.ready;
    const req = host.querySelector<HTMLElement>('#rts-req')!;
    expect(req.hidden).toBe(false);
    host.querySelector<HTMLButtonElement>('[data-go]')!.click();
    expect(req.hidden).toBe(true);
    expect(s.sent.map(m => JSON.parse(m))).toContainEqual({ t: 'ready', force: expect.any(Array) });
    const note = host.querySelector<HTMLElement>('#rts-note')!;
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
    expect(score.textContent).toMatch(/12\/14 up\+\d+\/s/);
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
      const match = mountTactics(
        host,
        {},
        socketLink({ url: 'ws://x/r', map: 'highline', connect: () => s.ws }),
      );
      const quit = vi.fn();
      match.on('quit', quit);
      await vi.advanceTimersByTimeAsync(100);
      s.ws.onopen?.();
      s.say({ t: 'full', why: SEATS_TAKEN });
      await vi.advanceTimersByTimeAsync(500);
      const note = host.querySelector<HTMLElement>('#rts-note')!;
      expect(note.hidden).toBe(false);
      expect(note.textContent).toContain(SEATS_TAKEN);
      expect(host.querySelector<HTMLElement>('#rts-req')!.hidden).toBe(true);
      await vi.advanceTimersByTimeAsync(4000);
      expect(quit).toHaveBeenCalledTimes(1);
      match.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
