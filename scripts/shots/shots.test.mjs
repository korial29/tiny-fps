import { describe, expect, it } from 'vitest';
import { outDir, parseArgs, parseKeys, shadowsOf } from './args.mjs';
import { diffPercent } from './diff.mjs';
import { encodeGif, lzw, planGif } from './gif.mjs';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CROP_CAMS } from './cameras/model.mjs';
import {
  blank,
  checkCropCams,
  crop,
  decodePng,
  encodePng,
  overlay,
  parseBox,
  parseCrop,
  resize,
} from './png.mjs';
import { initializer, locateConstant, parseSweep, rewrite, sweepConstant } from './sweep.mjs';
import { composeMotion, recomposeMotion } from './motion.mjs';
import { parseSet } from './run.mjs';
import { expandScene, listScenes } from './scene.mjs';
import { HARNESS_FILES } from './ref.mjs';
import { TARGETS } from './cameras/index.mjs';
import { withKit } from '../../demo/shots-kit';
import { MAPS } from '../../src/shared/maps';
import { SHADOW_DEFAULT } from '../../src/client/render/cascade/levels';
import { yard } from '../../src/client/pose/report/yard';
import { build } from '../../src/shared/world';

const noise = (w, h) => {
  const img = blank(w, h);
  for (let i = 0; i < w * h; i++) {
    img.data.set([(i * 7) & 255, (i * 13) & 255, (i * 29) & 255, 255], i * 4);
  }
  return img;
};

describe('png', () => {
  it('round-trips an image', () => {
    const img = noise(37, 11);
    const back = decodePng(encodePng(img));
    expect([back.w, back.h]).toEqual([37, 11]);
    expect(Buffer.from(back.data).equals(Buffer.from(img.data))).toBe(true);
  });
  it('averages when it shrinks', () => {
    const img = blank(4, 4, [200, 100, 0]);
    expect([...resize(img, 2, 2).data.subarray(0, 4)]).toEqual([200, 100, 0, 255]);
  });
});

describe('diff', () => {
  it('counts the pixels that moved past the threshold', () => {
    const a = blank(10, 10, [10, 10, 10]);
    const b = blank(10, 10, [10, 10, 10]);
    expect(diffPercent(a, b)).toBe(0);
    for (let i = 0; i < 25; i++) {
      b.data[i * 4] = 200;
    }
    expect(diffPercent(a, b)).toBe(25);
    expect(diffPercent(a, b, 250)).toBe(0);
    expect(diffPercent(a, blank(5, 5))).toBe(100);
  });
});

// A reference LZW decoder, to prove the encoder's output reads back.
const unlzw = (blocks, count) => {
  const data = [];
  for (let i = 0; i < blocks.length; i += blocks[i] + 1) {
    data.push(...blocks.slice(i + 1, i + 1 + blocks[i]));
  }
  let [pos, size, next] = [0, 9, 258];
  let table = [];
  const read = () => {
    let v = 0;
    for (let b = 0; b < size; b++, pos++) {
      v |= ((data[pos >> 3] >> (pos & 7)) & 1) << b;
    }
    return v;
  };
  const out = [];
  let prev;
  for (;;) {
    const code = read();
    if (code === 256) {
      [size, next, table, prev] = [9, 258, [], undefined];
    } else if (code === 257 || out.length >= count) {
      return out;
    } else {
      const entry = code < 256 ? [code] : (table[code] ?? [...prev, prev[0]]);
      out.push(...entry);
      if (prev) {
        table[next++] = [...prev, entry[0]];
        if (next === 1 << size && size < 12) {
          size++;
        }
      }
      prev = entry;
    }
  }
};

describe('gif', () => {
  it('writes a header, one block per frame and a trailer', () => {
    const frames = [noise(16, 8), blank(16, 8, [255, 0, 0])];
    const gif = encodeGif(frames, [5, 7]);
    expect(gif.toString('latin1', 0, 6)).toBe('GIF89a');
    expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([16, 8]);
    expect(gif.at(-1)).toBe(0x3b);
    expect(
      [...gif].filter((b, i) => b === 0x21 && gif[i + 1] === 0xf9).length,
    ).toBeGreaterThanOrEqual(2);
  });
  it('compresses so that a long run reads back, past a table reset', () => {
    const idx = Uint8Array.from({ length: 20000 }, (_, i) => (i * i * 31 + (i >> 5)) & 255);
    expect(unlzw([...lzw(idx)], idx.length)).toEqual([...idx]);
    const flat = new Uint8Array(5000).fill(3);
    expect(unlzw([...lzw(flat)], flat.length)).toEqual([...flat]);
  });
  it('plans real speed at 50 fps and a quarter speed whole', () => {
    const real = planGif(60, 60, 1);
    expect(real).toHaveLength(50);
    expect(real.every(p => p.delay === 2)).toBe(true);
    const slow = planGif(30, 60, 0.25);
    expect(slow).toHaveLength(30);
    expect(slow.reduce((n, p) => n + p.delay, 0)).toBe(200);
  });
});

