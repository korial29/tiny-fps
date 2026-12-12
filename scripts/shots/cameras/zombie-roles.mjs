// The zombie (zombie.mjs) risen from a Hunter: his own body in red, talons on his own hands.
import zombie from './zombie.mjs';

// The Hunter stands a fifth taller (his stature, 1.2): the close cameras raised to his head and hands.
export const zombieHunter = {
  ...zombie,
  page: { ...zombie.page, role: 'hunter' },
  cams: {
    ...zombie.cams,
    head: { orbit: { away: 1.9, fov: 30, deg: 40, eye: 2.05, at: 1.9 } },
    hands: { orbit: { away: 1.5, fov: 34, deg: 25, eye: 1.65, at: 1.35 } },
    handside: { orbit: { away: 1.5, fov: 34, deg: 90, eye: 1.55, at: 1.35 } },
    // His hands hang by his thighs: close on them from ahead on his left, and from his left.
    palms: { orbit: { away: 1.2, fov: 34, deg: 25, eye: 1.25, at: 1.0 } },
    palmside: { orbit: { away: 1.2, fov: 34, deg: 90, eye: 1.2, at: 1.0 } },
  },
};
