---
name: code-quality-standard
description: >-
  The user's standard for code design quality, applied when writing, changing,
  or reviewing code. Pushes for structural simplification over merely working
  code, measured against the user's own preference notes. Use when writing or
  changing code with design impact, or when asked to review, audit, or critique
  code quality.
---

# Code quality standard

## Standards

The standards are the user's preference notes. Do not restate them here. Before
starting, search `shared-search`'s `coding-preferences` index for the coding
and software-design preferences, and read each note you rely on in full with
`get`; its examples sit at the end. A memory recall returns summaries without
them. If the index is unavailable, read `tomatao/preferences/coding/` and
`tomatao/preferences/software-design/` in the vault.

## Scope

Apply this to what the user names. If they name nothing, apply it to the
current branch's changes. If that is unclear, ask.

When writing code, ask the questions below before starting and again before
finishing. When reviewing, ask them of each change.

## Stance

- Be ambitious about structural simplification. Look for a reframing that
  deletes branches, layers or modes, not one that rearranges them.
- Bias toward cleaning the design. Working code is not enough.
- Prefer direct, boring code over clever or magical code.

## Questions

- Is there a simpler model that makes this complexity disappear?
- Does the change make the surrounding code harder to reason about?
- Does the logic live in the canonical layer, and does it reuse existing helpers?
- Does each abstraction, flag and special case earn its place?
- Does each deviation from the preference notes have a stated reason?

## Remedies

- Delete a layer of indirection rather than polish it.
- Reframe the model so conditionals disappear instead of being centralised.
- Change the ownership boundary so the feature extends an existing abstraction.
- Turn special-case logic into a simpler default flow with fewer exceptions.
- Extract a pure function, or split a module along a real boundary.
- Reuse the canonical helper instead of writing a near-duplicate.
- Make a type boundary explicit so the control flow simplifies.

Do not settle for renaming when the problem is structural. Do not settle for a
tidier version of the same idea when a much simpler idea is visible.

## Output

Rank findings in this order:

1. Structural regressions
2. Missed simplifications
3. Boundary, layering and type problems
4. Legibility

Prefer a few high-conviction findings to many nits. For each, quote the code,
link file and line, and name the preference it rests on, or state that it is a
judgement beyond them.

## Blockers

Treat these as blockers unless the author justifies them:

- It keeps incidental complexity when a plausible simplification would delete
  it: every later change pays for complexity left in place.
- It adds ad-hoc branching to an existing flow: each branch is one more path
  every reader and test must follow.
- It scatters feature checks across shared code: the feature can then be
  understood, changed or removed only by finding every check.
- It adds an abstraction, wrapper or cast-heavy contract that makes the design
  more indirect: readers must pass through it to see what the code does, and
  casts hide the type errors that would catch a mistake.
- It duplicates a helper, or puts logic in the wrong layer, when a canonical
  home exists: the copies drift apart, and the next author cannot tell which
  to use.
- It deviates from a preference note without a stated reason: a reviewer can't
  judge a reason it can't see, so the deviation reads as an accident.

## Approval bar

Do not approve only because behaviour is correct. Approve only when no blocker
applies and no visible simplification is left unmade. Otherwise, give specific,
actionable feedback.
