import { MAPS } from '../../src/shared/maps';
import { MODES } from '../modes';
import { normalizeServer, parseRooms, roomsUrl } from './rooms';
import type { RoomRow } from './rooms';

/** How often the list asks the server again while the step shows. */
const EVERY = 5000;
const TIMEOUT = 4000;

export type BrowserParts = {
  /** The server address field. */
  server: HTMLInputElement;
  list: HTMLUListElement;
  /** The empty and error lines under the list. */
  note: HTMLElement;
  refresh: HTMLButtonElement;
  /** Runs with a room and the server's `ws://` address when its Join is clicked. */
  join: (room: RoomRow, server: string) => void;
};

const modeName = (key: string) => MODES.find(m => m.key == key)?.name ?? key;

const rowOf = (room: RoomRow, server: string, join: BrowserParts['join']) => {
  const li = document.createElement('li');
  li.className = 'room';
  const text = document.createElement('span');
  text.className = 'text';
  const title = document.createElement('strong');
  title.textContent = room.title;
  const info = document.createElement('small');
  const bots = room.bots ? ` · ${room.bots} bot${room.bots == 1 ? '' : 's'}` : '';
  info.textContent = `${modeName(room.mode)} · ${MAPS[room.map]?.name ?? room.map}${bots}`;
  text.append(title, info);
  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = `${room.players}/${room.max}`;
  count.title = 'Players';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'join';
  const full = room.players >= room.max;
  button.textContent = full ? 'Full' : 'Join';
  button.disabled = full;
  button.addEventListener('click', () => join(room, server));
  li.append(text, count, button);
  return li;
};

/**
 * The server browser: the games of a server as rows, asked for again every few seconds while
 * `start()` has run and `stop()` has not.
 */
export const serverBrowser = (parts: BrowserParts) => {
  let timer: ReturnType<typeof setInterval> | undefined;
  /** A late answer from an earlier ask must not overwrite a newer one. */
  let asked = 0;

  const show = (rows: RoomRow[], server: string) => {
    parts.list.replaceChildren(...rows.map(r => rowOf(r, server, parts.join)));
    parts.note.textContent = rows.length ? '' : 'No game yet: create one.';
    parts.note.classList.remove('bad');
  };
  const fail = (text: string) => {
    parts.list.replaceChildren();
    parts.note.textContent = text;
    parts.note.classList.add('bad');
  };

  const refresh = async () => {
    const mine = ++asked;
    const server = normalizeServer(parts.server.value);
    if (!server) {
      fail('Enter the server as ws://host:8787.');
      return;
    }
    parts.refresh.disabled = true;
    try {
      const res = await fetch(roomsUrl(server), { signal: AbortSignal.timeout(TIMEOUT) });
      if (!res.ok) {
        throw new Error(`${res.status}`);
      }
      const rows = parseRooms(await res.json());
      if (mine == asked) {
        show(rows, server);
      }
    } catch {
      if (mine == asked) {
        fail(`Can't reach the server at ${server}.`);
      }
    } finally {
      if (mine == asked) {
        parts.refresh.disabled = false;
      }
    }
  };

  parts.refresh.addEventListener('click', () => void refresh());
  // A new address asks at once, once the player stops typing.
  let typing: ReturnType<typeof setTimeout> | undefined;
  parts.server.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => timer && void refresh(), 500);
  });

  return {
    start: () => {
      if (!timer) {
        timer = setInterval(() => void refresh(), EVERY);
        void refresh();
      }
    },
    stop: () => {
      clearInterval(timer);
      clearTimeout(typing);
      timer = undefined;
      asked++;
      parts.refresh.disabled = false;
    },
  };
};
