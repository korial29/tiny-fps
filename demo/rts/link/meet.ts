// The way into a server's tactics room (the user, 2026-12-23: every tactics match on an open map):
// the room tells each page that connects the open map it plays, its seed and its print; the page
// draws the same one and compares. A page that cannot, for its generators' chunk did not come, for
// it draws another map or for the server answers nothing it knows, never joins: it says why.
import { loadGenerators } from '../../../src/shared/gen/load';
import { mapKey } from '../../../src/shared/maps';
import { parseText } from '../../../src/shared/protocol/text';
import type { ServerText } from '../../../src/shared/protocol/text';
import { tacticsDef } from '../../../src/shared/tactics/match';
import { MAP_LOST, OTHER_WORLD, printOf, seedFrom } from '../../../src/shared/tactics/open';
import type { SocketLike } from '../../../src/shared/types';
import { NO_SERVER } from './words';

export interface RemoteOptions {
  /** The room's address (rooms.ts createUrl() or joinUrl()). */
  url: string;
  /** Opens the socket: a WebSocket by default (a stand-in in the tests). */
  connect?: (url: string) => SocketLike;
  /** The map generators' chunk (a stand-in in the tests). */
  generators?: () => Promise<void>;
}

/** The room met: its socket, open, and the map it plays, drawn here. */
export interface Met {
  ws: SocketLike;
  map: string;
  open: number;
  print: number;
  played: ReturnType<typeof tacticsDef>;
}

/** Seconds an open socket waits for the room's word: a server from before the open maps sends none. */
const WORD_WAIT = 10;

const webSocket = (url: string): SocketLike => {
  const ws = new WebSocket(url);
  ws.binaryType = 'arraybuffer';
  return ws as unknown as SocketLike;
};

/** The room's first word (ServerText 'world'), its seed checked; rejects with what to tell the player. */
const wordOf = (ws: SocketLike) =>
  new Promise<Pick<Met, 'map' | 'open' | 'print'>>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const lose = (why: string) => {
      clearTimeout(timer);
      reject(new Error(why));
    };
    ws.onopen = () => (timer = setTimeout(lose, WORD_WAIT * 1000, OTHER_WORLD));
    ws.onclose = () => lose(NO_SERVER);
    ws.onmessage = ({ data }) => {
      const m = typeof data === 'string' ? parseText<ServerText>(data) : null;
      if (m?.t !== 'world') {
        return;
      }
      const open = seedFrom(m.open);
      if (open === undefined || typeof m.map !== 'string' || mapKey(m.map) !== m.map) {
        lose(OTHER_WORLD);
        return;
      }
      clearTimeout(timer);
      resolve({ map: m.map, open, print: m.print });
    };
  });

/** Connects to the room, hears its map and draws it; rejects, the socket closed, when they do not agree. */
export const meetRoom = async (o: RemoteOptions): Promise<Met> => {
  const ws = (o.connect ?? webSocket)(o.url);
  try {
    const [word] = await Promise.all([
      wordOf(ws),
      (o.generators ?? loadGenerators)().catch(() => {
        throw new Error(MAP_LOST);
      }),
    ]);
    const played = tacticsDef(word.map, undefined, undefined, word.open);
    if (printOf(played.def) !== word.print) {
      throw new Error(OTHER_WORLD);
    }
    return { ws, ...word, played };
  } catch (e) {
    ws.onopen = ws.onclose = ws.onmessage = null;
    ws.close();
    throw e;
  }
};
