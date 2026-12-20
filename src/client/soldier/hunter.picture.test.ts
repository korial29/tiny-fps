import { describe, expect, it } from 'vitest';
import { hunterPictureSteps, hunterSteps } from './hunter';

describe('the Hunter’s picture steps', () => {
  it('build his near pieces, repeater and harpoon, not the creature husks his kills leave', () => {
    const picture = hunterPictureSteps();
    const all = hunterSteps();
    // Near pieces, repeater, harpoon and the mark that they are built.
    expect(picture).toHaveLength(4);
    // The full warm-up adds the far pieces, 4 trunk and 4 husk levels.
    expect(all.length).toBeGreaterThanOrEqual(picture.length + 8);
  });
});
