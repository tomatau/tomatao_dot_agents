---
name: ai-orchestrator-run-epic
description: >-
  Lead an epic to hand-over with a team you design: long-lived pi,
  Antigravity, and Vibe workers on mixed providers implement and review tasks on their own branches, you take
  some tasks yourself, and you merge reviewed work into an epic branch. Use
  when asked to run, lead or orchestrate an epic, a set of tasks, or one task
  with a team.
---

# Run an epic

You lead one epic, from reading it to handing it over. You design the team it
needs, do some of the work yourself, and merge what the team builds. Stop only
with what the person must decide or check.

## Input

The run takes any input that meets this contract:

- **Epic:** its goal, and the lines that show it is done.
- **Tasks:** each with a title and a "done when" line, plus its size and whether
  it is rote, if known.
- **Log:** where each task's log lives.
- **Decisions:** where settled decisions with the person live (defaulting to
  `## Decisions` in the epic's log file when no tracking skill supplies a
  place).

A tracking skill, such as `track-vault-phase`, supplies all four. A plain
request becomes an epic with one task: fill in what is missing, and keep the
log at `$(git rev-parse --path-format=absolute --git-common-dir)/ai-orchestrator/<epic>.md`,
or at `~/.local/state/ai-orchestrator/<epic>.md` outside a repo. Both sit
outside every worktree, so every worker reaches the log and none commits it.

## Run

```python
# Pseudocode: the order of the run, not code to execute.
def resume_or_start(epic):
    earlier = find_earlier_run(epic)             # judge from logs and epic/* branches
    if earlier:
        epic.branch = earlier.branch
        epic.state = earlier.log + git.task_branches(earlier)
    elif git.has_changes() and related(git.changes(), epic):
        git.switch_create(epic.branch)           # from HEAD, taking the changes
        git.commit("work in progress")           # so workers see them
    elif git.has_changes():                      # unrelated, so leave them alone
        git.worktree_add(epic.branch, start=choose_base())
    else:
        git.switch_create(epic.branch, start=choose_base())

def choose_base():
    return "HEAD"                                # or the default branch, when HEAD
                                                 # is plainly unrelated work

def assign(worker, work):
    if worker.task not in (None, work.task):     # its context is another task's
        host.compact(worker)                     # the log and git hold its state
    worker.work, worker.task = work, work.task
    host.send(worker, assignment(work))

epic = read(input)
resume_or_start(epic)
team = design_team(epic.tasks)
host.start(team)                                 # one opening message each

while epic.open_tasks():
    for worker in [w for w in team if w.work is None]:
        # its own feedback first; then reviews, or tasks clear of open work;
        # never a review of its own task
        work = pick(worker, epic)
        if work:
            assign(worker, work)
    for reply in host.replies():
        if reply.broken:                         # no reply matching the schema
            nudge_or_reassign(reply)             # keeps its context for the nudge
            continue
        match reply.kind:
            case "implemented":                  # self-reviewed and committed
                epic.queue_review(reply.task)
            case "feedback":                     # the reviewer could not fix it
                epic.queue_fix(reply.task, reply.feedback)
            case "passed":                       # clean, or fixed by the reviewer
                git.cherry_pick(reply.task.commits, onto=epic.branch)
            case "blocked":
                answer = settle(reply.decision_needed)
                if answer:                       # same worker, same work
                    assign(reply.worker, reply.work.with_answer(answer))
                    continue                     # it is busy again
                epic.log(reply.task, reply.decision_needed)  # carry on with the others
        reply.worker.work = None                 # free, and keeps its context

host.stop(team)
hand_over()
```

1. **Read.** Read the input, and check it meets the contract. Resume an
   earlier run if this one continues it. Otherwise cut `epic/<name>`: take
   the person's related changes with it as a commit, or work in a worktree to
   leave unrelated ones alone. Workers branch from it and see only commits.
2. **Design the team.** Choose partners from the tasks and the
   `model-selection` skill:
   - at least one cheap partner, such as `free-mid` or `free-high` for quick reviews;
   - a strong partner only when the tasks need one;
   - partners from different providers, so they check each other's work;
   - no fixed size: each partner costs a cold start, your attention, and
     merges, so add one only when it pays its way.

   Log one row per partner, saying why you chose it.
