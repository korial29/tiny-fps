// The bots' bench (docs/BOTS.md): bot-only matches, headless, with the numbers a change of the bots
// is judged on. Skipped unless BOTMATCH gives the number of matches: `npm run botmatch`.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NONE } from './assault/data';
import { TICK_HZ } from './constants/core';
import { ACT, DICTATOR, PHASE } from './boss/data';
import { BOSSES, bossOf } from './boss/kinds';
import { ARENAS, MAPS } from './maps';
import { REVOLT_MAP } from './uprising/data';
import { modeOf } from './mode';
import { FRAG } from './protocol/text';
import { decodeSnapshot } from './protocol/decode';
import { Room } from './room';
import { FLAG } from './types';
import type { Conn, PlayerInfo, PlayerState } from './types';
import type { Player } from './room/shared';
import { landingLines, landingStats } from '../../test/landing-stats';

const MATCHES = Number(process.env.BOTMATCH ?? 0);
const MAP = process.env.BOTMATCH_MAP ?? 'highline';
/** A generated variant of the map (Rules.seed, gen/): match n plays the seed's n-th map from it. */
const SEED =
  process.env.BOTMATCH_SEED === undefined ? undefined : Number(process.env.BOTMATCH_SEED);
/** Minutes a match is played, at most: a match that ends sooner starts again. */
const MINUTES = Number(process.env.BOTMATCH_MINUTES ?? 16);
/** The game mode played (Rules.mode): capture the flag unless said, `zone` for king of the hill. */
const MODE =
  process.env.BOTMATCH_MODE === undefined ? undefined : modeOf(process.env.BOTMATCH_MODE);
/** Ticks without a metre of way that make a block. */
const BLOCK = 300;
/** Ticks without a metre of way that make a bot stuck, in the landing. */
const STUCK = 10 * TICK_HZ;
/** The Dictator's fight (mode `boss`): ticks a bot stands within a metre that make it idle (10 s). */
const IDLE = 600;
const BOSS = MODE === 'boss';
/** Who is fought (Rules.boss): BOTMATCH_BOSS=jarl, dreadnought or kazehime, else the Dictator. */
const CHIEF = bossOf(process.env.BOTMATCH_BOSS);
const DICTATES = BOSS && CHIEF === 'dictator';
/** Ticks without a blow of his that end a stretch of them on one red (2 s). */
const STRETCH = 120;

interface Tally {
  captures: number;
  taken: number;
  deaths: number;
  falls: number;
  blocks: number;
  stopped: number;
  turns: number;
  /** Total seconds with both flags carried, and the longest uninterrupted exchange. */
  exchange: number;
  longestExchange: number;
  /** Shots fired and shots that hit, the bots' gun; frags. */
  shots: number;
  hits: number;
  frags: number;
  /** Frags by the weapon, the others with OTHER. */
  gunFrags: number;
  flakFrags: number;
  railFrags: number;
  bladeFrags: number;
  otherFrags: number;
  /** Shells of the flak shotgun the bots fired, and seconds they held it. */
  flakShells: number;
  flakHeld: number;
  /** King of the hill: seconds each team held the zone, and the rounds played to their end and won by each. */
  redHeld: number;
  blueHeld: number;
  rounds: number;
  redWins: number;
  blueWins: number;
  /** Assassination: the officer's downs in the rounds played to their end; escort: the VIP's. */
  downs: number;
  /** Escort: the VIP's progress along his route, in percents, on average over the rounds played to their end. */
  progress: number;
  /**
   * The landing: its rounds played to their end, those in which the attackers took a bunker and
   * those in which they took the summit, and the seconds into those rounds they took it, summed;
   * and the times a bot on its feet, on no barge and at no gun, stood STUCK ticks within a metre
   * (issue #965: none more than 10 s).
   */
  landRounds: number;
  bunkerRounds: number;
  summitRounds: number;
  summitSeconds: number;
  stuck: number;
  /**
   * The Dictator's fight: the seconds the saber, the storm and the shell (phases 2 to 4) began
   * and the fight ended (-1: never), red's win (1) or not, the health left of his bar at the end,
   * red's downs, his knees and his executions, the longest stretch in which his blows fell on one
   * red with no gap over STRETCH, seconds, and the bots that stood idle IDLE ticks or more (the
   * phases he hardly walks in left out), as `id@seconds`.
   */
  saberAt: number;
  stormAt: number;
  shellAt: number;
  /** A capital's boss: the second his guards are all down and he opens his fight (-1: never), the Jarl's cinematic in it, and red's downs by then. */
  waveAt: number;
  waveDowns: number;
  /** The Jarl's: the second his RAGE began (-1: never), his blows that landed, and the points his claws gave back. */
  rageAt: number;
  /** The Dreadnought: the second its CORE starts, -1 when never. */
  coreAt: number;
  /** Kazehime: the second her EYE starts, -1 when never. */
  eyeAt: number;
  landed: number;
  fed: number;
  endAt: number;
  redWon: number;
  bossHp: number;
  redDowns: number;
  kneels: number;
  executions: number;
  struck: number;
  /** Red's downs by phase: on the throne's, in the duel, under the storm and round the shell; the Jarl's HUNT and RAGE. */
  downs1: number;
  downs2: number;
  downs3: number;
  downs4: number;
  idle: number;
}

