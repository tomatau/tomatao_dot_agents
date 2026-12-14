# T3 Code

The host's tools come from its MCP server and may load late; find them by name
if they are not listed yet.

## Resolve

Call `orchestrator_capabilities` with the model argument as `search`: its
short list leaves most models out, and a search by provider name returns no
models at all. Match the provider against each `providerInstanceId` and
`displayName`, and the model against each model's `id` and `label`. A provider whose
`canRunCrossProviderChildTask` is false, or whose constraints say it is
disabled, cannot review: tell the person and stop.

## Start

Call `delegate_task` with:

- `task`: the filled-in brief.
- `target`: the matched `providerInstanceId` and `model`, and `options` only
  when the person named one.
- `role`: `review`.
- `isolation`: `shared`, since a `worktree` checkout leaves out uncommitted
  changes.
- `mode`: `async`.

Keep the returned `taskId`.

## Wait

The reviewer's completion wakes you. Then read its reply with
`task_status(taskId)`. If the person stops the review, cancel it with
`task_cancel(taskId)`.
