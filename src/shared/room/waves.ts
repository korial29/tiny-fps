import { DOWN_TICKS } from '../constants/guns';
import { TICK_HZ } from '../constants/core';
import { Bot } from '../bot';
import { SKILL } from '../bot/constants';
import { KITS, ROLE, kitOf } from '../kit';
import type { Kit } from '../kit';
import { CAPTAIN, GUARD_HP } from '../boss/data';
import { BROOD_HP, CAVES_DOWN, GUARD, chiefKit } from '../caves/data';
import { guardKit } from '../halberd/guard';
import { classOf } from '../rank';
import { whirling } from './caves/ward';
import { playerKit } from '../caves/kit';
import { felled } from '../gun';
import { forward, respawn } from '../physics';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import {
  SURVIVAL_DOWN,
  SURVIVAL_XENO_HP,
  WAVE_BREAK,
  WAVE_TIME,
  XENOS,
  XENO_ROT,
  isSurvival,
  waveBite,
  wavePace,
  waveSize,
  waveSkill,
} from '../survival';
import {
  POOL_EVERY,
  POOL_HP,
  SPLASH_HP,
  SPLASH_R,
  SPLASH_REACH,
  apart,
  inPool,
} from '../survival/acid';
import { lairFor } from '../survival/lairs';
import { ZOMBIE_BITE } from '../survival/crawler/data';
import {
  acidless,
  crawlerKit,
  isCrawler,
  isGuard,
  isZombie,
  zombieKit,
} from '../survival/crawler/kits';
import { crawl } from '../survival/crawler/latch';
import { calmAll, cast, haunt } from '../survival/crawler/zombie';
import { FALL } from '../types';
import type { PlayerState } from '../types';
import { isEscort } from './escort';
import type { Player } from './shared';
import type { Room } from '../room';

/** The xeno's kit of each wave past the first, built once: faster (wavePace). */
const paced = new Map<string, Kit>();

/**
 * Survival's waves (the user, 2026-11-29). The xenos are bots of team XENOS: the room fills up
 * to the wave's size, and one put down lies until the next wave, which brings it back at a lair far
 * from the humans, with the others it needs. A wave is over when all of it is down, or after
 * WAVE_TIME; WAVE_BREAK later the next one comes, larger, sharper, faster and harder hitting. A
 * human lies SURVIVAL_DOWN; when all of them are down at once, the match is lost.
 */
