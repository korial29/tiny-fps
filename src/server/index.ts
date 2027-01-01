import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { WebSocketServer } from 'ws';
import { Room } from '../shared/room';
import { readyRevolt } from '../shared/revolt/ready';
import { readyCaves } from '../shared/room/caves/ready';
import type { Conn, Rules } from '../shared/types';
import { cleanTitle, listing, roomList } from './list';
import type { RoomEntry } from './list';
import { processMeter, serverStats, statsLines } from './stats';
import { tacticsRoom } from './tactics';
import type { Match } from '../shared/tactics/match';

readyCaves();
readyRevolt();

/** Seconds between the stats lines in the log. */
const LOG_EVERY = 60;

export interface ServeOptions {
  /**
   * Listen on this port (ignored when server is given). The HTTP server serve creates answers
   * `GET /rooms` with the games that have people in them (see list.ts) and `GET /stats` with
   * each room's tick timing and the process's load (see stats.ts).
   */
  port?: number;
  /**
   * Attach to an existing HTTP server instead. serve adds no listing there: mount
   * `listing()` from list.ts on its 'request' event if you want `GET /rooms`.
   */
  server?: Server;
  /**
   * Match rules; missing ones fall back to RULES. Either one set for every room, or a function
   * called once when a room is created, with its name (the room key: the path, never the query)
   * and the creator's URL, so each room can play its own map, mode or bots.
   */
  rules?: Partial<Rules> | ((room: string, url: URL) => Partial<Rules>);
  /**
   * Rules with `tactics` make a tactics room (tactics.ts): it waits this many seconds
   * for its commanders (READY_WAIT when unset), and `onTactics` is told each match made.
   */
  tacticsWait?: number;
  onTactics?: (room: string, match: Match) => void;
}

/** A room made for `rules`: a tactics match's when they carry Rules.tactics, started. */
const entryOf = (
  rules: Partial<Rules> | undefined,
  name: string,
  title: string,
  opts: ServeOptions,
): RoomEntry => {
  if (rules?.tactics) {
    const tactics = tacticsRoom(rules.tactics, opts.tacticsWait);
    opts.onTactics?.(name, tactics.match);
    return { room: tactics.match.room, tactics, conns: 0, title };
  }
  const room = new Room(rules);
  room.start();
  return { room, conns: 0, title };
};

/** Stops the room of `entry` for good. */
const stopEntry = (entry: RoomEntry): void =>
  entry.tactics ? entry.tactics.stop() : entry.room.stop();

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
  const rooms = new Map<string, RoomEntry>();
  const meter = processMeter();
  const own = opts.server
    ? undefined
    : createServer(
        listing(
          () => roomList(rooms),
          () => serverStats(rooms, meter),
        ),
      ).listen(opts.port);
  // Only a server that owns its HTTP listener (the real one) logs; embedded callers stay quiet.
  const logger = own
    ? setInterval(
        () => statsLines(serverStats(rooms, meter)).forEach(l => console.log(l)),
        LOG_EVERY * 1000,
      )
    : undefined;
  logger?.unref();
  const wss = new WebSocketServer({
    server: opts.server ?? own,
    // Inputs are 12 bytes and joins under a hundred: anything bigger is abuse.
    maxPayload: 256,
  });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const name = roomName(url);
    // Rooms are dropped as soon as they empty, so conns === 0 means a new one: the rules
    // function runs for it only, so later joiners' queries change nothing.
    const entry =
      rooms.get(name) ??
      entryOf(
        typeof opts.rules === 'function' ? opts.rules(name, url) : opts.rules,
        name,
        cleanTitle(url.searchParams.get('title'), name),
        opts,
      );
    const { room, tactics } = entry;
    if (!entry.conns++) {
      rooms.set(name, entry);
    }
    const conn: Conn = {
      send: data => {
        if (ws.readyState === ws.OPEN) {
          ws.send(data);
        }
      },
    };
    room.connect(conn);
    tactics?.greet(conn);

    ws.on('message', (data, isBinary) => {
      const buf = data as Buffer;
      // Copy the exact bytes: a Buffer is often a view into a larger pooled ArrayBuffer.
      const frame = isBinary ? new Uint8Array(buf).buffer : buf.toString();
      if (tactics) {
        tactics.receive(conn, frame);
      } else {
        room.receive(conn, frame);
      }
    });
    ws.on('error', () => {
      // 'close' follows; nothing else to do.
    });
    ws.on('close', () => {
      if (tactics) {
        tactics.leave(conn);
      } else {
        room.disconnect(conn);
      }
      if (!--entry.conns && rooms.get(name) === entry) {
        stopEntry(entry);
        rooms.delete(name);
      }
    });
  });

  let stopping: Promise<void> | undefined;
  return () =>
    (stopping ??= new Promise<void>((resolve, reject) => {
      clearInterval(logger);
      meter.stop();
      wss.clients.forEach(ws => ws.terminate());
      rooms.forEach(stopEntry);
      rooms.clear();
      wss.close(err => {
        if (!own) {
          return err ? reject(err) : resolve();
        }
        own.closeAllConnections();
        own.close(e => (err || e ? reject(err ?? e) : resolve()));
      });
    }));
};
