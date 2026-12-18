// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pixelsOf } from './comm';
import { createHud } from './create';
import { COMM } from './format';

describe('the radio screen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reads no pixels back in the frame of a line: the face was read once, when it was drawn', () => {
    // Seraphfall's monkey run (seed 1, 2026-12-18): getImageData in comm() waited 18 to 20 ms on the GPU.
    const read = vi.fn(() => ({ data: new Uint8ClampedArray(COMM * COMM * 4) }));
    const pen = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      getImageData: read,
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const hud = createHud(document.createElement('div'));
    const face = document.createElement('canvas');
    face.width = face.height = COMM;
    const px = pixelsOf(face);
    expect(pen.drawImage).toHaveBeenCalledExactlyOnceWith(face, 0, 0, COMM, COMM);
    expect(read).toHaveBeenCalledOnce();
    expect(pixelsOf(face)).toBe(px);
    hud.comm('Ann', 1, 1, face);
    hud.comm('Ann', 1, 1, face);
    hud.comm('Bob', 0, 1);
    expect(read).toHaveBeenCalledOnce();
    // The screen opened on static at once, each time.
    expect(pen.putImageData).toHaveBeenCalledTimes(3);
  });
});
