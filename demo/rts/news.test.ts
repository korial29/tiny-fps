import { expect, it } from 'vitest';
import { NEWS_TIME } from './data';
import { createNews } from './news';

it('tells each side’s plane once, ours from theirs, and afresh in a new match', () => {
  let t = 0;
  const said = createNews(() => t);
  const news = (teams: number[], team: number) =>
    said(
      teams.map(q => ({ team: q })),
      team,
    );
  expect(news([], 0)).toBe('');
  expect(news([1], 0)).toContain('ENEMY PLANE');
  t += NEWS_TIME - 1;
  expect(news([1], 0)).toContain('ENEMY PLANE');
  expect(news([0, 1], 0)).toContain('LAST CHANCE');
  expect(news([0, 1], 0)).toContain('select it to command it');
  t += NEWS_TIME;
  expect(news([0, 1], 0)).toBe('');
  expect(news([], 0)).toBe('');
  expect(news([1], 1)).toContain('LAST CHANCE');
  // The next match on before the word was over.
  expect(news([], 1)).toBe('');
});

it('names the squad that comes with it, ours by its key, theirs by its kind', () => {
  const chance = { team: 1, squad: { n: 1, type: 2 } };
  expect(createNews(() => 0)([chance], 1)).toContain('Squad 2 (Heavy)');
  expect(createNews(() => 0)([chance], 0)).toContain('Their Heavy squad');
});
