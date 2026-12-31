import { describe, expect, it } from 'vitest';
import { PACK_BITS, RACK_R } from '../../shared/constants/guns';
import { GILT, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { battery, cell, kit, packsOf, rack, rackSetOf, racks, vest } from './props';
import type { RackSet } from './props';
import { KITS, ROLE } from '../../shared/kit';
import { apart, unfolded } from '../../../test/store';
import { loadWeapons } from '../weapons/kit';

// The racks' weapons are built through `arms` (weapons/kit.ts), some while this file is collected:
// their chunk in first, rather than in the setup's beforeAll (test/weapons.ts).
await loadWeapons();

const PACKS: Vec3[] = [
  [1, 0, 0],
  [2, 0, 0],
  [3, 0, 0],
  [4, 0, 0],
];
const drawn = (f: (out: number[]) => void) => {
  const out: number[] = [];
  f(out);
  expect(out.length % (3 * STRIDE)).toBe(0);
  expect(out.every(Number.isFinite)).toBe(true);
  return Array.from({ length: out.length / STRIDE }, (_, i) =>
    out.slice(i * STRIDE, (i + 1) * STRIDE),
  );
};

describe('packsOf', () => {
  it('keeps the packs whose bit is set', () => {
    expect(packsOf(PACKS, 0b0101)).toEqual([PACKS[0], PACKS[2]]);
    expect(packsOf(PACKS, 0b1111)).toEqual(PACKS);
  });

  it('gives none for no bit, no mask or no packs', () => {
    expect(packsOf(PACKS, 0)).toEqual([]);
    expect(packsOf(PACKS)).toEqual([]);
    expect(packsOf(undefined, 7)).toEqual([]);
  });

  it('reads the ammo packs after the health packs: the bits count from where the health packs end', () => {
    const ammo: Vec3[] = [
      [10, 0, 0],
      [20, 0, 0],
    ];
    // Three health packs: bits 0 to 2, then the ammo packs on bits 3 and 4.
    expect(packsOf(ammo, 0b01000, 3)).toEqual([ammo[0]]);
    expect(packsOf(ammo, 0b10000, 3)).toEqual([ammo[1]]);
    expect(packsOf(ammo, 0b00111, 3)).toEqual([]);
    expect(packsOf(ammo, 0b11000, 3)).toEqual(ammo);
    // The health packs do not take the ammo packs' bits.
    expect(packsOf(PACKS.slice(0, 3), 0b11000)).toEqual([]);
  });

  it('reads past the 32 bits of the bitwise operators, up to the 48 of the mask', () => {
    const ammo: Vec3[] = [
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ];
    expect(packsOf(ammo, 0xffffffff, 30)).toEqual([ammo[0], ammo[1]]);
    expect(packsOf(ammo, 0xffffffff, 32)).toEqual([]);
    expect(packsOf(ammo, 2 ** 33 + 2 ** 34, 32)).toEqual([ammo[1], ammo[2]]);
  });

  it('reads all 48 bits, the top one included', () => {
    const many = Array.from({ length: PACK_BITS }, (_, i): Vec3 => [i, 0, 0]);
    expect(packsOf(many, 2 ** PACK_BITS - 1)).toHaveLength(PACK_BITS);
    expect(packsOf(many, 2 ** 47)).toEqual([many[47]]);
    expect(packsOf(many, 0x80000000)).toEqual([many[31]]);
  });
});

describe('a health pack', () => {
  it('is a white box with a glowing green cross on each face, around its place', () => {
    const v = drawn(out => kit(out, [10, 5, 20], 0));
    // Six faces and three plates each, two triangles a plate.
    expect(v).toHaveLength(6 * 3 * 6);
    const glow = v.filter(x => x[8] == -2);
    expect(glow).toHaveLength(6 * 2 * 6);
    for (const g of glow) {
      expect(g[7]).toBeGreaterThan(g[6]);
      expect(g[7]).toBeGreaterThan(g[9]);
    }
    // Half a metre across (the user, 2026-11-14: bigger), off the floor.
    expect(Math.max(...v.map(x => x[1])) - Math.min(...v.map(x => x[1]))).toBeGreaterThan(0.5);
    for (const x of v) {
      expect(Math.abs(x[0] - 10)).toBeLessThan(0.4);
      expect(x[1]).toBeGreaterThan(5.1);
      expect(x[1]).toBeLessThan(5.9);
      expect(Math.abs(x[2] - 20)).toBeLessThan(0.4);
      expect(Math.hypot(x[3], x[4], x[5])).toBeCloseTo(1, 5);
    }
  });

  it('bobs and turns with the clock', () => {
    const a = drawn(out => kit(out, [0, 0, 0], 0));
    const b = drawn(out => kit(out, [0, 0, 0], 1));
    expect(b[0].slice(0, 3)).not.toEqual(a[0].slice(0, 3));
    const y = (v: number[][]) => Math.min(...v.map(x => x[1]));
    expect(y(a)).not.toBeCloseTo(y(b), 3);
  });

  it('has its normals outward', () => {
    const v = drawn(out => kit(out, [0, 0, 0], 0.3));
    const c = [0, 1, 2].map(k => v.reduce((s, x) => s + x[k], 0) / v.length);
    for (let i = 0; i < v.length; i += 3) {
      const m = [0, 1, 2].map(k => (v[i][k] + v[i + 1][k] + v[i + 2][k]) / 3 - c[k]);
      expect(v[i][3] * m[0] + v[i][4] * m[1] + v[i][5] * m[2]).toBeGreaterThan(0);
    }
  });
});

describe('an armour', () => {
  const v = drawn(out => vest(out, [10, 5, 20], 0));

  it('is a cuirass of polished green metal, chest and back, about its place (the user, 2026-11-14: as in Quake 3)', () => {
    const shell = v.filter(x => x[8] == GILT);
    expect(shell.length).toBeGreaterThan(1000);
    const green = shell.filter(x => x[7] > 2 * x[6] && x[7] > 2 * x[9]);
    expect(green.length / shell.length).toBeGreaterThan(0.9);
    const [xs, ys, zs] = [0, 1, 2].map(k => v.map(x => x[k]));
    // A torso's size, 0.6 m over the floor, turning about its place.
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.45);
    expect(Math.min(...ys)).toBeGreaterThan(5.2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.3);
    expect(
      Math.max(...xs.map(x => Math.abs(x - 10)), ...zs.map(z => Math.abs(z - 20))),
    ).toBeLessThan(0.3);
  });

  it('turns the outside of its shell outward, and glows a shield on its chest', () => {
    // The outer sheet: brighter than the inside, its normals away from the upright axis.
    const out = v.filter(x => x[8] == GILT && x[7] > 0.3);
    const away = out.filter(x => x[3] * (x[0] - 10) + x[5] * (x[2] - 20) > 0);
    expect(away.length / out.length).toBeGreaterThan(0.95);
    const glow = v.filter(x => x[8] == -2);
    expect(glow.length).toBeGreaterThan(0);
    expect(glow.every(g => g[7] > 1)).toBe(true);
  });

  it('places its cached shell like the CPU model and keeps the pulsing shield', () => {
    for (const t of [0, 1.3, 4.2]) {
      const cpu: number[] = [];
      vest(cpu, [10, 5, 20], t);
      const [gpu, n] = unfolded((out, pieces) => vest(out, [10, 5, 20], t, pieces));
      expect(n).toBe(1);
      expect(Math.max(...apart(gpu, cpu))).toBeLessThan(1e-4);
    }
  });
});

