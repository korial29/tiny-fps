// A bell curve, the bump the sculpted surfaces are carved with (the head, the armour's shells, the
// hair's): designed from skin/head.ts bell(), copied in armor/shell.ts and hair/shells.ts, whose
// operation order it keeps.

/** A bell `s` wide at `a` from its middle: 1 there, 1 / e at `s`, falling to 0. */
export const bell = (a: number, s: number) => Math.exp(-((a / s) ** 2));
