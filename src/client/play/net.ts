import { setDive } from '../xeno/hang/dive';
import { BOLT, GUN_BOLT, NADE } from '../../shared/constants/guns';
import { EXEC } from '../../shared/constants/health';
import { INTERP_DELAY } from '../../shared/constants/core';
import { FRAG, parseText, winnerOf } from '../../shared/protocol/text';
import { decodeSnapshot } from '../../shared/protocol/decode';
import type { Loads } from './loads';
import type { ClientText, ServerText } from '../../shared/protocol/text';
import { MODE } from '../../shared/types';
import type { Choice, PlayerInfo, PlayerState, Snapshot, SocketLike } from '../../shared/types';
import { officerKit } from '../../shared/assassination';
import { vipKit } from '../../shared/vip';
import { ESCORTS, STOPPERS } from '../../shared/vip/data';
import { VIP_OUT, escortBeats, setVip, vipDown } from '../vip/state';
import { ROLE, kitOf, roleOf } from '../../shared/kit';
import { playerKit } from '../../shared/caves/kit';
import { sideOf } from '../../shared/deathmatch';
import { endLine } from '../deathmatch/result';
import { rank } from '../deathmatch/ranking';
import { classOf } from '../../shared/rank';
import { isLong, lyingTicks } from '../../shared/respawn';
import type { build as buildWorld } from '../../shared/world';
import { TONES, toneOf } from '../face/features';
import { styleOf } from '../hair/constants';
import { shaved } from '../skin/head';
import { SOUND } from '../sfx/sounds';
import { LINE, SAID } from '../voice/clips';
import { TAUNT_LATE } from './taunt';
import { db } from '../sfx/audio';
import { onBody } from '../combat/balls';
import { tell } from '../ragdoll/blows';
import { killFeedback } from '../combat/kill';
import { headFeedback } from '../combat/head';
import type { SabreHeard } from '../gladius/heard';
import { fended, struckBack } from '../combat/fend';
import { beats, cues, say } from './beats';
import { KILLCAM } from './killcam';
import { WEAPON } from './input';
import { dress } from './dress';
import { rackSetOf } from '../render/props';
import type { RackSet } from '../render/props';
import type { WeakTold } from '../render/scene';
import type { Frags } from '../deathmatch/ranking';
import type { Summary } from '../hud/types';
import type { Renderer } from '../render';
import type { createAnnouncer } from './announce';
import type { createAudio } from '../sfx/audio';
import { HUNTER_SPRITE } from '../voice/hunter-play';
import type { Chief } from '../voice/leader/chief';
import { leads } from './leader';
import type { createBalls } from '../combat/balls';
import type { createBody } from '../body/create';
import type { createDoors } from '../doors/doors';
import type { createEffects } from './effects';
import type { createHud } from '../hud/create';
import type { Controls } from './input';
import type { createPredictor } from './predict';
import type { createTaunts } from './taunt';
import type { createTracer } from '../beams';
import type { createWatch } from './watch';
import { rocketOf } from '../../shared/rocket/shells';
import {
  isAssassinationLook,
  isEscortLook,
  isFfa,
  officerId,
  dreadId,
  kazeId,
  jarlId,
  chiefTold,
  setBoss,
  offered,
  lookMode,
  scoreLimitOf,
  setOfficer,
  setScoreLimit,
  setWave,
  setZoneAt,
  toldMode,
} from '../survival/look';
import { officerDown } from '../hud/scorebar/view';
import { bossOf } from '../../shared/boss/kinds';
import { GUARD_BAR } from '../hud/boss/data';
import { leaderBar } from '../uprising/leader';
import type { createBossBar } from '../hud/boss/view';
import type { createBossMusic } from '../sfx/boss/cue';
import { seenOf } from '../boss/excite';
import type { Excitement } from '../boss/excite';
import { ATTACKERS } from '../../shared/assassination/data';
import type { XpEvents } from '../profile/events';
import { KIND } from '../../shared/survival/crawler/data';
import { kindOf, setKin } from '../survival/crawler/kin';
import type { Glory } from '../glory/glory';
import { setAct, setBursts, setPhase } from '../dictator/state';
import { tellDread } from '../dread/state';
import { tellKaze } from '../kaze/state';
import { tellJarl } from '../jarl/state';

