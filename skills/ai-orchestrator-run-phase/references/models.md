# Models

Rough scales, cheapest first. Cost is the API output price per million
tokens; subscription limits track it loosely, and how many tokens a model
spends matters too. Capability is the
[Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models)
(v5.0.2) at medium effort, with the low-to-max range (December 2026).

| Provider      | Model               | Cost  | Capability | Low – max |
| :------------ | :------------------ | :---- | :--------- | :-------- |
| `codex`       | `gpt-6-luna`        | $0.50 | 18         | 10 – 28   |
| `claudeAgent` | `claude-haiku-5-5`  | $0.50 | 25         | 19 – 37   |
| `codex`       | `gpt-6.1-terra`     | $5    | 38         | 29 – 51   |
| `codex`       | `gpt-6.2-sol`       | $10   | 52         | 41 – 57   |
| `claudeAgent` | `claude-sonnet-5-5` | $10   | 31         | 26 – 55   |
| `claudeAgent` | `claude-opus-5-5`   | $20   | 48         | 35 – 59   |

Never use `gpt-6.2-astra` or `claude-fable-5-2`.

- Start a task at the lowest capability that could plausibly finish it.
- Lower effort comes before a stronger model; raise effort, then step up a
  row, only when a task stalls.
- Effort moves some models far more than others: Sonnet gains most from it,
  Sol least.
- A reviewer needs no more capability than the work it checks.
