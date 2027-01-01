import { INPUT_BURST, TEAM_COLOR } from '../constants/core';
import { TACKLE_COOLDOWN } from '../constants/movement';
import { Bot } from '../bot';
import { freeTeam, isDeathmatch, playerColor } from '../deathmatch';
import { isZone } from '../zone';
import { zoneOf } from '../zone/place';
import { ROLE, kitOf } from '../kit';
import { CAVES_RANK } from '../caves/data';
import { playerKit } from '../caves/kit';
import type { Kit } from '../kit';
import { botRank, rankFrom } from '../rank/ladder';
import { perksFrom } from '../perks';
import { SKILL } from '../bot/constants';
import { shut } from '../doors';
import { takeWeak } from '../weak';
import { spawn } from '../physics';
import type { ServerText } from '../protocol/text';
import { HUMANS, NEUTRAL_COLOR, XENOS, XENO_COLOR, humanRole, isSurvival } from '../survival';
import type { Conn, PlayerState } from '../types';
import { flank } from '../escort/slot';
import { besideOwner, isEscort, owners } from './escort';
import { haven } from './haven';
import { station } from './infiltration';
import { rouse } from './uprising';
import {
  NO_ACK,
  SPAWN_CLEAR,
  SPLAT_COOLDOWN,
  chosen,
  cleanName,
  smallerTeam,
  unique,
} from './shared';
import type { Player } from './shared';
import type { Room } from '../room';

/** A coordinate to the centimetre, as the roster tells the zone's foot. */
const cm = (v: number): number => Math.round(v * 100) / 100;

/** A tactics roster's `tactics` field: the seat, when the player holds one. */
const seatOf = (seat: number | undefined) => (seat === undefined ? {} : { seat });
/**
 * The roster's word of a tactics room to player `id` (multiplayer lot 7): his seat, and while the
 * room is held, that it is and the seconds its wait has left.
 */
const tacticsOf = (room: Room, id: number) => {
  const wait = room.tactics?.wait?.();
  const open = room.rules.tactics?.open;
  return {
    ...(open === undefined ? {} : { open }),
    ...seatOf(room.tactics?.seat(id)),
    ...(room.held ? { held: true as const, ...(wait === undefined ? {} : { wait }) } : {}),
  };
};

