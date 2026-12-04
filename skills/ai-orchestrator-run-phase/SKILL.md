---
name: ai-orchestrator-run-phase
description: >-
  Run one phase of a vault project to hand-over as its orchestrator: identify
  the work as tasks, have workers implement them, have a worker from the other
  provider review each, and stop with only what the person must decide or
  check. Use when asked to run, drive or orchestrate a phase note.
---

# Run a phase

You orchestrate; workers do the work. Run one phase, then stop for the
person's review.

## Keep it concise

Agent output grows unless held back. Every note you write stays short:

- A task note is a title, a "done when" line, a status, and its log.
- A log row is a datetime (`YYYY-MM-DDTHH:mm`) and about three words.
- An unsettled point is one log row.
- The hand-over lists only what the person must decide or check.

The vault holds what the repository can't: why the work exists, phases,
options, methods, decisions waiting on the person, and progress. Never restate
what the code, its docs, or its history already say; link to it.

## Run

1. **Load.** Read the phase note and the notes it links, including its method.
   Read nothing else from the project's context.
2. **Identify work.** Follow the method the phase links. Without one, have one
   provider propose tasks from the phase and the repository, and the other
   challenge them. Write each task as a `project-task` note under the phase,
   status `Todo`.
3. **Implement.** Give each task to a worker, which follows the repository's
   own instructions and skills, and composes `codebase-consistency`,
   `code-quality-standard`, `test-strategy`, and `testing-standard`. Move the
   task to `Doing`.
4. **Review.** Give the work to a worker from the other provider, which checks
   it with the same skills, and move the task to `Review`. Findings send it
   back to `Doing` for the implementer. Repeat until the review passes. A
   round that makes no progress steps the model up; a point the two still
   dispute after a rebuttal goes to step 5.
5. **Close.** Move a passing task to `Done`. Record an unsettled point as one
   log row and keep it for the hand-over.
6. **Hand over.** Stop, and list only what the person must decide or check.

Add a log row whenever a task changes status or settles a decision.

## Workers and models

- Use the cheapest model likely to make progress; the skills and context help
  it succeed. Cheap rounds are fine while they move a task on. Choose from
  `references/models.md`.
- Step up only when a task stalls. Never use `claude-fable` or `gpt-astra`.
- The reviewer always comes from the other provider than the implementer.

## Skills

The person's skills are primitives that workers compose. A skill that asks a
person to decide has a replaceable gate: in this run, the reviewing worker
settles the decision, or it becomes an unsettled point for the hand-over.

## Hosts

Start workers, wait for them, and send them the next round through your host.
Read the reference for it in `references/`.
