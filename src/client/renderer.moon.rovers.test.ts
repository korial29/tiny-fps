// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { STILL } from '../shared/physics';
import { ROVER } from '../shared/rover/constants';
import { SHIP } from '../shared/ship/constants';
import { MODE, NOBODY } from '../shared/types';
import type { PlayerState, Rover } from '../shared/types';
import { craft } from './craft/assembly';
import { createEffects } from './play/effects';
import { teamRgb } from './flag/flag';
import { BEAM_RANGE } from './render/lights';
import { STRIDE } from './mesh';
import { headlights, rover } from './rover/draw';
import { ROVER_MID, ROVER_NEAR, SHIP_MID, SHIP_NEAR, createRenderer } from './render';
import { pose } from '../../test/flesh';
import { FLOOR_VERTS, ROOM, draws, hooks, rig, set } from './renderer.moon.setup';

describe('createRenderer', () => {
  hooks();

  describe('rovers', () => {
    /** A rover at rest on the room's floor, its nose to -z. */
    const parked = (o: Partial<Rover> = {}): Rover => ({
      x: 2,
      y: ROVER.L0 + ROVER.WR - 0.08,
      z: 2,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      wy: 0,
      wp: 0,
      wr: 0,
      steer: 0,
      driver: NOBODY,
      rider: NOBODY,
      ...o,
    });
    const EYE: [number, number, number] = [2, 2, 8];
    const man = (o: Partial<PlayerState> = {}): PlayerState => ({
      id: 1,
      x: 2,
      y: 0,
      z: 2,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      ...STILL,
      ...o,
    });
    const show = (
      rd: ReturnType<typeof createRenderer>,
      rovers?: Rover[],
      self?: PlayerState,
      others: PlayerState[] = [],
      eye = EYE,
    ) => {
      rig.calls.length = 0;
      rd.frame(
        eye,
        0,
        0,
        others,
        new Map(),
        createEffects(),
        [],
        undefined,
        undefined,
        undefined,
        rovers,
        self,
      );
      return draws();
    };
    /** The dynamic vertices of the last frame: the send that follows the map's, not a store piece's. */
    const tail = () =>
      Array.from(
        rig.calls
          .filter(c => c[0] == 'bufferSubData' && c[2] == FLOOR_VERTS * STRIDE * 4)
          .at(-1)![3] as Float32Array,
      );
    /** The vertices the shader poses (flesh.ts) in the frame's draws, as their uniforms gave them. */
    const posed = () => {
      const out: number[] = [];
      const u: Record<string, unknown[]> = {};
      for (const c of rig.calls) {
        const at = (c[1] as { u?: string } | undefined)?.u;
        if (at && c[0].startsWith('uniform')) {
          u[at] = c.slice(2);
        } else if (c[0] == 'drawArrays' && u.Sm?.[0]) {
          const sc = Array.from(u.Sc[0] as number[]);
          pose(out, {
            m: { first: 0, count: c[3] as number },
            q: [0, 0, 0, 1],
            t: [0, 0, 0],
            k: 1,
            f: {
              kind: u.Sm[0] as number,
              at: u.Sb.slice(0, 3) as [number, number, number],
              d: u.Sq[0] as Float32Array,
              pal: u.Sp[0] as Float32Array,
              face: u.Sw[0] as Float32Array,
              plate: u.Sb[3] ? sc.slice(0, 3) : undefined,
              accent: sc.slice(3),
            },
          });
        }
      }
      return out;
    };
    /** The model as rover.ts draws it, as the buffer holds it. */
    const model = (r: Rover, spin: number, team: number, lod: number) => {
      const out: number[] = [];
      rover(out, r, ROOM, spin, teamRgb(team), lod);
      return Array.from(new Float32Array(out));
    };

    it('draws none without `rovers`, and the ones given in the dynamic tail, before the beams, in the shadow pass', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      expect(show(rd)).toEqual([
        [0, FLOOR_VERTS],
        [0, FLOOR_VERTS],
      ]);
      expect(tail()).toHaveLength(0);
      const r = parked();
      const [depth, world] = show(rd, [r]);
      const m = model(r, 0, 0, 2);
      expect(m.length).toBeGreaterThan(1000 * STRIDE);
      // Casting like the players: the depth pass draws them, and nothing that glows comes before.
      expect(depth[1]).toBe(FLOOR_VERTS + m.length / STRIDE);
      expect(world[1]).toBe(depth[1]);
      expect(tail()).toEqual(m);
      // Gone again with the list.
      expect(show(rd)[0][1]).toBe(FLOOR_VERTS);
    });

    it("paints the first half of the map's rovers red and the second blue", () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const rs = [0, 1, 2, 3].map(i => parked({ x: 2 + 6 * i }));
      show(rd, rs);
      expect(tail()).toEqual(rs.flatMap((r, i) => model(r, 0, +(i > 1), 2)));
    });

    it('picks the level of detail by the distance to the eye', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const r = parked();
      const at = (d: number): [number, number, number] => [r.x, r.y, r.z + d];
      for (const [d, lod] of [
        [ROVER_NEAR - 1, 2],
        [ROVER_NEAR + 1, 1],
        [ROVER_MID - 1, 1],
        [ROVER_MID + 1, 0],
      ]) {
        show(rd, [r], undefined, [], at(d));
        expect(tail()).toEqual(model(r, 0, 0, lod));
      }
      expect(model(r, 0, 0, 0).length).toBeLessThan(model(r, 0, 0, 1).length);
      expect(model(r, 0, 0, 1).length).toBeLessThan(model(r, 0, 0, 2).length);
    });

    it("picks a ship's level of detail by the distance to the eye, further out than a rover's", () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const r: Rover = { ...parked({ y: SHIP.DROP }), ship: true, hp: 10, wreck: 0, nades: 2 };
      const at = (d: number): [number, number, number] => [r.x, r.y, r.z + d];
      /** The ship as craft.ts draws it between two flashes of its strobe, as the buffer holds it. */
      const ship = (lod: number) => {
        const out: number[] = [];
        craft(out, r, teamRgb(0), 0.5, lod);
        return Array.from(new Float32Array(out));
      };
      for (const [d, lod] of [
        [SHIP_NEAR - 1, 2],
        [SHIP_NEAR + 1, 1],
        [SHIP_MID - 1, 1],
        [SHIP_MID + 1, 0],
      ]) {
        show(rd, [r], undefined, [], at(d));
        // The strobe's bead, when it is lit, comes last.
        expect(tail().slice(0, ship(lod).length)).toEqual(ship(lod));
        expect(tail().length - ship(lod).length).toBeLessThan(40 * STRIDE);
      }
      expect(SHIP_NEAR).toBeGreaterThan(ROVER_NEAR);
      expect(SHIP_MID).toBeGreaterThan(ROVER_MID);
    });

    it('rolls the wheels by the way driven along the nose: forward, back again in reverse, not at all sideways or when put back', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const drive = (r: Rover, spin: number) => {
        show(rd, [r]);
        expect(tail()).toEqual(model(r, spin, 0, 2));
      };
      drive(parked(), 0);
      // The nose looks to -z: half a metre that way is one radian of a wheel of radius 0.5.
      drive(parked({ z: 1.5 }), 0.5 / ROVER.WR);
      drive(parked({ z: 1 }), 1 / ROVER.WR);
      drive(parked({ z: 2.5 }), -0.5 / ROVER.WR);
      drive(parked({ z: 2.5, x: 3 }), -0.5 / ROVER.WR);
      drive(parked({ z: 2.5, x: 3 + 6 }), -0.5 / ROVER.WR);
      // Each rover has its own wheels.
      show(rd, [parked({ z: 2.5, x: 9 }), parked({ x: 5 })]);
      expect(tail()).toEqual([
        ...model(parked({ z: 2.5, x: 9 }), -0.5 / ROVER.WR, 0, 2),
        ...model(parked({ x: 5 }), 0, 1, 2),
      ]);
    });

    it('draws the own player only when he is given, whole, like the others, and he casts a shadow', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const bare = show(rd, [])[0][1];
      const [depth, world] = show(rd, [], man({ id: 7 }));
      expect(depth[1]).toBeGreaterThan(bare + 500);
      expect(world[1]).toBe(depth[1]);
      expect(rd.steps(7)).toBe(0);
      const other = show(rd, [], undefined, [man({ id: 7 })])[0][1];
      expect(other).toBe(depth[1]);
      // Both: twice as many.
      expect(show(rd, [], man({ id: 7 }), [man({ id: 8, x: 3 })])[0][1] - bare).toBe(
        2 * (other - bare),
      );
      expect(show(rd, [])[0][1]).toBe(bare);
      expect(rd.steps(7)).toBeUndefined();
    });

    it('seats who rides in his rover: lower than standing, and leaning with it', () => {
      // A renderer each: a runner first seen is in its pose at once.
      const top = (r: Rover, p: PlayerState) => {
        const rd = createRenderer(rig.canvas, ROOM);
        show(rd, [r], p);
        // His skin is posed by the shader (flesh.ts).
        const v = [...tail().slice(model(r, 0, 0, 2).length), ...posed()];
        let y = -Infinity;
        for (let i = 1; i < v.length; i += STRIDE) {
          y = Math.max(y, v[i]);
        }
        return y;
      };
      const p = man({ id: 7, y: 0.67 });
      const stands = top(parked(), p);
      const sits = top(parked({ driver: 7 }), { ...p, mode: MODE.RIDE });
      // Bare-handed, in his fighter's guard: lower than a man standing straight.
      expect(stands - p.y).toBeGreaterThan(1.62);
      expect(sits - p.y).toBeGreaterThan(0.95);
      expect(sits - p.y).toBeLessThan(1.3);
      // Nose down, his head goes down with the seat.
      const dives = top(parked({ driver: 7, pitch: -0.6 }), { ...p, mode: MODE.RIDE });
      expect(dives).toBeLessThan(sits - 0.1);
    });

    it('lights the headlights of a rover that has a driver, and of no other', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      const q = () => set('Q').at(-1)![2];
      show(rd, [parked(), parked({ x: 9, rider: 3 })]);
      expect(q()).toBe(0);
      const r = parked({ x: 9, driver: 3 });
      show(rd, [parked(), r]);
      expect(q()).toBe(1);
      const a = Array.from(set('A').at(-1)![2] as Float32Array).slice(0, 4);
      const [l, k] = headlights(r);
      expect(a).toEqual(
        Array.from(new Float32Array([...l.map((v, i) => (v + k[i]) / 2), BEAM_RANGE])),
      );
      // No shadow map for them: the sun's pass alone.
      expect(rig.calls.filter(c => c[0] == 'framebufferTextureLayer')).toHaveLength(1);
    });

    it('raises dust behind a rover that goes fast on the ground, after its model, and none from one in the air or at rest', () => {
      const rd = createRenderer(rig.canvas, ROOM);
      let clock = 1e6;
      const run = (o: Partial<Rover>) => {
        let n = 0;
        for (let i = 0; i < 8; i++) {
          vi.spyOn(performance, 'now').mockReturnValue((clock += 50));
          show(rd, [parked(o)]);
          n = tail().length - model(parked(o), 0, 0, 2).length;
        }
        return n;
      };
      expect(run({})).toBe(0);
      expect(run({ y: 6, vz: -15 })).toBe(0);
      const puffs = run({ vz: -15 });
      expect(puffs).toBeGreaterThan(0);
      // Smoke, which the depth pass throws away.
      const v = tail().slice(-puffs);
      expect(v.filter((_, i) => i % STRIDE == 8).every(l => l == -3)).toBe(true);
    });
  });
});
