---
name: codebase-consistency
description: >-
  Aligns a set of code with the conventions and intent its repository already
  follows, as shown by its written rules and peer code. Judges fit, where
  code-quality-standard and testing-standard judge quality, and pushes for code
  that reads as the codebase's own rather than code that only matches its
  surface. Use when writing code into an existing codebase, or when asked to
  check, review or align a change for consistency.
---

# Codebase consistency

## Standards

The standard is the repository's own precedent, in three levels: the project's
stated priorities and philosophy, then its written rules, then what its code,
tests and docs already do. A higher level overrides a lower one. A convention
that works against a stated priority is drift, not precedent. Do not check
what a formatter or linter already enforces.

Before starting, search `shared-search`'s `coding-preferences` index for the
coding and software-design preferences, and read each note you rely on in full
with `get`; its examples sit at the end. A memory recall returns summaries
without them. If the index is unavailable, read `tomatao/preferences/coding/`
and `tomatao/preferences/software-design/` in the vault. Use them only to spot
precedent that conflicts with them.

## Scope

Apply this to what the user names. If they name nothing, apply it to the
current branch's changes. If that is unclear, ask.

## Stance

- Align the change with the codebase, not the codebase with the change.
- Be ambitious about fit. The change should read as if the codebase's regular
  authors wrote it: the same decisions, shape and words.
- Match intent, not only form. Each convention serves a reason, and each
  reason serves the project's priorities. Name both, and honour them where the
  change has no peer to copy. Where the reason does not hold for the change,
  the divergence is justified.
- A convention needs evidence: a written rule, or at least two peers that
  agree. One unwritten instance is not a convention. A priority needs a
  written statement. Do not infer a philosophy from peers alone.
- Where peers disagree, follow the current direction that history shows.
- Consistency does not justify copying a defect. When precedent conflicts with
  the preference notes, report the conflict and let the user decide.

## Method

1. **Read the priorities and written rules:** the README's goals, agent
   instructions, contributor and architecture docs, requirements and decision
   records, templates and generators. A template is the strongest precedent
   for a new file.
2. **Name the closest peers** for each unit in scope: siblings of the same
   kind and role, such as a sibling package, a test on the same layer, or a
   doc of the same type. Widen to the repository only when none exist.
3. **Derive each convention** from the peers, with file and line evidence and
   the reason it works there.
4. **Compare** the change with each convention across the dimensions below.
   Read the change whole before its parts: it can match every local form and
   still solve its problem differently from the codebase.

When writing code, do steps 1 to 3 before starting and step 4 before
finishing. When reviewing, do all four for each change.

## Dimensions

- **Decisions:** where validation, defaults, errors and state live; which
  helper or dependency solves a recurring problem; what is configurable and
  what is fixed.
- **Organisation:** directory layout, file naming, export shape, module
  boundaries, and the order of sections within a file.
- **Vocabulary:** the words the codebase uses for its domain concepts. One
  concept takes one word across code, tests, docs and messages.
- **Testing:** layer choice, file placement, test naming, stub and fixture
  style, assertion style, and how setup is shared.
- **Readability:** naming style, function and file shape, control-flow style,
  and comment density and voice.
- **Prose:** the written communication around the code, not the programming
  language. Tense, voice and section structure in docs, requirements, commit
  messages, changelogs and user-facing messages.

## Remedies

- Restructure the change to solve its problem the way its peers do.
- Reuse the helper or pattern the peers share instead of a local variant.
- Rename to the codebase's vocabulary.
- Move the file or section to where the peers put it.
- Regenerate from the template, then port the change.

Do not settle for renaming or reformatting when the change diverges in how it
solves its problem. Do not settle for copying a peer's form while working
against its reason.

## Escalations

An alignment that changes observable behaviour or a public interface is a
contract change, not a fit fix. Report what it would change for callers,
follow the project's process for contract changes if it has one, and leave
the decision to the user.

A change that improves on its precedent is not a finding against it. As a
separate step, propose spreading it to the peers where its reason holds, or
recording it in the written rules. Never align the wider codebase as part of
the change.

## Output

Rank findings by how costly the divergence is to fix later. Divergent
decisions and organisation mislead readers and get copied. A wrong word spreads
with every use. Test style, readability and prose stay local and are cheap to
fix. A finding against a stated priority ranks above all of these. Otherwise,
by dimension, the order is:

1. Decisions
2. Organisation
3. Vocabulary
4. Testing
5. Readability
6. Prose

Prefer a few high-conviction findings to many nits. For each, quote the change,
link file and line, quote the precedent with its peer locations, name the
reason behind it, and propose the aligned form. List separately: conflicts
between precedent and preferences, drift among peers with both forms and their
locations, and proposals to spread an improvement.

## Blockers

Treat these as blockers unless the author justifies them:

- A decision made differently from its peers: readers expect the peers'
  decision, and later code copies whichever one it finds first.
- A local variant of a helper or pattern the peers share: fixes to the shared
  one miss it.
- A new word for a concept the codebase already names: readers take two words
  for two concepts, and the new word spreads with every use.
- A new file that ignores its template: the template holds the project's
  decisions for that kind of file.
- A change that works against a stated priority: every convention serves the
  priorities, so this outweighs any fit with peers.
- A change that copies its peers' form but works against the reason behind
  it: it looks consistent while losing what the convention is for.

## Approval bar

Do not approve only because the change looks like its peers. Approve only when
no blocker applies, no divergence in intent is left unaligned, and every
conflict with the preference notes has gone to the user. Otherwise, give
specific, actionable feedback.
