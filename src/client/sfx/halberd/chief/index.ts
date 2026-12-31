// The special attacks of the guards' chief heard (shared/caves/chief/): each told as it starts by a warning of its own, then its
// blow, all by the attack's own ticks as the page runs them (guards/specials/clock.ts); the ring, the crescents and the whirl as
// loops that go where they are drawn; what wounds the player; his grunts, and his halberd as his bar appears.
import { CRESCENT, RING, SLAM, SPECIAL, WHIRL } from '../../../../shared/caves/chief/data';
import { RING_TICKS, blowsOf, flightOf, flown } from '../../../../shared/caves/chief/state';
import { ringR } from '../../../../shared/boss/dread/ring';
import { TICK_HZ } from '../../../../shared/constants/core';
import type { PlayerState, Ring } from '../../../../shared/types';
import { life } from '../../../combat/events';
import { duelNow, flownTicks, special } from '../../../guards/specials/clock';
import { isChief } from '../../../guards/state';
import type { Vec3 } from '../../../mesh';
import { GRUNTS, GRUNTS_SPRITE } from '../../../voice/guard/grunts';
import type { Audio, Loop } from '../../audio';
import { gain } from '../../audio';
import { fadeOf } from '../../presence';
import { SOUND } from '../../sounds';
import { TALL } from '../data';
import {
  AGAIN,
  BLADE_HEARD,
  CARRIES,
  GRUNT,
  HOME,
  LAG,
  LATE,
  LEAD,
  LOW,
  RING_HEARD,
  RISES,
  TOUCHED,
  WHIRL_HEARD,
} from './mix';
import type { Gone } from './mix';
import { CHIEF_SOUNDS, chiefSamples } from './render';

/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;
const ticks = (s: number): number => s * TICK_HZ;
const WINDS: Readonly<Record<number, number>> = {
  [SPECIAL.SLAM]: SOUND.CHIEF_SLAM_WIND,
  [SPECIAL.CRESCENT]: SOUND.CHIEF_CUT_WIND,
  [SPECIAL.WHIRL]: SOUND.CHIEF_WHIRL_WIND,
};
/** Ticks off which a flight is another one. */
const SAME = 25;
const OVER = WHIRL.warn + WHIRL.ticks;
/**
 * The ticks his blade goes by in the whirl, once a turn as he turns (room/caves/specials.ts whirls()): he is half as many
 * turns in at the end of the warning as at full speed.
 */
const TURN = (2 * Math.PI * TICK_HZ) / WHIRL.spin;
export const PASSES: readonly number[] = Array.from(
  { length: Math.floor((OVER - WHIRL.warn / 2) / TURN) },
  (_, n) => WHIRL.warn / 2 + (n + 1) * TURN,
).filter(at => at >= WHIRL.warn - 1);

/** A ring or a crescent as last seen, known by where it left from and how old it is, and the loop it is heard by. */
interface Flight {
  loop: Loop;
  /** In the air; its loop is free for another once it is not. */
  on: boolean;
  x: number;
  z: number;
  t: number;
  /** Where it was heard from, and whether it had come near the player. */
  at: Vec3;
  back: boolean;
  touches: boolean;
  seen: boolean;
}

/** What he does this frame. */
export interface Seen {
  me: PlayerState | undefined;
  /** The guards as drawn. */
  others: readonly PlayerState[];
  eye: Vec3;
  /** While a scene plays: nothing of it is heard. */
  quiet: boolean;
}