/** A round played to its end: its winner (0 red, 1 blue, -1 a draw) and its score. */
interface Round {
  win: number;
  score: [number, number];
}

/**
 * One match of 8 bots, 4 a side, at a skill drawn from the match's number: a person joins red so
 * the bots come, and lies down for the whole match (a lying player touches no flag, nobody shoots him).
 */
const play = (
  n: number,
): {
  tally: Tally;
  ends: Round[];
  idlers: string[];
  /** How many times the boss did each act (ACT's names). */
  acts: Record<string, number>;
  /** The landing's rounds and its stuck bots (test/landing-stats.ts); none in another mode. */
  landing?: ReturnType<NonNullable<ReturnType<typeof landingStats>>['report']>;
} => {
  // The Dictator's fight: red's four bots beside the bench's lying person (Room.allies()).
  const room = new Room({
    bots: BOSS ? 11 : 9,
    map: MAP,
    ...(BOSS ? { boss: CHIEF } : {}),
    botSkill: n % 8,
    ...(SEED === undefined ? {} : { seed: SEED + n }),
    ...(MODE ? { mode: MODE } : {}),
  });
  let last: ArrayBuffer | undefined;
  let frags = 0;
  const how = new Map<number, number>();
  const ends: Round[] = [];
  const c: Conn = {
    send: d => {
      if (typeof d !== 'string') {
        last = d;
      } else if (d.startsWith('{"t":"frag"')) {
        frags++;
        const h = (JSON.parse(d) as { how: number }).how;
        how.set(h, (how.get(h) ?? 0) + 1);
      } else if (d.startsWith('{"t":"end"')) {
        // Assassination says its winner (red with the officer downed enough, blue at the clock).
        const { score, win } = JSON.parse(d) as { score: [number, number]; win?: number };
        ends.push({
          score,
          win: win ?? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -1),
        });
      }
    },
  };
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'bench' }));
  const players = [
    ...(
      room as unknown as {
        peers: Map<Conn, { bot?: unknown; info: PlayerInfo; state: PlayerState; ack: number }>;
      }
    ).peers.values(),
  ];
  const me = players.find(p => !p.bot)!;
  // Matches of the same code differ only by where they start: a few seconds of bots alone first.
  const t: Tally = {
    captures: 0,
    taken: 0,
    deaths: 0,
    falls: 0,
    blocks: 0,
    stopped: 0,
    turns: 0,
    exchange: 0,
    longestExchange: 0,
    shots: 0,
    hits: 0,
    frags: 0,
    gunFrags: 0,
    flakFrags: 0,
    railFrags: 0,
    bladeFrags: 0,
    otherFrags: 0,
    flakShells: 0,
    flakHeld: 0,
    redHeld: 0,
    blueHeld: 0,
    rounds: 0,
    redWins: 0,
    blueWins: 0,
    downs: 0,
    progress: 0,
    landRounds: 0,
    bunkerRounds: 0,
    summitRounds: 0,
    summitSeconds: 0,
    stuck: 0,
    saberAt: -1,
    stormAt: -1,
    shellAt: -1,
    waveAt: -1,
    waveDowns: 0,
    rageAt: -1,
    coreAt: -1,
    eyeAt: -1,
    landed: 0,
    fed: 0,
    endAt: -1,
    redWon: 0,
    bossHp: -1,
    redDowns: 0,
    kneels: 0,
    executions: 0,
    struck: 0,
    downs1: 0,
    downs2: 0,
    downs3: 0,
    downs4: 0,
    idle: 0,
  };
  const idlers: string[] = [];
  const acts: Record<string, number> = {};
  let act = -1;
  /** Each red's run of the Dictator's blows: its first and last tick (Throne.landed's own clock). */
  const runs = new Map<number, [from: number, to: number]>();
  const landing = landingStats(room);
  // The landing's rounds counted so far in this match (a new match starts again at 0).
  let counted = 0;
  const seen = new Map<
    PlayerState,
    {
      x: number;
      z: number;
      px: number;
      pz: number;
      since: number;
      /** The tick it last moved a metre, for IDLE (BLOCK's `since` is the same in other modes). */
      still: number;
      yaw: number;
      down: number;
      shots: number;
      hits: number;
      flak: number;
    }
  >();
  let flags: number[] = [FLAG.HOME, FLAG.HOME];
  let score = 0;
  let teams = [0, 0];
  let exchange = 0;
  const start = n * 37;
  // As one in play: a boss waits for nobody here (room/boss.ts awaits()).
  me.ack = 0;
  for (let k = 0; k < 60 * 60 * MINUTES + start; k++) {
    me.state.down = 999;
    room.tick();
    landing?.tick();
    if (k < start) {
      continue;
    }
    const a = room.ctf.assault;
    if (a) {
      const ended = a.done ? a.round : a.round - 1;
      counted = ended < counted ? 0 : counted;
      for (; counted < ended; counted++) {
        t.landRounds++;
        t.bunkerRounds += a.fell[counted] > 0 ? 1 : 0;
        t.summitRounds += a.took[counted] === NONE ? 0 : 1;
        t.summitSeconds += a.took[counted] === NONE ? 0 : a.took[counted] / TICK_HZ;
      }
    }
    // The Dictator's guards come and go: the room's players of this tick.
    const throne = room.ctf.boss;
    if (BOSS && throne) {
      const sec = Math.round((k - start) / TICK_HZ);
      if (throne.act !== act) {
        act = throne.act;
        const name = Object.entries(ACT).find(([, v]) => v === act)?.[0] ?? '';
        acts[name] = (acts[name] ?? 0) + 1;
      }
      if (!DICTATES && !throne.waving() && t.waveAt < 0) {
        [t.waveAt, t.waveDowns] = [sec, t.redDowns];
      }
      if (throne.phase === PHASE.RAGE) {
        t.rageAt = t.rageAt < 0 ? sec : t.rageAt;
        t.fed = throne.jarl.fed;
      }
      if (throne.phase === PHASE.CORE && t.coreAt < 0) {
        t.coreAt = sec;
      }
      if (throne.phase === PHASE.EYE && t.eyeAt < 0) {
        t.eyeAt = sec;
      }
      if (DICTATES && throne.phase >= PHASE.SABER && t.saberAt < 0) {
        t.saberAt = sec;
      }
      if (DICTATES && throne.phase >= PHASE.STORM && t.stormAt < 0) {
        t.stormAt = sec;
      }
      if (DICTATES && throne.phase >= PHASE.SHELL && t.shellAt < 0) {
        t.shellAt = sec;
      }
      [t.kneels, t.executions] = [throne.kneels, throne.executions];
      for (const [id, at] of throne.landed) {
        const run = runs.get(id);
        if (run?.[1] !== at) {
          t.landed++;
          const name = `hit in ${Object.entries(ACT).find(([, v]) => v === act)?.[0] ?? ''}`;
          acts[name] = (acts[name] ?? 0) + 1;
        }
        const [from] = run && at - run[1] < STRETCH ? run : [at];
        runs.set(id, [from, at]);
        t.struck = Math.max(t.struck, Math.round((10 * (at - from)) / TICK_HZ) / 10);
      }
      if (room.ctf.over) {
        [t.endAt, t.redWon, t.bossHp] = [sec, throne.slain() ? 1 : 0, throne.hp];
        break;
      }
      t.bossHp = throne.hp;
    }
    for (const p of BOSS ? room.players() : players) {
      const s = p.state;
      if (!p.bot) {
        continue;
      }
      const o = seen.get(s) ?? {
        x: s.x,
        z: s.z,
        px: s.x,
        pz: s.z,
        since: k,
        still: k,
        yaw: s.yaw,
        down: s.down,
        shots: s.shots,
        hits: s.hits,
        flak: s.flak ?? -1,
      };
      // The counters wrap: a step back is a new count.
      t.shots += Math.max(0, s.shots - o.shots);
      t.hits += Math.max(0, s.hits - o.hits);
      // The shells it carries go down only as it fires them (going down empties it to -1).
      if (!s.down && (s.flak ?? -1) >= 0 && o.flak > (s.flak ?? -1)) {
        t.flakShells += o.flak - s.flak!;
      }
      t.flakHeld += s.flaked && !s.down ? 1 : 0;
      o.flak = s.flak ?? -1;
      if (s.down && !o.down && room.world.camps && s.y <= room.world.def.floor) {
        // Capture the flag's fall under the kill floor puts him down (Room.plunge()): a fall, no death.
        t.falls++;
      } else if (s.down && !o.down) {
        t.deaths++;
        if (BOSS && throne && p.info.team !== DICTATOR) {
          t.redDowns++;
          t[
            (['downs1', 'downs2', 'downs3', 'downs4'] as const)[
              BOSSES[CHIEF].phases.indexOf(throne.phase)
            ]
          ]++;
        }
      }
      // Put back at a spawn up: a fall under the kill floor (a respawn after going down is no fall).
      if (!s.down && !o.down && (s.x - o.px) ** 2 + (s.z - o.pz) ** 2 > 20 ** 2) {
        t.falls++;
      }
      const distance2 = (s.x - o.x) ** 2 + (s.z - o.z) ** 2;
      if (s.down || distance2 > 1) {
        Object.assign(o, { x: s.x, z: s.z, since: k });
      } else if (k - o.since === BLOCK) {
        t.blocks++;
      } else if (
        k - o.since === STUCK &&
        a &&
        !a.aboard.has(p.info.id) &&
        !a.guns.some(g => g.by === p.info.id)
      ) {
        t.stuck++;
        landing?.stuck(p as Player);
      }
      // The Dictator stands seated on his throne, and hangs in his storm and his shell.
      // Beaten, either boss kneels to the end of his stun: 12 s on his last bar, over IDLE.
      const seated =
        throne?.boss === p.info.id &&
        (throne.act === ACT.BROKEN ||
          // The Dreadnought stands still through most of its acts.
          throne.kind === 'dreadnought' ||
          // Kazehime hangs over her altar and her eye.
          throne.kind === 'kazehime' ||
          (DICTATES && throne.phase !== PHASE.SABER));
      // Nor does a shrine move, nor a priest who keeps his.
      const kept = throne?.kaze.shrines.some(o => [o.id, o.priest].includes(p.info.id));
      // Nor is one that shoots or swings.
      if (s.down || distance2 > 1 || seated || kept || s.shots !== o.shots || s.swing) {
        o.still = k;
      } else if (BOSS && k - o.still === IDLE) {
        t.idle++;
        idlers.push(`${p.info.name}#${p.info.id}@${Math.round((k - start) / TICK_HZ)}`);
      }
      if (!s.down && s.vx ** 2 + s.vz ** 2 < 0.5 ** 2) {
        t.stopped++;
      }
      const turn = Math.abs(((s.yaw - o.yaw + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      if (turn > 1) {
        t.turns++;
      }
      [o.yaw, o.down, o.px, o.pz, o.shots, o.hits] = [s.yaw, s.down, s.x, s.z, s.shots, s.hits];
      seen.set(s, o);
    }
    if (last && k % 2 === 0) {
      const snap = decodeSnapshot(last)!;
      const now = snap.flags.map(f => f.state);
      if (!snap.over && now.every(f => f === FLAG.CARRIED)) {
        exchange += 2;
        t.exchange += 2;
        t.longestExchange = Math.max(t.longestExchange, exchange);
      } else {
        exchange = 0;
      }
      t.taken += now.filter((f, i) => f === FLAG.CARRIED && flags[i] !== FLAG.CARRIED).length;
      const sum = snap.score[0] + snap.score[1];
      t.captures += sum > score ? sum - score : 0;
      // Each team's own: a new match puts both back at 0.
      if (snap.zone !== undefined) {
        t.redHeld += Math.max(0, snap.score[0] - teams[0]);
        t.blueHeld += Math.max(0, snap.score[1] - teams[1]);
      }
      [flags, score, teams] = [now, sum, [...snap.score]];
    }
  }
  t.stopped = Math.round(t.stopped / 60);
  t.exchange /= TICK_HZ;
  t.longestExchange /= TICK_HZ;
  t.frags = frags;
  t.gunFrags = how.get(FRAG.GUN) ?? 0;
  t.railFrags = how.get(FRAG.RAIL) ?? 0;
  t.bladeFrags = how.get(FRAG.BLADE) ?? 0;
  t.flakFrags = how.get(FRAG.FLAK) ?? 0;
  t.otherFrags = frags - t.gunFrags - t.flakFrags - t.railFrags - t.bladeFrags;
  t.flakHeld = Math.round(t.flakHeld / TICK_HZ);
  t.rounds = ends.length;
  t.redWins = ends.filter(e => e.win === 0).length;
  t.blueWins = ends.filter(e => e.win === 1).length;
  // The officer's downs are red's score, escort's VIP's blue's.
  t.downs =
    MODE === 'assassination'
      ? ends.reduce((a, e) => a + e.score[0], 0)
      : MODE === 'escort'
        ? ends.reduce((a, e) => a + e.score[1], 0)
        : 0;
  // Escort's score is the VIP's progress, then his downs.
  t.progress =
    MODE === 'escort' && ends.length ? ends.reduce((a, e) => a + e.score[0], 0) / ends.length : 0;
  return { tally: t, ends, idlers, acts, ...(landing ? { landing: landing.report() } : {}) };
};

describe.skipIf(!MATCHES)('bot matches', () => {
  it(`plays ${MATCHES} matches on ${MAP}`, () => {
    // An unknown key plays Highline (mapOf()): `seraph` for `seraphfall` measured the wrong map (#713).
    expect([...Object.keys(MAPS), ...Object.keys(ARENAS), REVOLT_MAP]).toContain(MAP);
    // An unknown mode plays capture the flag (modeOf()).
    expect(MODE ?? 'ctf').toBe(process.env.BOTMATCH_MODE ?? 'ctf');
    const played = Array.from({ length: MATCHES }, (_, n) => play(n));
    const all = played.map(p => p.tally);
    const sum = (k: keyof Tally) => all.reduce((a, t) => a + t[k], 0) / all.length;
    const mean = Object.fromEntries(
      (Object.keys(all[0]) as (keyof Tally)[]).map(k => [k, +sum(k).toFixed(2)]),
    );
    writeFileSync(
      process.env.BOTMATCH_OUT ?? 'node_modules/.cache/botmatch.json',
      JSON.stringify({
        map: MAP,
        seed: SEED,
        mode: MODE,
        mean,
        all,
        rounds: played.map(p => p.ends),
        idlers: played.map(p => p.idlers),
        ...(BOSS ? { acts: played.map(p => p.acts) } : {}),
        ...(played[0].landing ? { landing: played.map(p => p.landing) } : {}),
      }),
    );
    const lines = played.flatMap((p, n) => (p.landing ? landingLines(n, p.landing) : []));
    if (lines.length) {
      process.stdout.write(`${lines.join('\n')}\n`);
    }
    expect(all).toHaveLength(MATCHES);
  }, 3_600_000);
});
