// The harness of the prediction tests with weapons (src/client/predict.arms.test.ts and
// predict.melee.test.ts): a room and a predictor raced on the same inputs under lag, and the
// scripted and random plays they are raced on.
import { AMMO_MAX, AMMO_PACK, DOWN_TICKS } from '../src/shared/constants/guns';
import { DASH_COOLDOWN, DASH_TICKS } from '../src/shared/constants/movement';
import { TICK_HZ } from '../src/shared/constants/core';
import { STRIKE, step } from '../src/shared/gun';
import { ROOFTOPS } from '../src/shared/map';
import { move, spawn, stumble } from '../src/shared/physics';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { encodeInput, onWire } from '../src/shared/protocol/input';
import { kitOf } from '../src/shared/kit';
import { Room } from '../src/shared/room';
import { EV, KEY, MODE } from '../src/shared/types';
import { build } from '../src/shared/world';
import { Sim } from './pilot';
import { createPredictor } from '../src/client/play/predict';
import type { Conn, Input, PlayerState } from '../src/shared/types';
import type { WorldDef } from '../src/shared/world';
import * as lines from './lines';

export const STEP = 1000 / TICK_HZ;
export const world = build(ROOFTOPS);

/** What an ammo pack does on the host: 20 shots more up to the full gun, for a gun that is there. */
export const grant = (p: PlayerState): boolean => {
  const had = p.ammo;
  p.ammo = p.ammo < 0 ? p.ammo : Math.min(AMMO_MAX, p.ammo + AMMO_PACK);
  return p.ammo !== had;
};
/** What a hit on the host does to a player who has run out of health (harm() in room.ts): the charge's byte carries his fall then. */
export const fell = (p: PlayerState) =>
  Object.assign(p, {
    hp: 0,
    down: DOWN_TICKS,
    ammo: -1,
    cool: 0,
    charge: 0,
    blade: false,
    wield: false,
    swing: 0,
  });
/** The way a tackler of these tests goes: north-east. */
export const TACKLE_WAY = [0.6, -0.8];

/**
 * A route through ROOFTOPS, steered on a copy of the physics: the jump from the start roof to the
 * next, the stair, the platform and a head bump under it, the jump to the high roof, the 8 m gap
 * that is a fall to the kill floor and a respawn at the start, then against a pole, the face of
 * the high roof and its ledge, hopping. Keys wobble (strafing, small yaw noise) so the inputs
 * are not tidy. Each leg ends at its target or after `max` steps (a target inside a wall is a
 * press against it).
 */
export const route: { to: [number, number]; max: number; jump?: boolean; calm?: boolean }[] = [
  { to: [16, 57.5], max: 220, calm: true },
  { to: [16, 50], max: 80, jump: true, calm: true },
  { to: [13, 53.2], max: 60, calm: true },
  { to: [13, 39.3], max: 150, calm: true },
  { to: [13, 32], max: 80, jump: true, calm: true },
  { to: [14, 21], max: 200 },
  // From the edge of the high roof to the north roof, 8 m away: a fall, a respawn at the start.
  { to: [14, 8], max: 150, jump: true },
  { to: [16, 57.5], max: 220, calm: true },
  { to: [16, 50], max: 80, jump: true, calm: true },
  // Under the platform, hopping into its underside.
  { to: [16, 44], max: 80 },
  { to: [16, 40.5], max: 60, jump: true },
  { to: [16, 44], max: 60, jump: true },
  { to: [16, 40.5], max: 60, jump: true },
  { to: [16, 44], max: 60, jump: true },
  { to: [16, 40.5], max: 60, jump: true },
  // A pole, the high roof's face 2.4 m above this roof, hopping against it.
  { to: [5.2, 42.2], max: 110 },
  { to: [16, 34], max: 230 },
  { to: [16, 34], max: 60, jump: true },
];
export const script = (seed = 12345): Omit<Input, 'seq'>[] => {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const out: Omit<Input, 'seq'>[] = [];
  const sim = spawn(0, world, 0);
  for (const { to, max, jump, calm } of route) {
    let keys = 0;
    for (let k = 0; k < max; k++) {
      const [dx, dz] = [to[0] - sim.x, to[1] - sim.z];
      if (Math.hypot(dx, dz) < 0.3) {
        break;
      }
      if (k % 12 === 0) {
        keys =
          KEY.FORWARD |
          (rnd() < 0.2 && !calm ? KEY.LEFT : 0) |
          (rnd() < 0.2 && !calm ? KEY.RIGHT : 0);
      }
      const i = {
        // A tap on every step that starts on a floor: a hop.
        keys: keys | (jump && sim.ground ? KEY.JUMP : 0),
        yaw: Math.atan2(-dx, -dz) + (rnd() - 0.5) * 0.1,
        pitch: Math.sin(out.length / 20) * 0.5,
      };
      out.push(i);
      move(sim, onWire({ ...i, seq: 0 }), world);
    }
  }
  return out;
};
export const SCRIPT = script();
/** The three lag scenarios of the tests below, as steps of delay per input. */
export const LAGS: [string, (k: number) => number][] = [
  ['jittery', k => 2 + (k % 7 === 0 ? 3 : 0) + (k % 50 < 5 ? 4 : 0)],
  ['none', () => 0],
  ['long', () => 8],
];