/** The match's state that the host's messages change and the frame reads: match.ts holds it, accessors lead here. */
export interface NetState {
  /** The balls of the last snapshot, by shooter and id. */
  seen: Set<number>;
  /** The own player's id and team, from the roster. */
  you: { id: number; team: number };
  /** What the loading bar still waits for (loads.ts). */
  loads: Pick<Loads, 'wait'>;
  roster: PlayerInfo[];
  /** The latest snapshot, for the flags and the match; the one before it tells what just happened. */
  match: Snapshot | undefined;
  /** Deathmatch: each player's frags this match. */
  frags: Frags;
  colors: Map<number, string>;
  names: Map<number, string>;
  teams: Map<number, number>;
  /** Each player's rank, from the roster (bots included). */
  ranks: Map<number, number>;
  /** A conquest capital's champion (PlayerInfo.champion): his health at most, by id, for his bar. */
  bars: Map<number, number>;
  /** The one class he may be, when it is locked. */
  lock: number | undefined;
  /** What the own player picked, as last told or answered. */
  picked: Choice & { body: number };
  /** What he wears, the parts he never picked as his id gives them. */
  worn: Choice & { body: number };
  /** The landing: who sends the own player's side off on the round's first barge (voice/leader/), once his chunk is in. */
  leader?: Chief;
  /** Which weapons the own class sees on the racks. */
  rackSet: RackSet;
  /** The own class's health at most (Kit.hp), for the face. */
  hpMax: number;
  /** Ticks the own player lies once put down, in capture the flag and deathmatch (respawn/); undefined elsewhere. */
  wait: number | undefined;
  defaultWeapon: number;
  /** The own last glory kill's victim, and until when (performance.now()) the kill camera stays on him. */
  kill: { who: number; until: number };
  /** Who last put the own player down, until he is back: the camera of his wait follows him (victim/follow.ts). */
  slayer: number | undefined;
  /** Whether he was down at the last frame. */
  lay: boolean;
  /** The result of the match that has just ended, while its end screen shows. */
  ended: Summary | undefined;
  /** Shown on the title screen instead of "Click to play". */
  msg: string;
  /** The own team has just captured. */
  won: boolean;
}

/** What the handler of the host's messages drives: the match's parts, all made before it. */
export interface NetDeps {
  world: ReturnType<typeof buildWorld>;
  rd: Renderer | undefined;
  predictor: ReturnType<typeof createPredictor>;
  audio: ReturnType<typeof createAudio>;
  body: ReturnType<typeof createBody>;
  balls: ReturnType<typeof createBalls>;
  fx: ReturnType<typeof createEffects>;
  doors: ReturnType<typeof createDoors>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  tracer: ReturnType<typeof createTracer>;
  announcer: ReturnType<typeof createAnnouncer>;
  taunts: ReturnType<typeof createTaunts>;
  botcam: ReturnType<typeof createWatch>;
  /** The killers of executions seen under way, and whether their kill has its own sounds: the fists', a blade's move (glory/). */
  fisted: Map<number, boolean>;
  /** Tags above the others, by player id. */
  tags: Map<number, HTMLElement>;
  label: (id: number, el: HTMLElement) => void;
  count: HTMLElement;
  beast: (id: number) => boolean;
  /** The marine's sabre heard, in place of the katana (gladius/heard.ts). */
  sabre: Pick<SabreHeard, 'of'>;
  /** The own deeds' XP (profile/events.ts): a ranked room's alone (conquest), absent elsewhere. */
  xp?: XpEvents;
  /** The Dictator's bar (hud/boss/): his fight's state from each snapshot. */
  bossBar?: ReturnType<typeof createBossBar>;
  /** The Dictator's fight's music (sfx/boss/): its variation by his phase, from each snapshot. */
  bossMusic?: ReturnType<typeof createBossMusic>;
  /** The crowd's excitement at the Dictator's fight (boss/excite.ts), from each snapshot. */
  excite?: Excitement;
  /** Sends a message to the host. */
  send: (m: ClientText) => void;
  /** A hit-stop of the drawn clock only, seconds (Melee.hold). */
  stop?: (seconds: number) => void;
  /** The own fists' glory kill in his eyes: its banner waits for its end. */
  glory?: () => Pick<Glory, 'after'> | undefined;
  /** A blow on a weak spot of the night fort, or its break: its debris and its sound. */
  weak?: (m: WeakTold) => void;
  /** Whether a kill is a move of glory/, which sounds of its own (sfx/gloryfx.ts). */
  moved?: (by: PlayerState, foe: PlayerState) => boolean;
}