export const waving = {
  /** One tick of the waves, before the match's (Ctf.tick). Nothing outside survival. */
  surge(this: Room, players: Player[]): void {
    if (!isSurvival(this.rules) || this.ctf.over) {
      return;
    }
    // The people and their allied bots: they rest, are seared and lose together.
    const humans = players.filter(p => p.info.team !== XENOS);
    const xenos = players.filter(p => p.bot && p.info.team === XENOS);
    for (const p of humans) {
      this.rest(p);
    }
    // The crawlers' leaps, and the bodies they latched rising as zombies (survival/crawler/).
    crawl(this, players);
    haunt(this, xenos);
    // The fallen xenos lie until the next wave comes.
    for (const p of xenos) {
      if (p.state.down) {
        p.state.down = DOWN_TICKS;
        this.rots.set(p.info.id, (this.rots.get(p.info.id) ?? 0) + 1);
      } else {
        this.rots.delete(p.info.id);
      }
    }
    if (this.ticks % POOL_EVERY === 0) {
      this.sear(humans, xenos);
    }
    // The caves have no wave: their ambushes (room/caves.ts).
    if (this.den) {
      this.den.prowl(this, players);
      return;
    }
    // An escort neither holds the line alone nor makes the waves bigger (room/escort.ts): the match
    // is lost when the people and their allies are all down, and the waves are sized on them.
    const side = humans.filter(p => !isEscort(p));
    if (!side.length) {
      return;
    }
    if (side.every(p => p.state.down)) {
      this.ctf.lose();
      return;
    }
    if (this.lull > 0) {
      if (--this.lull === 0) {
        this.rise(side.length);
      }
      return;
    }
    if (++this.fought >= WAVE_TIME * TICK_HZ || xenos.every(p => p.state.down)) {
      const goal = this.rules.waves;
      if (goal && this.wave >= goal) {
        this.ctf.survive();
        return;
      }
      this.lull = WAVE_BREAK * TICK_HZ;
    }
  },

  /** A human down lies SURVIVAL_DOWN in all, CAVES_DOWN in the caves: his own count (DOWN_TICKS) waits until the rest is over. */
  rest(this: Room, p: Player): void {
    const id = p.info.id;
    if (!p.state.down) {
      this.downs.delete(id);
      return;
    }
    const left =
      this.downs.get(id) ?? (this.ctf.caves ? CAVES_DOWN : SURVIVAL_DOWN) * TICK_HZ - DOWN_TICKS;
    if (left > 0) {
      p.state.down = DOWN_TICKS;
    }
    this.downs.set(id, Math.max(0, left - 1));
  },

  /**
   * The next wave: its size against `humans`, the bots in or out to it, and every xeno, the
   * fallen back on their feet at a lair, given the wave's skill.
   */
  rise(this: Room, humans: number): void {
    this.wave++;
    this.fought = 0;
    this.horde = waveSize(this.wave, humans, this.rules.maxPlayers);
    // The zombies up stay in the horde; the fallen ones come back as plain xenos, and the
    // crawlers are picked among those that come back or come in (survival/crawler/zombie.ts).
    cast(this, this.wave);
    const before = new Set(this.players().map(p => p.info.id));
    this.fill();
    cast(this, this.wave, before);
    const skill = waveSkill(this.wave, this.rules.botSkill ?? SKILL);
    for (const p of this.players()) {
      if (!p.bot || p.info.team !== XENOS) {
        continue;
      }
      p.bot = new Bot(p.info.id, skill);
      // A crawler waiting to rise in a body stays down until it does.
      if (p.state.down && !p.grave) {
        respawn(p.state, this.world, p.info.team, this.kit(p));
        Object.assign(p.state, this.lair(p.info.id));
      }
    }
    this.roster();
  },

  /** Back to before the first wave: a new match, or a room that empties. */
  calm(this: Room): void {
    this.wave = 0;
    this.fought = 0;
    this.horde = 0;
    this.lull = WAVE_BREAK * TICK_HZ;
    this.downs.clear();
    this.rots.clear();
    calmAll(this);
  },

  /** Where the xeno `id` comes in: a lair (lairs.ts), facing the nearest human. */
  lair(this: Room, id: number): Partial<PlayerState> {
    const humans = this.players()
      .filter(p => p.info.team !== XENOS && !p.state.down)
      .map(p => p.state);
    const at = lairFor(this.world, humans, this.lairs++ + id);
    if (!at) {
      return {};
    }
    const [x, y, z] = at;
    const near = humans.reduce<PlayerState | undefined>(
      (best, h) =>
        !best || Math.hypot(h.x - x, h.z - z) < Math.hypot(best.x - x, best.z - z) ? h : best,
      undefined,
    );
    // Yaw zero faces -z.
    const yaw = near ? Math.atan2(x - near.x, z - near.z) : 0;
    return {
      x: Math.fround(x),
      y: Math.fround(y),
      z: Math.fround(z),
      yaw: Math.fround(yaw),
      vy: 0,
    };
  },

  /**
   * A survival xeno's kit: the class's with SURVIVAL_XENO_HP health, run faster each wave; a
   * crawler's or a zombie's of its own (survival/crawler/kits.ts), whatever class the zombie wears.
   * One of the Dictator's guards has his own in the caves and in the palace (halberd/guard.ts).
   */
  fierce(this: Room, p: Player): Kit {
    // A ranked room's (conquest) at the player's rank: its health and weapons (rank/); the caves' own (caves/kit.ts).
    const kit = (p.bot ? kitOf : playerKit)(
      p.info.role,
      this.world.def,
      this.rules.ranked ? (p.info.rank ?? 1) : undefined,
      p.info.perks,
      p.info.trait,
    );
    const guard = isGuard(p.info);
    if (!p.bot || (!guard && (p.info.team !== XENOS || !isSurvival(this.rules)))) {
      return kit;
    }
    // The guards' health is by the class they are met with, the first person's, and by the place: the palace's its own.
    const [man] = guard ? this.humans() : [];
    const his = man ? classOf(this.kit(man)) : 'marine';
    const hp = (this.ctf.boss ? GUARD_HP : GUARD.hp)[his];
    const key = `${p.info.role}:${p.info.kind ?? 0}:${kit.rank}:${this.wave}:${this.mapName}:${p.info.chief}:${whirling(this, p)}:${his}:${hp}`;
    let out = paced.get(key);
    if (!out) {
      const f = wavePace(this.wave);
      out = isZombie(p.info)
        ? zombieKit(KITS[ROLE.XENO])
        : isCrawler(p.info)
          ? crawlerKit(kit, f)
          : guard
            ? {
                ...guardKit(kit, hp),
                ...(p.info.chief
                  ? chiefKit(kit, his, whirling(this, p), this.ctf.boss && CAPTAIN.hp)
                  : {}),
              }
            : {
                ...kit,
                hp: Math.min(kit.hp, this.den ? BROOD_HP : SURVIVAL_XENO_HP),
                run: kit.run * f,
                sprint: kit.sprint * f,
                accel: kit.accel * f,
                ...(this.den ? { ceiling: this.den.HANG } : {}),
              };
      paced.set(key, out);
    }
    return out;
  },

  /** Each human up standing in a fallen xeno's pool of acid, for XENO_ROT, loses POOL_HP to it. */
  sear(this: Room, humans: Player[], xenos: Player[]): void {
    // A zombie's body is a man's, a crawler bleeds none (kits.ts): no acid.
    const pools = xenos.filter(
      x =>
        x.state.down && !acidless(x.info) && (this.rots.get(x.info.id) ?? 0) <= XENO_ROT * TICK_HZ,
    );
    for (const h of humans) {
      const x = h.state.down ? undefined : pools.find(q => inPool(h.state, q.state));
      if (x) {
        const fell = felled(FALL.STRUCK, ...forward(h.state.yaw));
        this.harm(h, POOL_HP, x, FRAG.CLAW, fell, ARM.ACID);
      }
    }
  },

  /**
   * The survival xeno `x` just put down by `by`: within SPLASH_REACH of it, its acid splashes
   * SPLASH_HP on every human up within SPLASH_R, thrown back from it.
   */
  splash(this: Room, x: Player, by: Player | undefined): void {
    if (
      !by ||
      !isSurvival(this.rules) ||
      !this.kit(x).xeno ||
      acidless(x.info) ||
      apart(by.state, x.state) > SPLASH_REACH
    ) {
      return;
    }
    for (const h of this.players()) {
      const d = apart(h.state, x.state);
      if (h.info.team === x.info.team || h.state.down || d > SPLASH_R) {
        continue;
      }
      const [dx, dz] =
        d > 1e-3
          ? [(h.state.x - x.state.x) / d, (h.state.z - x.state.z) / d]
          : forward(h.state.yaw);
      this.harm(h, SPLASH_HP, x, FRAG.CLAW, felled(FALL.STRUCK, dx, dz), ARM.ACID);
    }
  },

  /**
   * The `hp` a blow of `by` deals: a survival xeno's claws strike harder each wave, a zombie's
   * ZOMBIE_BITE times as hard again.
   */
  bite(this: Room, by: Player | undefined, hp: number): number {
    if (!by?.bot || by.info.team !== XENOS || !isSurvival(this.rules)) {
      return hp;
    }
    const n = waveBite(this.wave, hp);
    return isZombie(by.info) && Number.isFinite(n) ? Math.round(n * ZOMBIE_BITE) : n;
  },
};
