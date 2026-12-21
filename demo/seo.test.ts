import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('.', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, dir), 'utf8');
const pages = readdirSync(dir).filter(f => f.endsWith('.html'));
const BASE = 'https://korial29.github.io/tiny-fps/';
const noindex = (html: string) => /<meta name="robots" content="noindex"/.test(html);

describe('demo SEO', () => {
  const html = read('index.html');

  it('gives the home page a title, a description and a canonical link', () => {
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1] ?? '';
    expect(title.length).toBeGreaterThan(10);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]{80,200}"/);
    expect(html).toContain(`<link rel="canonical" href="${BASE}" />`);
    expect(html).toMatch(/<meta property="og:title" content="[^"]+"/);
    expect(html).toMatch(/<meta name="twitter:card" content="summary_large_image"/);
    expect(noindex(html)).toBe(false);
    expect(html).toMatch(/<meta name="google-site-verification" content="[^"]+"/);
  });

  it('describes the game in valid VideoGame JSON-LD', () => {
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
    const ld = JSON.parse(raw ?? 'null');
    expect(ld['@type']).toBe('VideoGame');
    expect(ld.url).toBe(BASE);
    expect(ld.offers.price).toBe('0');
    expect(ld.genre).toContain('Parkour');
  });

  it('gives the home page an absolute preview picture that exists', () => {
    const url = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? '';
    expect(url).toBe(`${BASE}og.png`);
    expect(html).toContain(`<meta name="twitter:image" content="${url}" />`);
    expect(JSON.parse(/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]).image).toBe(url);
    expect(existsSync(new URL('public/og.png', dir))).toBe(true);
  });

  it('keeps the about text in the page', () => {
    expect(html).toContain('<section id="about"');
  });

  it('marks every page but the home page noindex', () => {
    for (const page of pages.filter(p => p !== 'index.html')) {
      expect(noindex(read(page)), page).toBe(true);
    }
  });

  it('lists only existing, indexable pages in the sitemap', () => {
    const urls = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith(BASE), url).toBe(true);
      const page = url.slice(BASE.length) || 'index.html';
      expect(pages, url).toContain(page);
      expect(noindex(read(page)), url).toBe(false);
    }
    expect(read('public/robots.txt')).toContain(`Sitemap: ${BASE}sitemap.xml`);
  });
});