describe('run', () => {
  it('parses PlayerState overrides', () => {
    expect(parseSet('wield:1,railed:true,ammo:10')).toEqual({ wield: 1, railed: true, ammo: 10 });
  });
});

describe('crop and overlay', () => {
  it('scales the part up to the frame, keeping its aspect', () => {
    const img = blank(8, 4, [0, 0, 0]);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        img.data.set([255, 0, 0, 255], (y * 8 + x) * 4);
      }
    }
    const out = crop(img, [0, 0, 0.25, 0.5]);
    expect([out.w, out.h]).toEqual([8, 4]);
    // A 2 x 2 red square fills the 4 x 4 centre of the 8 x 4 cell.
    expect([...out.data.subarray((1 * 8 + 3) * 4, (1 * 8 + 3) * 4 + 3)]).toEqual([255, 0, 0]);
    expect([...out.data.subarray(0, 3)]).toEqual([0, 0, 0]);
    expect([...out.data.subarray((1 * 8 + 6) * 4, (1 * 8 + 6) * 4 + 3)]).toEqual([0, 0, 0]);
  });
  it('blends the reference over the frame inside its box only', () => {
    const img = blank(10, 10, [100, 100, 100]);
    const out = overlay(img, blank(4, 4, [200, 0, 0]), 0.5, [0.5, 0.5, 0.4, 0.4]);
    expect([...out.data.subarray((5 * 10 + 5) * 4, (5 * 10 + 5) * 4 + 4)]).toEqual([
      150, 50, 50, 255,
    ]);
    expect([...out.data.subarray(0, 4)]).toEqual([100, 100, 100, 255]);
    expect([...out.data.subarray((5 * 10 + 9) * 4, (5 * 10 + 9) * 4 + 3)]).toEqual([100, 100, 100]);
    expect(img.data[(5 * 10 + 5) * 4]).toBe(100);
  });
  it('rejects a box out of 0-1', () => {
    expect(parseBox('0.1,0.2,0.5,0.5', 'crop')).toEqual([0.1, 0.2, 0.5, 0.5]);
    expect(() => parseBox('0,0,2,1', 'crop')).toThrow(/fractions/);
    expect(() => parseBox('1,2,3', 'crop')).toThrow(/fractions/);
  });
});

describe('named crops', () => {
  const crops = { torso: [0.35, 0.2, 0.3, 0.3] };
  it('resolves a name and keeps x,y,w,h', () => {
    expect(parseCrop('torso', crops)).toEqual([0.35, 0.2, 0.3, 0.3]);
    expect(parseCrop('0.1,0.2,0.5,0.5', crops)).toEqual([0.1, 0.2, 0.5, 0.5]);
  });
  it('names the valid crops on an unknown name', () => {
    expect(() => parseCrop('knee', crops)).toThrow(/unknown crop knee; valid crops: torso/);
    expect(() => parseCrop('torso')).toThrow(/none for this target/);
  });
  it('rejects a rectangle out of 0-1 or of no area', () => {
    expect(() => parseCrop('0.5,0.5,0.8,0.2', crops)).not.toThrow();
    expect(() => parseCrop('0,0,2,1', crops)).toThrow(/valid crops: torso/);
    expect(() => parseCrop('0.2,0.2,0,0.5', crops)).toThrow(/valid crops: torso/);
  });
  it('defines crops inside the frame for every model', async () => {
    const { TARGETS } = await import('./cameras/index.mjs');
    for (const t of Object.values(TARGETS).filter(t => t.kind === 'model' && t.crops)) {
      for (const [x, y, w, h] of Object.values(t.crops)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(1);
        expect(y + h).toBeLessThanOrEqual(1);
      }
      expect(Object.keys(t.cams)).toEqual(expect.arrayContaining(['feet', 'feet-side']));
      expect(Object.keys(t.crops).slice(0, 4)).toEqual(['head', 'torso', 'hands', 'feet']);
    }
  });
});

