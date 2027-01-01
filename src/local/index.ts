import { isCaves } from '../shared/caves';
import { cavesHost } from '../shared/caves/registry';
import { mapKey } from '../shared/maps';
import { loadRevolt } from '../shared/revolt/load';
import { revoltMaps } from '../shared/revolt/registry';
import { REVOLT_MAP } from '../shared/uprising/data';
import { RULES } from '../shared/constants/core';
import { loadCavesHost } from '../shared/room/caves/load';
import { parseText } from '../shared/protocol/text';
import type { ClientText } from '../shared/protocol/text';
import { Room } from '../shared/room';
import type { Conn, Every, Rules, SocketLike } from '../shared/types';
import type { WorldDef } from '../shared/world';

type Data = string | ArrayBuffer;

/**
 * Channel message. kind: 'q' asks who hosts, 'h' announces the host,
 * 'm' carries a frame (to the host when `to` is absent), 'b' says bye to the host.
 */
interface Msg {
  from: string;
  to?: string;
  kind: 'q' | 'h' | 'm' | 'b';
  data?: Data;
}

/**
 * The host tab is often a hidden tab, and browsers throttle its setInterval to
 * ~1 Hz. A dedicated worker's timer is not throttled and its messages still
 * reach the hidden page. Falls back to setInterval when no worker can start
 * (no Worker, or a CSP without blob: in worker-src).
 */
