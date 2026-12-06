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

Most tasks are small, and a weak model does them well, both implementing and
reviewing: the skills, the repository's docs and the reviewer catch what it
misses. Keep strong models for large or subtle work, and the final review.

| Band   | Capability | Models                                                                                       |
| :----- | :--------- | :------------------------------------------------------------------------------------------- |
| weak   | under 30   | `free-tiny`, `free-low`, `thrifty-low`, `gpt-6-luna`, `claude-haiku-5-5`                     |
| mid    | 30 – 44    | `free-mid`, `free-high`, `thrifty-mid`, `thrifty-high`, `gpt-6.1-terra`, `claude-sonnet-5-5` |
| strong | 45 or more | `gpt-6.2-sol`, `claude-opus-5-5`                                                             |

```text
pair(task) -> implementer, reviewer:
    small and simple:  weak implementer,  weak reviewer
    medium:            weak implementer,  mid reviewer;    or mid, weak
    large or subtle:   mid implementer,   strong reviewer; or strong, mid
    implementer = a free route in its band if one fits, else the paid
                  provider that has implemented fewest tasks this run
    reviewer    = another provider: the one that has reviewed fewest
                  tasks this run with a model in the reviewer's band
```

The cheaper the implementer, the stronger the reviewer, scaled to the task's
size and complexity. `pi` is a provider, and its routes count in the rotation.

| Task                                         | Implementer         | Reviewer           | Why                                                                                                                                    |
| :------------------------------------------- | :------------------ | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| Rename a helper across three files           | `pi` `free-low`     | `claude-haiku-5-5` | Small and rote: a free model does it, and a cheap check confirms no call site was missed.                                              |
| Add a missing requirement row and its test   | `claude-haiku-5-5`  | `gpt-6-luna`       | Small: the neighbouring rows and tests show the pattern, so weak models on both sides can copy it.                                     |
| Apply the sweep's notes                      | `gpt-6-luna`        | `pi` `free-low`    | Small: each note says what to change, so the review only checks that nothing broke.                                                    |
| Port twenty tests to a new runner            | `pi` `free-mid`     | `gpt-6.1-terra`    | Medium: moving tests is rote but long, so a free model saves subscription tokens; a mid reviewer catches a test whose meaning changed. |
| Align a component's root API with a peer's   | `gpt-6.1-terra`     | `pi` `free-high`   | Medium: matching the peer takes judgement, but the peer is the answer key, so a free reviewer can check against it.                    |
| Redesign a parser's error handling           | `claude-sonnet-5-5` | `gpt-6.2-sol`      | Large: a mid model can write it, and its subtle failure paths need a strong reviewer.                                                  |
| Change how focus moves between nested panels | `claude-opus-5-5`   | `gpt-6.1-terra`    | Large and subtle across components: a strong implementer gets it right first, and a mid reviewer checks it against the spec and tests. |