describe('an ammo pack', () => {
  const v = drawn(out => cell(out, [10, 5, 20], 0));

  it('is a violet box with a glowing cyan cartridge on each side, bobbing around its place', () => {
    expect(v.length).toBeGreaterThan(100);
    const glow = v.filter(x => x[8] == -2);
    // Three level bullets on each of six faces: fifteen triangles.
    expect(glow).toHaveLength(6 * 15 * 3);
    for (const g of glow) {
      expect(g[9]).toBeGreaterThan(1);
      expect(g[7]).toBeGreaterThan(g[6] * 2);
    }
    // The box is violet: more blue than red, and red over green.
    const box = v.filter(x => x[8] == -1);
    expect(box).toHaveLength(6 * 2 * 3);
    for (const x of box) {
      expect(x[9]).toBeGreaterThan(x[6]);
      expect(x[6]).toBeGreaterThan(x[7]);
      expect(Math.abs(x[0] - 10)).toBeLessThan(0.35);
      expect(x[1]).toBeGreaterThan(5.1);
      expect(Math.abs(x[2] - 20)).toBeLessThan(0.35);
    }
  });

  it('is not the health pack: another colour, another glyph', () => {
    const health = drawn(out => kit(out, [10, 5, 20], 0));
    expect(v.filter(x => x[8] == -2)).not.toHaveLength(health.filter(x => x[8] == -2).length);
    expect(v[0].slice(6, 10)).not.toEqual(health[0].slice(6, 10));
  });

  it('has its normals outward, and turns and bobs with the clock', () => {
    const c = [0, 1, 2].map(k => v.reduce((s, x) => s + x[k], 0) / v.length);
    for (let i = 0; i < v.length; i += 3) {
      const m = [0, 1, 2].map(k => (v[i][k] + v[i + 1][k] + v[i + 2][k]) / 3 - c[k]);
      expect(v[i][3] * m[0] + v[i][4] * m[1] + v[i][5] * m[2]).toBeGreaterThan(0);
    }
    const b = drawn(out => cell(out, [10, 5, 20], 1));
    expect(b[0].slice(0, 3)).not.toEqual(v[0].slice(0, 3));
  });
});

