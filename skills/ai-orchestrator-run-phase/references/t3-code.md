# T3 Code

The host's tools come from its MCP server and may load late; find them by name
if they are not listed yet.

## Choose a worker

Call `orchestrator_capabilities` once per run. Use its provider ids, `codex`,
`claudeAgent` and `pi`, with their model ids and options. Never pick a
`claude-fable-*` or `*-astra` model.

## Start a worker

Call `delegate_task` with:

- `task`: the brief, by the skill's "Brief" section.
- `target`: `providerInstanceId`, `model`, and any `options`, such as effort.
- `role`: `implementation` or `review`.
- `isolation`: leave it `shared` for one task at a time; use `worktree` when
  workers run in parallel and would edit the same checkout.

Keep the returned `taskId` and child thread id.

## Wait

Leave `mode` as `async`. The worker's completion wakes you; do not poll. Then
read its result with `task_status(taskId)`, and save it to a file in the
run's results directory, so the next worker reads it by path.

T3 wakes you only when a round ends, and cannot time a running worker out,
so check the task's time limit then: a worker past it has stalled, and the
next round goes to a stepped-up worker.

## Send the next round

1. **Implementer:** send the findings to the same worker with
   `t3_thread_send(threadId, message)`. Its thread keeps the earlier context,
   which saves tokens. A send to a finished thread starts a fresh task there
   and returns a new `taskId`; wait for it as above.
2. **Reviewer:** start a fresh `delegate_task` for each re-check. Its brief
   names its earlier reply and the implementer's, by path.
3. **Stepped-up worker:** start a fresh `delegate_task` with the new model and
   effort. Its brief names the open findings' reply and the implementer's
   response, by path.

## Stop a worker

Cancel a worker you no longer need with `task_cancel(taskId)`.
