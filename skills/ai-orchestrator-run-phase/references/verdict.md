# Verdict

A reviewer ends its reply with its verdict: one fenced JSON block, with
nothing after it. You read the block, not the prose before it.

```json
{
  "findings": [
    {
      "id": "F1",
      "breaks": "rule",
      "source": "<the line, check output, or rule it breaks, with its path>",
      "claim": "<what is wrong>",
      "location": "<path:line>"
    }
  ],
  "notes": [
    { "id": "N1", "claim": "<a suggestion>", "location": "<path:line>" }
  ],
  "points": [
    {
      "id": "P1",
      "question": "<open decision>",
      "answer": null,
      "source": null
    }
  ],
  "responses": [{ "id": "F1", "accepted": true, "reason": "<why>" }]
}
```

1. **Findings** break something you can point to. `breaks` is one of:
   1. `criterion`: a "done when" or "Passes when" line;
   2. `check`: a repository check that fails;
   3. `rule`: a written rule, in the repository's docs or a skill's pass.

   `source` quotes it with its path. A finding needs a fix.

2. **Notes** are everything else: suggestions, preferences, and polish. They
   wait for the sweep.
3. **Points** are decisions the work raises. Settle each by `settle`; an
   `answer` with its `source` is the reviewer settling it.
4. **IDs** stay with an item for the whole task. A later review answers
   earlier findings in `responses`, numbers new items after the old ones, and
   does not raise a settled item again.

## Examples

| The reviewer says                                              | Goes in    | Why                                     |
| :------------------------------------------------------------- | :--------- | :-------------------------------------- |
| `just lint` fails on the new file.                             | `findings` | `check`: a check fails.                 |
| The docs say every prop has a test row; the new prop has none. | `findings` | `rule`: a written rule, with its path.  |
| The focus ring shows on an unfocused button.                   | `findings` | `criterion`: a "Passes when" line.      |
| A custom-root test could also cover a conflicting `role`.      | `notes`    | Nothing written requires it.            |
| A helper's name reads better as `rootProps`.                   | `notes`    | A preference, with no rule behind it.   |
| Whether to export the props type, which nothing needs yet.     | `points`   | A decision; `settle` gives its outcome. |
