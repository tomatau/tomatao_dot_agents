---
name: cross-provider-review
description: >-
  Have a worker from another provider review the current change, with full
  codebase-consistency and code-quality-standard passes, and bring its
  findings back, with any further skills the person names as extra passes.
  Use when asked for a cross-provider review, or invoked as
  cross-provider-review <provider> <model> [skill ...] [scope].
---

# Cross-provider review

A reviewer from another provider brings different strengths and blind spots,
so it finds what you miss. You start it, wait, and relay its findings; the
reviewer reads the code itself.

```text
cross-provider-review <provider> <model> [skill ...] [scope]
```

## Run

```text
provider, model = resolve(args)          # by your host's reference
skills, scope = split(the rest of args)
passes = [codebase-consistency, code-quality-standard] + skills
scope = scope or default_scope()
brief = the brief below, filled in
reviewer = start(provider, model, brief) # read-only, in this checkout
wait for reviewer                        # its completion wakes you
relay(reviewer.reply)
```

1. **Resolve.** Match the provider loosely against your host's providers,
   then the model against that provider's models: an id, a display name, or a
   unique part of either, ignoring case, spaces and hyphens. If a shorthand
   matches more than one model, resolve it with the `model-selection` skill's
   `## Aliases` table before asking. Both are required; ask the person for a
   missing one, or one that matches nothing or more than one, and say what it
   could be. The person chooses the reviewer, so start whichever they name,
   and leave its options at their defaults unless they name one.
2. **Skills.** After the model, an argument that names a folder in `<skills>`
   holding a `SKILL.md` is an extra pass, since the reviewer can read that
   file in any harness. The rest is the scope. Ask about an argument that is
   neither a skill nor a path in the repository, and say what it could be.
3. **Scope.** Without one, review the uncommitted changes, staged or not,
   since that is the work in hand. On a clean checkout, review the branch
   against its merge base with the default branch, since that is the work
   not yet merged. With neither, ask what to review. Name the scope as a git
   range or a set of paths, so the reviewer can read it without you.
4. **Start.** Start one worker with the brief, in this checkout, since
   uncommitted changes exist only here.
5. **Wait.** Let its completion wake you, by your host's reference.
6. **Relay.** Read the reply. Check each finding against the code before you
   pass it on, since a reviewer states its mistakes as confidently as its
   findings. When the change is in an active task or phase, edit (do not
   commit) to apply findings you agree with, then report what you changed
   alongside any findings you declined or that need a design decision. When
   run as a standalone review, wait for the person to choose what to act on.

## Examples

| Situation                                              | Do                                                  | Why                                             |
| :----------------------------------------------------- | :-------------------------------------------------- | :---------------------------------------------- |
| `grok-build neon`                                      | Start "Grok Build" with `gemini-4-neon`.            | Each argument matches one name.                 |
| `cursor neon`                                          | Start "Grok Build" with `gemini-4-neon`.            | `cursor` is the provider's id.                  |
| `grok-build gemini`                                    | Ask: `gemini-4-neon` or `gemini-4-carbon`?          | The model matches two of the provider's models. |
| `grok-build`                                           | Ask for the model, naming a few of the provider's.  | The model is required.                          |
| `claude opus`, while you run as Claude                 | Start it.                                           | The person chooses the reviewer.                |
| Uncommitted changes, no scope                          | Review the uncommitted changes.                     | They are the work in hand.                      |
| A clean feature branch, no scope                       | Review `$(git merge-base HEAD <default>)..HEAD`.    | The branch holds the unmerged work.             |
| A clean default branch, no scope                       | Ask what to review.                                 | Nothing differs from the default branch.        |
| `grok-build neon src/parser`                           | Review `src/parser`.                                | The person named the scope.                     |
| `cursor neon testing-standard`                         | Add a `testing-standard` pass; default the scope.   | `testing-standard` is a folder in `<skills>`.   |
| `cursor neon testing-standard src/parser`              | Add a `testing-standard` pass; review `src/parser`. | Skills and scope can come together.             |
| `cursor neon code-quality-standard`                    | Run the two usual passes only.                      | That pass always runs.                          |
| `cursor neon tsting-standard`                          | Ask: `testing-standard`?                            | It is neither a skill nor a path.               |
| The reviewer finds nothing                             | Say so, with the passes and checks it ran.          | An empty review still shows what it covered.    |
| The reviewer fails, or ends without a reply            | Tell the person, with its error, and stop.          | They choose whether to rerun or switch model.   |
| A finding quotes a rule its cited file doesn't contain | Relay it as disputed, with what the file says.      | Every finding is checked before it is relayed.  |
| The reviewer lists checks its harness refused          | Relay the list, and offer to run them yourself.     | The person sees what the review left unchecked. |

## Brief

The reviewer starts with only its brief. Fill in the angle-bracketed parts:

```text
Review a change in <repository path>. Your reply is the review's only output:
the change sits in this checkout, uncommitted, so any edit of yours would mix
into the work under review.

Scope: <git range, "uncommitted changes", or paths>.

1. Read the repository's agent instructions and the docs beside them.
2. Run each pass in full, reading each skill file whole first, since each
   sets the standard its pass applies:
   1. <skills>/codebase-consistency/SKILL.md
   2. <skills>/code-quality-standard/SKILL.md
   <one line per extra pass: <skills>/<skill>/SKILL.md>
3. Run the repository's checks that cover the change. If your harness refuses
   one, list it in your reply and carry on.
4. Reply with your findings, most severe first. Give each its location as
   path:line, what is wrong, and the rule, check, or preference note it
   breaks, quoted with its path, so each can be checked against the code.
   Then list notes: suggestions that break nothing written down.
```

`<skills>` is the absolute path of the folder holding this skill, so a
reviewer in any harness can read its skills whether or not it has them
installed.

## Hosts

Start the worker and wait for it through your host. Read its reference in
`references/`:

- T3 Code: `references/t3-code.md`.