/** The roster with each player's rank as the HUD shows it: a ranked room's alone (NetState.ranks). */
const ranked = (st: NetState) => st.roster.map(p => ({ ...p, rank: st.ranks.get(p.id) }));

/** The socket's `onmessage`: the snapshots and the text messages of the host, applied to the match. */
export const createNet = (
  st: NetState,
  {
    world,
    rd,
    predictor,
    audio,
    body,
    balls,
    fx,
    doors,
    hud,
    ctl,
    tracer,
    announcer,
    taunts,
    botcam,
    fisted,
    tags,
    label,
    count,
    beast,
    xp,
    bossBar,
    bossMusic,
    sabre,
    excite,
    send,
    stop,
    glory,
    moved,
    weak,
  }: NetDeps,
): NonNullable<SocketLike['onmessage']> => {
  return ({ data }) => {
    if (typeof data != 'string') {
      const s = decodeSnapshot(data);
      if (s) {
        // The body hits meet on a crawler (shared/survival/crawler/body.ts) is not on the wire.
        s.players.forEach(p => (p.crawler = kindOf(p.id) === KIND.CRAWLER || undefined));
        // Nor is the halberd of the Dictator's guards (shared/halberd/).
        s.players.forEach(p => (p.halberd = kindOf(p.id) === KIND.GUARD || undefined));
        // Nor are the Jarl's and the Dreadnought's.
        s.players.forEach(p => (p.giant = p.id === jarlId() || undefined));
        s.players.forEach(p => (p.dread = p.id === dreadId() || undefined));
        // Nor Kazehime's and her shrines'.
        s.players.forEach(p => {
          p.kaze = p.id === kazeId() || undefined;
          p.shrine = s.boss?.kaze?.shrines.some(o => o.id === p.id) || undefined;
        });
        predictor.snapshot(s, performance.now());
        // The guards' chief alone, in the caves or in the palace: his bar in the place of the Dictator's, who sits on his throne
        // untouched meanwhile (the user, 2026-12-31).
        const captain = s.caves?.chief ?? s.boss?.chief;
        bossBar?.alone(
          captain
            ? { ...GUARD_BAR, hp: captain.hp, of: captain.of }
            : leaderBar(s, officerId(), st.bars),
        );
        bossBar?.show(
          captain ? undefined : s.boss,
          st.you.id,
          id => st.names.get(id) ?? 'a mate',
          !!s.players.find(p => p.id === st.you.id && !p.down)?.slow,
        );
        // His model sits on his throne in phase 1 and plays his acts (dictator/).
        // The one of the caves' brood about to drop on him gathers itself (xeno/hang/).
        setDive(s.caves?.diver ?? -1, s.caves?.dive ?? 0);
        setPhase(s.boss?.phase ?? 0);
        setAct(s.boss?.act ?? 0, s.boss?.t ?? 0);
        setBursts(s.boss?.bursts ?? [], s.tick);
        // The Jarl and the Dreadnought play theirs from the same word (jarl/acts/, dread/acts/).
        tellJarl(jarlId(), s.boss);
        tellDread(dreadId(), s.boss);
        tellKaze(kazeId(), s.boss);
        bossMusic?.(s, st.you.id);
        excite?.see(
          seenOf(s, id => st.roster.find(p => p.id === id)?.team),
          performance.now() / 1000,
        );
        // A vehicle's laser bolt, new in this snapshot: its blaster is heard where it is, each a
        // little off the pitch of the last so that a salvo does not drone. A new ball of a player
        // with the katana in hand, who fires none, is one his blade sent back: it rings.
        const flying = new Set<number>();
        for (const b of s.balls ?? []) {
          const key = (b.by << 8) | b.id;
          flying.add(key);
          if (st.seen.has(key) || b.burst) {
            continue;
          }
          const p = s.players.find(q => q.id === b.by);
          const at: [number, number, number] | undefined =
            b.by === st.you.id ? undefined : [b.x, b.y, b.z];
          if (b.power === GUN_BOLT) {
            // A mounted gun's is heard with its kick (assault/report.ts), whatever its gunner had in hand.
            continue;
          }
          if (p?.wield && p.mode !== MODE.RIDE && !b.arc && b.power !== NADE && !rocketOf(b)) {
            struckBack(b.id, at, audio, sabre.of(p));
            rd?.parried(b.by, at ? INTERP_DELAY / 1000 : 0);
            if (!at) {
              body.parried();
            }
          } else if (b.power === BOLT) {
            audio.play(SOUND.BLASTER, [b.x, b.y, b.z], -4.4, 0.92 + 0.16 * ((b.id * 0.618) % 1));
          }
        }
        st.seen = flying;
        // On the host's timeline, as the players are drawn: the network's jitter left out.
        balls.snapshot(s.balls ?? [], st.you.id, predictor.stamp());
        // An enemy's ball, round or bolt that burst on the own body reddens the view at once, even
        // when the host keeps its point for the next hit.
        const self = s.players.find(p => p.id == st.you.id);
        if (
          self &&
          !self.down &&
          s.balls?.some(
            b => st.roster.find(q => q.id == b.by)?.team != st.you.team && onBody(b, self),
          )
        ) {
          fx.hurt = 1;
        }
        // A door that starts to open or to shut is heard where it is.
        for (const c of doors.snapshot(s.doors)) {
          audio.play(c.id, c.at, -0.9);
        }
        // Escort's progress rises without a capture: its beats go (vip/state.ts).
        const escort = isEscortLook();
        const told = escort ? escortBeats(beats(st.match, s)) : beats(st.match, s);
        const from = s.caves && world.def.caves?.parts[s.caves.part].back;
        if (from && !st.match) {
          // The caves' first view is his part's, not north.
          ctl.yaw = from[3];
        }
        for (const beat of told) {
          // Assassination's "capture" is the officer downed, escort's the VIP: told in the banner
          // and the kill feed.
          const [down, by] =
            beat.kind != 'capture'
              ? []
              : isAssassinationLook()
                ? [officerDown(s.score[0], scoreLimitOf()), ATTACKERS]
                : escort
                  ? [vipDown(s.score[1], scoreLimitOf()), STOPPERS]
                  : [];
          if (down) {
            hud.note(down, by!);
          }
          const line = down
            ? { text: down, team: by! }
            : say(
                beat,
                st.you,
                id => st.names.get(id) ?? 'Someone',
                world.def.station?.kind == 'bunker',
              );
          if (line) {
            hud.banner(line.text, line.team);
          }
          xp?.beat(beat, st.match, s, st.you);
          if (beat.kind == 'start') {
            // The caves count no kills (docs/CAVES.md).
            if (!world.def.caves) {
              hud.frags(0);
            }
            hud.hurtArcs(0, 0, 0, 0, false);
            // A new match: everyone is back at a spawn, facing the way his team's spawns do.
            const way =
              world.def.caves?.parts[s.caves?.part ?? 0].back ??
              world.def.teams[sideOf(st.you.team)].spawns[0];
            [ctl.yaw, ctl.pitch] = [way[3], 0];
          }
          for (const c of cues(beat, st.you)) {
            audio.play(c.id, c.at, db(c.gain ?? 1), c.rate);
          }
          if (beat.kind == 'capture') {
            // The team that captured grins, the own face in the HUD with it.
            rd?.cheer(st.roster.filter(p => p.team == beat.team).map(p => p.id));
            st.won ||= beat.team == st.you.team;
          }
          if (beat.kind == 'tackle') {
            // The own player tackled, or was: the camera answers.
            // A bump's jolt is the stagger's, smaller (effects.ts).
            if (beat.who == st.you.id) {
              if (!beat.bump) {
                fx.jolt();
              }
            } else if (beat.by == st.you.id) {
              fx.punch();
            }
          } else if (beat.kind == 'shock') {
            tracer.shock(beat.at);
            if (beat.who == st.you.id) {
              fx.jolt();
            }
          } else if (beat.kind == 'strike' && world.def.station?.kind == 'bunker') {
            // The bunker's flash: white for everyone, wherever he is; the other team dies in it.
            fx.blind(true);
            if (st.roster.find(q => q.id == st.you.id)?.team != beat.team) {
              fx.jolt();
            }
          } else if (beat.kind == 'strike') {
            // The station's lasers come down on every one of the other team.
            for (const p of s.players) {
              if (st.roster.find(q => q.id == p.id)?.team != beat.team) {
                tracer.strike([p.x, p.y, p.z], world.def.station?.gun);
                tracer.burst([p.x, p.y + 1, p.z], true, true);
                if (p.id == st.you.id) {
                  fx.jolt();
                  fx.blind();
                }
              }
            }
          }
        }
        // After the beats: a new match's start has cleared the count the snapshot then joins.
        xp?.snap(s, st.you);
        for (const line of announcer.step(st.match, s, told, st.you)) {
          audio.say(line);
          if (line == LINE.AIM) {
            hud.fragged('', SAID[line]);
          }
        }
        st.match = s;
        for (const q of s.players) {
          if (q.exec === EXEC.KILLER && q.lock) {
            const foe = s.players.find(o => o.id === q.foe);
            fisted.set(q.id, !q.wield || (!!foe && !!moved?.(q, foe)));
          }
        }
      }
      return;
    }
    const m = parseText<ServerText>(data);
    if (m?.t == 'roster') {
      st.roster = m.players;
      // A Hunter in the room: his lines decoded from now, well before a frag can call for one.
      if (m.players.some(p => roleOf(p.role, world.def) == ROLE.HUNTER)) {
        st.loads.wait(audio.load(HUNTER_SPRITE));
      }
      setWave(m.wave ?? 0);
      setScoreLimit(m.scoreLimit);
      setZoneAt(m.zone);
      setOfficer(m.officer);
      setBoss(m.boss, bossOf(m.chief));
      setVip(m.vip, m.extract);
      xp?.wave(m.wave ?? 0);
      setKin(m.players);
      st.colors = new Map(st.roster.map(p => [p.id, p.color]));
      // The conquest's nemesis wears a skull before his name, in tags and kill feed alike.
      st.names = new Map(st.roster.map(p => [p.id, p.nemesis ? `☠ ${p.name}` : p.name]));
      st.teams = new Map(st.roster.map(p => [p.id, p.team]));
      // Ranks show in a ranked room alone (conquest, the user, 2026-12-16): no insignia elsewhere.
      st.ranks = new Map(world.ranked ? st.roster.map(p => [p.id, p.rank ?? 1]) : []);
      // A champion's bar, and assassination's officer's, at his officer's health (assassination/);
      // escort's VIP's at his VIP's (vip/).
      st.bars = new Map(
        st.roster
          .filter(p => p.champion || p.id === m.officer || p.id === m.vip)
          .map(p => {
            const kit = kitOf(p.role, world.def, world.ranked ? (p.rank ?? 1) : undefined);
            return [
              p.id,
              (p.id === m.officer ? officerKit(kit) : p.id === m.vip ? vipKit(kit) : kit).hp,
            ];
          }),
      );
      tags.forEach((el, id) => label(id, el));
      const own = st.roster.find(p => p.id == m.you);
      dress(rd, body, world, st, m.you, m.vip);
      st.you = { id: m.you, team: own?.team ?? 0 };
      const build = own?.body ?? 0;
      st.picked = { body: build, tone: own?.tone, hair: own?.hair, role: own?.role };
      // The title screen shows what his id gives where he has picked nothing: his skin and cut as drawn.
      st.worn = {
        body: build,
        tone: own?.tone ?? TONES.indexOf(toneOf(m.you)),
        hair: own?.hair ?? (build ? styleOf(m.you) : shaved(m.you) ? 0 : undefined),
        role: roleOf(own?.role, world.def),
      };
      // The landing: his own side's leader, his words decoded before the round's first barge.
      if (world.def.assault) {
        st.loads.wait(leads(st, audio, st.worn.role!, own?.team ?? 0));
      }
      hud.wear(build, st.worn, offered(world.def, st.lock));
      // In a ranked room (conquest) his rank, as the host has it (the roster's): his health at most
      // and his weapons (rank/). Elsewhere the class's own kit, as the host's.
      const grade = world.ranked ? (own?.rank ?? 1) : undefined;
      const officer = m.officer === st.you.id;
      predictor.you(
        st.you.id,
        st.you.team,
        own?.role,
        st.teams,
        grade,
        own?.perks,
        officer,
        own?.trait,
      );
      const base = playerKit(own?.role, world.def, grade, own?.perks, own?.trait);
      const kit = officer ? officerKit(base) : base;
      st.rackSet = rackSetOf(kit);
      // The landing's marine comes in with his rifle in hand (assault/arms.ts).
      const rifleman = !!world.def.assault && !world.ranked && classOf(kit) === 'marine';
      ctl.first = rifleman ? WEAPON.RIFLE : WEAPON.GUN;
      // The caves' second weapon, once found, is what he comes back with from a death (docs/CAVES.md).
      ctl.best = kit.captive
        ? kit.hunter
          ? WEAPON.FLAK
          : kit.ninja
            ? WEAPON.SIDE
            : WEAPON.RIFLE
        : undefined;
      // The caves' Hunter and ninja too, before they have found their blades.
      const weapon =
        kit.katana || (kit.captive && (kit.hunter || kit.ninja)) ? WEAPON.BLADE : ctl.first;
      if (weapon !== st.defaultWeapon) {
        ctl.weapon = st.defaultWeapon = weapon;
      }
      if (isFfa()) {
        st.frags.set(m.frags);
        hud.ranking(rank(ranked(st), st.frags.map), st.you.id);
      }
      hud.magazines([kit.mag, kit.cap, kit.clip, kit.laserRockets ?? 0]);
      ctl.rocketless = !!kit.hunter && !kit.laserRockets;
      hud.life(kit.hp);
      [st.hpMax, ctl.beast] = [kit.hp, kit.xeno];
      // In tactics nobody comes back: no count.
      st.wait =
        toldMode() !== 'tactics' && isLong({ mode: lookMode() }, world.def)
          ? lyingTicks(kit)
          : undefined;
      ctl.hunter = !!kit.hunter;
      ctl.own = !!kit.hunter || !!kit.ninja;
      if (!ctl.hunter) {
        ctl.vision = 0;
      }
      // The xeno breathes no air: no helmet, so no visor round its view (the user, 2026-11-16).
      hud.visor(!!world.def.helmets && !kit.xeno);
      // No map to pick in the game's menu (the user, 2026-11-13): it is the join page's choice.
      count.textContent = world.def.caves ? '' : `Players: ${st.roster.length}`;
    } else if (m?.t == 'frag') {
      const who = (id: number): [string, number] => [
        st.names.get(id) ?? 'Someone',
        st.roster.find(p => p.id == id)?.team ?? 0,
      ];
      // The caves tell nobody's death, in words nor voice (the user, 2026-12-29: for the immersion).
      const quiet = !!world.def.caves;
      if (!quiet) {
        hud.feed(who(m.by), who(m.who), m.how, m.arm);
      }
      xp?.frag(
        m,
        st.you,
        id => st.teams.get(id),
        id => !!st.roster.find(p => p.id == id)?.nemesis,
        isAssassinationLook() ? officerId() : undefined,
      );
      if (m.who == st.you.id) {
        st.slayer = m.by;
      }
      // The weapon that put him down throws his limp body its own way (ragdoll/blows.ts).
      tell(m.who, m.how, !!st.match?.players.find(q => q.id == m.by)?.rifled);
      // A glory kill: heard where the victim lies (the user, 2026-11-16).
      if (m.how == FRAG.GLORY) {
        const v = st.match?.players.find(q => q.id == m.who);
        const at: [number, number, number] | undefined =
          v && m.who != st.you.id ? [v.x, v.y + 1.6, v.z] : undefined;
        // The xeno's bite, or the katana's stroke through the neck; the fists' punch that
        // bursts the head (no katana in the killer's hand) is gloryfx.ts's.
        if (beast(m.by)) {
          audio.play(SOUND.TACKLE, at, 0, 0.6);
          audio.play(SOUND.XENO_PAIN, at, -3.1, 0.5);
        } else if (!fisted.get(m.by)) {
          const light = sabre.of(st.match?.players.find(q => q.id == m.by));
          if (light) {
            light.flesh(true, at);
          } else {
            audio.play(SOUND.SHING, at, 0, 0.6);
            audio.play(SOUND.ZAP, at, -3.1, 0.5);
          }
        }
        if (m.by == st.you.id) {
          fx.punch();
          st.kill = { who: m.who, until: performance.now() + KILLCAM.HOLD * 1000 };
        }
      }
      if (isFfa()) {
        st.frags.add(m.by, m.n);
        hud.ranking(rank(ranked(st), st.frags.map), st.you.id);
      }
      if (m.by == st.you.id) {
        // A gun's kill: its own marker and sound, apart from a plain hit's.
        killFeedback(hud, audio, m, st.you.id, stop);
      }
      if (quiet) {
        return;
      }
      if (m.by == st.you.id) {
        hud.frags(m.n);
        const line = announcer.frag(m, st.you, performance.now() / 1000);
        const [name] = who(m.who);
        const banner = () =>
          hud.fragged(
            m.how == FRAG.GLORY ? `${name}: glory kill!` : `${name} killed!`,
            line === undefined ? '' : SAID[line],
          );
        // One seen from his own eyes is named once it is over: the words hid the last blow (glory/).
        const seen = m.how == FRAG.GLORY ? glory?.() : undefined;
        if (seen) {
          seen.after(m.who, banner);
        } else {
          banner();
        }
        if (line !== undefined) {
          audio.say(line);
        }
        taunts.frag(
          m,
          st.you.id,
          performance.now() / 1000,
          line === undefined ? undefined : TAUNT_LATE,
        );
      } else {
        taunts.frag(m, st.you.id, performance.now() / 1000);
      }
    } else if (m?.t == 'end') {
      if (isEscortLook() && m.win === ESCORTS) {
        hud.note(VIP_OUT, ESCORTS);
        hud.banner(VIP_OUT, ESCORTS);
      }
      st.ended = {
        score: m.score,
        players: m.players,
        wave: m.wave,
        lost: m.lost,
        top: m.top,
        win: m.win,
        // The own XP of the match and every player's rank, for the end screen.
        xp: xp?.end(m, st.you, lookMode(), chiefTold()),
        ranks: st.ranks,
      };
      // The match is over: the host takes the profile's rank now (a promotion), for the next spawn.
      if (xp) {
        send({ t: 'body', ...st.picked, rank: xp.rank() });
      }
      if (m.top) {
        // Deathmatch: the line follows the ids at the top.
        audio.say(endLine(m.top, st.you.id));
        return;
      }
      // Survival scores nothing: the humans (team 0) win by holding out, lose by being overrun.
      // Assassination's winner is the host's word (winnerOf()), not the score's.
      const won = m.lost === undefined ? winnerOf(m) : m.lost ? 1 : 0;
      const score: [number, number] = won < 0 ? [0, 0] : won ? [0, 1] : [1, 0];
      audio.say(announcer.end(score, st.you.team));
    } else if (m?.t == 'full') {
      st.msg = 'Room is full';
    } else if (m?.t == 'hurt') {
      hud.hurtFrom(m.x, m.z);
    } else if (m?.t == 'fend') {
      const at = predictor.others(performance.now()).find(p => p.id === m.who);
      fended(m, st.you.id, at && [at.x, at.y + 1.2, at.z], {
        ...{ audio, body, rd },
        sabre: sabre.of(st.match?.players.find(p => p.id === m.who)),
      });
    } else if (m?.t == 'head') {
      headFeedback(hud, audio);
    } else if (m?.t == 'weak') {
      weak?.(m);
    } else if (m?.t == 'bot') {
      botcam.take(m);
    }
  };
};
