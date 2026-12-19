// Escort's bots (mode 'escort', vip/), step 1: enough for a match to end. The VIP walks his way to
// the extraction while escorted and stops otherwise (the room holds him too: room/vip.ts), never
// fighting; red's other bots keep within FOLLOW_R of him and fight what comes, as deathmatch's
// bots do; blue's hunt him. Over assassination's goals (bot/assassination/goal.ts).
import { FOLLOW_R } from '../../vip/data';
import type { Vec3 } from '../../nav';
import { KEY, MODE } from '../../types';
import { BotHunt } from '../assassination/goal';
import { REPLAN } from '../constants';
import { leaderOf } from '../follow';
import { at } from '../geometry';
import type { Intent, Sight } from '../types';

/** What a bot knows of an escort match: the VIP's id (-1 before he is chosen), his escort, the extraction. */
export interface VipSight {
  id: number;
  escorted: boolean;
  extract: Vec3;
}

const { CROUCH, DASH, FORWARD, SPRINT } = KEY;

export class BotVip extends BotHunt {
  protected goalOf(s: Sight): Vec3 {
    const v = s.vip;
    if (!v || leaderOf(s)) {
      return super.goalOf(s);
    }
    const vip = s.others.find(o => o.id === v.id);
    if (!vip) {
      return this.alone(s);
    }
    const p = s.me.state;
    if (s.me.team !== vip.team) {
      // Blue: the VIP while he is up, else the nearest foe.
      if (vip.state.down) {
        return this.alone(s);
      }
      this.why = 'hunt vip';
      return at(vip.state);
    }
    const q = vip.state;
    if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > FOLLOW_R) {
      this.why = 'escort vip';
      return at(q);
    }
    // By him: it stands, and fights whatever comes in sight.
    this.why = 'guard vip';
    return at(p);
  }

  /** The VIP's walk and his close escort go the quickest way, as the flags' urgent duties do. */
  protected urgent(why = this.why): boolean {
    return why === 'vip' || why === 'escort vip' || super.urgent(why);
  }

  /**
   * The VIP's intent, or undefined for any other bot: escorted, he walks his way to the extraction
   * (the sprint and the dash on a leg of it alone, its run-ups and leaps); unescorted on the ground
   * he stops and crouches. He never fights.
   */
  protected convoy(s: Sight): Intent | undefined {
    const v = s.vip;
    if (!v || v.id !== s.me.id) {
      return undefined;
    }
    const p = s.me.state;
    this.why = 'vip';
    this.foe = -1;
    this.pitch = 0;
    if (!v.escorted && p.ground) {
      this.goal = undefined;
      return { keys: CROUCH, yaw: this.aim, pitch: 0 };
    }
    const afloat = p.mode === MODE.SWIM;
    if (
      (p.ground || afloat) &&
      (!this.goal || (!this.steps.some(st => st.leg) && this.ticks - this.planned > REPLAN))
    ) {
      this.plan(s.world, p, v.extract);
    }
    if (!this.goal) {
      return { keys: FORWARD, yaw: p.yaw, pitch: 0 };
    }
    const move = this.pilot(p);
    const leg = this.steps[this.step]?.leg;
    this.look = this.aim = move.yaw;
    return { keys: leg ? move.keys : move.keys & ~(SPRINT | DASH), yaw: move.yaw, pitch: 0 };
  }
}