/**
 * Runs the script through a room (inputs and snapshots delayed, in order, by `lag(k)` steps)
 * and a predictor fed with the decoded snapshots. Returns the worst gap between the
 * predictor's own player right after each snapshot and a reference stepped on the same inputs
 * with no network at all, the worst gap to the host's own snapshot at the end, and how far the
 * raw host state was behind the prediction (what the replay had to make up).
 */
export const race = (
  lag: (k: number) => number,
  steps = SCRIPT,
  team = 0,
  tackles: number[] = [],
  /** Inputs after which the host puts the player down, as a hit would; and whether he is alone in the room. */
  downs: number[] = [],
  alone = false,
  /**
   * `grants`: inputs after which the host adds an ammo pack to his gun, as it does at one; `def`:
   * the map the room and the predictor play, ROOFTOPS unless told; `role` the player's class (ROLE),
   * `rank` his rank (rank/), 1 unless told.
   */
  {
    grants = [],
    def = ROOFTOPS,
    role,
    rank = 1,
    arm,
  }: {
    grants?: number[];
    def?: WorldDef;
    role?: number;
    rank?: number;
    /** Weapons the host gives him before the first input, over his rank's. */
    arm?: Partial<PlayerState>;
  } = {},
) => {
  const n = steps.length;
  const map = def === ROOFTOPS ? world : build(def);
  const room = new Room({}, def);
  const sent: ArrayBuffer[] = [];
  const conn: Conn & { bins: ArrayBuffer[] } = {
    bins: [],
    send: d => typeof d !== 'string' && conn.bins.push(d),
  };
  // Another player, so the snapshot carries two and the right one is picked. The first to join
  // is red, the second blue: `team` says which of them is the player under test.
  const other: Conn = { send: () => {} };
  const join = (c: Conn, name: string) => {
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name, ...(name == 'me' ? { role, rank } : {}) }));
  };
  if (team) {
    join(other, 'other');
  }
  join(conn, 'me');
  if (!team) {
    join(other, 'other');
  }
  if (alone) {
    // Nobody to shoot, nobody to shoot him: the counters of hits stay his own.
    room.disconnect(other);
  }

  const pred = createPredictor(map);
  pred.you(team, team, role, undefined, rank);
  const kit = kitOf(role, def, rank);
  // As the room puts him in: with his class's health and his rank's weapons.
  const ref: PlayerState = { ...spawn(team, world, 0, team, kit), ...arm };
  if (arm) {
    Object.assign(room['peers'].get(conn)!.state, arm);
  }
  const inputs: { at: number; data: ArrayBuffer }[] = [];
  const snaps: { at: number; data: ArrayBuffer }[] = [];
  let seen = 0;
  let applied = 0;
  let stunned = 0;
  let checked = 0;
  let shots = 0;
  let cuts = 0;
  let lobs = 0;
  let flaks = 0;
  let pulses = 0;
  let rings = 0;
  let wielded = 0;
  let fills = 0;
  let granted = 0;
  let respawns = 0;
  let gun = -1;
  let lying = 0;
  let worst = 0;
  let behind = 0;
  /** Fields of the own player, after a snapshot, that differ from the reference. */
  const differing = new Set<string>();

  const gap = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const flush = (k: number, snapAt: (k: number) => number) => {
    while (inputs.length && inputs[0].at <= k) {
      room.receive(conn, inputs.shift()!.data);
      // A tackle or a hit lands on the host between two inputs, after the n-th it applied.
      const n = applied++;
      if (tackles.includes(n)) {
        stumble(room['peers'].get(conn)!.state, TACKLE_WAY[0], TACKLE_WAY[1]);
      }
      if (downs.includes(n)) {
        fell(room['peers'].get(conn)!.state);
      }
      if (grants.includes(n)) {
        grant(room['peers'].get(conn)!.state);
      }
    }
    room.tick();
    for (; seen < conn.bins.length; seen++) {
      snaps.push({ at: snapAt(k), data: conn.bins[seen] });
    }
    while (snaps.length && snaps[0].at <= k) {
      const s = decodeSnapshot(snaps.shift()!.data)!;
      const own = s.players.find(p => p.id === team)!;
      stunned += +(own.stun > 0);
      lying += +(own.down > 0);
      pred.snapshot(s, k * STEP);
      // A tackle the host has applied and this snapshot does not carry yet (after the ack, up to
      // the steps taken) is not predictable: the replay cannot know it, the reference does.
      const ack = own.ack === 0xffff ? -1 : own.ack;
      if ([...tackles, ...downs, ...grants].some(t => t > ack && t <= k)) {
        continue;
      }
      checked++;
      worst = Math.max(worst, gap(pred.me(1)!, ref));
      // Every field the move continues from, not only the place: speed, mode, timers. Not the
      // look angles (me() eases them along the shortest arc, a rounding apart) nor what a step
      // leaves for the host to read (the events, the fall, the last shot's power and a bomb's speed).
      const me = pred.me(1)!;
      const skip = ['ev', 'fall', 'power', 'stray', 'fling', 'yaw', 'pitch'];
      for (const key of Object.keys(ref) as (keyof PlayerState)[]) {
        if (!skip.includes(key) && me[key] !== ref[key]) {
          differing.add(key);
        }
      }
      behind = Math.max(behind, gap(own, ref));
    }
  };

  let last = 0;
  steps.forEach((i, k) => {
    const input = pred.step(i, k * STEP);
    const had = ref.ammo;
    const fired = step(ref, input, map, team, true, [], kit);
    shots += +(fired === STRIKE.SHOT);
    cuts += +(fired === STRIKE.CUT);
    lobs += +(fired === STRIKE.NADE);
    flaks += +(fired === STRIKE.FLAK || fired === STRIKE.BUCK);
    pulses += +(fired === STRIKE.PULSE);
    rings += +(fired === STRIKE.RING);
    wielded += +!!ref.wield;
    fills += +(ref.ammo > had);
    respawns += +((ref.ev & EV.RESPAWN) !== 0);
    gun = Math.max(gun, ref.ammo);
    if (tackles.includes(k)) {
      stumble(ref, TACKLE_WAY[0], TACKLE_WAY[1]);
    }
    if (downs.includes(k)) {
      fell(ref);
    }
    if (grants.includes(k)) {
      granted += +grant(ref);
    }
    sent.push(encodeInput(input));
    // In order: never delivered before the previous one.
    last = Math.max(last, k + lag(k));
    inputs.push({ at: last, data: sent[k] });
    flush(k, k => k + lag(k));
  });
  // Let everything arrive, with no new input.
  for (let k = n; inputs.length || snaps.length || k < n + 10; k++) {
    flush(k, () => k);
  }
  const final = decodeSnapshot(conn.bins.at(-1)!)!.players.find(p => p.id === team)!;
  return {
    worst,
    behind,
    final: gap(final, pred.me(1)!),
    end: gap(final, ref),
    differing: [...differing],
    /** Own snapshots that showed a stumble, the ones compared, and where the reference ended. */
    stunned,
    checked,
    /** Shots the reference fired, respawns it went through, the fullest its gun was, and own snapshots that showed him down. */
    shots,
    /** Cuts that struck, and the steps the reference had the katana in hand. */
    cuts,
    /** Grenades the reference launched, and the flak shotgun's shots. */
    lobs,
    flaks,
    pulses,
    rings,
    wielded,
    fills,
    /** Ammo packs the reference took, and the fields of the host's last snapshot that the prediction does not match. */
    granted,
    hostAmmo: final.ammo,
    lastDiffering: (Object.keys(ref) as (keyof PlayerState)[]).filter(
      key =>
        !['ev', 'fall', 'power', 'stray', 'yaw', 'pitch'].includes(key) &&
        final[key] !== pred.me(1)![key],
    ),
    /** Times the reference's gun was filled, and the ammo it ends with. */
    ammo: ref.ammo,
    respawns,
    gun,
    lying,
    at: [ref.x, ref.y, ref.z],
  };
};

