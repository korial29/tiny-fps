// SessionStart hook (after /clear or a compaction): inject the follow-up prompt
// the previous context left in .claude/handoff.md, then delete it so it runs
// once. The agent cannot run /clear itself; this lets the user type /clear
// alone instead of pasting the prompt, and a compaction picks it up when the
// /clear was forgotten.
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const file = join(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), '.claude', 'handoff.md');

if (!existsSync(file)) {
  process.stdout.write('{}');
} else {
  const prompt = readFileSync(file, 'utf8').trim();
  rmSync(file);
  process.stdout.write(
    JSON.stringify({
      systemMessage: 'Handoff loaded from .claude/handoff.md',
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: `Follow-up left by the previous context (.claude/handoff.md). Resume this work:\n\n${prompt}`,
      },
    }),
  );
}
