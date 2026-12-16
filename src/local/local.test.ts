import { afterEach, describe, expect, it, vi } from 'vitest';
import { RULES } from '../shared/constants/core';
import { decodeSnapshot } from '../shared/protocol/decode';
import { encodeInput } from '../shared/protocol/input';
import type { ServerText } from '../shared/protocol/text';
import { Room } from '../shared/room';
import type { Rules, SocketLike } from '../shared/types';
import { KEY } from '../shared/types';
import type { WorldDef } from '../shared/world';
import { mapOf } from '../shared/maps';
import { localSocket } from './index';

const until = async (check: () => boolean, ms = 2000): Promise<void> => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) {
      throw new Error('timed out');
    }
    await new Promise(r => setTimeout(r, 5));
  }
};

let rooms = 0;
const sockets: SocketLike[] = [];

/** A socket driven like the client does: join right after onopen. */
const player = (room: string, name: string, rules?: Partial<Rules>, map?: WorldDef) => {
  const sock = localSocket(room, rules, map);
  sockets.push(sock);
  const texts: ServerText[] = [];
  const binaries: ArrayBuffer[] = [];
  let open = false;
  let closed = false;
  sock.onopen = () => {
    open = true;
    sock.send(JSON.stringify({ t: 'join', name }));
  };
  sock.onclose = () => (closed = true);
  sock.onmessage = ({ data }) =>
    typeof data === 'string' ? texts.push(JSON.parse(data)) : binaries.push(data);
  const roster = () => {
    const r = texts.filter(m => m.t === 'roster').pop();
    return r?.t === 'roster' ? r : undefined;
  };
  const names = () => roster()?.players.map(p => p.name) ?? [];
  return { sock, texts, binaries, roster, names, isOpen: () => open, isClosed: () => closed };
};

describe('localSocket', () => {
  afterEach(() => {
    sockets.splice(0).forEach(s => s.close());
    vi.unstubAllGlobals();
  });

  it('opens asynchronously', async () => {
    const a = player(`r${rooms++}`, 'a');
    expect(a.isOpen()).toBe(false);
    await until(a.isOpen);
  });

  it('plays two sockets together: rosters, snapshots, inputs', async () => {
    const room = `r${rooms++}`;
    const a = player(room, 'Ann');
    const b = player(room, 'Bob');
    await until(() => a.names().length === 2 && b.names().length === 2);
    expect(a.names()).toEqual(['Ann', 'Bob']);
    expect(a.roster()!.you).not.toBe(b.roster()!.you);

    await until(() => a.binaries.length > 0 && b.binaries.length > 0);
    expect(b.binaries[0]).toBeInstanceOf(ArrayBuffer);
    expect(decodeSnapshot(b.binaries.at(-1)!)?.players).toHaveLength(2);

    // The guest's input crosses the channel to the host's room and comes back acked.
    const you = b.roster()!.you;
    b.sock.send(encodeInput({ seq: 0, keys: KEY.FORWARD, yaw: 0, pitch: 0 }));
    await until(
      () => decodeSnapshot(b.binaries.at(-1)!)?.players.find(p => p.id === you)?.ack === 0,
    );
  });

  it('keeps other rooms apart', async () => {
    const a = player(`r${rooms++}`, 'a');
    const b = player(`r${rooms++}`, 'b');
    await until(() => a.names().length === 1 && b.names().length === 1);
    await new Promise(r => setTimeout(r, 30));
    expect(a.names()).toEqual(['a']);
    expect(b.names()).toEqual(['b']);
  });

  it('hands over to the next socket when the host closes', async () => {
    const room = `r${rooms++}`;
    const a = player(room, 'host');
    await until(() => a.names().length === 1);
    const b = player(room, 'guest');
    await until(() => b.names().length === 2);

    a.sock.close();
    await until(a.isClosed);
    // b becomes the host, replays its join: a fresh roster with b alone.
    await until(() => b.names().join() === 'guest');
    const seen = b.binaries.length;
    await until(() => b.binaries.length > seen);

    // A newcomer joins the new host.
    const c = player(room, 'late');
    await until(() => b.names().length === 2 && c.names().length === 2);
    expect(c.names()).toEqual(['guest', 'late']);
  });

  it('joins the next host as the character picked since the join', async () => {
    const room = `r${rooms++}`;
    const a = player(room, 'host');
    await until(() => a.names().length === 1);
    const b = player(room, 'guest');
    await until(() => b.names().length === 2);
    b.sock.send(JSON.stringify({ t: 'body', body: 1 }));
    await until(() => b.roster()!.players.find(p => p.name == 'guest')?.body === 1);
    a.sock.close();
    await until(() => b.names().join() === 'guest');
    expect(b.roster()!.players[0].body).toBe(1);
  });

  it('removes a remote socket from the roster when it closes', async () => {
    const room = `r${rooms++}`;
    const a = player(room, 'a');
    await until(() => a.names().length === 1);
    const b = player(room, 'b');
    await until(() => a.names().length === 2);
    b.sock.close();
    await until(() => a.names().length === 1);
    expect(b.isClosed()).toBe(true);
  });

  it('closes on pagehide', async () => {
    const listeners = new Map<string, () => void>();
    vi.stubGlobal('addEventListener', (type: string, fn: () => void) => listeners.set(type, fn));
    vi.stubGlobal('removeEventListener', (type: string) => listeners.delete(type));
    const a = player(`r${rooms++}`, 'a');
    await until(() => a.names().length === 1);
    listeners.get('pagehide')!();
    await until(a.isClosed);
    expect(listeners.size).toBe(0);
  });

  it("gives the rules to the host's room", async () => {
    const connect = vi.spyOn(Room.prototype, 'connect');
    const a = player(`r${rooms++}`, 'a', { maxPlayers: 3 });
    await until(() => a.names().length === 1);
    const room = connect.mock.contexts[0] as unknown as { rules: Rules };
    expect(room.rules).toEqual({ ...RULES, maxPlayers: 3 });
    connect.mockRestore();
  });

  it("plays the map the page drew from the seed: the client's very WorldDef", async () => {
    const connect = vi.spyOn(Room.prototype, 'connect');
    const seed = 1234;
    const drawn = mapOf('highline', 'ctf', seed);
    expect(drawn.routes?.length).toBeGreaterThan(0);
    const a = player(`r${rooms++}`, 'a', { map: 'highline', seed }, drawn);
    await until(() => a.names().length === 1);
    const room = connect.mock.contexts[0] as unknown as Room;
    expect(room.world.def).toBe(drawn);
    expect(room.world.def.brushes).toEqual(mapOf('highline', 'ctf', seed).brushes);
    expect(a.roster()?.seed).toBe(seed);
    connect.mockRestore();
  });

  it('hosts alone without navigator.locks', async () => {
    vi.stubGlobal('navigator', {});
    const room = `r${rooms++}`;
    const a = player(room, 'a');
    const b = player(room, 'b');
    await until(() => a.names().length === 1 && b.names().length === 1);
    await new Promise(r => setTimeout(r, 30));
    expect(a.names()).toEqual(['a']);
    expect(b.names()).toEqual(['b']);
  });
});
