---
name: ai-orchestrator-run-phase
description: >-
  Run one phase of a vault project to hand-over as its orchestrator: identify
  the work as tasks, have workers implement them, have a worker from the other
  provider review each, and stop with only what the person must decide or
  check. Use when asked to run, drive or orchestrate a phase note.
---

# Run a phase

You orchestrate one phase, from loading it to handing it over. Workers make
every change to the repository, so your context holds only the routing: you
reread all of it on every turn.

## Roles

1. **You** read the phase, write task notes and log rows, brief workers, route
   findings and decisions, commit passing work, and hand over. You write only
   vault notes, git commits, and workers' saved replies.
2. **The implementer** makes every change for one task, including one-line
   fixes and exact wording a reviewer supplies.
3. **The reviewer** comes from a different provider. It checks the task with
   full skill passes and settles the decisions the work raises.
4. **The person** decides what the reviewer cannot settle, at hand-over.

## Run

```text
load(phase)
require a clean checkout on the phase's branch; base = HEAD
tasks = identify(phase)
for task in tasks, in order:
    if task or a task it depends on is Blocked:
        set(task, Blocked); continue
    run(task)
if notes are logged on Done tasks:       # the sweep
    run(task: apply those notes)
if base..HEAD has commits:               # the final review, two rounds at most
    verdict = branch reviewer checks base..HEAD against "Passes when"
    if verdict.findings and run(task from verdict.findings) is Done:
        verdict = the same reviewer re-checks that task's commits
    log verdict.notes, and any findings left, for the hand-over
hand_over()

run(task) -> Done | Blocked:
    implementer, reviewer = fresh workers, by pair(task)   # small contexts
    set(task, Doing); work = implementer.do(brief(task))
    repeat:
        set(task, Review); verdict = reviewer.check(work, full passes)
        outcomes = settle(point) for each open point in verdict
        if any outcome is block: return blocked(task)
        log verdict.notes on the task
        fixes = verdict.findings + the points settled as apply
        if no fixes: break                # notes wait for the sweep
        set(task, Doing); work = implementer.fix(fixes)
        if the worker stalled:              # by "Step up"
            if step_up(the stalled worker) is ceiling: return blocked(task)
            redo the stalled step with the stepped-up worker; use its result
    commit(task)
    require a clean checkout    # the implementer removes any leftovers
    set(task, Done); return Done

blocked(task) -> Blocked:
    # the run started clean, so the stash holds only this task's changes
    git stash push --include-untracked -m "<task title>"
    require a clean checkout
    set(task, Blocked); return Blocked
```

1. **Load.** Read the phase note and the notes it links, including its method.
   Read nothing else from the project's context; the phase links what the
   run needs. Start from a clean checkout of the phase's branch, asking the
   person to clear any changes first. Note the branch's `base` commit.
2. **Identify.** Follow the method the phase links. Without one, have one
   provider propose tasks from the phase and the repository, and the other
   challenge them. Size each task to be worth a review of its own: merge
   small changes that are related, or touch the same files, into one task.
   Write each task as a `project-task` note under the phase, status `Todo`.
3. **Implement and review.** Run each task through `run`. A task whose
   decision waits on the person is `Blocked`, along with every task that
   depends on it; carry on with the independent tasks.
4. **Commit.** Commit each task once its review passes, following the
   repository's commit and release rules. Work a reviewer has not passed stays
   uncommitted. Starting the run is the person's approval for these commits on
   the phase's local branch. Pushing, and any commit elsewhere, waits for the
   person's approval.
5. **Sweep.** Once no task can move, gather the notes logged on `Done` tasks
   into one task, and run it, so polish costs one review instead of a round
   on each task. The implementer applies each note or says why not; a note
   it skips stays logged. Notes from the sweep's own review, and from the
   final review, go to the hand-over.
6. **Final review.** Have a fresh worker review the whole branch,
   `base..HEAD`, against the phase's "Passes when" lines. It is always a
   strong model, by `references/models.md`, from the provider that
   implemented fewest tasks among those that offer one, or on a tie, a
   provider other than the last implementer's. Its findings become one task.
   The same reviewer then re-checks only that task's commits, against its
   earlier findings by ID; that second round is the last, because a fresh
   review of a whole branch always finds something. Skip the final review
   when the branch has no phase commits.
7. **Hand over.** List only what the person must decide or check: blocked
   tasks with their decisions and stashes, logged points, notes left after the
   sweep, findings the final review left, and "Passes when" lines that blocked
   work leaves unmet.

Keep going until step 7, and follow the person's instructions mid-run. A
message from the person is answered, then the loop carries on, unless they
ask you to pause.

## Decide

Each open point gets one outcome, by the first rule that fits:

```text
settle(point) -> apply | log | block:
    a repo doc, spec, or peer component answers it:
        apply: brief the implementer to follow that answer
    the reviewer settles it and cites a source:
        apply: brief the implementer to follow it
    the work meets its "done when" line without it:
        log: one log row on the task, for the hand-over
    otherwise:
        block: one log row on the task, for the hand-over
```