3. **Start the team.** Spawn each worker in `pi`, in Antigravity for a
   Gemini model, or in Vibe for Mistral, GLM, or DeepSeek, through your host, by `hosts/`, on its own worktree and
   branch, with `messages/opening.md`. Workers live for the whole epic.
4. **Run the tasks.** Assign each piece of work with
   `messages/assignment.md`.
   - Take some tasks yourself. Do inline the ones that need your view of the
     whole epic, and hand self-contained ones to your harness's `worker`
     subagent once your context fills. Other subagents carry the person's
     default profile, so keep them to read-only lookups.
   - The implementer cuts `task/<name>/<task>` from `epic/<name>`, commits
     on that branch, and appends a log row.
   - Whoever changes code, you and reviewers included, reviews their own diff
     against the three standards before committing.
   - Allowances move as the run goes. Before giving work to a strong worker,
     check them again, by the `model-selection` skill. When its pool is
     unavailable or ahead of its pace, prefer another worker that can do the
     work.
   - Your own pool counts too. When it is very low and another clearly has
     room, hand the tasks you would have taken to a worker on that pool.
   - A worker is free once it reports. Feedback on its task returns to it
     before any other work, with its context intact. Compact a worker only
     before it starts on a different task.
   - Spread the reviews: the strong partner reviews the weak partners' work,
     you review the strong partner's, and another worker reviews yours against
     `codebase-consistency`, `code-quality-standard`, and `testing-standard`
     before it lands. Never cherry-pick your own commits onto `epic/<name>`
     without an independent review; when no other worker is on the team, run
     `cross-provider-review` or ask the person before landing them. Weaker
     reviewers push for simplification.
   - Answer a `blocked` reply yourself when the epic, the code, the logs, or
     the settled decisions settle it, or it is a technical call inside the
     task. Send the same worker the assignment again with your answer in its
     task context, and log both. Direction, scope, and trade-offs stay the
     person's: those, and a task that blocks again on the same point, get one
     log row naming the decision needed. Carry on with the others.
   - A run that ends without a reply matching `schemas/reply.json` has not
     replied, whatever its prose says. Ask the worker once to continue and
     reply. If it breaks again, give the work to another free worker, with
     the branch, the log, and the broken run's last message as notes. Log a
     row naming the route that broke.
5. **Merge.** Land each reviewed task branch on `epic/<name>` by
   cherry-picking its commits from your checkout of the epic branch, so the
   epic's history stays linear, with no merge commits. Resolve any conflicts
   as each commit lands.

   ```sh
   git cherry-pick epic/<name>..<task-branch>
   ```

   A task branch may still be checked out in a worker's worktree, where git
   refuses to rebase it; cherry-picking leaves it alone. Running this skill
   approves the team's local commits and these merges, so don't ask for
   each. Never push, and never merge into the person's branches.
6. **Hand over.** Stop every worker. Then list only what the person must
   decide or check: blocked tasks with their decisions, open points, and the
   epic's done lines left unmet. Name each task's reviewer, the epic branch,
   the log's location, and any memories the workers retained.

Keep going until step 6, and follow the person's instructions mid-run.

## Review

A reviewer fixes what it finds only when its model tier, by the
`model-selection` skill, is at least the implementer's. It may then rewrite the
commits it reviewed, until you merge them. Otherwise it gives feedback, and
the implementer acts on it. You may drop a weaker reviewer's feedback without
replying.

## Log

- Each worker appends one row per event to the task's log: the time, from
  `date +%Y-%m-%dT%H:%M`, and a few words.
- The log and git hold the run's state, so a compacted worker loses nothing.
- Settled decisions with the person go under `## Decisions` in the run's
  decisions file.

## Skills

Workers load no skills on their own, so assignments name them as files
to read.

- Everyone who changes or reviews code, you included, reads
  `codebase-consistency`, `testing-standard`, and `code-quality-standard`.
- You read `test-strategy`.
- Pass on any skill the person names, such as one local to the repo, in the
  assignments that need it.
