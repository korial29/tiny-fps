import { INPUT_BURST, TACKLE_COOLDOWN, TEAM_COLOR } from '../constants';
import { Bot } from '../bot';
import { kitOf } from '../kit';
import type { Kit } from '../kit';
import { shut } from '../doors';
import { spawn } from '../physics';
import type { ServerText } from '../protocol';
import type { Conn, PlayerState } from '../types';
import { SPAWN_CLEAR, SPLAT_COOLDOWN, chosen, cleanName, unique } from './shared';
import type { Player } from './shared';
import type { Room } from '../room';

/** Joining, leaving the roster and the match's start and end. */
export const flowing = {
  /** The first spawn point of the team with none of `others` within SPAWN_CLEAR, else the next one round-robin. */
  place(this: Room, id: number, team: number, others: PlayerState[], kit: Kit): PlayerState {
    const n = this.world.def.teams[team].spawns.findIndex((_, k) => {
      const { x, z } = spawn(id, this.world, k, team);
      return !others.some(o => Math.hypot(o.x - x, o.z - z) < SPAWN_CLEAR);
    });
    return spawn(id, this.world, n < 0 ? this.rr[team]++ : n, team, kit);
  },

  /** The match is over: everyone gets the result and what each player did. */
  end(this: Room, players: Player[]): void {
    const tally = this.ctf.tally().flatMap(t => {
      const info = players.find(p => p.info.id === t.id)?.info;
      return info ? [{ ...t, name: info.name, team: info.team }] : [];
    });
    const msg = JSON.stringify({
      t: 'end',
      score: this.ctf.score,
      players: tally,
    } satisfies ServerText);
    players.forEach(p => p.conn.send(msg));
  },

  /** A new match: everyone back at a spawn of his team. */
  restart(this: Room, players: Player[]): void {
    const put: PlayerState[] = [];
    this.rr = [0, 0];
    this.gone.fill(0);
    this.fresh();
    this.station.reset();
    shut(this.world);
    for (const p of players) {
      const { shots, hits } = p.state;
      p.state = { ...this.place(p.info.id, p.info.team, put, this.kit(p)), shots, hits };
      put.push(p.state);
      this.ctf.place(p.info.id, p.state);
    }
  },

  players(this: Room): Player[] {
    return [...this.peers.values()].filter(p => p !== null);
  },

  humans(this: Room): Player[] {
    return this.players().filter(p => !p.bot);
  },

  join(
    this: Room,
    conn: Conn,
    name: unknown,
    picked: Record<string, unknown> = {},
    bot = false,
  ): void {
    // A human takes a bot's place: one goes first, from the larger team.
    if (!bot && this.players().some(p => p.bot)) {
      this.fill(Math.min(this.wanted(), this.players().length) - 1);
    }
    const players = this.players();
    if (players.length >= this.rules.maxPlayers) {
      conn.send(JSON.stringify({ t: 'full' } satisfies ServerText));
      return;
    }
    // Smallest free id.
    let id = 0;
    while (players.some(p => p.info.id === id) || this.freed.has(id)) {
      id++;
    }
    // The smaller team, red when they are equal.
    const reds = players.filter(p => p.info.team === 0).length;
    const team = reds > players.length - reds ? 1 : 0;
    const player: Player = {
      conn,
      info: {
        id,
        // Two present players never share a name.
        name: unique(
          cleanName(name) || `Player ${id}`,
          players.map(p => p.info.name),
        ),
        team,
        color: TEAM_COLOR[team],
        ...chosen(picked),
        ...(bot ? { bot } : {}),
      },
      state: this.place(
        id,
        team,
        players.map(p => p.state),
        kitOf(chosen(picked).role, this.world.def),
      ),
      since: this.joins++,
      bank: INPUT_BURST,
      ack: 0xffff,
      by: 0,
      tackled: -TACKLE_COOLDOWN,
      run: -SPLAT_COOLDOWN,
      ...(bot ? { bot: new Bot(id, this.rules.botSkill) } : {}),
    };
    this.peers.set(conn, player);
    this.ctf.join(id, team, player.state);
    // One roster for a person's join and the bots it moves; fill()'s callers send it.
    if (!bot) {
      this.fill();
      this.roster();
    }
  },

  /** Each joined peer gets the full roster with its own id. */
  roster(this: Room): void {
    const list = this.players()
      .map(p => p.info)
      .sort((a, b) => a.id - b.id);
    this.humans().forEach(p =>
      p.conn.send(
        JSON.stringify({
          t: 'roster',
          you: p.info.id,
          players: list,
          map: this.mapName,
          host: this.host()?.info.id,
          next: this.next,
        } satisfies ServerText),
      ),
    );
  },
};