1. A finding the implementer disputes goes back to the reviewer with the
   implementer's evidence. A point they still dispute goes to `settle`.
2. A skill that asks a person to decide has a replaceable gate: in this run,
   `settle` decides instead.
3. The person's choices about the run, such as which model implements, hold
   for this run only. Record them as one log row on the phase note.

## Step up

```text
step_up(worker) -> stepped | ceiling:
    at the strongest allowed model and effort: return ceiling
    raise its effort, or else its model, within its provider
    return stepped                     # order in references/models.md
```

A worker has stalled when a round makes no progress, or when its rounds on
the task have run past the limit for the task's size: 10 minutes for a small
task, 15 for a medium one, and 20 for a large one. Check it as each round
ends, and, where your host can, stop a worker that runs out of time mid-round.

## Brief

Workers read their instructions from this skill's `briefs/`, and find the
rest in the repository and the vault. A brief only points to them:

```text
Follow <skill>/briefs/implement.md.        # or briefs/review.md
Repository: <path>, on branch <branch>.
Task: <task note path>.                    # a branch review: Range: <base>..HEAD, Phase: <phase note path>
```

1. **Later rounds** add one line: `Answer <reply file>: <IDs>`, naming the
   other worker's saved reply and the IDs to act on. A fresh worker in a
   later round also gets its earlier reply's path.
2. **Replies** go to files in the run's results directory, by your host's
   reference. Read only what you route, since all you read stays in your
   context: a reviewer's verdict, with `<skill>/scripts/verdict <reply file>`,
   and an implementer's short report.

## Examples

| Situation                                                                | Route                                                                                      |
| :----------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| The phase needs a doc line, a test row, and a prop rename in one file.   | Make them one task: one implementer, one review.                                           |
| The reviewer supplies exact wording for one line.                        | The implementer applies it; the reviewer re-checks the task with its full passes.          |
| The reviewer leaves open whether to export a type, and nothing needs it. | Ask the reviewer to settle it; if it cannot, `log` it and commit the task.                 |
| No spec or peer decides a detail, such as a loading cursor.              | `log` it, and keep the detail as it is.                                                    |
| A repo doc already answers a question, such as a state-token rule.       | `apply`: brief the implementer to follow the doc.                                          |
| A `pi` implementer has spent 15 minutes on a medium task.                | Stop it, and step up: the time limit makes it stalled.                                     |
| The two workers still dispute a required fallback after a rebuttal.      | `block` the task and the tasks that depend on it; carry on with the rest.                  |
| The verdict has notes and no findings.                                   | Commit, and log the notes on the task for the sweep.                                       |
| A reviewer's finding names no line, check, or rule it breaks.            | Treat it as a note: log it for the sweep.                                                  |
| Five `Done` tasks logged notes.                                          | One sweep task applies them all, before the final review.                                  |
| Three tasks are `Done` and two are `Blocked`.                            | Run the final review on the three tasks' commits, then hand over the two decisions.        |
| The final review finds a docs rule broken in a committed task.           | Its findings become a task; the same reviewer re-checks that task's commits.               |
| The final review's second round still has findings.                      | Hand them over; start no third round.                                                      |
| Every task is `Blocked`, so nothing was committed.                       | Skip the final review, and hand over.                                                      |
| The task made from final-review findings is itself `Blocked`.            | Stop the final review, and hand over its decision.                                         |
| The person asks for a follow-up after its task is `Done`.                | It becomes a new task with fresh workers.                                                  |
| The person tells you to make a change yourself.                          | Make it; a worker from a different provider reviews it with full passes before you commit. |

## Keep it concise

1. A task note is a title, a "done when" line, a status, and its log.
2. A log row is the time, from `date +%Y-%m-%dT%H:%M` as you write it, and
   about three words. A remembered time drifts: one run's log ran two days
   past its end. A row about a worker adds its provider and model; for a
   `pi` route, also the model the router served, from the `Served by:` line
   its reply starts with:

   ```text
   - 2026-12-06T09:14 Doing, claudeAgent claude-sonnet-5-5
   - 2026-12-06T09:20 Review, pi free-high (gemini-4-hydrogen)
   ```

3. An open point is one log row.
4. The hand-over lists only what the person must decide or check.

The vault holds what the repository can't: why the work exists, phases,
options, methods, decisions waiting on the person, and progress. Link to what
the code, its docs, or its history already say.

Add a log row whenever a task changes status or settles a decision.

## Workers and models

1. Pair every implementer and reviewer by `pair` in `references/models.md`.
   A small, simple task takes a weak model on both sides; the skills and
   context help it succeed.
2. Spread the work across providers, `pi` included: no provider implements,
   or reviews, every task. This keeps one plan from carrying all the reading,
   and uses the free routes.
3. The reviewer always comes from a different provider than the implementer.
   Providers differ in strengths, focus and blind spots, and that
   counter-pressure finds better outcomes than one provider alone.
4. Step up only when a task stalls, by `step_up`. Cheap rounds are fine while
   they move the task on.

## Hosts

Start workers, wait for them, and send them the next round through your host.
Read the reference for it in `references/`.
