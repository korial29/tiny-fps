export const meta = {
  name: 'sculpt-loop',
  description: 'Fast maker (sonnet) fixes one 3D defect, a script gate checks the numbers, a critic (opus) judges the picture, loop until clean',
  whenToUse:
    'One sculpt or pose defect with measurable targets (pose-report --measure names), in a worktree prepared on a fixed base commit',
  phases: [
    { title: 'Preflight', detail: 'tools run, targets written, before measured' },
    { title: 'Loop', detail: 'maker, gate, critic; up to maxRounds (3), stop past maxOutput' },
  ],
}

// args: {
//   worktree: absolute path, branch already checked out on `base`;
//   base: the commit every render compares against (a sha, never "master": it moves);
//   scratch: absolute folder for scripts and targets (renders go to <worktree>/.shots/);
//   role: pose-report and shots target (xeno, marine, ...);
//   defect: the outcome and the anatomy, in words;
//   targets: { measureName: [target, tolerance] } for pose-report --measure --targets;
//   clearance: optional { 'a:b': min metres } part pairs (pose-report --clearance list) held over
//   every move, e.g. { 'chest:arm_l': 0.005 } so a pec stays out of the arm;
//   moves: pose-report moves that must stay clean (default idle, run);
//   cams: shots cameras, full views first (default sidefull,threeq,front);
//   identical: shots targets that must not change at all (default marine);
//   where: files to look at first;
//   maxRounds: default 3;
//   maxOutput: output tokens the loop may spend, default 35 000. The workflow sees output tokens
//   only; on the xeno runs of 2026-12-10 the context each agent re-reads made the total about
//   9 times that, so 35 000 holds a loop near 300 000 tokens in all (the user's cap that day).
// }
const A = args || {}
for (const k of ['worktree', 'base', 'scratch', 'role', 'defect', 'targets']) {
  if (!A[k]) throw new Error(`sculpt-loop: args.${k} is required`)
}
const MOVES = A.moves || ['idle', 'run']
const CAMS = A.cams || 'sidefull,threeq,front'
const IDENTICAL = A.identical || ['marine']
const MAX = A.maxRounds || 3
const CAP = A.maxOutput || 35000
const START = budget.spent()
const spent = () => budget.spent() - START
const NOTES = `${A.scratch}/maker-notes.md`
const TARGETS = `${A.scratch}/targets.json`
const CLEAR = `${A.scratch}/clearance.json`
const MOVE_CHECKS = MOVES.map(m => `\`npm run pose-report -- --role ${A.role} --move ${m}${A.clearance ? ` --targets ${CLEAR}` : ''}\``).join(', ')
const SHOTS = `npm run shots -- --target ${A.role} --cams ${CAMS} --ref ${A.base}`
const MEASURE = `npm run pose-report -- --role ${A.role} --measure --targets ${TARGETS}`

const SETUP = `Worktree ${A.worktree}: work only there. Its node_modules may link to the main checkout's: that is expected, use npm run / npx normally and never ls, rm or reinstall node_modules. Scratch files only in ${A.scratch}/. Run renders under caffeinate -dimsu. No push, no PR, no subagents, no lint or full suite.`

const PREFLIGHT = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    problem: { type: 'string', description: 'what failed, empty if ok' },
    before: { type: 'string', description: 'the measure lines of the target names, verbatim' },
  },
  required: ['ok', 'problem', 'before'],
}
const MAKER = {
  type: 'object',
  properties: {
    commit: { type: 'string', description: 'the new commit sha, or "none"' },
    sheet: { type: 'string', description: 'absolute path of the sheet.png you looked at' },
    notes: { type: 'string', description: 'what you changed and why, 60 words max' },
  },
  required: ['commit', 'sheet', 'notes'],
}
const GATE = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', description: 'every target OK, every move clean, every identical target 0 % changed' },
    failing: { type: 'array', items: { type: 'string' }, description: 'each FAIL line, out-of-range joint, contact off or changed render, verbatim' },
    measure: { type: 'string', description: 'the measure lines of the target names, verbatim' },
  },
  required: ['ok', 'failing', 'measure'],
}
const CRITIC = {
  type: 'object',
  properties: {
    clean: { type: 'boolean', description: 'nothing a player would notice is left' },
    defect: { type: 'string', description: 'the single worst visible defect and how to tell it is fixed; empty if clean' },
    reasoning: { type: 'string', description: '80 words max' },
  },
  required: ['clean', 'defect', 'reasoning'],
}

phase('Preflight')
const pre = await agent(
  `${SETUP}
Check the tools before a sculpt loop, change no source file:
1. Write ${TARGETS} with exactly this JSON: ${JSON.stringify(A.targets)}${A.clearance ? `\n   Write ${CLEAR} with exactly this JSON: ${JSON.stringify({ clearance: A.clearance })}` : ''}
2. Check that git HEAD in the worktree is ${A.base} (or descends from it) and the tree is clean.
3. Run \`${MEASURE}\` (a FAIL exit is expected now; a crash or an unknown measure is not).
4. Run ${MOVE_CHECKS} (a clearance FAIL is expected now; a crash or an unknown part is not).
5. Run \`${SHOTS}\` and check that its sheet.png exists under ${A.worktree}/.shots/.
ok=false with the problem if any step cannot run.`,
  { label: 'preflight', phase: 'Preflight', model: 'sonnet', effort: 'low', schema: PREFLIGHT },
)
if (!pre || !pre.ok) {
  log(`preflight failed: ${pre ? pre.problem : 'agent died'}`)
  return { stopped: 'preflight', pre }
}
log(`before:\n${pre.before}`)

