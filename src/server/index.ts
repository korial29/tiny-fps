import type { Server } from 'node:http';
import { WebSocketServer } from 'ws';
import { Room } from '../shared/room';
import type { Conn, Rules } from '../shared/types';

export interface ServeOptions {
  /** Listen on this port (ignored when server is given). */
  port?: number;
  /** Attach to an existing HTTP server instead. */
  server?: Server;
  /**
   * Match rules; missing ones fall back to RULES. Either one set for every room, or a function
   * called once when a room is created, with its name (the room key: the path, never the query)
   * and the creator's URL, so each room can play its own map, mode or bots.
   */
  rules?: Partial<Rules> | ((room: string, url: URL) => Partial<Rules>);
}

/** `/demo?x=1` → "demo", `/` → "default": the query is not part of the key. Undecodable paths are kept as is. */
const roomName = (url: URL): string => {
  const path = url.pathname.slice(1);
  let name = path;
  try {
    name = decodeURIComponent(path);
  } catch {
    // keep the raw path
  }
  return name.slice(0, 64) || 'default';
};

/**
 * Starts the WebSocket server: one Room per URL path. Returns an idempotent stop
 * function that closes every socket, room, the WebSocketServer, and the HTTP
 * server only when serve created it (`{ port }`).
 */
export const serve = (opts: ServeOptions): (() => Promise<void>) => {
  const wss = new WebSocketServer({
    ...(opts.server ? { server: opts.server } : { port: opts.port }),
    // Inputs are 12 bytes and joins under a hundred: anything bigger is abuse.
    maxPayload: 256,
  });
  const rooms = new Map<string, { room: Room; conns: number }>();

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const name = roomName(url);
    // Rooms are dropped as soon as they empty, so conns === 0 means a new one: the rules
    // function runs for it only, so later joiners' queries change nothing.
    const entry = rooms.get(name) ?? {
      room: new Room(typeof opts.rules === 'function' ? opts.rules(name, url) : opts.rules),
      conns: 0,
    };
    const { room } = entry;
    if (!entry.conns++) {
      rooms.set(name, entry);
      room.start();
    }
    const conn: Conn = {
      send: data => {
        if (ws.readyState === ws.OPEN) {
          ws.send(data);
        }
      },
    };
    room.connect(conn);

    ws.on('message', (data, isBinary) => {
      const buf = data as Buffer;
      // Copy the exact bytes: a Buffer is often a view into a larger pooled ArrayBuffer.
      room.receive(conn, isBinary ? new Uint8Array(buf).buffer : buf.toString());
    });
    ws.on('error', () => {
      // 'close' follows; nothing else to do.
    });
    ws.on('close', () => {
      room.disconnect(conn);
      if (!--entry.conns && rooms.get(name) === entry) {
        room.stop();
        rooms.delete(name);
      }
    });
  });

  let stopping: Promise<void> | undefined;
  return () =>
    (stopping ??= new Promise<void>((resolve, reject) => {
      wss.clients.forEach(ws => ws.terminate());
      rooms.forEach(({ room }) => room.stop());
      rooms.clear();
      wss.close(err => (err ? reject(err) : resolve()));
    }));
};