describe('sweep', () => {
  const SRC = `// c\nexport const OTHER = 1;\n/** doc */\nexport const STAND: readonly number[] = [0.05, -0.27, 0.4, -0.45]; // end\nexport const TAIL = ';';\n`;
  it('parses scalars with commas and arrays with semicolons', () => {
    expect(parseSweep('K=1,2.5,3')).toEqual({ name: 'K', values: ['1', '2.5', '3'] });
    expect(parseSweep('STAND=[0.1,-0.2];[0.3,0.4]')).toEqual({
      name: 'STAND',
      values: ['[0.1,-0.2]', '[0.3,0.4]'],
    });
    expect(() => parseSweep('nothing')).toThrow(/--sweep/);
  });
  it('rewrites only the initializer, keeping the rest byte for byte', () => {
    const out = rewrite(SRC, 'STAND', '[1,2]');
    expect(out).toBe(SRC.replace('[0.05, -0.27, 0.4, -0.45]', '[1,2]'));
    expect(rewrite(SRC, 'TAIL', "'x;y'")).toContain("TAIL = 'x;y';");
    expect(rewrite(SRC, 'OTHER', '7')).toContain('OTHER = 7;');
    const [a, b] = initializer(SRC, 'TAIL');
    expect(SRC.slice(a, b)).toBe(" ';'");
  });
  it('restores the file after the last value and after an error', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sweep-'));
    const file = join(dir, 'a.ts');
    writeFileSync(file, SRC);
    const seen = [];
    await sweepConstant(file, 'OTHER', ['5', '6'], v =>
      seen.push(readFileSync(file, 'utf8').includes(`OTHER = ${v};`)),
    );
    expect(seen).toEqual([true, true]);
    expect(readFileSync(file, 'utf8')).toBe(SRC);
    await expect(
      sweepConstant(file, 'OTHER', ['9'], () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(readFileSync(file, 'utf8')).toBe(SRC);
  });
  it('finds the one declaration under src and fails clearly on none or two', () => {
    const root = mkdtempSync(join(tmpdir(), 'sweep-root-'));
    const put = (name, text) => {
      mkdirSync(join(root, 'src', 'x'), { recursive: true });
      writeFileSync(join(root, 'src', 'x', name), text);
    };
    put('a.ts', 'export const ONE = 1;\nexport const TWO = 1;\n');
    put('b.ts', 'export const TWO = 2;\n');
    put('c.test.ts', 'export const ONE = 3;\n');
    expect(locateConstant(root, 'ONE')).toBe(join(root, 'src/x/a.ts'));
    expect(() => locateConstant(root, 'TWO')).toThrow(/2 files/);
    expect(() => locateConstant(root, 'NONE')).toThrow(/no `export const NONE`/);
    expect(locateConstant(root, 'TWO', 'src/x/b.ts')).toBe(join(root, 'src/x/b.ts'));
  });
});

describe('output folder', () => {
  it('defaults to .shots at the root, unless --out or $SHOTS_OUT says otherwise', () => {
    expect(outDir('/w', {}, {})).toBe('/w/.shots');
    expect(outDir('/w', {}, { SHOTS_OUT: '/e' })).toBe('/e');
    expect(outDir('/w', { out: '/o' }, { SHOTS_OUT: '/e' })).toBe('/o');
  });
});

describe('--pixel', () => {
  it('is a flag, taking no value', () => {
    expect(parseArgs(['--pixel', '--target', 'highline'])).toEqual({
      pixel: true,
      target: 'highline',
    });
  });
});

describe('--shadows', () => {
  it('draws the game’s own unless told (2026-12-29), and refuses a name it does not know', () => {
    expect(shadowsOf({})).toBe(SHADOW_DEFAULT);
    expect(shadowsOf(parseArgs(['--shadows', 'standard']))).toBe('standard');
    expect(() => shadowsOf({ shadows: 'soft' })).toThrow(/unknown shadows/);
  });
});

describe('a played move', () => {
  // demo/shots/main.ts draws the runner in the yard (--move) or on the map (standing): fill.ts dresses
  // him by the world's flags, so both scenes must carry the same ones (armour, kit, helmets).
  const models = Object.entries(TARGETS).filter(([, t]) => t.kind === 'model');
  it('covers every model target', () => {
    expect(models.map(([name]) => name).sort()).toEqual([
      'astro',
      'hunter',
      'laser-hunter',
      'marine',
      'ninja',
      'xeno',
      'xeno-hang',
      'xeno-lope',
    ]);
  });
  it.each(models)("%s: the move yard holds the standing scene's kit flags", (_, target) => {
    const def = MAPS[target.page.map ?? 'highline'];
    const [standing, moving] = [build(def).def, withKit(yard, def).def];
    expect(moving.armor).toBe(standing.armor);
    expect(moving.helmets).toBe(standing.helmets);
    expect(standing.armor).toBe(true);
  });
  it('leaves the yard itself bare', () => {
    expect(yard.def.armor).toBeUndefined();
  });
});

describe('the reference build', () => {
  it('copies every demo/ file the shots page imports', () => {
    const pieces = ['main', ...readdirSync('demo/shots').map(f => f.replace(/\.ts$/, ''))];
    const local = new Set();
    for (const piece of new Set(pieces)) {
      const src = readFileSync(`demo/shots/${piece}.ts`, 'utf8');
      for (const m of src.matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
        if (m[1].startsWith('./')) {
          local.add(`demo/shots/${m[1].slice(2)}.ts`);
        } else if (!m[1].startsWith('../../')) {
          local.add(`demo/${m[1].slice(3)}.ts`);
        }
      }
    }
    expect(local.size).toBeGreaterThan(0);
    for (const f of local) {
      expect(HARNESS_FILES).toContain(f);
    }
    for (const piece of pieces) {
      expect(HARNESS_FILES).toContain(`demo/shots/${piece}.ts`);
    }
  });
});

describe('crop on a motion run', () => {
  const runDir = mkdtempSync(join(tmpdir(), 'motion-'));
  const frames = (kind, n) => {
    const dir = join(runDir, 'motion', 'front', kind);
    mkdirSync(dir, { recursive: true });
    return Array.from({ length: n }, (_, i) => {
      const file = join(dir, `${String(i).padStart(4, '0')}.png`);
      writeFileSync(file, encodePng(noise(400, 224)));
      return file;
    });
  };
  const info = { sha: 'abcdef0', name: 'master' };
  const sides = [
    { kind: 'ref', info, files: frames('ref', 3) },
    { kind: 'branch', info, files: frames('branch', 3) },
  ];
  const size = file => {
    const b = readFileSync(file);
    return b.toString('latin1', 0, 3) === 'GIF'
      ? [b.readUInt16LE(6), b.readUInt16LE(8)]
      : [b.readUInt32BE(16), b.readUInt32BE(20)];
  };
  it('shows the cropped part, scaled up to the frame size', () => {
    const [plain, , plainStrip] = composeMotion(sides, join(runDir, 'plain'), {
      fps: 60,
      width: 400,
    });
    const box = [0, 0, 0.25, 0.5];
    const [cropped, , strip] = composeMotion(sides, join(runDir, 'cut'), {
      fps: 60,
      width: 400,
      crop: box,
    });
    // As the stills sheet does (crop() keeps the frame's size): same size, other pixels.
    expect(size(cropped)).toEqual(size(plain));
    expect(size(strip)).toEqual(size(plainStrip));
    expect(readFileSync(cropped)).not.toEqual(readFileSync(plain));
    const first = decodePng(readFileSync(strip));
    const want = crop(decodePng(readFileSync(sides[0].files[0])), box);
    // The strip's first tile (2 px gap, 5 px stamp rows aside) is the crop, scaled to the tile.
    expect(first.data[(60 * first.w + 100) * 4 + 3]).toBe(255);
    expect([want.w, want.h]).toEqual([400, 224]);
  });
  it('leaves the uncropped output unchanged', () => {
    const a = composeMotion(sides, join(runDir, 'a'), { fps: 60, width: 400 });
    const b = composeMotion(sides, join(runDir, 'a'), { fps: 60, width: 400, crop: undefined });
    expect(readFileSync(b[0])).toEqual(readFileSync(a[0]));
  });
  it('composes a saved run again with a crop', () => {
    const run = { target: 'ninja', motion: { fps: 60, cams: ['front'] }, ref: info, branch: info };
    const paths = recomposeMotion(runDir, run, { crop: [0, 0, 0.25, 0.5], width: 400 });
    expect(paths.map(p => p.split('/').at(-1))).toEqual([
      'front-1x.gif',
      'front-0.25x.gif',
      'front-strip.png',
    ]);
  });
  it('refuses a named crop where the target has none', () => {
    expect(() => parseCrop('torso', TARGETS.highline?.crops)).toThrow(/unknown crop torso/);
  });
});

describe('named crops fit some cameras only', () => {
  it('accepts a named crop on the orbit cameras it was measured on', () => {
    expect(() => checkCropCams('torso', ['far', 'front', 'back'], CROP_CAMS)).not.toThrow();
  });
  it('exits on a camera without them, naming it and the numbers', () => {
    expect(() => checkCropCams('torso', ['drawr'], CROP_CAMS)).toThrow(
      /named crop torso does not fit camera drawr.*x,y,w,h/,
    );
  });
  it('exits on a mixed list', () => {
    expect(() => checkCropCams('torso', ['front', 'drawr', 'close'], CROP_CAMS)).toThrow(
      /camera drawr, close/,
    );
  });
  it('lets numbers through on any camera', () => {
    expect(() => checkCropCams('0.3,0.2,0.4,0.5', ['drawr'], CROP_CAMS)).not.toThrow();
  });
  it('lists only cameras that exist on every model', () => {
    for (const t of Object.values(TARGETS).filter(t => t.kind === 'model' && t.crops)) {
      for (const c of CROP_CAMS) {
        expect(t.cams[c]).toBeDefined();
      }
    }
  });
});

describe('--scene presets', () => {
  const FLAGS = ['cams', 'set', 'keys', 'frames', 'warmup', 'fps', 'move', 'speed', 'pin'];
  const scenes = Object.entries(TARGETS).flatMap(([t, target]) =>
    Object.entries(target.scenes ?? {}).map(([name, flags]) => [`${t} ${name}`, t, name, flags]),
  );
  it('keeps exactly the scenes each model shows right (rendered and read, 2026-12-11)', () => {
    const names = t => Object.keys(TARGETS[t].scenes);
    // The xeno has no fp (its claws are not drawn by the fp cameras) and no overhead (its climb never
    // raises the arms); the Hunter has no overhead (his camera crops the raised arms).
    expect(names('marine')).toEqual(['idle', 'fp', 'overhead']);
    expect(names('ninja')).toEqual(['idle', 'fp', 'overhead', 'bowdraw', 'throw']);
    expect(names('hunter')).toEqual(['idle', 'fp', 'wartable']);
    expect(names('xeno')).toEqual([
      'idle',
      'swipe',
      'swipefp',
      'fpidle',
      'fpguard',
      'swipeguard',
      'chargefp',
      'chargehalffp',
      'chargerunfp',
      'charge',
      'chargerun',
      'chargesprint',
      'chargefeel',
      'fprun',
      'onearm',
      'onearmrun',
      'onearmswipe',
      'onearmwall',
    ]);
    expect(TARGETS.marine.scenes.fp.set).toBe('ammo:30');
  });
  it.each(scenes)(
    '%s: names cameras the target has, and flags the CLI reads',
    (_, t, __, flags) => {
      for (const cam of flags.cams.split(',')) {
        expect(TARGETS[t].cams[cam], cam).toBeDefined();
      }
      expect(Object.keys(flags).filter(k => !FLAGS.includes(k))).toEqual([]);
      expect(Object.values(flags).every(v => typeof v === 'string')).toBe(true);
      if (flags.keys) {
        expect(() => parseKeys(flags.keys)).not.toThrow();
      }
      if (flags.set) {
        expect(Object.keys(parseSet(flags.set)).length).toBeGreaterThan(0);
      }
    },
  );
  it('expands the preset and lets a flag of the command line win', () => {
    expect(expandScene({ target: 'ninja', scene: 'bowdraw' }, TARGETS)).toEqual({
      target: 'ninja',
      ...TARGETS.ninja.scenes.bowdraw,
    });
    const over = expandScene(
      { target: 'ninja', scene: 'bowdraw', cams: 'near', set: 'charge:30' },
      TARGETS,
    );
    expect(over.cams).toBe('near');
    expect(over.set).toBe('charge:30');
    expect(over.scene).toBeUndefined();
  });
  it('bowdraw holds the yumi at full draw and overhead plays the climb from its start', () => {
    expect(parseSet(TARGETS.ninja.scenes.bowdraw.set)).toMatchObject({ ammo: 12, charge: 60 });
    expect(TARGETS.marine.scenes.overhead).toMatchObject({ move: 'climb', warmup: '1' });
  });
  it('leaves the options alone without --scene', () => {
    const o = { target: 'ninja', cams: 'near' };
    expect(expandScene(o, TARGETS)).toBe(o);
  });
  it("exits on an unknown scene, listing the target's", () => {
    expect(() => expandScene({ target: 'ninja', scene: 'nope' }, TARGETS)).toThrow(
      /ninja has no scene nope; known: idle, fp, overhead, bowdraw, throw/,
    );
  });
  it("lists every target's scenes with their flags", () => {
    const text = listScenes(TARGETS);
    expect(text).toContain('ninja:');
    expect(text).toContain('  bowdraw: --cams drawr,drawback --set ammo:12,mag:1,charge:60');
    expect(text).toContain('highline:\n  (no scenes)');
  });
});
