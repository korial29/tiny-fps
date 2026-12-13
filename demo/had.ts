/**
 * What an eager glob of one file found, if the tree has it: the shots and perf pages are copied over
 * older trees as the reference (scripts/shots/ref.mjs), where a missing import would fail the build.
 */
export const had = <T>(found: Record<string, T>): Partial<T> => Object.values(found)[0] ?? {};
