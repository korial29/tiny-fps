// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { MOON } from '../../shared/moon';
import { ROLE, rolesOf } from '../../shared/kit';
import type { Look } from '../soldier/types';
import type { SocketLike } from '../../shared/types';
import { tinyFps } from '..';
import { TRAITS, createLobby } from './lobby';
import type { Cast } from './lobby';
import { createRenderer, decor } from '../render';
import { setLook } from '../options/pixel';
import type * as Render from '../render';

/** The picture builds per class (render/tasks.ts): none by default, a test sets its own. */
const steps = vi.hoisted(() => vi.fn((..._a: unknown[]): (() => void)[] => []));

// The renderer's builds (warmSteps()) are left out: the scene waits for none. Run for real, the
// first test's hook spent them, over 10 s on a loaded runner.
vi.mock('../render', async importOriginal => {
  const actual = await importOriginal<typeof Render>();
  return {
    ...actual,
    warmSteps: () => [],
    pictureSteps: (...a: unknown[]) => steps(...a),
    createRenderer: vi.fn((...a: Parameters<typeof Render.createRenderer>) =>
      actual.createRenderer(...a),
    ),
  };
});

/** The character screen with no WebGL (jsdom has none): the tiles, the words and Start still work. */
describe('the character screen', () => {
  let host: HTMLElement;
  // Highline's look loaded once (render.ts decor()): a scene on it then starts at once.
  beforeAll(async () => void (await decor(HIGHLINE)));
  const shadow = () => host.firstElementChild!.shadowRoot!;
  const q = <T extends HTMLElement>(sel: string) => shadow().querySelector<T>(sel)!;
  const all = (sel: string) => [...shadow().querySelectorAll<HTMLElement>(sel)];
  const group = (label: string) => all(`[aria-label=${label}] [role=radio]`);

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
    });
    localStorage.clear();
    host = document.createElement('div');
    document.body.append(host);
  });
  afterEach(() => {
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows a tile for each class the map offers, the first one picked with the first skin', () => {
    const start = vi.fn();
    createLobby(host, HIGHLINE, start);
    expect(group('Class').map(b => b.querySelector('b')!.textContent)).toEqual(
      rolesOf(HIGHLINE).map(r => TRAITS[r].name),
    );
    expect(q('figure').getAttribute('aria-label')).toBe('Marine');
    q('.go').click();
    expect(start).toHaveBeenCalledWith({ body: 0, tone: 0, hair: 0, role: ROLE.MARINE });
    // Start takes the screen away.
    expect(host.children).toHaveLength(0);
  });

  it('puts the body, skin and haircut beside the picture, over the strengths and weaknesses', () => {
    createLobby(host, HIGHLINE, () => {});
    expect([...q('main').children].map(e => e.tagName)).toEqual(['FIGURE', 'DIV']);
    expect([...q('.in').children].map(e => e.className)).toEqual(['rk', 'look', 'tr']);
  });

  it('offers only the locked class: its tile alone, the astronaut on the moon, and every class by default', () => {
    createLobby(host, HIGHLINE, () => {}, undefined, ROLE.NINJA, true);
    expect(group('Class').map(b => b.querySelector('b')!.textContent)).toEqual(['Ninja']);
    host.replaceChildren();
    createLobby(host, MOON, () => {}, undefined, ROLE.NINJA, true);
    expect(group('Class').map(b => b.querySelector('b')!.textContent)).toEqual(['Astronaut']);
    host.replaceChildren();
    createLobby(host, HIGHLINE, () => {}, undefined, ROLE.NINJA);
    expect(group('Class')).toHaveLength(rolesOf(HIGHLINE).length);
  });

  it("lays the armour's paper doll over the picture in a ranked room only, none for the xeno", async () => {
    localStorage.setItem('tiny-fps-profile', JSON.stringify({ xp: 1200 }));
    createLobby(host, HIGHLINE, () => {}, undefined, ROLE.MARINE, false, true);
    await vi.dynamicImportSettled();
    expect([...q('main').children].map(e => e.className)).toEqual(['', 'dl', 'in']);
    expect(all('.sl.on').map(s => s.dataset.piece)).toEqual(['helmet', 'chest']);
    // The panel lists the armour no more: the slots show it.
    expect(q('.rk').textContent).not.toContain('Helmet');
    group('Class')[rolesOf(HIGHLINE).indexOf(ROLE.XENO)].click();
    await vi.dynamicImportSettled();
    expect(all('.dl')).toEqual([]);
    host.replaceChildren();
    createLobby(host, HIGHLINE, () => {}, undefined, ROLE.MARINE);
    await vi.dynamicImportSettled();
    expect(all('.dl, .sl')).toEqual([]);
  });

  it('titles the screen "Select your character"', () => {
    createLobby(host, HIGHLINE, () => {});
    expect(q('h2').textContent).toBe('Select your character');
  });

  it('labels the picture with the class picked, lists its strengths and weaknesses, and hides what it cannot change', () => {
    createLobby(host, MOON, () => {});
    expect(group('Class').map(b => b.querySelector('b')!.textContent)).toEqual([
      'Astronaut',
      'Xeno',
      'Hunter',
    ]);
    group('Class')[2].click();
    expect(q('figure').getAttribute('aria-label')).toBe('Hunter');
    expect(all('.p li').map(li => li.textContent)).toEqual(TRAITS[ROLE.HUNTER].pros);
    expect(all('.c li').map(li => li.textContent)).toEqual(TRAITS[ROLE.HUNTER].cons);
    expect(q('.look').hidden).toBe(true);
    // The astronaut's helmet hides the face and the hair: a body to pick, no skin or haircut.
    group('Class')[0].click();
    expect(q('.look').hidden).toBe(false);
    const shown = () =>
      ['Body', 'Skin', 'Hair'].map(l => !q(`[aria-label=${l}]`).parentElement!.hidden);
    expect(shown()).toEqual([true, false, false]);
  });

  it('keeps the last choice for the next visit', () => {
    let got: Cast | undefined;
    createLobby(host, HIGHLINE, c => (got = c));
    group('Class')[1].click();
    group('Body')[1].click();
    group('Skin')[3].click();
    q('.go').click();
    expect(got).toEqual({ body: 1, tone: 3, hair: 0, role: ROLE.NINJA });
    createLobby(host, HIGHLINE, () => {});
    expect(q('figure').getAttribute('aria-label')).toBe('Ninja');
  });

  it('opens again in a match on what the player wears, with no renderer of its own', () => {
    const start = vi.fn();
    const draw = vi.fn((..._: unknown[]) => true);
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame');
    // The last visit's choice is not what he wears now.
    localStorage.setItem('tiny-fps-cast', JSON.stringify({ body: 0, role: ROLE.MARINE }));
    const lobby = createLobby(host, HIGHLINE, start, {
      body: 1,
      tone: 2,
      hair: undefined,
      role: ROLE.NINJA,
    });
    expect(q('figure').getAttribute('aria-label')).toBe('Ninja');
    expect(group('Body').map(b => b.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    expect(q('.go').textContent).toBe('Apply');
    expect(q('.lb').classList.contains('ag')).toBe(true);
    vi.advanceTimersByTime(1000);
    // It draws nothing itself: no frame asked, no context made.
    expect(raf).not.toHaveBeenCalled();
    expect(HTMLCanvasElement.prototype.getContext).not.toHaveBeenCalled();
    // The game's frames offer its renderer: the big picture of the choice shown, 30 times a second at most.
    const picture = q<HTMLCanvasElement>('figure canvas');
    picture.height = 90;
    expect(q('figure span').hidden).toBe(false);
    // The first one was due at once: the second frame draws too, then every other one.
    lobby.paint(1000, draw);
    lobby.paint(1016, draw);
    lobby.paint(1020, draw);
    expect(draw).toHaveBeenCalledTimes(2);
    expect(draw.mock.calls[0].slice(0, 2)).toEqual([
      picture,
      { body: 1, tone: 2, hair: 0, role: ROLE.NINJA },
    ]);
    expect(q('figure span').hidden).toBe(true);
    // A class picked and not applied yet is the one drawn.
    group('Class')[0].click();
    lobby.paint(1040, draw);
    expect(draw.mock.calls[2][1]).toMatchObject({ role: ROLE.MARINE });
    q('.go').click();
    // Gone, it asks for nothing more.
    lobby.paint(2000, draw);
    expect(draw).toHaveBeenCalledTimes(3);
    expect(start).toHaveBeenCalledWith({ body: 1, tone: 2, hair: 0, role: ROLE.MARINE });
    expect(host.children).toHaveLength(0);
  });

  it('goes back from a match with Back or Escape, nothing chosen', () => {
    const start = vi.fn();
    createLobby(host, HIGHLINE, start, { body: 0 });
    group('Class')[1].click();
    q('.bk').click();
    expect(host.children).toHaveLength(0);
    createLobby(host, HIGHLINE, start, { body: 0 });
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    expect(host.children).toHaveLength(0);
    expect(start).not.toHaveBeenCalled();
    // Before a match there is no way back.
    createLobby(host, HIGHLINE, start);
    expect(shadow().querySelector('.bk')).toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    expect(host.children).toHaveLength(1);
  });

  it('joins the room only on Start, with the whole choice', () => {
    const sent: string[] = [];
    const sock: SocketLike = {
      binaryType: '',
      onopen: null,
      onclose: null,
      onmessage: null,
      send: d => sent.push(d as string),
      close: () => {},
    };
    const game = tinyFps(host, { name: 'Ann', socket: sock, cast: true });
    const started = vi.fn();
    game.on('start', started);
    sock.onopen!();
    expect(sent).toEqual([]);
    group('Class')[2].click();
    q('.go').click();
    expect(started).toHaveBeenCalledOnce();
    expect(JSON.parse(sent[0])).toEqual({
      t: 'join',
      name: 'Ann',
      rank: 1,
      body: 0,
      tone: 0,
      hair: 0,
      role: ROLE.XENO,
    });
    game.destroy();
  });

  it('goes from Start straight into the game: the lock its click takes passes to the canvas', () => {
    // jsdom has no pointer lock: the element that asked last holds it.
    let held: Element | null = null;
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => held });
    document.exitPointerLock = () => {};
    const asks: Element[] = [];
    Element.prototype.requestPointerLock = function (this: Element) {
      asks.push(this);
      held = asks[asks.length - 1];
      return Promise.resolve();
    };
    const sock: SocketLike = {
      binaryType: '',
      onopen: null,
      onclose: null,
      onmessage: null,
      send: () => {},
      close: () => {},
    };
    const game = tinyFps(host, { name: 'Ann', socket: sock, cast: true });
    sock.onopen!();
    expect(asks).toEqual([]);
    q('.go').click();
    // The click's gesture: the container takes the lock, the game's canvas not built yet.
    expect(asks).toEqual([host]);
    vi.advanceTimersByTime(400);
    const canvas = host.firstElementChild!.shadowRoot!.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(asks).toEqual([host, canvas]);
    game.destroy();
    delete (document as { pointerLockElement?: Element | null }).pointerLockElement;
    delete (Element.prototype as { requestPointerLock?: unknown }).requestPointerLock;
  });

  it('keeps the loader and draws no portrait until the pixel-art mode is loaded', async () => {
    setLook('pixel');
    let loaded!: () => void;
    const portrait = vi.fn(() => true);
    const fake = {
      pixel: vi.fn(() => new Promise<void>(r => (loaded = r))),
      aa: vi.fn(() => Promise.resolve()),
      portrait,
      frame: vi.fn(),
      wear: vi.fn(),
      destroy: vi.fn(),
    };
    vi.mocked(createRenderer).mockReturnValueOnce(
      fake as unknown as ReturnType<typeof createRenderer>,
    );
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(((kind: string) =>
      kind == '2d'
        ? {
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData() {},
            fillRect() {},
          }
        : {}) as never);
    createLobby(host, HIGHLINE, () => {});
    await vi.advanceTimersByTimeAsync(200);
    // jsdom lays nothing out: the picture's size is set by hand once the screen has fitted it.
    q<HTMLCanvasElement>('figure canvas').height = 90;
    await vi.advanceTimersByTimeAsync(2000);
    expect(fake.pixel).toHaveBeenCalledWith(true);
    // Classic pictures would have been drawn here before the fix.
    expect(portrait).not.toHaveBeenCalled();
    expect(q('figure span').hidden).toBe(false);
    loaded();
    await vi.advanceTimersByTimeAsync(100);
    expect(portrait).toHaveBeenCalled();
    setLook('classic');
  });

  it("draws the first picture after the shown class's builds only, not the other classes'", async () => {
    const log: string[] = [];
    steps.mockImplementation((role: unknown) => [() => void log.push(`build ${role}`)]);
    const portrait = vi.fn(() => (log.push('portrait'), true));
    const fake = {
      aa: vi.fn(() => Promise.resolve()),
      pixel: vi.fn(() => Promise.resolve()),
      portrait,
      frame: vi.fn(),
      wear: vi.fn(),
      destroy: vi.fn(),
    };
    vi.mocked(createRenderer).mockReturnValueOnce(
      fake as unknown as ReturnType<typeof createRenderer>,
    );
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(((kind: string) =>
      kind == '2d'
        ? {
            createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData() {},
            fillRect() {},
          }
        : {}) as never);
    createLobby(host, HIGHLINE, () => {});
    await vi.advanceTimersByTimeAsync(200);
    q<HTMLCanvasElement>('figure canvas').height = 90;
    await vi.advanceTimersByTimeAsync(3000);
    const first = log.indexOf('portrait');
    expect(first).toBeGreaterThan(0);
    // One class's builds ran before the first picture; the others' only after it.
    expect(new Set(log.slice(0, first)).size).toBe(1);
    expect(log.slice(first).some(l => l.startsWith('build'))).toBe(true);
    steps.mockReset();
    steps.mockImplementation(() => []);
  });

  it.each([
    [0, true],
    [1200, undefined],
  ])('draws the ranked Hunter at %i xp with bare: %s, his helmet from rank 2', async (xp, bare) => {
    localStorage.setItem('tiny-fps-profile', JSON.stringify({ xp }));
    setLook('classic');
    const portrait = vi.fn((..._a: unknown[]) => true);
    vi.mocked(createRenderer).mockReturnValueOnce({
      aa: vi.fn(() => Promise.resolve()),
      pixel: vi.fn(() => Promise.resolve()),
      portrait,
      frame: vi.fn(),
      wear: vi.fn(),
      destroy: vi.fn(),
    } as unknown as ReturnType<typeof createRenderer>);
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(((kind: string) =>
      kind == '2d'
        ? {
            createImageData: (w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            putImageData() {},
            fillRect() {},
          }
        : {}) as never);
    createLobby(host, HIGHLINE, () => {}, undefined, ROLE.HUNTER, false, true);
    await vi.advanceTimersByTimeAsync(200);
    q<HTMLCanvasElement>('figure canvas').height = 90;
    await vi.advanceTimersByTimeAsync(3000);
    expect(portrait).toHaveBeenCalled();
    const look = portrait.mock.calls[0][4] as Look;
    expect(look.role).toBe(ROLE.HUNTER);
    expect(look.bare).toBe(bare);
  });
});
