import { expect, it } from 'vitest';
import { NEWS_TIME } from './data';
import { createNews } from './news';

it('tells each side’s plane once, ours from theirs, and afresh in a new match', () => {
  let t = 0;
  const news = createNews(() => t);
  expect(news([], 0)).toBe('');
  expect(news([1], 0)).toContain('ENEMY PLANE');
  t += NEWS_TIME - 1;
  expect(news([1], 0)).toContain('ENEMY PLANE');
  expect(news([0, 1], 0)).toContain('LAST CHANCE');
  t += NEWS_TIME;
  expect(news([0, 1], 0)).toBe('');
  expect(news([], 0)).toBe('');
  expect(news([1], 1)).toContain('LAST CHANCE');
  // The next match on before the word was over.
  expect(news([], 1)).toBe('');
});
