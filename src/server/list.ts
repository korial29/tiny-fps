import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Room } from '../shared/room';
import type { TacticsRoom } from './tactics';

/** A game of the server as `GET /rooms` lists it. */
export interface RoomInfo {
  /** The room key: the URL path a player joins. */
  id: string;
  /** What the creator called it (`?title=`), the key when they gave none. */
  title: string;
  /** The map the room plays now (the host may change it). */
  map: string;
  mode: string;
  /** Humans in the room: the bots are not counted. */
  players: number;
  max: number;
  bots: number;
}

/** A room as the server keeps it: the Room, its title and how many sockets it has. */
export interface RoomEntry {
  room: Room;
  /** A tactics room's match and seats (tactics.ts): its `room` is the match's. */
  tactics?: TacticsRoom;
  conns: number;
  title: string;
}

/** The creator's `?title=`: control characters stripped, trimmed, 32 characters at most; empty gives the room key. */
export const cleanTitle = (raw: string | null, key: string): string =>
  // oxlint-disable-next-line no-control-regex
  (raw ?? '')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .trim()
    .slice(0, 32)
    .trim() || key;

/** The people a tactics room takes: its two commander seats (lot 7, 2026-12-21). */
export const COMMANDERS = 2;

/** The rooms with at least one human, in creation order. */
export const roomList = (rooms: ReadonlyMap<string, RoomEntry>): RoomInfo[] =>
  [...rooms]
    .filter(([, { room }]) => room.size > 0)
    .map(([id, { room, title, tactics }]) => ({
      id,
      title,
      map: room.mapName,
      // A tactics match's room plays capture the flag's rules under its layer.
      mode: tactics ? 'tactics' : (room.rules.mode ?? 'ctf'),
      players: room.size,
      // A tactics room seats its two commanders alone (tactics/seating.ts): the list says Full past them.
      max: tactics ? COMMANDERS : room.rules.maxPlayers,
      bots: room.rules.bots ?? 0,
    }));

/**
 * Answers `GET /rooms` (JSON, open to any origin, so a page on another host can list the games),
 * its CORS preflight, and 404 for the rest. For a caller that owns its HTTP server:
 * `server.on('request', listing(() => rooms))`.
 */
export const listing =
  (list: () => RoomInfo[], stats?: () => unknown) =>
  (req: IncomingMessage, res: ServerResponse): void => {
    const head = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    };
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    if (req.method === 'OPTIONS') {
      res.writeHead(204, head).end();
    } else if (req.method === 'GET' && (path === '/rooms' || path === '/rooms/')) {
      res.writeHead(200, {
        ...head,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(list()));
    } else if (stats && req.method === 'GET' && (path === '/stats' || path === '/stats/')) {
      res.writeHead(200, {
        ...head,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(stats()));
    } else {
      res.writeHead(404, head).end();
    }
  };