/**
 * The whole of ROOFTOPS in one run (see test/lines.ts): a gap by a jump, a ledge grabbed and
 * climbed, a sprint, a dash and a double jump across the chasm and back, a jump across the alley,
 * a ledge, a wall-run and a kick-off, a slide under the lintel and a beam. Flown on the real
 * physics with the wire-rounded inputs, so what the room and the predictor replay is it.
 */
export const COURSE = (() => {
  const s = Sim.at(world, 0);
  lines.gapAB(s);
  lines.ledgeBC(s);
  lines.chasm(s, 'F');
  lines.chasm(s, 'C', { sprint: true, double: 40 });
  lines.alleyCE(s);
  lines.ledgeE(s);
  lines.wallrunE(s);
  lines.slideE(s);
  lines.beamEG(s);
  return s;
})();

/**
 * The input of the course at which each kind of moment first comes (20 steps apart or more): running fast
 * on the ground, in the air, on a wall, hanging, climbing, sliding and in the burst of a dash.
 */
export const MOMENTS = (() => {
  const p = spawn(0, world, 0);
  const kinds: ((q: PlayerState) => boolean)[] = [
    q => q.mode === MODE.GROUND && Math.hypot(q.vx, q.vz) > 7,
    q => q.mode === MODE.AIR && q.vy < -2,
    q => q.mode === MODE.WALLRUN,
    q => q.mode === MODE.HANG,
    q => q.mode === MODE.CLIMB,
    q => q.mode === MODE.SLIDE,
    q => q.dash > DASH_COOLDOWN - DASH_TICKS,
  ];
  const first = kinds.map(() => -1);
  COURSE.inputs.forEach((step, k) => {
    move(p, onWire({ ...step, seq: k }), world);
    kinds.forEach((is, n) => {
      first[n] = first[n] < 0 && is(p) ? k : first[n];
    });
  });
  const out: number[] = [];
  for (const k of first.sort((x, y) => x - y)) {
    if (k >= 0 && k > (out.at(-1) ?? -20) + 20) {
      out.push(k);
    }
  }
  return out;
})();

