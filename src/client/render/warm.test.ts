import { describe, expect, it } from 'vitest';
import { LIMB } from '../../shared/types';
import { parts } from '../skin/severed';
import { gash, husk } from '../skin/gash';
import { straightOf } from '../xeno/bend';
import { maskBuilt } from '../ninja/mask';
import { plate } from '../boons';
import { Verts } from '../verts';
import { ROOFTOPS } from '../../shared/map';
import type { Snapshot } from '../../shared/types';
import { build } from '../../shared/world';
import type { CtfScene } from '../flag/flag';
import { ctfOf } from '../play/ctf';
import { pickups } from './pickups';
import { through, warmSteps } from './shots';
import * as store from './store';
import type { Pieces } from './store';

describe('the load warm-up', () => {
  it('builds the xeno’s stumps and its straight tail, so its first kill does not stall', () => {
    const slot = (lod: number, limb: number) => parts[(lod + 8) * 8 + limb];
    expect(slot(1, LIMB.HEAD)).toBeUndefined();
    warmSteps().forEach(through);
    for (const lod of [0, 1, 3]) {
      for (let limb = LIMB.HEAD; limb <= LIMB.LEG_R; limb++) {
        const built = slot(lod, limb);
        expect(built, `lod ${lod} limb ${limb}`).toBeDefined();
        expect(gash(lod, limb)).toBe(built);
      }
      expect(husk(lod)).toBe(husk(lod));
      expect(straightOf(lod)).toBe(straightOf(lod));
    }
    // The ninja's guard at every level: built in a match frame, it stalled Landfall 130 ms (2026-12-18).
    for (const level of [0, 1, 2]) {
      expect(maskBuilt(level), `guard level ${level}`).toBe(true);
    }
  }, 60000);

  it('builds the super armour\u2019s gold shell, so the first one in view does not', () => {
    warmSteps().forEach(through);
    const filled = store.filled;
    const pieces: Pieces = [];
    plate(new Verts(), [3, 1, -2], 1.7, pieces);
    expect(pieces.length).toBeGreaterThan(0);
    expect(store.filled).toBe(filled);
  }, 60000);
  it('switches the tactics view on and off with nothing built, nor anything drawn in it', () => {
    warmSteps().forEach(through);
    const filled = store.filled;
    const w = build(ROOFTOPS);
    const at = (x: number): [number, number, number] => [x, 1, -2];
    const lists = {
      bases: w.def.teams.map(t => t.base),
      racks: [at(0)],
      blades: [at(2)],
      rails: [at(4)],
      rifles: [at(6)],
      flaks: [at(8)],
      rockets: [at(10)],
    };
    // Every pack there to take.
    const snap = { flags: [], packs: 2 ** 48 - 1 } as unknown as Snapshot;
    const def = { ...w.def, vests: [at(12)], furies: [at(14)], plates: [at(16)] };
    for (const set of ['gear', 'ninja', 'hunter'] as const) {
      for (let k = 0; k < 6; k++) {
        const bare = k % 2 === 0;
        const v = new Verts();
        const pieces: Pieces = [];
        const scene = ctfOf({ ...w, def }, snap, () => undefined, lists, set, undefined, bare);
        pickups(v, scene as CtfScene, 1.7, pieces);
        expect(v.length > 0, `${set}, switch ${k}`).toBe(!bare);
        expect(pieces.length > 0, `${set}, switch ${k}`).toBe(!bare);
        expect(store.filled, `${set}, switch ${k}`).toBe(filled);
      }
    }
  }, 60000);
});