/** What is made of it as the match loads, a piece a step. */
export const chiefAhead = (audio: Pick<Audio, 'bank' | 'load'>): (() => void)[] => [
  () => void audio.load(GRUNTS_SPRITE),
  ...CHIEF_SOUNDS.map(id => () => audio.bank(id, chiefSamples(id))),
];
export const createChief = (
  audio: Pick<Audio, 'play' | 'loop' | 'line'>,
  random: () => number = Math.random,
) => {
  let [act, last] = [SPECIAL.NONE as number, 0];
  /** What cuts what tells his next blow, and the grunt he is in. */
  let told: (() => void)[] = [];
  let hush: (() => void) | undefined;
  /** Whether he fights, his health a frame ago, the player's. */
  let on = false;
  let hp = 0;
  let own: [id: number, life: number] | undefined;
  /** Where he was last, on his feet or not; whether his whirl was on the player. */
  let feet: Vec3 = [0, 0, 0];
  let turning = false;
  let runs: Loop | undefined;
  let takes = 0;
  const flights: Record<'ring' | 'blade', Flight[]> = { ring: [], blade: [] };
  const spoken = { quick: -1, hard: -1 };

  const chest = (): Vec3 => [feet[0], feet[1] + TALL, feet[2]];
  const tell = (id: number, db = 0, rate = 1) => {
    const stop = audio.play(id, chest(), db, rate);
    if (stop) {
      told.push(stop);
    }
  };
  const breaksOff = () => {
    told.forEach(stop => stop());
    told = [];
  };
  /** One of his grunts, never the last of its kind; one at a time. */
  const grunt = (kind: keyof typeof GRUNTS, eye: Vec3) => {
    let k = 0;
    if (kind !== 'pain') {
      const n = GRUNTS[kind].length;
      const was = spoken[kind];
      k = was < 0 ? Math.floor(random() * n) : (was + 1 + Math.floor(random() * (n - 1))) % n;
      spoken[kind] = k;
    }
    hush?.();
    const at: Vec3 = [feet[0], feet[1] + GRUNT.tall, feet[2]];
    const far = fadeOf(CARRIES, Math.hypot(...at.map((v, i) => v - eye[i])), NEAR);
    hush = audio.line(
      GRUNTS_SPRITE,
      GRUNTS[kind][k],
      at,
      (kind === 'pain' ? GRUNT.pain : GRUNT.db) + far,
    );
  };

  /** How loud what is `d` metres off is, as `heard` has it. */
  const level = ({ db, near, steep }: Gone, d: number) =>
    gain(db) * (near / Math.max(near, d)) ** steep;

  /** Sets the loop of something at `at` going at `v` along (dx, dz), `k` of its level. */
  const follows = (
    f: Loop,
    heard: Gone,
    at: Vec3,
    eye: Vec3,
    v: number,
    dx: number,
    dz: number,
    k: number,
  ) => {
    const [x, y, z] = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]];
    // As far as it will be when its level is there.
    const d = Math.hypot(x - dx * v * LAG, y, z - dz * v * LAG);
    const comes = (x * dx + z * dz) / Math.max(1, Math.hypot(x, y, z));
    f.set(k * level(heard, d), 1 + heard.bend * comes, at);
  };

  /** The flight of `r`, `t` ticks old, and whether it is a new one. */
  const heardAs = (
    kind: 'ring' | 'blade',
    r: Ring,
    t: number,
    back: boolean,
  ): [Flight, boolean] => {
    const list = flights[kind];
    // Two may leave from one place, one after the other.
    let f = list.find(
      o =>
        o.on &&
        !o.seen &&
        o.x === r.x &&
        o.z === r.z &&
        o.back === back &&
        Math.abs(t - o.t) < SAME,
    );
    const fresh = !f;
    f ??= list.find(o => !o.on);
    if (!f) {
      const loop = audio.loop(kind === 'ring' ? SOUND.CHIEF_RING : SOUND.CHIEF_BLADE);
      f = {
        ...{ loop, on: true, x: 0, z: 0, t, at: [0, 0, 0] },
        ...{ back, touches: false, seen: false },
      };
      list.push(f);
    }
    [f.on, f.x, f.z, f.t, f.back, f.seen] = [true, r.x, r.z, t, back, true];
    return [f, fresh];
  };
  /** Those no longer in the air: silent; a crescent sent back, gone at him, bursts. */
  const lands = () => {
    for (const f of [...flights.ring, ...flights.blade]) {
      if (f.on && !f.seen) {
        f.loop.set(0, 1);
        if (f.back && Math.hypot(f.at[0] - feet[0], f.at[2] - feet[2]) < HOME) {
          audio.play(SOUND.CHIEF_BURST, chest());
        }
        f.on = false;
      }
      f.seen = false;
    }
  };
  const flies = (me: PlayerState | undefined, eye: Vec3) => {
    const d = duelNow();
    d?.rings.forEach((r, k) => {
      const t = flownTicks(k);
      const [f] = heardAs('ring', r, t, false);
      // Where it is nearest to him: on the line from its middle to him.
      const [dx, dz] = [eye[0] - r.x, eye[2] - r.z];
      const far = Math.hypot(dx, dz) || 1;
      const at = ringR(t, RING);
      f.at = [r.x + (dx / far) * at, r.y + LOW, r.z + (dz / far) * at];
      f.touches = !!me && Math.abs(Math.hypot(me.x - r.x, me.z - r.z) - at) < TOUCHED.ring;
      const left = Math.min(1, t / ticks(RISES), Math.max(0, RING_TICKS - t) / ticks(LATE));
      follows(f.loop, RING_HEARD, f.at, eye, RING.pace, dx / far, dz / far, left);
    });
    d?.blades.forEach((b, k) => {
      const t = flownTicks(d.rings.length + k);
      const [f, fresh] = heardAs('blade', b, t, b.back);
      const [dx, dz] = [-Math.sin(b.yaw), -Math.cos(b.yaw)];
      const at = flown(t, b.back);
      f.at = [b.x + dx * at, b.y + LOW, b.z + dz * at];
      f.touches = !!me && !b.back && Math.hypot(me.x - f.at[0], me.z - f.at[2]) < TOUCHED.blade;
      if (fresh && b.back && t < ticks(LATE)) {
        // His own doing: in his ears.
        audio.play(SOUND.CHIEF_RETURN);
      }
      const left = Math.min(1, t / ticks(RISES), Math.max(0, flightOf(b.back) - t) / ticks(LATE));
      const v = CRESCENT.v * (b.back ? CRESCENT.back : 1);
      follows(f.loop, BLADE_HEARD, f.at, eye, v, dx, dz, left);
    });
    lands();
  };

  /** What has just wounded him, by what was on him a frame ago: his death takes it all away at once. */
  const wounds = (me: PlayerState | undefined, quiet: boolean) => {
    if (!me) {
      return;
    }
    const now = life(me);
    if (own?.[0] === me.id && now < own[1] && !quiet) {
      if ([...flights.ring, ...flights.blade].some(f => f.on && f.touches)) {
        audio.play(SOUND.HALBERD_HIT_A + (takes++ % 2));
      } else if (turning) {
        audio.play(SOUND.CHIEF_WHIRL_HIT);
      }
    }
    own = [me.id, now];
  };

  /** The moments of the special he is in, between the last frame's ticks and this one's. */
  const does = (t: number, low: boolean, eye: Vec3) => {
    const passed = (at: number) => at > last && at <= t && t - at < ticks(LATE);
    const blows = blowsOf(act, low);
    if (act === SPECIAL.SLAM) {
      if (passed(SLAM.warn)) {
        tell(SOUND.CHIEF_SLAM_LEAP);
        grunt('quick', eye);
      }
      if (passed(blows[0] - ticks(GRUNT.lead))) {
        grunt('hard', eye);
      }
    } else if (act === SPECIAL.CRESCENT) {
      if (blows.some(at => passed(at - ticks(GRUNT.lead)))) {
        grunt('hard', eye);
      }
    } else {
      if (passed(WHIRL.warn)) {
        grunt('quick', eye);
      }
      PASSES.forEach((at, n) => {
        if (passed(at - ticks(LEAD.pass))) {
          audio.play(SOUND.CHIEF_WHIRL_PASS, chest(), 0, n % 2 ? 0.94 : 1.03);
        }
      });
      if (passed(OVER)) {
        tell(SOUND.CHIEF_WHIRL_OFF);
        tell(SOUND.CHIEF_WINDED);
      }
    }
    const [id, lead, warn] =
      act === SPECIAL.SLAM
        ? [SOUND.CHIEF_SLAM, 0, SLAM.warn / SLAM.gap]
        : [SOUND.CHIEF_CUT, ticks(LEAD.cut), CRESCENT.warn / CRESCENT.gap];
    blows.forEach((at, n) => {
      if (passed(at - lead)) {
        // What told it is over; the blow goes on whatever becomes of him.
        told = [];
        audio.play(id, chest());
      }
      if (n + 1 < blows.length && passed(at)) {
        // Loaded again at once, in the time there is.
        tell(WINDS[act], AGAIN, warn);
      }
    });
  };

  return (seen: Seen): void => {
    const { me, others, eye, quiet } = seen;
    const now = special();
    const d = duelNow();
    wounds(me, quiet);
    const p = others.find(o => isChief(o.id));
    if (p) {
      feet = [p.x, p.y, p.z];
    }
    const up = p && !p.down;
    if (quiet || !d || !up) {
      breaksOff();
      hush?.();
      hush = undefined;
      [act, last, on] = [SPECIAL.NONE, 0, false];
    } else {
      if (!on) {
        // As his bar appears.
        audio.play(SOUND.CHIEF_COMES, chest());
        [on, hp] = [true, d.hp];
      }
      if (hp > d.of / 2 && d.hp <= d.of / 2) {
        grunt('pain', eye);
      }
      hp = d.hp;
      const { t, low } = now;
      if (now.act !== act || t < last - ticks(LATE)) {
        breaksOff();
        [act, last] = [now.act, t];
        if (act && t < ticks(LATE)) {
          tell(WINDS[act]);
        }
      }
      if (act) {
        does(t, low, eye);
        last = Math.max(last, t);
      }
    }
    turning =
      act === SPECIAL.WHIRL &&
      last >= WHIRL.warn &&
      last < OVER + ticks(LATE) &&
      !!me &&
      Math.hypot(me.x - feet[0], me.z - feet[2]) < WHIRL.r + TOUCHED.whirl;
    if (act === SPECIAL.WHIRL && last >= WHIRL.warn && last < OVER) {
      runs ??= audio.loop(SOUND.CHIEF_WHIRL);
      const at = chest();
      const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      runs.set(level(WHIRL_HEARD, far), 1, at);
    } else {
      runs?.set(0, 1);
    }
    if (quiet) {
      lands();
    } else {
      flies(me, eye);
    }
  };
};
