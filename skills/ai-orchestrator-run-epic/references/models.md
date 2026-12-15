# Models

## Tiers

Workers run in `pi`, or in Antigravity for Gemini, so these are their model
ids, cheapest first within each tier. Cost is the API output price per
million tokens. Capability is the
[Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models)
(v5.0.2), December 2026: at medium effort, with the range from low to max
effort.

A `model-router/` route tries the models in its band, cheapest first, so its
capability is the model it tries first, and its range is the band. A `free-`
route never pays; a `thrifty-` route falls back to paid models up to its
blended price.

| Tier   | Model                         | Cost        | Capability | Range   |
| :----- | :---------------------------- | :---------- | :--------- | :------ |
| weak   | `model-router/free-tiny`      | free        | 14         | 0 – 15  |
| weak   | `model-router/free-low`       | free        | 23         | 15 – 25 |
| weak   | `model-router/thrifty-low`    | up to $1.25 | 23         | 15 – 25 |
| weak   | `openai-codex/gpt-6-luna`     | $0.50       | 18         | 10 – 28 |
| weak   | `anthropic/claude-haiku-5-5`  | $0.50       | 25         | 19 – 37 |
| mid    | `model-router/free-mid`       | free        | 31         | 25 – 40 |
| mid    | `model-router/thrifty-mid`    | up to $3    | 31         | 25 – 40 |
| mid    | `model-router/thrifty-high`   | up to $3    | 40         | 40 +    |
| mid    | `openai-codex/gpt-6.1-terra`  | $5          | 38         | 29 – 51 |
| mid    | `anthropic/claude-sonnet-5-5` | $10         | 31         | 26 – 55 |
| strong | `openai-codex/gpt-6.2-sol`    | $10         | 52         | 41 – 57 |
| strong | `gemini-4-neon` (Antigravity) | $15         | 55         | 44 – 62 |
| strong | `anthropic/claude-opus-5-5`   | $20         | 48         | 35 – 59 |

Never use `gpt-6.2-astra` or `claude-fable-5-2`.

- Effort is `pi`'s `thinking` option, or Antigravity's `thought_level`; routes
  take none. Lower effort comes before a stronger model: raise effort, then
  step up a tier, only when a task stalls.
- Effort moves some models far more than others: Sonnet gains most from it,
  Sol least.
- `free-low` is slow, and its models retire without notice. Prefer `free-mid`
  for a free route.
- Neon implements better than it reviews: community tests found errors in its
  codebase analysis. Run it at `high`; `xhigh` costs far more for little gain.

## Strengths

Size and difficulty choose the tier first. Within a tier, start from these defaults,
then follow what you see in the run. The evidence is published reviews and one
routing benchmark, not our own measurements.

| Task                                                   | Lean towards                                                    |
| :----------------------------------------------------- | :-------------------------------------------------------------- |
| Hard debugging, architecture, long agentic work        | `claude-opus-5-5`                                               |
| Long multi-step implementation and bug fixing          | `gemini-4-neon`                                                 |
| Routine features and code review                       | `gpt-6.2-sol`                                                   |
| Well-scoped fixes in volume                            | `claude-sonnet-5-5`, `gpt-6.2-sol`                              |
| Small multi-step or terminal-heavy tasks               | `free-mid`, then `claude-haiku-5-5`                             |
| Small UI, HTML, or SVG pieces                          | `gpt-6-luna`                                                    |
| Rote edits: renames, applying notes, copying a pattern | `gpt-6-luna` or `free-mid`                                      |
| Security, dependency, and diagnostic checks            | the cheapest model that fits                                    |
| Refactors, data queries, and test engineering          | one band higher than the task's size suggests: mid for small    |

Routing by task type gains little over a good default. One study puts the gain at
about 2 points, so prefer provider mixing and right-sizing over chasing a
specialist.
