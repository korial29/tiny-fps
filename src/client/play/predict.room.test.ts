import { describe, expect, it } from 'vitest';
import { DASH_COOLDOWN, DASH_TICKS } from '../../shared/constants/movement';
import { STRIKE, step } from '../../shared/gun';
import { ROOFTOPS } from '../../shared/map';
import { move, spawn, stumble } from '../../shared/physics';
import { encodeInput, onWire } from '../../shared/protocol/input';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { ROLE, kitOf } from '../../shared/kit';
import { Room } from '../../shared/room';
import { EV, KEY, MODE } from '../../shared/types';
import type { Conn, Input, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import * as lines from '../../../test/lines';
import { Sim } from '../../../test/pilot';
import { createPredictor } from './predict';
import { STEP, world, grant, fell, TACKLE_WAY } from '../../../test/predict';

describe('prediction against the room', () => {
  /**
   * A route through ROOFTOPS, steered on a copy of the physics: the jump from the start roof to the
   * next, the stair, the platform and a head bump under it, the jump to the high roof, the 8 m gap
   * that is a fall to the kill floor and a respawn at the start, then against a pole, the face of
   * the high roof and its ledge, hopping. Keys wobble (strafing, small yaw noise) so the inputs
   * are not tidy. Each leg ends at its target or after `max` steps (a target inside a wall is a
   * press against it).
   */
  const route: { to: [number, number]; max: number; jump?: boolean; calm?: boolean }[] = [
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
  const script = (seed = 12345): Omit<Input, 'seq'>[] => {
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
  const SCRIPT = script();
  /** The three lag scenarios of the tests below, as steps of delay per input. */
  const LAGS: [string, (k: number) => number][] = [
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
  const race = (
    lag: (k: number) => number,
    steps = SCRIPT,
    team = 0,
    tackles: number[] = [],
    /** Inputs after which the host puts the player down, as a hit would; and whether he is alone in the room. */
    downs: number[] = [],
    alone = false,
    /**
     * `grants`: inputs after which the host adds an ammo pack to his gun, as it does at one; `def`:
     * the map the room and the predictor play, ROOFTOPS unless told; `role` the player's class (ROLE).
     */
    {
      grants = [],
      def = ROOFTOPS,
      role,
    }: { grants?: number[]; def?: WorldDef; role?: number } = {},
  ) => {
    const n = steps.length;
    const map = def === ROOFTOPS ? world : build(def);
    const room = new Room({}, def);
    // The predictor's world here is a plain one: falls come back at once, as in every mode but capture
    // the flag, whose fall into the void is predict.void.test.ts's.
    room.world.camps = false;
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
      room.receive(c, JSON.stringify({ t: 'join', name, ...(name == 'me' ? { role } : {}) }));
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
    pred.you(team, team, role);
    const kit = kitOf(role, def);
    // As the room puts him in: with his class's health and loadout.
    const ref: PlayerState = spawn(team, world, 0, team, kit);
    const inputs: { at: number; data: ArrayBuffer }[] = [];
    const snaps: { at: number; data: ArrayBuffer }[] = [];
    let seen = 0;
    let applied = 0;
    let stunned = 0;
    let checked = 0;
    let shots = 0;
    let cuts = 0;
    let lobs = 0;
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
        // leaves for the host to read (the events, the fall, the last shot's power).
        const me = pred.me(1)!;
        const skip = ['ev', 'fall', 'power', 'stray', 'yaw', 'pitch'];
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
      /** Grenades the reference launched. */
      lobs,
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

  // Host, client replay and reference all run move() on float32 state with the wire-rounded input,
  // and the snapshot carries that state exactly: the gaps are 0, not "small". The one thing left
  // that could differ is Math.sin / Math.cos across JS engines, and these all run on one.
  it('agrees with the host exactly, inputs and snapshots in flight', () => {
    const r = race(LAGS[0][1]);
    expect(r.worst).toBe(0);
    // The replay was needed: the host state alone was well behind the predicted one.
    expect(r.behind).toBeGreaterThan(0.1);
    expect(r.end).toBe(0);
    expect(r.final).toBe(0);
  });

  it('agrees with the host exactly for a blue player, who falls off the far roof and respawns at a blue spawn', () => {
    for (const [name, lag] of LAGS) {
      const r = race(lag, SCRIPT, 1);
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
      expect(r.differing, `${name} lag`).toEqual([]);
    }
  });

  it('agrees with the host exactly when nothing is delayed', () => {
    const r = race(LAGS[1][1]);
    expect(r.worst).toBe(0);
    expect(r.end).toBe(0);
  });

  it('agrees with the host exactly with a long lag (many unacked inputs)', () => {
    const r = race(LAGS[2][1]);
    expect(r.worst).toBe(0);
    expect(r.behind).toBeGreaterThan(0.3);
    expect(r.end).toBe(0);
  });

  /**
   * The whole of ROOFTOPS in one run (see test/lines.ts): a gap by a jump, a ledge grabbed and
   * climbed, a sprint, a dash and a double jump across the chasm and back, a jump across the alley,
   * a ledge, a wall-run and a kick-off, a slide under the lintel and a beam. Flown on the real
   * physics with the wire-rounded inputs, so what the room and the predictor replay is it.
   */
  const COURSE = (() => {
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.chasm(s, 'F');
    lines.chasm(s, 'C', { sprint: true, double: 40 });
    lines.alleyCE(s, true);
    lines.ledgeE(s);
    lines.wallrunE(s);
    lines.slideE(s);
    lines.beamEG(s);
    return s;
  })();

  it('flies a course that uses every move: a guard, so the run below is not a trivial one', () => {
    // Every mode a runner gets into on foot: RIDE is a rover's seat, CLING the xeno's, SWIM
    // Landfall's sea, TOW and DANGLE the kusarigama's; a big drop rolls here, and lands hard in the
    // run of its own below. ROOFTOPS has no low obstacle: the vault has its run in
    // predict.seeds.test.ts, over a hurdle added to it.
    const off: number[] = [
      MODE.RIDE,
      MODE.CLING,
      MODE.SWIM,
      MODE.TOW,
      MODE.DANGLE,
      MODE.HARD,
      MODE.VAULT,
    ];
    expect([...COURSE.modes].sort()).toEqual(
      Object.values(MODE)
        .filter(m => !off.includes(m))
        .sort(),
    );
    expect(COURSE.ev).toBe(
      Object.values(EV).reduce((a, b) => a | b, 0) & ~(EV.RESPAWN | EV.HARD | EV.VAULT),
    );
    expect(COURSE.low).toBeGreaterThan(7.9);
    expect(COURSE.inputs.length).toBeGreaterThan(2000);
  });

  it('agrees with the host exactly on a run of every move, under every lag', () => {
    for (const [name, lag] of LAGS) {
      const r = race(lag, COURSE.inputs);
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
      // Speed, mode, time in it, the jumps and dash left, the ledge, the timers: all of them.
      expect(r.differing, `${name} lag`).toEqual([]);
      // With a lag the replay had work to do: the host state was behind the predicted one.
      expect(r.behind, `${name} lag`).toBeGreaterThanOrEqual(name === 'none' ? 0 : 0.1);
    }
  }, 60_000);

  it('agrees with the host exactly on a big drop landed hard, under every lag', () => {
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.alleyCE(s);
    // A guard: the drop landed hard, and the run went on after it.
    expect(s.modes.has(MODE.HARD)).toBe(true);
    expect(s.ev & EV.HARD).toBe(EV.HARD);
    expect(s.p.mode).toBe(MODE.GROUND);
    for (const [name, lag] of LAGS) {
      const r = race(lag, s.inputs);
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
      expect(r.differing, `${name} lag`).toEqual([]);
    }
  }, 60_000);

  it('agrees with the host exactly for a ninja on a run of every move, under every lag', () => {
    for (const [name, lag] of LAGS) {
      const r = race(lag, COURSE.inputs, 0, [], [], false, { role: ROLE.NINJA });
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.differing, `${name} lag`).toEqual([]);
    }
    // A guard: the ninja did not fly the marine's course.
    expect(race(LAGS[1][1], COURSE.inputs, 0, [], [], false, { role: ROLE.NINJA }).at).not.toEqual(
      race(LAGS[1][1], COURSE.inputs).at,
    );
  }, 60_000);

  it('agrees with the host exactly for a xeno, who crouches where the marine rolls and slides', () => {
    // A guard: on the course's slide and drops the xeno lands and crouches, never rolls,
    // slides or lands hard (kitOf: the same kit the room and the predictor move it with).
    const s = Sim.at(world, 0);
    s.kit = kitOf(ROLE.XENO, ROOFTOPS);
    for (const i of COURSE.inputs) {
      s.step(i.keys, i.yaw, i.pitch);
    }
    expect(s.modes.has(MODE.CROUCH)).toBe(true);
    expect(s.ev & EV.LAND).toBe(EV.LAND);
    expect([MODE.ROLL, MODE.SLIDE, MODE.HARD].filter(m => s.modes.has(m))).toEqual([]);
    expect(s.ev & (EV.ROLL | EV.HARD | EV.SLIDE_START)).toBe(0);
    for (const [name, lag] of LAGS) {
      const r = race(lag, COURSE.inputs, 0, [], [], false, { role: ROLE.XENO });
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
      expect(r.differing, `${name} lag`).toEqual([]);
    }
  }, 60_000);

  it('agrees with the host exactly for a Hunter who folds his shoulder cannon out and fires it', () => {
    const { RAIL, FIRE, SPECIAL, FORWARD, SPRINT } = KEY;
    // Out of the blades onto the cannon, fired on the run, G with it (no ring), back to the blades.
    const script = [
      ...Array.from({ length: 20 }, () => ({ keys: FORWARD, yaw: 0, pitch: 0 })),
      ...Array.from({ length: 60 }, (_, k) => ({
        keys: RAIL | FORWARD | (k % 3 ? FIRE : SPRINT),
        yaw: k * 0.01,
        pitch: 0,
      })),
      ...Array.from({ length: 20 }, () => ({ keys: RAIL | SPECIAL, yaw: 0.6, pitch: 0 })),
      ...Array.from({ length: 20 }, () => ({ keys: FIRE, yaw: 0.6, pitch: 0 })),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, script, 0, [], [], false, { role: ROLE.HUNTER });
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.differing, `${name} lag`).toEqual([]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
    }
  }, 60_000);

  /**
   * The input of the course at which each kind of moment first comes (20 steps apart or more): running fast
   * on the ground, in the air, on a wall, hanging, climbing, sliding and in the burst of a dash.
   */
  const MOMENTS = (() => {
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

  it('finds a tackle moment of each kind in the course', () => {
    expect(MOMENTS.length).toBeGreaterThanOrEqual(6);
  });
});
