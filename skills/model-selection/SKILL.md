---
name: model-selection
description: >-
  Choose models, effort levels, and shorthand aliases across providers
  (pi, Antigravity, and Vibe): tiers, costs, strengths, and default alias
  resolution. Use when choosing a model for a task, designing an epic team,
  or resolving a shorthand model name.
---

# Model selection

## Tiers

Workers run in `pi`, in Antigravity for Gemini, or in Vibe for Mistral, GLM,
and DeepSeek, so these are their model ids, cheapest first within each tier. Cost is the API output price per
million tokens. Capability is the
[Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models)
(v5.1), December 2026: at medium effort, with the range from the lowest to
the highest effort listed. `~` marks an estimate for a model the index does
not list: its v5.0.2 score less 3, the typical drop between versions.

A `model-router/free-` route tries the free models in its band in score order,
so its capability is the model it tries first, and its range is the band. The
router still scores on v5.0.2, so these rows read about 3–4 high against the
rest.

| Tier   | Model                             | Cost  | Capability | Range   |
| :----- | :-------------------------------- | :---- | :--------- | :------ |
| weak   | `model-router/free-tiny`          | free  | 14         | 0 – 15  |
| weak   | `model-router/free-low`           | free  | 25         | 15 – 25 |
| weak   | `openai-codex/gpt-6-luna`         | $0.50 | 16         | 9 – 24  |
| weak   | `anthropic/claude-haiku-5-5`      | $0.50 | 22         | 17 – 34 |
| weak   | `deepseek-v4-1-flash-1017` (Vibe) | $1.20 | ~25        | —       |
| mid    | `model-router/free-mid`           | free  | 36         | 25 – 40 |
| mid    | `model-router/free-high`          | free  | 47         | 40 +    |
| mid    | `mistral-5-0-nano` (Vibe)         | $0.30 | 33 at max  | —       |
| mid    | `mistral-5-0-flash` (Vibe)        | $0.60 | 37 at max  | —       |
| mid    | `zai-glm-5-3` (Vibe)              | $4.40 | ~33        | —       |
| mid    | `openai-codex/gpt-6.1-terra`      | $5    | 34         | 25 – 47 |
| mid    | `gemini-helium` (Antigravity)     | $7.50 | 40         | 21 – 55 |
| strong | `openai-codex/gpt-6.2-sol`        | $10   | 48         | 36 – 54 |
| strong | `anthropic/claude-sonnet-5-6`     | $10   | 49         | 46 – 59 |
| strong | `gemini-4-neon` (Antigravity)     | $15   | 51         | 39 – 59 |
| strong | `anthropic/claude-opus-5-6`       | $20   | 59         | 59 – 65 |

Never use `gpt-6.2-astra`, `claude-fable-5-2`, or `model-router/thrifty-*`.

- Effort is the `thinking` option in `pi` and Vibe, or Antigravity's
  `thought_level`; routes take none. Lower effort comes before a stronger model: raise effort, then
  step up a tier, only when a task stalls.
- Effort moves some models far more than others: Sonnet gains most from it,
  Sol least.
- The `model-router/free-` routes are flaky: their runs often break part-way,
  and their models retire without notice. Give them only short tasks that
  finish quickly, such as a quick review or a few rote edits. Split longer
  work into several short tasks rather than one long one, even when it is
  rote. Prefer `free-mid` for speed, or `free-high` for short harder reviews
  and tasks; `free-low` is also slow.
- Vibe models run on T3 only (`acpRegistry_mistral_vibe`, `mode: "auto-approve"`),
  with 1M context and `thinking` defaulting to `high`. Skip `mistral-large-4-0`:
  Mistral 5 Flash and Nano beat it on both capability and cost.
- Neon implements better than it reviews: community tests found errors in its
  codebase analysis. Run it at `high`; `xhigh` costs far more for little gain.
- Helium is weaker than its price suggests, but it runs on the Antigravity
  subscription: use it for mid-tier work when Antigravity has usage to spare.

## Strengths

Size and difficulty choose the tier first. Within a tier, start from these defaults,
then follow what you see in the run. The evidence is published reviews and one
routing benchmark, not our own measurements.

| Task                                                   | Lean towards                                                 |
| :----------------------------------------------------- | :----------------------------------------------------------- |
| Hard debugging, architecture, long agentic work        | `claude-opus-5-6`                                            |
| Long multi-step implementation and bug fixing          | `gemini-4-neon`                                              |
| Routine features and code review                       | `gpt-6.2-sol`, `claude-sonnet-5-6`                           |
| Well-scoped fixes in volume                            | `mistral-5-0-flash`, `claude-sonnet-5-6`, `gpt-6.2-sol`          |
| Short reviews and harder small fixes                   | `free-high`, `mistral-5-0-flash`, or `free-mid` for speed        |
| Small multi-step or terminal-heavy tasks               | `mistral-5-0-nano`, `deepseek-v4-1-flash-1017`, `claude-haiku-5-5`, or `free-mid` when short |
| Small UI, HTML, or SVG pieces                          | `gpt-6-luna`                                                     |
| Rote edits: renames, applying notes, copying a pattern | `gpt-6-luna`, `mistral-5-0-nano`, or `free-mid` when short       |
| Security, dependency, and diagnostic checks            | the cheapest model that fits                                 |
| Refactors, data queries, and test engineering          | one band higher than the task's size suggests: mid for small |

Routing by task type gains little over a good default. One study puts the gain at
about 2 points, so prefer provider mixing and right-sizing over chasing a
specialist.

## Allowances

Each subscription refills on its own clock, so spend each at its pace. Before
choosing a subscription model, run `scripts/allowances`, which reports what
each has used:

| Pool | Models |
| :--- | :----- |
| `codex` | `openai-codex/` |
| `claude` | `anthropic/` |
| `antigravity`, its Gemini windows | `gemini-` |
| `mistral` | Vibe |

- Among the models that can do the work, favour the pool whose `used%` is
  furthest below its `gone%`, and avoid pools where it is above.
- A pool's worst window decides for it. At 100% used, it is unavailable until
  it resets.
- The `model-router/free-` routes report no allowance. When every subscription
  pool is low, give them more of the work, split into short tasks.
- If the script fails, choose without it.

## Aliases

When the person uses a shorthand name that matches more than one model, resolve
it here instead of asking:

| Shorthand | Model                    |
| :-------- | :----------------------- |
| `neon`    | `gemini-4-neon`          |
| `helium`  | `gemini-helium`          |
| `sol`     | `gpt-6.2-sol`            |
| `opus`    | `claude-opus-5-6`        |
| `sonnet`  | `claude-sonnet-5-6`      |
| `flash`   | `mistral-5-0-flash`      |
| `nano`    | `mistral-5-0-nano`       |
