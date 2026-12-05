# T3 Code

The host's tools come from its MCP server and may load late; find them by name
if they are not listed yet.

## Choose a worker

Call `orchestrator_capabilities` once per run. Use its provider ids, `codex`,
`claudeAgent` and `pi`, with their model ids and options. Never pick a
`claude-fable-*` or `*-astra` model.

## Start a worker

Call `delegate_task` with:

- `task`: a self-contained brief. The worker sees no history, so name the
  repository, the phase and task note paths, the method, the skills to
  compose, and the "done when" line.
- `target`: `providerInstanceId`, `model`, and any `options`, such as effort.
- `role`: `implementation` or `review`.
- `isolation`: leave it `shared` for one task at a time; use `worktree` when
  workers run in parallel and would edit the same checkout.

Keep the returned `taskId` and child thread id.

## Wait

Leave `mode` as `async`. The worker's completion wakes you; do not poll. Then
read its result with `task_status(taskId)`.

## Send the next round

1. **Implementer:** send the findings to the same worker with
   `t3_thread_send(threadId, message)`. Its thread keeps the earlier context,
   which saves tokens. A send to a finished thread starts a fresh task there
   and returns a new `taskId`; wait for it as above.
2. **Reviewer:** start a fresh `delegate_task` for each re-check. Its brief is
   the full review brief, the earlier findings, and the implementer's
   response.
3. **Stepped-up worker:** start a fresh `delegate_task` with the new model and
   effort. Its brief is the full brief, the open findings, and the
   implementer's response to them.

## Stop a worker

Cancel a worker you no longer need with `task_cancel(taskId)`.
