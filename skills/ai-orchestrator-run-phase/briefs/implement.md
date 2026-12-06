# Implement a task

You implement one task of a phase. Your brief names the repository, its
branch, and the task note.

1. Read the task note, its "done when" line, and the phase note it links.
2. Read the repository's agent instructions and every doc beside them, such
   as `docs/`, before changing code.
3. Compose the repository's skills with `codebase-consistency`,
   `code-quality-standard`, `test-strategy`, and `testing-standard`.
4. Make the change. Leave it unstaged and uncommitted.
5. Run the repository's checks.
6. Reply briefly: the files changed, the checks run with their results, and
   the repository rules the change follows.

If you run in pi, start your reply with `Served by: <model>`, the model the
router answered with, from your newest session file:

```sh
grep -ho '"responseModel":"[^"]*"' \
  "$(ls -t ~/.pi/agent/sessions/*/*.jsonl | head -1)" | sort | uniq -c
```

In a later round, your brief names a reviewer's reply and the IDs to act on.
Fix each finding, or rebut it with evidence, and reply by ID.
