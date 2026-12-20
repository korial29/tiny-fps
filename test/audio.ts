// A fake Web Audio context for the sound's tests (src/client/sfx/audio.test.ts, radio.test.ts):
// just enough of the graph to read back what was connected, at which gain, and when it started.
import { vi } from 'vitest';

export interface Node {
  to?: Node;
  gain: {
    value: number;
    setTargetAtTime: ReturnType<typeof vi.fn>;
    setValueAtTime: ReturnType<typeof vi.fn>;
  };
  pan: { value: number };
  /** A panner's place round the listener, and its model. */
  pos?: number[];
  panningModel?: string;
  refDistance?: number;
  maxDistance?: number;
  playbackRate: { value: number; setTargetAtTime: ReturnType<typeof vi.fn> };
  buffer?: { length: number };
  loop?: boolean;
  started: number;
  /** The arguments of the last start: when, and for a line its offset and length. */
  args?: number[];
  stopped: number;
  onended?: () => void;
}

/** Just enough of Web Audio to read back the graph: each connect returns its target, as the real one. */
export class FakeContext {
  static all: FakeContext[] = [];
  currentTime = 3;
  destination = {} as Node;
  /** In the order they are made: the limiter's, the door, the master, the music, the theme. */
  gains: Node[] = [];
  sources: Node[] = [];
  buffers: { length: number; rate: number }[] = [];
  resumed = 0;
  closed = 0;
  constructor() {
    FakeContext.all.push(this);
  }
  private node(): Node {
    const n: Node = {
      gain: { value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn() },
      pan: { value: 0 },
      playbackRate: { value: 1, setTargetAtTime: vi.fn() },
      started: 0,
      stopped: 0,
    };
    return Object.assign(n, {
      connect: (to: Node) => (n.to = to),
      start: (...args: number[]) => (n.started++, (n.args = args)),
      stop: () => n.stopped++,
    });
  }
  createGain() {
    const n = this.node();
    this.gains.push(n);
    return n;
  }
  createStereoPanner = () => this.node();
  createPanner = () =>
    Object.assign(this.node(), {
      setPosition(this: Node, ...pos: number[]) {
        this.pos = pos;
      },
    });
  createBiquadFilter = () => Object.assign(this.node(), { type: '', frequency: { value: 0 } });
  createDynamicsCompressor = () =>
    Object.assign(this.node(), {
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
    });
  createWaveShaper = () => Object.assign(this.node(), { curve: null as Float32Array | null });
  createBufferSource() {
    const n = this.node();
    this.sources.push(n);
    return n;
  }
  createBuffer(_: number, length: number, rate: number) {
    this.buffers.push({ length, rate });
    return { length, getChannelData: () => ({ set: () => {} }) };
  }
  /** Decodes a sprite whose text is 'ok' (as base64) and fails any other. */
  decodeAudioData = (b: ArrayBuffer) =>
    new TextDecoder().decode(b) == 'ok'
      ? Promise.resolve({ length: 999 })
      : Promise.reject(new Error('no'));
  resume = () => (this.resumed++, Promise.resolve());
  close = () => (this.closed++, Promise.resolve());
}

export const fake = () => FakeContext.all.at(-1)!;
export const install = () => {
  FakeContext.all = [];
  vi.stubGlobal('AudioContext', FakeContext);
};