describe('a rack', () => {
  const v = drawn(out => rack(out, [4, 3, 8], [1, 0.2, 0.2], 0));

  it('is a stand in the team colour with a gun over it, and a ring on the roof as wide as the pickup', () => {
    expect(v.length).toBeGreaterThan(400);
    const ring = v.filter(x => x[8] == -2 && x[1] < 3.1);
    expect(ring.length).toBeGreaterThan(30);
    expect(Math.max(...ring.map(x => Math.hypot(x[0] - 4, x[2] - 8)))).toBeCloseTo(RACK_R, 1);
    // The post and dish are red, and the gun's violet is over them.
    const stand = v.filter(x => x[1] > 3 && x[1] < 3.8 && x[8] == -1);
    expect(stand.some(x => x[6] > 2 * x[7])).toBe(true);
    expect(Math.max(...v.map(x => x[1]))).toBeGreaterThan(3.9);
  });

  // 2,600: the rack's plasma pistol, far level, grew by 330 vertices (2026-12-15 redesign; 2,514 now).
  it('is cheap', () => {
    expect(v.length).toBeLessThan(2600);
  });
});

it('keeps rotating rack weapons on the GPU without changing their placement', () => {
  for (const kind of [0, 2, 3]) {
    for (const t of [0, 1.3, 4.2]) {
      const cpu: number[] = [];
      rack(cpu, [4, 3, 8], [1, 0.2, 0.2], t, kind);
      const [gpu, n] = unfolded((out, pieces) =>
        rack(out, [4, 3, 8], [1, 0.2, 0.2], t, kind, pieces),
      );
      expect(n).toBe(1);
      expect(Math.max(...apart(gpu, cpu))).toBeLessThan(1e-4);
    }
  }
});

describe('the marine’s sabre rack (the user, 2026-12-31)', () => {
  const [gun, blade] = [0, 1].map(b => drawn(out => rack(out, [4, 3, 8], [1, 0.2, 0.2], 0, b)));

  it('is the same stand with the sabre over it instead of the gun: a ring as wide as the pickup, the blade glowing', () => {
    const ring = blade.filter(x => x[8] == -2 && x[1] < 3.1);
    expect(ring.length).toBe(gun.filter(x => x[8] == -2 && x[1] < 3.1).length);
    expect(Math.max(...ring.map(x => Math.hypot(x[0] - 4, x[2] - 8)))).toBeCloseTo(RACK_R, 1);
    // The sabre is longer than the gun and lies level: 0.8 m across, about its middle, 1 m above the roof.
    const over = blade.filter(x => x[1] > 3.8);
    expect(over.length).toBeGreaterThan(200);
    const span = Math.max(...over.map(x => Math.hypot(x[0] - 4, x[2] - 8)));
    expect(span).toBeGreaterThan(0.37);
    expect(span).toBeLessThan(0.43);
    // Blue light all along the blade, which the gun's own rack does not have at that height.
    const edge = over.filter(x => x[8] == -2 && x[9] > 1.5 && x[9] > x[6] * 1.5);
    expect(edge.length).toBeGreaterThan(100);
    expect(blade.length).toBeLessThan(5000);
  });

  it('turns about its middle with the clock', () => {
    const later = drawn(out => rack(out, [4, 3, 8], [1, 0.2, 0.2], 1.3, 1));
    const middle = (v: number[][]) =>
      [0, 2].map(k => {
        const o = v.filter(x => x[1] > 3.8);
        return (Math.max(...o.map(x => x[k])) + Math.min(...o.map(x => x[k]))) / 2;
      });
    expect(middle(later)[0]).toBeCloseTo(4, 0);
    expect(middle(later)[1]).toBeCloseTo(8, 0);
    expect(later.map(x => x[0]).join()).not.toBe(blade.map(x => x[0]).join());
  });
});

