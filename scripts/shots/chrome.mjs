// A persistent headless Chrome on the GPU (Metal), driven over the DevTools protocol with Node's
// built-in WebSocket. One browser and ONE page for the whole run: Chrome crashed after about five
// pages per instance, so the page navigates and re-evaluates, and a dead Chrome is restarted
// transparently (the last URL reloaded). Always muted. Swiftshader is far too slow for maps' pictures;
// the perf counters (scripts/perf/counters.mjs) use it, as they need no GPU and draw few frames.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

/** The Chrome to run: $CHROME, else the platform's usual install (macOS's app, Linux's google-chrome). */
const chrome = () => {
  if (process.env.CHROME) {
    return process.env.CHROME;
  }
  if (process.platform === 'darwin') {
    return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  }
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try {
      return execFileSync('which', [name], { encoding: 'utf8' }).trim();
    } catch {
      // not this one
    }
  }
  throw new Error('no Chrome found: set CHROME to its path');
};

/**
 * ANGLE's backend: `opts.angle`, else Metal on macOS and the platform's default elsewhere. SwiftShader
 * (the CPU) needs Chrome's leave since Chrome 137, and Linux runners have no user namespaces for the
 * sandbox.
 */
const angleArgs = angle => {
  const a = angle ?? (process.platform === 'darwin' ? 'metal' : 'default');
  return [
    `--use-angle=${a}`,
    ...(a === 'swiftshader' ? ['--enable-unsafe-swiftshader'] : []),
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
  ];
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

const until = async (fn, ms, what) => {
  const end = Date.now() + ms;
  for (;;) {
    try {
      const v = await fn();
      if (v) {
        return v;
      }
    } catch {
      // not yet
    }
    if (Date.now() > end) {
      throw new Error(`timeout waiting for ${what}`);
    }
    await sleep(100);
  }
};

class Cdp {
  #ws;
  #id = 0;
  #pending = new Map();
  constructor(ws) {
    this.#ws = ws;
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') {
        console.error(
          'page:',
          m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text,
        );
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        console.error('page:', m.params.args.map(a => a.value ?? a.description).join(' '));
      }
      const p = this.#pending.get(m.id);
      if (p) {
        this.#pending.delete(m.id);
        if (m.error) {
          p.reject(new Error(`${m.error.message}`));
        } else {
          p.resolve(m.result);
        }
      }
    });
    ws.addEventListener('close', () => {
      for (const p of this.#pending.values()) {
        p.reject(new Error('Chrome closed'));
      }
      this.#pending.clear();
    });
  }
  static async open(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error('CDP socket failed')), { once: true });
    });
    return new Cdp(ws);
  }
  get alive() {
    return this.#ws.readyState === WebSocket.OPEN;
  }
  /** Sends a command; `ms` is the watchdog: Chrome once hung an hour on a CDP wait. */
  send(method, params = {}, ms = 120_000) {
    if (!this.alive) {
      return Promise.reject(new Error('Chrome closed'));
    }
    const id = ++this.#id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`watchdog: ${method} gave no answer in ${ms} ms`));
      }, ms);
      const done = fn => v => {
        clearTimeout(timer);
        fn(v);
      };
      this.#pending.set(id, { resolve: done(resolve), reject: done(reject) });
      this.#ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.#ws.close();
  }
}

export class Browser {
  #proc;
  #cdp;
  #url = '';
  #port;
  #profile;
  #opts;
  restarts = 0;

  /**
   * `dir` holds the throwaway profile. Options: `headed` (a real window: the GPU timer queries of
   * scripts/perf/ never resolve in headless Chrome), `args` (more Chrome flags), `restart: false`
   * (a dead Chrome is an error, not a fresh page: a measurement cannot go on from one), `angle`
   * (ANGLE's backend, angleArgs()), `viewport` ({ width, height } of the page, whatever the platform).
   */
  constructor(dir, port = 9400 + (process.pid % 500), opts = {}) {
    this.#opts = opts;
    this.#port = port;
    this.#profile = join(dir, `chrome-profile-${process.pid}`);
  }

  async #launch() {
    // A Chrome already on the port (one a killed run left) would answer for ours: the harness would
    // drive it and kill the wrong one, and runs died with "Chrome closed" (2026-12-18).
    const taken = await fetch(`http://127.0.0.1:${this.#port}/json/version`).then(
      r => r.ok,
      () => false,
    );
    if (taken) {
      throw new Error(
        `a Chrome already listens on port ${this.#port}: close it or pick another --port`,
      );
    }
    mkdirSync(this.#profile, { recursive: true });
    this.#proc = spawn(
      chrome(),
      [
        ...(this.#opts.headed ? [] : ['--headless=new']),
        ...angleArgs(this.#opts.angle),
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--mute-audio',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        `--remote-debugging-port=${this.#port}`,
        `--user-data-dir=${this.#profile}`,
        ...(this.#opts.args ?? []),
        'about:blank',
      ],
      { stdio: process.env.CHROME_LOG ? 'inherit' : 'ignore' },
    );
    const base = `http://127.0.0.1:${this.#port}`;
    await until(() => fetch(`${base}/json/version`).then(r => r.ok), 20_000, 'Chrome');
    const tab = await fetch(`${base}/json/new?about:blank`, { method: 'PUT' }).then(r => r.json());
    this.#cdp = await Cdp.open(tab.webSocketDebuggerUrl);
    await this.#cdp.send('Runtime.enable');
    await this.#cdp.send('Page.enable');
    if (this.#opts.viewport) {
      // The page's size itself: a window's size leaves the platform's frame out of it (800 x 450
      // gives a page of 800 x 363 in headless Chrome on macOS).
      const { width, height } = this.#opts.viewport;
      await this.#cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
        screenWidth: width,
        screenHeight: height,
      });
    }
  }

  async #kill() {
    this.#cdp?.close();
    this.#proc?.kill('SIGKILL');
    this.#proc = undefined;
    await sleep(300);
  }

  /** Navigates the one page to `url` and waits until its title is `READY`. */
  async load(url, ms = 180_000) {
    this.#url = url;
    if (!this.#proc || !this.#cdp?.alive) {
      await this.#launch();
    }
    await this.#cdp.send('Page.navigate', { url });
    await until(
      async () => {
        const t = await this.#cdp.send('Runtime.evaluate', {
          expression: 'document.title',
          returnByValue: true,
        });
        return t.result.value === 'READY';
      },
      ms,
      `${url} to be ready`,
    );
  }

  /** Evaluates `expression` (promises awaited) in the page; a crashed Chrome is restarted and retried once. */
  async eval(expression, ms = 120_000) {
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await this.#cdp.send(
          'Runtime.evaluate',
          { expression, awaitPromise: true, returnByValue: true },
          ms,
        );
        if (r.exceptionDetails) {
          throw new Error(
            `page error: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`,
          );
        }
        return r.result.value;
      } catch (e) {
        if (
          attempt ||
          this.#opts.restart === false ||
          !/closed|CDP|Target|Session/.test(String(e.message))
        ) {
          throw e;
        }
        this.restarts++;
        console.error('Chrome died: restarting it');
        await this.#kill();
        await this.load(this.#url);
      }
    }
  }

  /** A raw DevTools command on the page (a click, a key). */
  send(method, params) {
    return this.#cdp.send(method, params);
  }

  async close() {
    await this.#kill();
    rmSync(this.#profile, { recursive: true, force: true });
  }
}
