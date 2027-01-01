import { ACID_HP, POUNCE_HP, POUNCE_STUN } from '../constants/health';
import { CAPTAIN } from '../boss/data';
import { CHIEF } from '../caves/data';
import { TACKLE_COOLDOWN, DASH_COOLDOWN, DASH_TICKS, STUMBLE_TICKS } from '../constants/movement';
import { felled } from '../gun';
import { LYING } from '../gun/lying';
import { forward, speedOf, stumble } from '../physics';
import { ARM, armOf } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import type { ServerText } from '../protocol/text';
import { brake, bumpable, pouncing, ramming, reaches, tackling } from '../tackle';
import { FALL, MODE } from '../types';
import type { PlayerState } from '../types';
import { acidless } from '../survival/crawler/kits';
import { shielded } from '../survival/crawler/latch';
import { officerKit } from '../assassination';
import { vipKit } from '../vip';
import { pacedKit } from '../infiltration';
import { GUARD_BITE } from '../boss/wave';
import { sent, sentKit } from './boss/guards';
import { squashed } from './caves/squashed';
import { bared, spent, sways, turned, yields } from './caves/ward';
import { wince } from './infiltration';
import { stung } from './uprising';
import { bossBlow, bossLands, brunt } from './boss';
import { bossKit } from './boss/keys';
import { byHand } from './shared';
import type { Player } from './shared';
import { mostOf } from './wounds';
import type { Room } from '../room';

/** The way a charger goes: his speed on the floor plane, or the way he faces when he has none. */
const wayOf = (me: PlayerState): [number, number] => {
  const v = speedOf(me);
  return v > 1e-3 ? [me.vx / v, me.vz / v] : forward(me.yaw);
};

