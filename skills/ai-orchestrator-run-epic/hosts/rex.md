# Rex

How each `host.*` call in the run maps to Rex. You run in a Rex pane, and
each worker has a slot beside it: a pane labelled with the worker's name,
started by the `slots_start` action in your Rex config. Each message to a
worker is one headless round in its slot that resumes the worker's session,
so it keeps its context from one round to the next.

Below, `$skill` is this skill's directory, and `$runs` is the epic's folder
beside the log:

```sh
runs="$(git rev-parse --path-format=absolute --git-common-dir)/ai-orchestrator/<epic>"
mkdir -p "$runs/replies"
```

## start

Check that `rex actions` lists `slots_start`. Workers run only in slots, so
without it, stop and ask the person to apply their dotfiles.

For each worker:

1. Give it a worktree, detached at `epic/<name>`. Each assignment has the
   worker cut its task branch there. The path sits beside the log, outside
   every checkout, so no worker commits it.

   ```sh
   git worktree add --detach "$runs/<worker>" "epic/<name>"
   ```

   Run every round of the worker's from there: pi finds a session by its id
   and the directory it started in.

2. Send its opening message as its first round, by "send", with the command
   for its provider. A headless round has no one to approve a command, so
   both commands let the worker run any command without asking.

   - **pi:** make its session id with `uuidgen`. Leave out `--thinking` to
     keep the route's default level.

     ```json
     ["pi", "--model", "model-router/<route>", "--thinking", "<level>",
      "--session-id", "<uuid>", "-p", "<message>"]
     ```

   - **Antigravity:** `--mode auto` lets it run commands, where
     `accept-edits` refuses them headless. Its reply gives the
     `conversation_id` that later rounds resume.

     ```json
     ["agy", "--model", "<model>", "--mode", "auto",
      "--output-format", "json", "-p", "<message>"]
     ```

     Keep every flag before `-p`, which takes the next argument as its
     prompt.

3. Log one row per worker naming its slot, worktree, and session or
   conversation id. A lost id loses the worker's context.

## send

1. Build the round's command from the worker's command in "start":

   - **pi:** the same command, with the same `--session-id`, resumes the
     session.
   - **Antigravity:** add `--conversation <id>` before `-p`.

2. For an assignment, add the reply schema. The opening message needs none:
   its reply is `ready`.

   - **pi:** it has no flag that enforces a schema, so end the message with
     it:

     ```sh
     message="$(jq -rn --arg message "$message" \
       --rawfile schema "$skill/schemas/reply.json" \
       '$message + "\n\nReply with only a JSON object matching this schema, and no other text:\n\n" + $schema')"
     ```

   - **Antigravity:** add `--json-schema "$skill/schemas/reply.json"`
     before `-p`, which enforces it.

3. Run the round as one background shell command that starts it in the
   worker's slot, waits for it, and saves its reply. Its exit wakes you, so
   never poll.

   ```sh
   rex do -s "$REX_BLOCK" -b "$REX_BLOCK" slots_start --args "$(
     jq -nc --arg cwd "$runs/<worker>" --arg message "$message" \
       '{slots: [{name: "<worker>", cwd: $cwd, command: [...]}]}'
   )" && {
     rex wait <worker> -s "$REX_BLOCK" --json
     rex capture -b <worker> -s "$REX_BLOCK" --trim --unwrap \
       > "$runs/replies/<worker>-<round>.txt"
   }
   ```

   - `--unwrap` joins the lines the pane wrapped, so a JSON reply stays
     whole.
   - The capture runs whatever the wait returns, so a failed round still
     leaves its output to read.
   - Give the shell your harness's longest timeout. If the shell stops
     before the worker exits, run the wait and the capture again on their
     own.

Rounds that begin together start in one `slots_start` call, since separate
calls run at once and could each open a column of slots. Then wait for and
capture each in its own background command.

## replies

A round's background shell wakes you when it exits, so never poll. Several
may finish together, so take each in turn.

If your harness doesn't wake you when a background shell exits, as Codex
doesn't, run each round's `slots_start` on its own, then its wait and capture
in the foreground, one round after another. The workers still run at once in
their slots, and a wait for a round that has already ended returns at once.

1. Read the reply from the round's capture. This prints it, or exits
   non-zero when no reply matches the schema:

   ```sh
   sed -n '/^{/,$p' "$runs/replies/<worker>-<round>.txt" |
     jq -ce --slurpfile schema "$skill/schemas/reply.json" '
       (.structured_output // .)
       | select(.kind as $kind | $schema[0].properties.kind.enum | index($kind))
       | select(.summary | type == "string")'
   ```

   The reply starts at the first line that begins with `{`: pi prints any
   warnings above it and spreads it over several lines, and Antigravity
   wraps it in `structured_output`.

2. The opening round's reply is `ready` in prose, so skip the check. For
   Antigravity, keep its `conversation_id`:

   ```sh
   sed -n '/^{/,$p' "$runs/replies/<worker>-<round>.txt" |
     jq -r .conversation_id
   ```

3. Any other round the check rejects is a broken run. Giving a broken run's
   work to another worker already on the team is not a model switch, so it
   needs no approval. Only starting a new worker on another model does.

## compact

Compact in the foreground, between rounds, since the next round must start
from the compacted session. Both commands summarise with the instructions in
`messages/compact.md`.

- **pi:** run the script with the worker's worktree, session id, and route.
  It prints the token counts, or that there was nothing to compact, and
  exits non-zero only when compaction failed. pi keeps the last 20k tokens
  and summarises the rest, so a smaller session is left as it is.

  ```sh
  "$skill/scripts/compact-pi" "$runs/<worker>" <uuid> <route>
  ```

- **Antigravity:** send `/compact` and the instructions as a round of its
  own, from the worker's worktree. It reads everything after `/compact` as
  instructions for the summary, so an assignment in the same round is lost.

  ```sh
  (cd "$runs/<worker>" && agy --model <model> --mode auto \
    --conversation <id> --output-format json \
    -p "/compact <instructions>")
  ```

A failed compaction leaves the worker's context as it was. Note it in the
log, and send the assignment anyway.

## stop

For each worker:

1. If a round is still running in its slot, interrupt it. Its background
   wait then returns with exit code -1, which needs no reply.

   ```sh
   rex send-key -b <worker> -s "$REX_BLOCK" ctrl+c
   ```

2. Remove its worktree. Without `--force`, git refuses one with changes the
   worker never committed, so nothing is lost. List each refused worktree in
   the hand-over, for the person to check.

   ```sh
   git worktree remove "$runs/<worker>"
   ```

Leave the slots and sessions in place. The person can read each worker's
last round in its slot, and resume a worker by the id in the log.
