import { DOWN_TICKS, TICK_HZ } from '../constants';
import { Bot } from '../bot';
import { SKILL } from '../bot/constants';
import { kitOf } from '../kit';
import type { Kit } from '../kit';
import { respawn } from '../physics';
import {
  SURVIVAL_DOWN,
  SURVIVAL_XENO_HP,
  WAVE_BREAK,
  WAVE_TIME,
  XENOS,
  isSurvival,
  waveBite,
  wavePace,
  waveSize,
  waveSkill,
} from '../survival';
import { lairFor } from '../survival/lairs';
import type { PlayerState } from '../types';
import type { Player } from './shared';
import type { Room } from '../room';

/** The xenomorph's kit of each wave past the first, built once: faster (wavePace). */
const paced = new Map<string, Kit>();

/**
 * Survival's waves (the user, 2026-11-29). The xenomorphs are bots of team XENOS: the room fills up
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
    const humans = players.filter(p => !p.bot);
    const xenos = players.filter(p => p.bot && p.info.team === XENOS);
    for (const p of humans) {
      this.rest(p);
    }
    // The fallen xenomorphs lie until the next wave comes.
    for (const p of xenos) {
      if (p.state.down) {
        p.state.down = DOWN_TICKS;
      }
    }
    if (!humans.length) {
      return;
    }
    if (humans.every(p => p.state.down)) {
      this.ctf.lose();
      return;
    }
    if (this.lull > 0) {
      if (--this.lull === 0) {
        this.rise(humans.length);
      }
      return;
    }
    if (++this.fought >= WAVE_TIME * TICK_HZ || xenos.every(p => p.state.down)) {
      this.lull = WAVE_BREAK * TICK_HZ;
    }
  },

  /** A human down lies SURVIVAL_DOWN in all: his own count (DOWN_TICKS) waits until the rest is over. */
  rest(this: Room, p: Player): void {
    const id = p.info.id;
    if (!p.state.down) {
      this.downs.delete(id);
      return;
    }
    const left = this.downs.get(id) ?? SURVIVAL_DOWN * TICK_HZ - DOWN_TICKS;
    if (left > 0) {
      p.state.down = DOWN_TICKS;
    }
    this.downs.set(id, Math.max(0, left - 1));
  },

  /**
   * The next wave: its size against `humans`, the bots in or out to it, and every xenomorph, the
   * fallen back on their feet at a lair, given the wave's skill.
   */
  rise(this: Room, humans: number): void {
    this.wave++;
    this.fought = 0;
    this.horde = waveSize(this.wave, humans, this.rules.maxPlayers);
    this.fill();
    const skill = waveSkill(this.wave, this.rules.botSkill ?? SKILL);
    for (const p of this.players()) {
      if (!p.bot || p.info.team !== XENOS) {
        continue;
      }
      p.bot = new Bot(p.info.id, skill);
      if (p.state.down) {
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
  },

  /** Where the xenomorph `id` comes in: a lair (lairs.ts), facing the nearest human. */
  lair(this: Room, id: number): Partial<PlayerState> {
    const humans = this.humans()
      .filter(p => !p.state.down)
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

  /** A survival xenomorph's kit: the class's with SURVIVAL_XENO_HP health, run faster each wave. */
  fierce(this: Room, p: Player): Kit {
    const kit = kitOf(p.info.role, this.world.def);
    if (!p.bot || p.info.team !== XENOS || !isSurvival(this.rules)) {
      return kit;
    }
    const key = `${p.info.role}:${this.wave}:${this.mapName}`;
    let out = paced.get(key);
    if (!out) {
      const f = wavePace(this.wave);
      out = {
        ...kit,
        hp: Math.min(kit.hp, SURVIVAL_XENO_HP),
        run: kit.run * f,
        sprint: kit.sprint * f,
        accel: kit.accel * f,
      };
      paced.set(key, out);
    }
    return out;
  },

  /** The `hp` a blow of `by` deals: a survival xenomorph's claws strike harder each wave. */
  bite(this: Room, by: Player | undefined, hp: number): number {
    return by?.bot && by.info.team === XENOS && isSurvival(this.rules)
      ? waveBite(this.wave, hp)
      : hp;
  },
};