/** Hits, damage and the bookkeeping of a hurt player: tackles, pins, shots and the harm they deal. */
export const harming = {
  /**
   * After a move of `p` at the view tick `view`: a dash or a slide that overlaps an enemy carrier
   * tackles him. The carrier is where `p` drew him (lag compensation), so a tackle that hit on
   * the tackler's screen counts; the carrier drops the flag and stumbles, thrown the way the
   * tackler goes. Once per TACKLE_COOLDOWN ticks, for the first carrier hit. With no carrier
   * tackled, the first enemy without a flag it overlaps is bumped (bump()).
   */
  tackle(this: Room, p: Player, view: number | undefined): void {
    const me = p.state;
    if (this.kit(p).xeno) {
      if (!me.down && pouncing(me) && this.ticks - p.tackled >= TACKLE_COOLDOWN) {
        this.pin(p, view);
      }
      return;
    }
    if (me.down || !tackling(me)) {
      return;
    }
    const foes = this.players().filter(q => q.info.team !== p.info.team);
    const seen = this.rewind(p.info.id, view);
    if (this.ticks - p.tackled >= TACKLE_COOLDOWN) {
      const hit = seen.find(
        s =>
          reaches(me, s) && foes.some(q => q.info.id === s.id && this.ctf.carrying(q.info.id) >= 0),
      );
      const foe = foes.find(q => q.info.id === hit?.id);
      if (foe && this.drop(foe.info.id)) {
        // His way: the tackler's speed, or the way he faces when he has none.
        stumble(foe.state, ...wayOf(me));
        foe.state.zap = false;
        foe.by = p.info.id;
        p.tackled = this.ticks;
        return;
      }
    }
    this.bump(p, foes, seen);
  },

  /**
   * The bump (2026-12-11, the user: the bump): the dash or the slide of `p` (ramming()) overlaps
   * an enemy with no flag, as `p` drew him (`seen`), who can take it now and as drawn
   * (bumpable()). He stumbles as a tackled carrier does, thrown the way `p` went, and his hands
   * stop while it runs (`bump`, gun.ts); `p` is braked (brake()). The first such enemy only.
   */
  bump(this: Room, p: Player, foes: readonly Player[], seen: readonly PlayerState[]): void {
    const me = p.state;
    if (!ramming(me)) {
      return;
    }
    const hit = seen.find(
      s =>
        reaches(me, s) &&
        bumpable(s) &&
        foes.some(q => q.info.id === s.id && this.ctf.carrying(q.info.id) < 0 && bumpable(q.state)),
    );
    const foe = foes.find(q => q.info.id === hit?.id);
    if (!foe || !sways(this, foe, STUMBLE_TICKS)) {
      return;
    }
    const [dx, dz] = wayOf(me);
    brake(me);
    stumble(foe.state, dx, dz);
    foe.state.zap = false;
    foe.state.bump = true;
    foe.by = p.info.id;
  },

  /**
   * A xeno's dash `p` meets an enemy who is up, where `p` drew him: he is pinned, POUNCE_HP
   * of health, his flag dropped and a stumble of POUNCE_STUN thrown the way it went. The burst
   * ends on him, and the next pin waits TACKLE_COOLDOWN: three dashes in a row are not three pins.
   */
  pin(this: Room, p: Player, view: number | undefined): void {
    const me = p.state;
    const seen = this.enemies(p, view).find(s => reaches(me, s));
    const foe = this.players().find(q => q.info.id === seen?.id);
    if (!foe) {
      return;
    }
    const v = speedOf(me);
    const [dx, dz] = v > 1e-3 ? [me.vx / v, me.vz / v] : forward(me.yaw);
    me.dash = Math.min(me.dash, DASH_COOLDOWN - DASH_TICKS);
    [me.vx, me.vz] = [me.vx * 0.2, me.vz * 0.2];
    p.tackled = this.ticks;
    me.hits = (me.hits + 1) & 255;
    if (this.harm(foe, POUNCE_HP, p, FRAG.CLAW, felled(FALL.STRUCK, dx, dz))) {
      return;
    }
    this.drop(foe.info.id);
    stumble(foe.state, dx, dz, POUNCE_STUN);
    foe.state.zap = false;
    foe.by = p.info.id;
  },

  /**
   * The class `p` plays on this map (kit.ts); assassination's officer has more health
   * (assassination/), escort's VIP more still and a walk (vip/); the Dictator his own pace (room/boss/keys.ts).
   */
  kit(this: Room, p: Player) {
    const kit = this.fierce(p);
    if (this.ctf.boss?.boss === p.info.id) {
      return bossKit(kit, this.ctf.boss);
    }
    const own =
      this.ctf.hit?.officer === p.info.id
        ? officerKit(kit)
        : this.ctf.vip?.vip === p.info.id
          ? vipKit(kit)
          : kit;
    // An infiltration's guard goes at the pace of what he does (infiltration/).
    const watch = this.ctf.sneak?.guards.get(p.info.id);
    return watch ? pacedKit(own, watch.pace) : sentKit(this, p, own);
  },

  /**
   * An enemy's katana or fists struck the xeno `foe`: its acid takes ACID_HP from `by`, unless
   * he is one too or already down.
   */
  acid(this: Room, foe: Player, by: Player): void {
    // A crawler or a zombie (survival/crawler/) bleeds no acid.
    if (this.kit(foe).xeno && !acidless(foe.info) && !this.kit(by).xeno && !by.state.down) {
      const fell = felled(FALL.STRUCK, ...forward(foe.state.yaw));
      this.harm(by, ACID_HP, foe, FRAG.CLAW, fell, ARM.ACID);
    }
  },

  /**
   * The enemies of `p` as `p` drew them at the view tick `view` (lag compensation), without one who
   * lies down now or did then.
   */
  enemies(this: Room, p: Player, view: number | undefined): PlayerState[] {
    const peers = this.players();
    return this.rewind(p.info.id, view).filter(seen => {
      const q = peers.find(r => r.info.id === seen.id);
      return q && q.info.team !== p.info.team && !q.state.down && !seen.down;
    });
  },

  /**
   * The whole points `foe` loses to a hit of `hp`, which may hold a fraction: the rest is kept on him
   * (`halves`, in half points) toward the next.
   */
  tally(this: Room, foe: Player, hp: number): number {
    if (hp === Infinity) {
      // An arrow at full draw: it has no fraction, and Infinity % 2 would keep NaN, after which no shot hurts a foe who outlives it.
      return hp;
    }
    const bank = (foe.halves ?? 0) + hp * 2;
    foe.halves = bank % 2;
    return Math.floor(bank / 2);
  },

  /**
   * `hp` of a gun's damage to `foe` from `by`: as his class deals it (Kit.damage, a ninja's half), the
   * half points kept on `foe` toward the next, the hit going (dx, dz). True when he went down; `how`
   * is the FRAG then, `arm` the weapon (ARM; armOf() of `how` when unset). A ball sent back
   * (`back`) hurts in full whoever sent it.
   */
  shot(
    this: Room,
    foe: Player,
    hp: number,
    by: Player | undefined,
    dx: number,
    dz: number,
    how: number = FRAG.GUN,
    back = false,
    arm?: number,
  ): boolean {
    // In the caves any shot kills a crawler, whatever the weapon and its share (the user, 2026-12-29).
    const whole = squashed(this, foe)
      ? foe.state.hp
      : this.tally(
          foe,
          brunt(this, foe, hp) * (by && !back ? this.kit(by).damage : 1) * bared(this, foe),
        );
    return whole > 0 && this.harm(foe, whole, by, how, felled(FALL.SHOT, dx, dz), arm);
  },

  /**
   * Capture the flag's fall under the kill floor (the user, 2026-12-23): `p` is down, as by any other
   * death: his flag lies where he last stood, he waits, and comes back in his camp (respawn/). The
   * step laid him there already, here and at his client (sink()): this is the host's bookkeeping.
   */
  plunge(this: Room, p: Player): void {
    this.ctf.spill(p.info.id);
    p.state.down = 0;
    this.harm(p, Infinity);
  },

  /**
   * `hp` of damage to `foe`, his armour taking it first (Infinity goes through it); the last one
   * puts him down: he lies where he fell, without the gun, the katana or armour, a flag he carries
   * drops with the lock, and `lost` is NONE (a cut sets it after). True when he went down: an enemy
   * `by` scores a frag made `how` (FRAG) with the weapon `arm` (ARM; when unset, the one armOf()
   * gives for `how` and his class), told to everyone. `fell` is how he falls (felled()).
   */
  harm(
    this: Room,
    foe: Player,
    hp: number,
    by?: Player,
    how: number = FRAG.GUN,
    fell = 0,
    arm?: number,
  ): boolean {
    // The tactics' crews go down with their vehicle alone (Room.slots): its hull takes the hits.
    if (this.slots && foe.state.mode === MODE.RIDE && hp !== Infinity) {
      return false;
    }
    // A crawler's latch: nothing saves the man, nothing hurts the crawler (survival/crawler/).
    if (shielded(this, foe, hp)) {
      return false;
    }
    if (by && hp > 0 && squashed(this, foe)) {
      hp = Math.max(hp, foe.state.hp);
    }
    // He is beaten, and about to get away (room/caves/escape.ts).
    if (spent(this, foe)) {
      return false;
    }
    // The guards' chief hangs back behind his men, or it comes from outside their ground: the halberd turns it aside (room/caves/ward.ts).
    if (turned(this, foe, by)) {
      return false;
    }
    // The Dictator leaves a red time between two of his blows (room/boss.ts).
    if (!bossLands(this, by, foe, hp)) {
      return false;
    }
    // A crawler's leaps and latch tell nothing (the user, 2026-12-12: no message when a crawler
    // attacks), and its leap takes LEAP_HP whatever the wave or a double damage (the playtest,
    // 2026-12-12: a crawler holding a double damage took 2).
    const quiet = !!by && !!this.kit(by).crawler;
    // A double damage running doubles whatever its holder deals to another.
    hp = quiet ? hp : this.bite(by, hp) * (by && by !== foe && by.state.fury ? 2 : 1);
    // A frailer class takes more from an enemy (Kit.frail), the fraction kept toward the next hit.
    const { frail } = this.kit(foe);
    if (frail !== 1 && by && by !== foe && !quiet && hp > 0 && hp !== Infinity) {
      hp = this.tally(foe, hp * frail);
    }
    if (this.wounds) {
      hp = Math.min(hp, mostOf(this.wounds, foe, by, how));
    }
    // An arrow at full draw too, which ends anyone else (2026-12-31).
    if (foe.info.chief && by) {
      hp = Math.min(hp, CHIEF.most);
      // His fight in the palace is the person's (CAPTAIN.mate), but a glory kill is a glory kill.
      if (this.ctf.boss && !byHand(by) && how !== FRAG.GLORY) {
        hp = this.tally(foe, hp * CAPTAIN.mate);
      }
    }
    // A guard a capital's boss sends (boss/wave.ts) hits less than his class does.
    if (by && by !== foe && hp > 0 && hp !== Infinity && sent(this, by)) {
      hp = this.tally(foe, hp * GUARD_BITE);
    }
    const armor = foe.state.armor ?? 0;
    foe.state.armor = Math.max(0, armor - hp);
    // The victim alone is told where the hit came from, for the damage arcs of his HUD. A fall, a
    // fire with no owner and the station have no `by`; an own blast is no direction.
    if (by && by !== foe && hp > 0 && !quiet) {
      foe.conn.send(
        JSON.stringify({
          t: 'hurt',
          x: Math.round(by.state.x * 10) / 10,
          z: Math.round(by.state.z * 10) / 10,
        } satisfies ServerText),
      );
    }
    const standing = !foe.state.down;
    // The Dictator's health is his own bars (room/boss.ts): his body's goes only with the last.
    const lost = bossBlow(this, foe, Math.max(0, hp - armor), by, fell);
    if (yields(this, foe, lost)) {
      return false;
    }
    if ((foe.state.hp -= lost) > 0) {
      // An infiltration's guard hit and left alive raises the alarm (room/infiltration.ts).
      wince(this, foe, by);
      stung(this, foe, by);
      return false;
    }
    [foe.graze, foe.bruise, foe.blows, foe.halves] = [0, 0, 0, 0];
    // Out of his seat, in the air with the rover's speed (his own since the last seat()).
    if (foe.state.mode === MODE.RIDE) {
      this.unseat(foe);
    }
    Object.assign(foe.state, LYING, { fell });
    this.ctf.drop(foe.state);
    // Assassination: the officer's downs are red's score, whoever or whatever put him down; a blow
    // on him lying there is no second down.
    if (standing) {
      foe.felled = this.ticks;
      this.ctf.downed(foe.info.id);
      this.onDown?.(foe, by);
    }
    const n = by && by.info.team !== foe.info.team ? this.ctf.frag(by.info.id) : 0;
    if (by && n && !quiet) {
      const msg = JSON.stringify({
        t: 'frag',
        by: by.info.id,
        who: foe.info.id,
        how,
        arm: arm ?? armOf(how, this.kit(by)),
        n,
        ...(this.ctf.frags === 1 && { first: true as const }),
      } satisfies ServerText);
      this.players().forEach(p => p.conn.send(msg));
    }
    // A survival xeno killed close splashes its acid (survival/acid.ts).
    this.splash(foe, by);
    return true;
  },
};
