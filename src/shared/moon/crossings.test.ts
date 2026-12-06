import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { rover, run } from '../../../test/slope';
import { FLATS, KICKERS, LAYOUT, LIP, PYLONS, hops as jumps, MOON } from '../moon';
import { NX, NZ, S } from './cracks';
import { gap } from './rift';
import { ground } from '../relief';
import { KEY } from '../types';
import type { Brush } from '../world';
import { world, brushes, APEX, topAt } from '../../../test/moon';

describe('MOON, the field, the mounds and the carved rille', () => {
  it('keeps the rift off what the game needs: the measured jumps, the packs, the rovers, the bases, the rocks', () => {
    for (let j = 16; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        if (!gap(i, j)) {
          continue;
        }
        const [x, z] = [(i + 0.5) * S, (j + 0.5) * S];
        if (z < 8 + LIP[Math.floor(x)]) {
          continue;
        }
        // The lips where a route jumps or lands, and each mound with its flanks.
        for (const [x0, x1] of [
          [10, 26],
          [72, 88],
          [122, 138],
          [40, 56],
          [136, 152],
        ]) {
          expect(x < x0 || x > x1 || z > 16, `${x}, ${z}`).toBe(true);
        }
        for (const [x0, z0, x1, z1] of FLATS) {
          expect(
            Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)),
          ).toBeGreaterThan(2);
        }
        for (const c of LAYOUT.crags) {
          expect(Math.hypot(x - c.at[0], z + 140 - c.at[2])).toBeGreaterThan(1.3 * c.R);
        }
      }
    }
  });

  /** The rift's closed cells in pieces a body walks between: touching by a side or a corner, or a cell of void apart. */
  const islands = () => {
    const id = new Int32Array(NX * NZ).fill(-1);
    let n = 0;
    for (let j0 = 0; j0 < NZ; j0++) {
      for (let i0 = 0; i0 < NX; i0++) {
        if (gap(i0, j0) || id[i0 + j0 * NX] >= 0) {
          continue;
        }
        const todo = [[i0, j0]];
        id[i0 + j0 * NX] = n;
        while (todo.length) {
          const [i, j] = todo.pop()!;
          for (let a = -2; a <= 2; a++) {
            for (let b = -2; b <= 2; b++) {
              // Two apart only straight across one open cell.
              const far = Math.abs(a) === 2 || Math.abs(b) === 2;
              if (far && (a && b ? true : !gap(i + a / 2, j + b / 2))) {
                continue;
              }
              const [u, v] = [i + a, j + b];
              if (u >= 0 && u < NX && v >= 0 && v < NZ && !gap(u, v) && id[u + v * NX] < 0) {
                id[u + v * NX] = n;
                todo.push([u, v]);
              }
            }
          }
        }
        n++;
      }
    }
    return { id, n, at: (x: number, z: number) => id[Math.floor(x / S) + Math.floor(z / S) * NX] };
  };

  it('cuts the field into islands a body only jumps between: none walks to another, the base is one', () => {
    const { id, n, at } = islands();
    const base = at(80, 72);
    // Every piece of ground in front of the base is an island of its own.
    const front = new Set<number>();
    for (let j = 16; j < 50 / S; j++) {
      for (let i = 0; i < NX; i++) {
        if (!gap(i, j)) {
          expect(id[i + j * NX], `${i * S}, ${j * S}`).not.toBe(base);
          front.add(id[i + j * NX]);
        }
      }
    }
    expect(front.size).toBeGreaterThanOrEqual(7);
    expect(n).toBeGreaterThan(front.size);
    // The jumps join them all to the base.
    const joined = new Set([base]);
    for (let k = 0; k < 20; k++) {
      for (const { from, to } of jumps()) {
        const [a, b] = [at(from[0], from[1]), at(to[0], to[1])];
        expect(a).not.toBe(b);
        if (joined.has(a) || joined.has(b)) {
          joined.add(a);
          joined.add(b);
        }
      }
    }
    expect(
      [...front].filter(
        k => !joined.has(k) && [...Array(NX * NZ).keys()].filter(c => id[c] === k).length > 40,
      ),
    ).toEqual([]);
  });

  it('is jumped between the islands where CROSSINGS says, both ways on both sides, by a run or a sprint', () => {
    const failed: string[] = [];
    for (const { from, to, sprint } of jumps()) {
      for (const [a, b] of [
        [from, to],
        [to, from],
      ]) {
        for (const side of [1, -1]) {
          const [ax, az, bx, bz] = [a[0], 140 + side * a[1], b[0], 140 + side * b[1]];
          const l = Math.hypot(bx - ax, bz - az);
          const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
          const yaw = toward(ax, az, bx, bz);
          const [sx, sz] = [ax - 6 * ux, az - 6 * uz];
          const s = Sim.at(world).put(sx, Math.max(ground(world, sx, sz), 0), sz, yaw);
          s.settle();
          let jumped = false;
          s.until(
            p => jumped && p.ground && (p.x - ax) * ux + (p.z - az) * uz > l - 0.5,
            p => {
              const go = KEY.FORWARD | (sprint ? KEY.SPRINT : 0);
              if (!jumped && p.ground && (p.x - ax) * ux + (p.z - az) * uz >= 0) {
                jumped = true;
                return go | KEY.JUMP;
              }
              return go;
            },
            yaw,
            300,
          );
          const at = `${ax.toFixed(1)}, ${az.toFixed(1)} to ${bx.toFixed(1)}, ${bz.toFixed(1)}`;
          const low = Math.min(ground(world, sx, sz), ground(world, ax, az), ground(world, bx, bz));
          if ((s.p.x - ax) * ux + (s.p.z - az) * uz < l - 0.5 || s.low < low - 0.6) {
            failed.push(at);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);

  it('flies a rover over a crack off each wing ramp, both sides: from 25 m back, flat out, it lands past it', () => {
    const failed: string[] = [];
    for (const [rx, rz, ux, uz] of KICKERS) {
      for (const side of [1, -1]) {
        // Red's frame to the world: z mirrored on blue's side. Back up to 25 m, on unbroken ground.
        // (From the rover parked facing it, if one is.)
        const parked = MOON.rovers!.find(
          ([x, , z]) =>
            Math.abs(x - rx) < 3 &&
            -(x - rx) * ux - (side * (z - 140) - rz) * uz > 5 &&
            -(x - rx) * ux - (side * (z - 140) - rz) * uz < 20,
        );
        let back = parked ? -(parked[0] - rx) * ux - (side * (parked[2] - 140) - rz) * uz : 10;
        while (
          !parked &&
          back < 25 &&
          Number.isFinite(ground(world, rx - (back + 1) * ux, 140 + side * (rz - (back + 1) * uz)))
        ) {
          back++;
        }
        const [x0, z0] = [rx - back * ux, 140 + side * (rz - back * uz)];
        const [dx, dz] = [ux, side * uz];
        const yaw = toward(0, 0, dx, dz);
        const car = rover(world, x0, z0, yaw);
        const along = () => (car.x - rx) * dx + (car.z - 140 - side * rz) * dz;
        let fell = false;
        for (let k = 0; k < 400 && !fell && along() < 10; k++) {
          fell = run(car, world, 1, KEY.FORWARD, yaw);
        }
        if (fell || along() < 9.5 || car.y < -0.5) {
          failed.push(`${rx}, ${rz} way ${ux}, ${uz}, side ${side}, ${back} m back`);
        }
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);

  it('parks a rover in sight before each base facing each two-way ramp over the front crack', () => {
    for (const [rx, rz, ux] of KICKERS.filter(
      w => w[3] < 0 && KICKERS.some(v => v[0] === w[0] && v[3] > 0),
    )) {
      expect(ux).toBe(0);
      for (const side of [1, -1]) {
        const at = MOON.rovers!.find(([x, , z]) => Math.abs(x - rx) < 6 && side * (z - 140) > rz);
        expect(at, `ramp at ${rx}, side ${side}`).toBeDefined();
        const [x, , z, yaw] = at!;
        const car = rover(world, x, z, yaw);
        let fell = false;
        for (let k = 0; k < 400 && !fell && side * (car.z - 140) > rz - 12; k++) {
          fell = run(car, world, 1, KEY.FORWARD, yaw);
        }
        expect(fell, `ramp at ${rx}, side ${side}`).toBe(false);
        expect(side * (car.z - 140)).toBeLessThan(rz - 12 + 0.5);
      }
    }
  });

  it('leaves no box in the rift but the pylons, the bridge and the stones: no floor where none is drawn', () => {
    const keep = (b: Brush) =>
      b.max[1] <= -29 ||
      b.min[1] > 50 ||
      PYLONS.some(([x, , h]) => b.min[0] === x - h && b.max[0] === x + h) ||
      b.max[0] <= 0 ||
      b.min[0] >= 160;
    for (const b of brushes.filter(c => !keep(c))) {
      for (const side of [1, -1]) {
        const [z0, z1] = [side * (b.min[2] - 140), side * (b.max[2] - 140)].sort((p, q) => p - q);
        for (
          let i = Math.max(Math.floor(b.min[0] / S), 0);
          i < Math.min(Math.ceil(b.max[0] / S), NX);
          i++
        ) {
          for (let j = Math.max(Math.floor(z0 / S), 16); j < Math.min(Math.ceil(z1 / S), NZ); j++) {
            const [x, z] = [(i + 0.5) * S, (j + 0.5) * S];
            if (side > 0 && gap(i, j) && x > b.min[0] && x < b.max[0] && z > z0 && z < z1) {
              throw new Error(`a box from ${b.min} to ${b.max} over the rift at ${x}, ${140 + z}`);
            }
          }
        }
      }
    }
  });

  it('stands pylons in the sinkholes and the cracks, each a hop from the next or the edge', () => {
    expect(PYLONS.length).toBeGreaterThanOrEqual(8);
    for (const [x, z, h, y] of PYLONS) {
      // Over open cells all round.
      for (const [dx, dz] of [
        [-h, -h],
        [h, -h],
        [h, h],
        [-h, h],
      ]) {
        expect(ground(world, x + dx, 140 + z + dz)).toBe(-Infinity);
      }
      expect(topAt(x, 140 + z)).toBe(y);
      expect(topAt(x, 140 - z)).toBe(y);
      // Under a jump's rise over the ground, and a short hop from another pylon or the edge.
      expect(y).toBeLessThan(APEX - 1);
      let near = Infinity;
      for (let a = 0; a < 16; a++) {
        const [c, s] = [Math.cos((a * Math.PI) / 8), Math.sin((a * Math.PI) / 8)];
        for (let d = h; d < 6; d += 0.1) {
          if (
            ground(world, x + c * d, 140 + z + s * d) > -1 ||
            PYLONS.some(
              p =>
                p[0] !== x &&
                Math.abs(x + c * d - p[0]) < p[2] &&
                Math.abs(z + s * d - p[1]) < p[2],
            )
          ) {
            near = Math.min(near, d - h);
            break;
          }
        }
      }
      expect(near, `pylon at ${x}, ${z}`).toBeLessThan(3.5);
    }
  });
});