describe('a rail gun rack', () => {
  it('is the same stand with the rail gun over it: longer than the gun, its electrodes glowing violet', () => {
    const [gun, rail] = [0, 2].map(k => drawn(out => rack(out, [4, 3, 8], [1, 0.2, 0.2], 0, k)));
    const over = (v: number[][]) => v.filter(x => x[1] > 3.8);
    const span = (v: number[][]) => Math.max(...over(v).map(x => Math.hypot(x[0] - 4, x[2] - 8)));
    expect(span(rail)).toBeGreaterThan(span(gun) * 1.5);
    expect(
      over(rail).filter(x => x[8] == -2 && x[9] > 2 * x[6] && x[9] > 2 * x[7]).length,
    ).toBeGreaterThan(50);
    expect(drawn(out => racks(out, [], [], 0, [[4, 3, 8]])).length).toBe(rail.length);
  });
});

describe('the racks of a scene', () => {
  const count = (guns?: (Vec3 | undefined)[], blades?: (Vec3 | undefined)[]) =>
    drawn(out => racks(out, guns, blades, 0)).length;

  it('draws a sabre rack only where a team has a blade point, and the gun rack where it has one', () => {
    const [g, b] = [
      [4, 3, 8],
      [20, 3, 8],
    ] as Vec3[];
    const gunOnly = count([g, undefined]);
    expect(gunOnly).toBe(drawn(out => rack(out, g, [1, 0.2, 0.2], 0)).length);
    expect(count([], [])).toBe(0);
    expect(count([undefined, undefined], [undefined, undefined])).toBe(0);
    expect(count([g, undefined], [undefined, undefined])).toBe(gunOnly);
    expect(count([g, undefined], undefined)).toBe(gunOnly);
    // A blade point adds one sabre rack: the same stand and a sabre.
    const withBlade = count([g, undefined], [b, undefined]);
    expect(withBlade).toBe(gunOnly + drawn(out => rack(out, b, [1, 0.2, 0.2], 0, 1)).length);
    // Only the second team has one: it is drawn in its colour.
    expect(count([], [undefined, b])).toBe(drawn(out => rack(out, b, [1, 0.2, 0.2], 0, 1)).length);
    expect(count(undefined, undefined)).toBe(0);
  });

  it('paints every rack yellow, whichever team it stands for', () => {
    const blue = drawn(out => racks(out, [], [undefined, [4, 3, 8]], 0));
    const red = drawn(out => racks(out, [], [[4, 3, 8]], 0));
    const dish = (v: number[][]) => v.find(x => x[1] > 3.7 && x[1] < 3.8 && x[8] == -1)!;
    // A player vertex keeps its colour in c.x, c.y and c.w (6, 7 and 9); 8 is the layer.
    const rgb = (x: number[]) => [x[6], x[7], x[9]];
    expect(rgb(dish(blue))).toEqual(rgb(dish(red)));
    const [r, g, b] = rgb(dish(red));
    expect(r).toBeGreaterThan(b * 3);
    expect(g).toBeGreaterThan(b * 3);
  });
});

