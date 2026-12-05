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

## Open models through the router

`pi` reaches the local model router, whose routes are its models. A route
tries the models whose capability falls in its band, cheapest first, so its
capability below is the model it tries first. A `free-` route never pays; a
`thrifty-` route falls back to paid, often stronger, models in price order.
Its price limit is blended at 10 input to 1 output, unlike the output prices
above.

| Provider | Model                       | Capability | Pays up to |
| :------- | :-------------------------- | :--------- | :--------- |
| `pi`     | `model-router/free-tiny`    | 14         | free only  |
| `pi`     | `model-router/free-low`     | 23         | free only  |
| `pi`     | `model-router/free-mid`     | 31         | free only  |
| `pi`     | `model-router/free-high`    | 40         | free only  |
| `pi`     | `model-router/thrifty-low`  | 23         | $1.25      |
| `pi`     | `model-router/thrifty-mid`  | 31         | $3         |
| `pi`     | `model-router/thrifty-high` | 40         | $3         |

## Pairing an implementer with a reviewer

1. Give work to a free route whenever one is likely to finish it.
2. Balance the pair: the cheaper the implementer, the stronger the reviewer,
   scaled to the task's size and complexity.
3. A strong model scores 45 or more at the effort it runs at. A cheap model
   is any `free-` or `thrifty-` route, or one whose output costs $1 or less.

```text
pair(task) -> implementer, reviewer:
    if task is small and simple:    return free route, cheap model
    if a free route can finish it:  return free route, strong model
    return strong model, cheap model
```

| Task                               | Implementer       | Reviewer           |
| :--------------------------------- | :---------------- | :----------------- |
| Rename a helper across three files | `pi` `free-low`   | `claude-haiku-5-5` |
| Port twenty tests to a new runner  | `pi` `free-mid`   | `claude-opus-5-5`  |
| Redesign a parser's error handling | `claude-opus-5-5` | `pi` `thrifty-mid` |
