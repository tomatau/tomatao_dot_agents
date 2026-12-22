# Assignment

The lead fills each `{placeholder}`, keeps the work block for this
assignment's kind, and drops the other two. For a review, it keeps the one
option the reviewer's tier allows.

---

## {kind}: {task}

{task_context}

Done when: {done_when}

### Work

**Implement.** In your worktree, cut `{branch}` from `epic/{epic}` and
implement the task there. Review your own diff against the standards below,
and fix what you find. Commit, then run `git switch --detach` so a reviewer
can check the branch out.

**Review.** In your worktree, check out `{branch}`, and review its commits
since `epic/{epic}` against the standards below. Then one of:

- Fix what you find, rewriting its commits as you need. Review your own
  changes against the standards below before committing, then run
  `git switch --detach`.
- Change nothing, and describe what you find for its implementer.

**Fix.** In your worktree, check out `{branch}`, and act on this feedback:
{feedback}. Review your own diff against the standards below, and fix what you
find. Commit, then run `git switch --detach`.

### Standards

Read these, and apply them to the diff:

- `~/.agents/skills/codebase-consistency/SKILL.md`
- `~/.agents/skills/testing-standard/SKILL.md`
- `~/.agents/skills/code-quality-standard/SKILL.md`

{more_skills}

### Log

Append one row to `{log}` for each event: `- {time} {worker}: a few words`,
with the time from `date +%Y-%m-%dT%H:%M`.

### Rules

Never push, and never merge.

### Reply

Reply with data matching
`~/.agents/skills/ai-orchestrator-run-epic/schemas/reply.json`. Read it if
your host has not already given you the schema.

If your host gives you a tool to submit the reply, pass it valid JSON, with
double-quoted keys and strings:

```json
{"kind": "implemented", "summary": "What you did and found."}
```

If it rejects your reply twice, stop submitting, and end your turn with the
JSON object alone as your final message.