phase('Loop')
const rounds = []
let todo = `Targets not met yet:\n${pre.before}`
for (let i = 1; i <= MAX; i++) {
  if (spent() > CAP) {
    log(`stopped before round ${i}: ${spent()} output tokens spent, cap ${CAP}`)
    return { done: false, stopped: 'budget', spent: spent(), rounds, before: pre.before }
  }
  const made = await agent(
    `${SETUP}
You are the MAKER in a fast loop: make one focused change, render once, look, commit, return. Do not polish; a gate checks the numbers and a critic judges the picture after you.
Read ${NOTES} first if it exists: what earlier makers learnt (files, functions, parameters, what failed). Before you return, append to it in 10 lines or less what the next maker needs, so it does not search the code again.
If you have no clear idea of the shape that would fix the defect, do not guess: return commit "none" with notes saying what reference or blockout you need.
Defect: ${A.defect}
Targets (pose-report --measure names, [target, tolerance]): ${JSON.stringify(A.targets)}. Check them with \`${MEASURE}\`.${A.clearance ? ` Part pairs that must stay apart over ${MOVES.join(', ')} (metres): ${JSON.stringify(A.clearance)}; check them with ${MOVE_CHECKS}.` : ''}
${A.where ? `Look first at: ${A.where}` : ''}
Render with \`${SHOTS}\` (never move a camera) and Read its sheet.png at full size before you commit.
History: ${JSON.stringify(rounds.map(r => ({ notes: r.made && r.made.notes, gate: r.gate && r.gate.failing, critic: r.verdict && r.verdict.defect })))}
Fix now: ${todo}`,
    { label: `maker ${i}`, phase: 'Loop', agentType: 'sculptor', model: 'sonnet', effort: 'medium', schema: MAKER },
  )
  if (!made || !made.commit || made.commit === 'none') {
    log(`maker ${i} made no commit: ${made ? made.notes : 'agent died'}`)
    rounds.push({ made })
    break
  }
  const gate = await agent(
    `${SETUP}
You are the GATE: run commands and copy their output, judge nothing, change no file.
1. \`${MEASURE}\`
2. ${MOVE_CHECKS}
3. ${IDENTICAL.map(t => `\`npm run shots -- --target ${t} --cams front --ref ${A.base}\``).join(', ')} (each prints "% changed").
ok=true only when every target says OK, every move says clean${A.clearance ? ', every clearance pair passes' : ''} and every render is 0.00 % changed.`,
    { label: `gate ${i}`, phase: 'Loop', model: 'sonnet', effort: 'low', schema: GATE },
  )
  if (!gate) {
    log(`gate ${i} died`)
    rounds.push({ made })
    break
  }
  log(`round ${i}: gate ${gate.ok ? 'OK' : `FAIL ${gate.failing.join('; ')}`}`)
  if (!gate.ok) {
    rounds.push({ made, gate })
    todo = `The gate failed; fix these first, keep what passes:\n${gate.failing.join('\n')}`
    continue
  }
  if (spent() > CAP) {
    log(`stopped after gate ${i}: ${spent()} output tokens spent, cap ${CAP}`)
    rounds.push({ made, gate })
    return { done: false, stopped: 'budget', spent: spent(), rounds, before: pre.before }
  }
  const verdict = await agent(
    `You are the CRITIC. Change no file, commit nothing. The numbers already pass a script gate; judge only what a script cannot: the picture.
Worktree ${A.worktree}, base ${A.base}. Defect being fixed: ${A.defect}
Maker's note: ${made.notes}
Read the sheet at full size: ${made.sheet} (left ${A.base}, right the branch). Crop with \`npm run shots -- --sheet-only <run dir> --crop torso|hands|head|feet\` (x,y,w,h fractions for other cameras) when a part is small; soles are on the feet and feet-side cameras. Look for: silhouettes that read wrong, volumes misplaced against human anatomy, seams, bare boxes, joints a body cannot do, anything a player would notice.
clean=true only when nothing a player would notice is left; else give the single worst defect and how to tell it is fixed.`,
    { label: `critic ${i}`, phase: 'Loop', agentType: 'sculptor', model: 'opus', effort: 'medium', schema: CRITIC },
  )
  rounds.push({ made, gate, verdict })
  if (!verdict) {
    log(`critic ${i} died`)
    break
  }
  log(`round ${i}: critic ${verdict.clean ? 'clean' : verdict.defect}`)
  if (verdict.clean) return { done: true, spent: spent(), rounds, before: pre.before, after: gate.measure }
  todo = verdict.defect
}
return { done: false, spent: spent(), rounds, before: pre.before }
