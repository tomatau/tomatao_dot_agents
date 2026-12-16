# Rex

You run in a Rex pane. Each worker runs headless, one round at a time, in a
fixed pane beside yours called a slot, labelled with the slot's name: one
slot per worker that runs at once, plus one per reviewer. The `slots_start`
action in your Rex config starts rounds, and `rex wait` waits for them. Pass
your pane to every command, as below, and build the action's JSON with
`jq -n` so briefs need no quoting.

## Choose a worker

Workers are Claude Code (`claude`), Codex (`codex`) or pi (`pi`). Choose the
model from `references/models.md`; pi's are `model-router/<route>`. Never pick a `claude-fable-*` or `*-astra` model.

A worker may edit files without asking. For Claude Code and Codex, any other
command, such as a test run, works only where the repository's own settings
allow it; a round that was refused one says so in its reply. pi asks for
nothing: it runs any command.

## Isolate parallel work

One task at a time runs in the repository's checkout. Workers that run at
once and would edit the same checkout each get a git worktree on the task's
own branch; pass it as the round's `cwd`. Keep the branches for the
hand-over.

## Start a worker

Write the brief by the skill's "Brief" section. Then start a round in the
worker's slot, with its command:

- **Claude Code:** make the session id yourself with `uuidgen`, lowercased,
  and keep it.

  ```json
  ["claude", "-p", "--model", "<model>", "--permission-mode", "acceptEdits",
   "--session-id", "<uuid>", "<brief>"]
  ```

- **Codex:** keep a results directory for the run, and name each round's
  reply file in it.

  ```json
  ["codex", "exec", "-m", "<model>", "-s", "workspace-write",
   "-o", "<results>/<task>-<round>.md", "<brief>"]
  ```

  Keep the `session id:` the round prints in its header.

- **pi:** make the session id yourself with `uuidgen`, lowercased, and keep
  it.

  ```json
  ["pi", "-p", "--model", "model-router/<route>", "--session-id", "<uuid>",
   "<brief>"]
  ```

The first round in a slot makes it. `slots_start` starts nothing if an
entry is malformed, its `cwd` is missing, or its slot is still running.

## Run a round

Run each round as one background shell command that starts the worker,
waits for it, and saves its reply. Its exit wakes you; do not poll.

```sh
rex do -s "$REX_BLOCK" -b "$REX_BLOCK" slots_start --args "$(
  jq -nc --arg cwd "$repo" --arg brief "$brief" \
    '{slots: [{name: "worker-1", cwd: $cwd, command: [...]}]}'
)" && {
  rex wait worker-1 -s "$REX_BLOCK" --for 1800s --json
  rex capture -b worker-1 -s "$REX_BLOCK" --trim --unwrap \
    > "$results/<task>-<round>.md"
}
```

- **Claude Code's and pi's replies** are the slot's pane text, after any
  warnings, so the capture saves it, even when the worker failed.
  `--unwrap` joins the lines the pane wrapped, so the verdict's JSON stays
  whole.
- **Codex's reply** is its `-o` file already; leave out the capture.
- The wait's `--for` is the time left of the task's time limit. It prints
  `{"exit_code": …}` once the worker exits. After that time it prints only
  `wait timed out` and leaves the worker running: stop it, by "Stop a
  worker".

Rounds that begin together start in one `slots_start` call, since separate
calls run at once and could each open a column of slots; wait for each in
its own background command.

## Send the next round

Resume the same session, so the worker keeps its earlier context, with a
round in the same slot:

- **Claude Code:** the start command with `--resume <uuid>` in place of
  `--session-id <uuid>`, and the findings in place of the brief.
- **pi:** the start command again, with the findings in place of the brief;
  the same `--session-id` resumes the session.
- **Codex:**

  ```json
  ["codex", "exec", "resume", "-m", "<model>",
   "-c", "sandbox_mode=\"workspace-write\"",
   "-o", "<results>/<task>-<round>.md", "<session id>", "<findings>"]
  ```

## Stop a worker

Interrupt its round with `rex send-key -b worker-1 -s "$REX_BLOCK" ctrl+c`.
Its wait then prints `exit_code` -1.