const workerEvery: Every = (cb, ms) => {
  let stop = (): void => {};
  const fallback = (): void => {
    stop();
    const t = setInterval(cb, ms);
    stop = () => clearInterval(t);
  };
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`]));
    const w = new Worker(url);
    w.onmessage = cb;
    w.onerror = fallback;
    stop = () => {
      w.terminate();
      URL.revokeObjectURL(url);
    };
  } catch {
    fallback();
  }
  return () => stop();
};

/**
 * Same-browser multiplayer: tabs of one origin play together over a
 * BroadcastChannel. One tab hosts the Room (elected with navigator.locks);
 * when it closes, another tab takes over with a fresh Room (score back to 0-0)
 * and every socket replays its join, so the client only sees a new roster.
 *
 * Without navigator.locks (old browsers, or a non-secure context such as plain
 * http on a LAN address) every tab hosts its own Room and plays alone.
 *
 * `rules` are the match rules of the Room this tab creates when it hosts (missing ones fall
 * back to RULES). Only the host's count: pass the same ones from every tab.
 *
 * `map` is the map the Room plays, when the page has it already: a map drawn from `rules.seed`,
 * which the page builds with the client's generators (loadGenerators(), mapOf()), so that this
 * library carries no generator and host and client build their world from the same object. A
 * seed without it plays the hand-made map, with mapOf()'s warning. The caves (Rules.escape) bring their
 * map and their host's part in a chunk of this library, before the room is made; without it the socket closes. So does
 * the insurgent city, its map alone; picked by the host for the next match, the pick waits for it and is dropped without it.
 */
export const localSocket = (room: string, rules?: Partial<Rules>, map?: WorldDef): SocketLike => {
  const key = 'tiny-fps:' + room;
  const id = Math.random().toString(36).slice(2);
  const ch = new BroadcastChannel(key);
  const abort = new AbortController();
  const locks = globalThis.navigator?.locks;
  /** Host side: the Room and one Conn per remote socket id. */
  let game: Room | undefined;
  let remotes: Map<string, Conn> | undefined;
  let release: (() => void) | undefined;
  /** Remote side: who hosts, and what was sent before anyone did. */
  let hostId: string | undefined;
  let queue: Data[] = [];
  let join: string | undefined;
  let closed = false;

  const post = (msg: Omit<Msg, 'from'>) => ch.postMessage({ from: id, ...msg });
  const deliver = (data: Data) => !closed && sock.onmessage?.({ data });
  // The host tab's own socket talks to the Room in memory, asynchronously like a WebSocket.
  const self: Conn = { send: data => queueMicrotask(() => deliver(data)) };
  /** What to replay to a new host: the frames nobody heard yet, else the last join. */
  const pending = (): Data[] => {
    const out = queue.length ? queue : join ? [join] : [];
    queue = [];
    return out;
  };

  /** Each peer's picks of the next map so far: one that waited for its chunk gives way to his later one. */
  const picks = new WeakMap<Conn, number>();
  /** Hands the Room a peer's frame; the host's pick of the insurgent city once its maps are in, so that Highline never plays in its place. */
  const receive = (conn: Conn, data: Data): void => {
    const m = typeof data === 'string' ? parseText<ClientText>(data) : null;
    if (m?.t === 'map') {
      const n = (picks.get(conn) ?? 0) + 1;
      picks.set(conn, n);
      if (m.map === REVOLT_MAP && !revoltMaps()) {
        loadRevolt().then(
          () => n === picks.get(conn) && !closed && game!.receive(conn, data),
          () => {},
        );
        return;
      }
    }
    game!.receive(conn, data);
  };

  const host = (done: () => void): void => {
    if (closed) {
      return done();
    }
    const late =
      isCaves({ ...RULES, ...rules }) && !cavesHost()
        ? loadCavesHost
        : !map && mapKey(rules?.map) === REVOLT_MAP && !revoltMaps()
          ? loadRevolt
          : undefined;
    if (late) {
      // The room is made once its map's chunk is in: what is sent meanwhile waits in the queue.
      late().then(
        () => host(done),
        () => {
          close();
          done();
        },
      );
      return;
    }
    release = done;
    hostId = id;
    remotes = new Map();
    game = new Room(rules, map);
    game.start(workerEvery);
    game.connect(self);
    pending().forEach(d => receive(self, d));
    post({ kind: 'h' });
  };

  ch.onmessage = ({ data: msg }: MessageEvent<Msg>) => {
    if (closed) {
      return;
    }
    if (game && remotes) {
      const { from, kind } = msg;
      let conn = remotes.get(from);
      if (kind === 'q') {
        post({ to: from, kind: 'h' });
      } else if (kind === 'm' && !msg.to) {
        if (!conn) {
          conn = { send: data => !closed && post({ to: from, kind: 'm', data }) };
          remotes.set(from, conn);
          game.connect(conn);
        }
        receive(conn, msg.data!);
      } else if (kind === 'b' && conn) {
        remotes.delete(from);
        game.disconnect(conn);
      }
    } else if (msg.to === id || !msg.to) {
      if (msg.kind === 'm' && msg.to) {
        deliver(msg.data!);
      } else if (msg.kind === 'h' && msg.from !== hostId) {
        // A new host: re-open with it, transparently for the client.
        hostId = msg.from;
        pending().forEach(data => post({ kind: 'm', data }));
      }
    }
  };

  const send = (data: Data) => {
    if (closed) {
      return;
    }
    const m = typeof data === 'string' ? parseText<ClientText>(data) : null;
    if (m?.t === 'join') {
      join = data as string;
    } else if (m?.t === 'body' && join) {
      // A new host is joined as the character last picked: body, skin, haircut and class.
      const { name } = parseText<Extract<ClientText, { t: 'join' }>>(join)!;
      join = JSON.stringify({ ...m, t: 'join', name });
    }
    if (game) {
      receive(self, data);
    } else if (hostId) {
      post({ kind: 'm', data });
    } else {
      queue.push(data);
    }
  };

  const close = () => {
    if (closed) {
      return;
    }
    closed = true;
    globalThis.removeEventListener?.('pagehide', close);
    if (game) {
      game.stop();
      release!();
    } else {
      post({ kind: 'b' });
      abort.abort();
    }
    ch.close();
    setTimeout(() => sock.onclose?.());
  };

  const sock: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send,
    close,
  };

  if (locks) {
    // Held until close(): the next tab waiting on the lock becomes the host.
    locks.request(key, { signal: abort.signal }, () => new Promise<void>(host)).catch(() => {});
  } else {
    host(() => {});
  }
  post({ kind: 'q' });
  globalThis.addEventListener?.('pagehide', close);
  setTimeout(() => !closed && sock.onopen?.());
  return sock;
};
