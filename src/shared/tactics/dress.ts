// A fighter's class and trait, which go with his squad's kind (the user, 2026-12-24). No DOM.
import type { PlayerInfo, Trait } from '../types';

/** `info` of class `role`, with `trait` alone: his old one is gone. */
export const dressed = (
  { trait: _, ...info }: PlayerInfo,
  role: number | undefined,
  trait?: Trait,
): PlayerInfo => ({ ...info, role, ...(trait ? { trait } : {}) });