/**
 * Where ROOFTOPS's gun and katana racks stood for each team, before the ranks gave the weapons
 * (the user, 2026-12-16): the random plays still walk there first, so their inputs are unchanged.
 */
export const RACK: [number, number, number][] = [
  [11, 10, 69],
  [17, 12.4, -1.2],
];
const BLADE: [number, number, number][] = [
  [13.5, 10, 69],
  [14.5, 12.4, -1.2],
];

/**
 * Random play with the trigger: from the start roof to where the rack stood, then keys at random in bursts
 * (a run, a sprint, hops, a crouch, a dash), the look wandering, FIRE tapped in a third of them
 * and held (a charge, let go at the burst's end) in a third. Some runs fall off the roof and come
 * back.
 */
export const play = (seed: number, team = 0, n = 1800): Omit<Input, 'seq'>[] => {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const rack = RACK[team];
  const from = ROOFTOPS.teams[team].spawns[0];
  const out: Omit<Input, 'seq'>[] = [];
  // Toward the rack, at a run.
  const yaw0 = Math.atan2(-(rack[0] - from[0]), -(rack[2] - from[2]));
  const walk = Math.ceil(Math.hypot(rack[0] - from[0], rack[2] - from[2]) * 10) + 20;
  for (let k = 0; k < walk; k++) {
    out.push({ keys: KEY.FORWARD | (k > 20 && k % 2 ? KEY.FIRE : 0), yaw: yaw0, pitch: 0 });
  }
  let keys = 0;
  let fire = 0;
  let yaw = yaw0;
  let turn = 0;
  for (let k = out.length; k < n; k++) {
    if (k % 9 === 0) {
      keys =
        (rnd() < 0.8 ? KEY.FORWARD : 0) |
        (rnd() < 0.3 ? KEY.SPRINT : 0) |
        (rnd() < 0.2 ? KEY.JUMP : 0) |
        (rnd() < 0.1 ? KEY.CROUCH : 0) |
        (rnd() < 0.05 ? KEY.DASH : 0);
      fire = Math.floor(rnd() * 3);
      turn = (rnd() - 0.5) * 0.1;
    }
    yaw += turn;
    // Tapped, or held to the burst's last step.
    const held = fire === 1 ? k % 2 === 0 : fire === 2 && k % 9 < 8;
    out.push({
      keys: keys | (held ? KEY.FIRE : 0),
      yaw: ((yaw % 6.2832) + 6.2832) % 6.2832,
      pitch: Math.sin(k / 30) * 0.6,
    });
  }
  return out;
};

