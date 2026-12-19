#!/usr/bin/env node
import { serve } from './index';
import { modeOf } from '../shared/mode';
import { queryRules } from './query';

const port = Number(process.env.PORT) || 8787;
// MODE is the game, 'ctf', 'survival', 'deathmatch', 'zone', 'assassination', 'escort', 'boss' or 'assault' (unset or unknown: ctf). MAP picks the map by its key (highline, tranquility, landfall, seraphfall); unset or unknown: highline. BOTS fills
// each room with bots up to that many players while someone plays; unset: none.
// BOT_SKILL sets their skill, 0 to 7 (unset: 4).
const botSkill = process.env.BOT_SKILL ? Number(process.env.BOT_SKILL) : undefined;
const defaults = {
  map: process.env.MAP,
  mode: modeOf(process.env.MODE),
  bots: Number(process.env.BOTS) || 0,
  botSkill,
} as const;
// The URL of the player who creates a room sets its map, mode, bots and botSkill
// (`/arena?mode=survival&bots=6`) over those defaults; later joiners' queries are ignored.
// ROOM_QUERY=0 turns it off: every room plays the defaults. `?title=` names the room in
// `GET /rooms` either way.
serve({
  port,
  rules:
    process.env.ROOM_QUERY === '0'
      ? defaults
      : (_room, url) => queryRules(defaults, url.searchParams),
});
console.log(
  `tiny-fps server on ws://localhost:${port}/<room>, games listed at http://localhost:${port}/rooms`,
);
