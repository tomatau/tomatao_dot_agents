---
name: track-vault-phase
description: >-
  Track a vault project's phase while a run works it: give the run the phase
  as its epic, tasks, and log, and keep the project's board in step as tasks
  move. Use alongside a run skill when asked to run, drive or track a phase
  note.
---

# Track a phase

You give a run a vault phase as its input, and keep the project's board in
step with the run's events. The run decides how the work gets done; this
skill says only where things live and which status each event sets.

Notes live under `projects/<project>/` in the vault. Change them with the
`obsidian` CLI, which needs the app running; if it can't reach the app, edit
the files yourself.

## Input

- **Epic:** the phase. Its context is links to the phase note, its method,
  and the project note, so workers read the why where it is kept.
- **Tasks:** the task notes in `tasks/` whose `phase` links this phase, and
  whose status is `Todo`, `Doing`, `Review`, or `Blocked`, so a resumed run
  picks up where the last one stopped.
- **Log:** each task note's `## Log` section. Rows go in with
  `obsidian append path=<task note> heading=Log content=<row>`. On a note
  with no Log heading, it prints `Error: Heading "Log" not found` yet exits
  0, so read its output, and append `## Log` first.
- **Decisions:** the phase note's `## Decisions` section. Append each settled
  decision immediately as a one-line bullet with
  `obsidian append path=<phase note> heading=Decisions content=<row>`,
  creating `## Decisions` first if it is missing. Read `## Decisions` back
  after compaction and before listing open questions, so settled answers are
  never re-asked.

## Statuses

Whoever coordinates the run sets each status with
`obsidian property:set path=<note> name=status value=<status>`, and logs a
row for each change. One writer per property keeps the vault's sync free of
conflicts; workers only append log rows, which never conflict.

| When                      | Note  | Status    |
| :------------------------ | :---- | :-------- |
| The run starts            | phase | `Doing`   |
| A task is assigned        | task  | `Doing`   |
| Its implementer reports   | task  | `Review`  |
| It is blocked             | task  | `Blocked` |
| It merges                 | task  | `Done`    |

For example, when the implementer of "Port link tests" reports:

```sh
obsidian property:set path="projects/maratus/tasks/Port link tests.md" name=status value=Review
obsidian append path="projects/maratus/tasks/Port link tests.md" heading=Log content="- 2026-12-10T22:50 lead: implemented, to review"
```

Leave the phase's own status to the person, since they decide when it passes.
