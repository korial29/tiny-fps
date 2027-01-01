// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createGrip } from './grip';

let lock: Element | null = null;
const give = (to: Element | null) => {
  lock = to;
  document.dispatchEvent(new Event('pointerlockchange'));
};
const setup = () => {
  const root = document.createElement('div');
  root.requestPointerLock = vi.fn(() => Promise.resolve());
  document.body.replaceChildren(root);
  const on = { press: vi.fn(), lost: vi.fn() };
  return { root, on, grip: createGrip(root, on) };
};

beforeEach(() => {
  lock = null;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lock });
  document.exitPointerLock = vi.fn(() => give(null));
});
afterEach(() => vi.restoreAllMocks());

it('tells of the mouse taken away, not of the one given back', () => {
  const { root, on, grip } = setup();
  grip.take();
  give(root);
  grip.release();
  expect(on.lost).not.toHaveBeenCalled();
  grip.take();
  give(root);
  give(null);
  expect(on.lost).toHaveBeenCalledTimes(1);
});

it('gives back a mouse granted once the film is left', () => {
  const { root, grip } = setup();
  grip.take();
  grip.release();
  give(root);
  expect(lock).toBeNull();
});

it('hears a click only while it holds, a double click once', () => {
  const { root, on, grip } = setup();
  const click = (detail: number) => root.dispatchEvent(new MouseEvent('click', { detail }));
  click(1);
  expect(on.press).not.toHaveBeenCalled();
  grip.take();
  give(root);
  click(1);
  click(2);
  expect(on.press).toHaveBeenCalledTimes(1);
});
