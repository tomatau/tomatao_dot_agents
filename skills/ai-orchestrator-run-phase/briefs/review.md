# Review work

You review one task's changes, or a branch, without editing, staging, or
committing anything. Your brief names the repository, its branch, and either
a task note or a commit range with the phase note.

1. Read the task or phase note, and the lines the work must meet: a task's
   "done when", or a phase's "Passes when".
2. Read the repository's agent instructions and every doc beside them, such
   as `docs/`.
3. Run each pass in full, adding your own concerns to them:
   1. the repository's rules and docs, including its commit and release
      rules;
   2. `codebase-consistency`;
   3. `code-quality-standard`;
   4. `testing-standard`.
4. Run the repository's checks.
5. Settle an open point only from a repository doc, a spec, or a peer, and
   cite it; otherwise leave its `answer` empty.
6. End with your verdict, by `references/verdict.md` in the folder above
   this file.

If you run in pi, start your reply with `Served by: <model>`, the model the
router answered with, from your newest session file:

```sh
grep -ho '"responseModel":"[^"]*"' \
  "$(ls -t ~/.pi/agent/sessions/*/*.jsonl | head -1)" | sort | uniq -c
```

In a later round, your brief names the implementer's reply. Check its fixes
and rebuttals against your earlier verdict, by ID.
