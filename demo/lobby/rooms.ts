// The pure helpers of the multiplayer pages: server addresses, room ids and the server's room list.

/** A game of the server's list (`GET /rooms`, src/server/list.ts). */
export type RoomRow = {
  id: string;
  title: string;
  map: string;
  mode: string;
  players: number;
  max: number;
  bots: number;
};

/**
 * The server a player typed, as `ws://host:port` or `wss://host`: a bare `host:port` is a `ws://`,
 * `http(s)://` becomes `ws(s)://`, a path or query is dropped. Anything else is not an address (undefined).
 */
export const normalizeServer = (raw: string): string | undefined => {
  const text = raw.trim();
  if (!text) {
    return undefined;
  }
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `ws://${text}`);
    const scheme = { 'ws:': 'ws', 'wss:': 'wss', 'http:': 'ws', 'https:': 'wss' }[url.protocol];
    return scheme && url.host ? `${scheme}://${url.host}` : undefined;
  } catch {
    return undefined;
  }
};

/** Where the choices of the server come from, see `chooseServer`. */
export type ServerSources = {
  /** `?server=` of the page's URL. */
  param?: string | null;
  /** The address the player set by hand under Advanced. */
  saved?: string | null;
  /** `VITE_SERVER` at build time: empty when unset. */
  built?: string | null;
  location: { protocol: string; hostname: string };
};

/**
 * The game server, with nothing to fill in: the page's `?server=`, then the address the player
 * set by hand, then the one the build names (`VITE_SERVER`), else port 8787 of the host that
 * serves the page (`localhost` for a file). An address that is not one is skipped.
 */
export const chooseServer = (from: ServerSources): string =>
  normalizeServer(from.param ?? '') ??
  normalizeServer(from.saved ?? '') ??
  normalizeServer(from.built ?? '') ??
  `${from.location.protocol == 'https:' ? 'wss' : 'ws'}://${from.location.hostname || 'localhost'}:8787`;

/** Where a server lists its games: `ws://h:8787` → `http://h:8787/rooms`, `wss` → `https`. */
export const roomsUrl = (server: string): string => `${server.replace(/^ws/, 'http')}/rooms`;

/** A title as a URL-safe word of 16 characters at most: `Ann's game!` → `ann-s-game`. */
export const slug = (title: string): string =>
  title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 16)
    .replace(/-+$/, '') || 'game';

/** The key of a new room: the title's slug and four random characters, so two games may share a title. */
export const roomId = (title: string, random: () => number = Math.random): string =>
  `${slug(title)}-${Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0')}`;

/** What the creator of a room sets: the server reads it from the URL of the first player (src/server/query.ts). */
export type Creation = { title: string; map: string; mode: string; bots: number; botSkill: number };

/** The URL that creates room `id` on `server`. */
export const createUrl = (server: string, id: string, rules: Creation): string =>
  `${server}/${encodeURIComponent(id)}?${new URLSearchParams({
    title: rules.title,
    map: rules.map,
    mode: rules.mode,
    bots: `${rules.bots}`,
    botSkill: `${rules.botSkill}`,
  })}`;

/** The URL that joins room `id` on `server`. */
export const joinUrl = (server: string, id: string): string =>
  `${server}/${encodeURIComponent(id)}`;

/** The default name of a game: `Ann's game`. */
export const defaultTitle = (name: string): string => `${name.trim() || 'Player'}'s game`;

/** The rows of a `/rooms` answer; whatever is not a well-formed room is left out. */
export const parseRooms = (json: unknown): RoomRow[] => {
  if (!Array.isArray(json)) {
    return [];
  }
  const rows: RoomRow[] = [];
  for (const r of json) {
    const ok =
      r &&
      typeof r.id === 'string' &&
      typeof r.title === 'string' &&
      typeof r.map === 'string' &&
      typeof r.mode === 'string' &&
      Number.isFinite(r.players) &&
      Number.isFinite(r.max);
    if (ok) {
      rows.push({
        id: r.id,
        title: r.title,
        map: r.map,
        mode: r.mode,
        players: r.players,
        max: r.max,
        bots: Number.isFinite(r.bots) ? r.bots : 0,
      });
    }
  }
  return rows;
};