describe('the racks each class sees', () => {
  const at: Vec3 = [4, 3, 8];
  const all = (set: RackSet) => drawn(out => racks(out, [at], [at], 0, [at], [at], undefined, set));

  it('gives the marine the standard weapons, the Hunter and the ninja their own and the xeno none', () => {
    expect(rackSetOf(KITS[ROLE.MARINE])).toBe('gear');
    expect(rackSetOf(KITS[ROLE.ASTRONAUT])).toBe('gear');
    expect(rackSetOf(KITS[ROLE.NINJA])).toBe('ninja');
    expect(rackSetOf(KITS[ROLE.HUNTER])).toBe('hunter');
    expect(rackSetOf(KITS[ROLE.XENO])).toBe('none');
  });

  it('shows the Hunter his four racks, his bronze pistol on the gun rack', () => {
    const one = (set: RackSet, kind: number) =>
      drawn(out => rack(out, at, [1, 0.78, 0.12], 0, kind, undefined, set)).length;
    expect(all('hunter').length).toBe([0, 1, 2, 3].reduce((n, k) => n + one('hunter', k), 0));
  });

  it('shows the flak rack and its gun to the marine, and neither the Hunter nor the ninja anything (the user, 2026-12-01)', () => {
    const flak = (set: RackSet) =>
      drawn(out => racks(out, [], [], 0, [], [], undefined, set, [at]));
    expect(flak('gear').length).toBeGreaterThan(0);
    expect(flak('ninja')).toEqual([]);
    expect(flak('hunter')).toEqual([]);
  });

  it('shows the Hunter his wrist laser on the rocket rack, and the ninja his crossbow (2026-12-31)', () => {
    const rocket = (set: RackSet) =>
      drawn(out => racks(out, [], [], 0, [], [], undefined, set, [], [at]));
    expect(rocket('ninja').length).toBeGreaterThan(0);
    expect(rocket('ninja')).not.toEqual(rocket('gear'));
    expect(rocket('hunter').length).toBeGreaterThan(0);
    expect(rocket('hunter')).not.toEqual(rocket('gear'));
  });

  it('draws nothing for the xeno', () => {
    expect(all('none')).toEqual([]);
    expect(all('gear').length).toBeGreaterThan(0);
  });

  it("puts the Hunter's and the ninja's own weapon over each kind of rack, on the same yellow stand", () => {
    for (const [set, kind] of (['hunter', 'ninja'] as const).flatMap(s =>
      [0, 1, 2, 3].map(k => [s, k] as const),
    )) {
      const gear = drawn(out => rack(out, at, [1, 0.78, 0.12], 0, kind));
      const own = drawn(out => rack(out, at, [1, 0.78, 0.12], 0, kind, undefined, set));
      // The stand and the ring come first and are the same; the weapon over them differs.
      expect(own.slice(0, 40)).toEqual(gear.slice(0, 40));
      expect(own.slice(40)).not.toEqual(gear.slice(40));
      // Fitted, it floats over the dish and stays within the ring.
      const over = own.filter(x => x[1] > 3.8);
      expect(over.length).toBeGreaterThan(30);
      expect(Math.min(...over.map(x => x[1]))).toBeGreaterThan(3.6);
      expect(Math.max(...over.map(x => Math.hypot(x[0] - 4, x[2] - 8)))).toBeLessThan(RACK_R);
    }
  });
});

describe('a rail cell', () => {
  it('is a gunmetal box like the ammo pack, its bolts glowing violet', () => {
    const v = drawn(out => battery(out, [4, 3, 8], 0));
    expect(v.length).toBe(drawn(out => cell(out, [4, 3, 8], 0)).length - 6 * 13 * 3);
    const glow = v.filter(x => x[8] == -2);
    expect(glow.length).toBe(6 * 2 * 3);
    expect(glow.every(x => x[9] > 2 * x[6] && x[9] > 2 * x[7])).toBe(true);
  });
});

describe('ammo packs and rail cells per class', () => {
  const glowOf = (f: (out: number[]) => void) =>
    drawn(f)
      .filter(x => x[8] == -2)
      .map(x => x.slice(9, 12).join());
  const pack = (set?: RackSet) => (out: number[]) => cell(out, [4, 3, 8], 0, set);
  const rail = (set?: RackSet) => (out: number[]) => battery(out, [4, 3, 8], 0, set);

  it('draw nothing for the xeno', () => {
    expect(drawn(pack('none'))).toEqual([]);
    expect(drawn(rail('none'))).toEqual([]);
  });
  it('draw no rail cell for the Hunter and the ninja, whose cannon and kusarigama need none', () => {
    expect(drawn(rail('hunter'))).toEqual([]);
    expect(drawn(rail('ninja'))).toEqual([]);
  });
  it('colour the glyph by class', () => {
    const gear = glowOf(pack('gear'));
    for (const set of ['ninja', 'hunter'] as const) {
      const g = glowOf(pack(set));
      expect(g.length).toBeGreaterThan(0);
      expect(g).not.toEqual(gear);
    }
  });
  it('default to the gear set', () => {
    expect(drawn(pack())).toEqual(drawn(pack('gear')));
    expect(drawn(rail())).toEqual(drawn(rail('gear')));
  });
});