/** Joining, leaving the roster and the match's start and end. */
export const flowing = {
  /**
   * The first spawn point of the team with none of `others` within SPAWN_CLEAR, else the next one
   * round-robin. In deathmatch, away from them all (haven.ts).
   */
  place(this: Room, id: number, team: number, others: PlayerState[], kit: Kit): PlayerState {
    if (isDeathmatch(this.rules)) {
      return { ...spawn(id, this.world, id, team, kit), ...haven(this, id, others, true) };
    }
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
      // The caves have no wave to tell.
      ...(isSurvival(this.rules)
        ? { ...(this.ctf.caves ? {} : { wave: this.wave }), lost: this.ctf.lost }
        : {}),
      ...(isDeathmatch(this.rules) ? { top: this.ctf.top() } : {}),
      ...(this.ctf.hit || this.ctf.vip || this.ctf.boss || this.ctf.assault
        ? { win: this.ctf.winner() }
        : {}),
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
    this.clouds = [];
    shut(this.world);
    takeWeak(this.world);
    this.calm();
    // A rank won or lost on the end screen brings an escort in or sends it out for the new match.
    let all = players;
    if (this.ctf.caves) {
      // The last match's brood is gone.
      this.fill();
      this.roster();
      all = this.players();
    }
    if (players.filter(isEscort).length !== owners(this, players).length) {
      this.fill();
      this.roster();
      all = this.players();
    }
    for (const p of all) {
      const { shots, hits } = p.state;
      p.state = { ...this.place(p.info.id, p.info.team, put, this.kit(p)), shots, hits };
      put.push(p.state);
      this.ctf.place(p.info.id, p.state);
    }
    // The infiltration's garrison at its posts and rounds (room/infiltration.ts).
    station(this);
    rouse(this);
    // The frags start again: the clients count them from the roster's.
    if (isDeathmatch(this.rules)) {
      this.roster();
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
    side: number = XENOS,
    owner?: Player,
  ): void {
    // A human takes a bot's place: one goes first, from the larger team.
    if (!bot && this.players().some(p => p.bot)) {
      this.fill(Math.min(this.wanted(), this.players().length) - 1);
    }
    const players = this.players();
    // The infiltration's player is alone (the user, 2026-12-28), and the caves', and the uprising's.
    const alone = !!this.ctf.sneak || !!this.ctf.caves || !!this.ctf.revolt;
    const taken = alone && !bot && players.some(p => !p.bot);
    if (taken || players.length >= this.rules.maxPlayers) {
      conn.send(JSON.stringify({ t: 'full' } satisfies ServerText));
      return;
    }
    // Smallest free id.
    let id = 0;
    while (players.some(p => p.info.id === id) || this.freed.has(id)) {
      id++;
    }
    // The smaller team, red when they are equal. In survival the humans and their allied bots are
    // one team in white, the xeno bots the other in red. In deathmatch each is his own. Against
    // the Dictator the people are red, and each bot comes on the side it is called to (room/boss.ts);
    // so in an infiltration (room/infiltration.ts) and an uprising (room/uprising.ts).
    const survival = isSurvival(this.rules);
    const deathmatch = isDeathmatch(this.rules);
    // An escort is of its owner's team (room/escort.ts).
    const team = owner
      ? owner.info.team
      : deathmatch
        ? freeTeam(players.map(p => p.info.team))
        : survival || this.ctf.boss || this.ctf.sneak || this.ctf.revolt
          ? bot
            ? side
            : HUMANS
          : smallerTeam(players);
    const choice = chosen(picked);
    if (survival) {
      choice.role = team === XENOS ? ROLE.XENO : humanRole(choice.role);
    }
    // A person's rank is his profile's, sent with the join; a bot's comes from its skill, an
    // escort's is given (ESCORT_LEVEL). Only a ranked room (conquest) arms and heals by it.
    const rank =
      bot && picked.rank === undefined
        ? botRank(this.rules.botSkill ?? SKILL)
        : this.ctf.caves
          ? CAVES_RANK
          : rankFrom(picked.rank);
    const perks = bot || this.ctf.caves ? undefined : perksFrom(picked.perks);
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
        color: deathmatch
          ? playerColor(team)
          : survival
            ? team === XENOS
              ? XENO_COLOR
              : NEUTRAL_COLOR
            : TEAM_COLOR[team],
        ...choice,
        rank,
        // A human's region bonuses (perks/), his alone: not his bots'.
        ...(perks ? { perks } : {}),
        ...(bot ? { bot } : {}),
      },
      state: {
        ...this.place(
          id,
          team,
          players.map(p => p.state),
          (bot ? kitOf : playerKit)(
            choice.role,
            this.world.def,
            this.rules.ranked ? rank : undefined,
            perks,
          ),
        ),
        // A survival xeno comes in at a lair, far from the humans (room/waves.ts).
        ...(survival && team === XENOS ? this.lair(id) : {}),
        // An escort comes in beside its owner.
        ...(owner ? besideOwner(this, owner, flank(id)) : {}),
      },
      since: this.joins++,
      bank: INPUT_BURST,
      ack: NO_ACK,
      by: 0,
      tackled: -TACKLE_COOLDOWN,
      run: -SPLAT_COOLDOWN,
      ...(owner ? { escort: owner.info.id } : {}),
      // A bot's place among its team's bots (Bot.mate): both teams spread alike.
      ...(bot
        ? {
            bot: new Bot(
              id,
              this.rules.botSkill,
              players.filter(p => p.bot && p.info.team === team).length,
            ),
          }
        : {}),
    };
    this.peers.set(conn, player);
    this.ctf.join(id, team, player.state);
    // One roster for a person's join and the bots it moves; fill()'s callers send it.
    if (!bot) {
      this.fill();
      this.roster();
    }
  },

  /** Each joined peer gets the full roster with its own id (and his commander seat in tactics). */
  roster(this: Room): void {
    const list = this.players()
      .map(p => p.info)
      .sort((a, b) => a.id - b.id);
    const frags = this.ctf.tally().map((t): [number, number] => [t.id, t.frags]);
    this.humans().forEach(p =>
      p.conn.send(
        JSON.stringify({
          t: 'roster',
          you: p.info.id,
          players: list,
          map: this.mapName,
          host: this.host()?.info.id,
          next: this.next,
          ...(this.rules.seed !== undefined ? { seed: this.rules.seed } : {}),
          ...(this.rules.ranked ? { ranked: true as const } : {}),
          ...(this.tactics ? { tactics: tacticsOf(this, p.info.id) } : {}),
          ...(isSurvival(this.rules) ? { mode: 'survival' as const, wave: this.wave } : {}),
          ...(isDeathmatch(this.rules) ? { mode: 'deathmatch' as const, frags } : {}),
          ...(isZone(this.rules)
            ? {
                mode: 'zone' as const,
                zone: zoneOf(this.world).map(cm) as [number, number, number],
              }
            : {}),
          ...(this.ctf.hit
            ? {
                mode: 'assassination' as const,
                ...(this.ctf.hit.officer >= 0 ? { officer: this.ctf.hit.officer } : {}),
              }
            : {}),
          ...(this.ctf.boss
            ? {
                mode: 'boss' as const,
                ...(this.ctf.boss.boss >= 0 ? { boss: this.ctf.boss.boss } : {}),
                ...(this.ctf.boss.kind === 'dictator' ? {} : { chief: this.ctf.boss.kind }),
              }
            : {}),
          ...(this.ctf.assault ? { mode: 'assault' as const } : {}),
          ...(this.ctf.vip
            ? {
                mode: 'escort' as const,
                ...(this.ctf.vip.vip >= 0 ? { vip: this.ctf.vip.vip } : {}),
                extract: this.ctf.vip.route.extract.map(cm) as [number, number, number],
              }
            : {}),
          ...(isSurvival(this.rules) || isDeathmatch(this.rules)
            ? {}
            : { scoreLimit: this.rules.scoreLimit }),
        } satisfies ServerText),
      ),
    );
  },
};
