# Rex

You run in a Rex pane. Each worker runs headless, one round at a time, in a
fixed pane beside yours called a slot, labelled with the slot's name: one
slot per worker that runs at once, plus one per reviewer. Two scripts in this
skill's `scripts/rex/` do the Rex work; below, `$skill` is this skill's
directory. Run them with `rex do <script> --args '<json>'`, and build the JSON
with `jq -n` so briefs need no quoting.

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

The first round in a slot makes it. `slots-start.lua` starts nothing if an
entry is malformed, its `cwd` is missing, or its slot is still running.

## Run a round

Run each round as one background shell command that starts the worker,
waits for it, and saves its reply. Its exit wakes you; do not poll.

```sh
rex do "$skill/scripts/rex/slots-start.lua" --args "$(
  jq -nc --arg cwd "$repo" --arg brief "$brief" \
    '{slots: [{name: "worker-1", cwd: $cwd, command: [...]}]}'
)" &&
rex do "$skill/scripts/rex/slots-wait.lua" \
  --args '{"slot":"worker-1","timeout":1800}' &&
rex capture -b worker-1 --trim > "$results/<task>-<round>.md"
```

- **Claude Code's and pi's replies** are the slot's pane text, after any
  warnings, so the last line saves it.
- **Codex's reply** is its `-o` file already; leave out the last line.
- The wait's `timeout` is the seconds left of the task's time limit. It
  prints `{"exit_code": …, "block_id": …}`, or after the timeout fails and
  leaves the worker running: stop it, by "Stop a worker".

Rounds that begin together start in one `slots-start.lua` call, since
separate calls run at once and could each open a column of slots; wait for
each in its own background command.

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

Interrupt its round with `rex send-key -b worker-1 ctrl+c`. Its wait then
prints `exit_code` -1.