/**
 * Random play with both weapons: from the spawn to where the gun rack stood, then the katana
 * rack beside it, then keys at random in bursts (a walk, a hop, a side step, FIRE half of the time, BLADE
 * half of the time), the look wandering over the roof.
 */
export const fence = (seed: number, team = 0, n = 1800): Omit<Input, 'seq'>[] => {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const { spawns } = ROOFTOPS.teams[team];
  const [rack, blade] = [RACK[team], BLADE[team]];
  const to = (a: number[], b: number[]) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
  const out: Omit<Input, 'seq'>[] = [];
  const walk = (a: number[], b: number[], keep: number) => {
    const yaw = to(a, b);
    const steps = Math.ceil((Math.hypot(b[0] - a[0], b[2] - a[2]) - keep) * 10) + 3;
    for (let k = 0; k < steps; k++) {
      out.push({ keys: KEY.FORWARD, yaw, pitch: 0 });
    }
  };
  walk(spawns[0], rack, 0.5);
  walk(rack, blade, 0.5);
  let keys = 0;
  let yaw = to(rack, blade);
  let turn = 0;
  for (let k = out.length; k < n; k++) {
    if (k % 9 === 0) {
      keys =
        (rnd() < 0.3 ? KEY.FORWARD : 0) |
        (rnd() < 0.15 ? KEY.BACK : 0) |
        (rnd() < 0.25 ? KEY.LEFT : 0) |
        (rnd() < 0.25 ? KEY.RIGHT : 0) |
        (rnd() < 0.05 ? KEY.JUMP : 0) |
        (rnd() < 0.05 ? KEY.CROUCH : 0) |
        (rnd() < 0.7 ? KEY.FIRE : 0) |
        (rnd() < 0.5 ? KEY.BLADE : 0);
      turn = (rnd() - 0.5) * 0.08;
    }
    yaw += turn;
    // FIRE tapped: a swing starts on a press, and the gun fires on a release.
    out.push({
      keys: keys & (k % 2 ? ~KEY.FIRE : ~0),
      yaw: ((yaw % 6.2832) + 6.2832) % 6.2832,
      pitch: Math.sin(k / 30) * 0.3,
    });
  }
  return out;
};
