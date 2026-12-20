---
name: plan-vault-phase
description: >-
  Plan a phase of a vault project from a brief: write the phase note if it is
  new, identify its work, and write each piece as a task note on the project's
  board. Use when asked to plan a phase, break a brief into tasks, or fill a
  phase's board.
---

# Plan a phase

You turn a brief into a phase's tasks on its project's board. Your output is
notes, the phase and its tasks, because whoever runs the phase designs its
team and does the work.

Notes live under `projects/<project>/` in the vault. Create each one from its
template in `_system/templates/` with the `obsidian` CLI, so the vault's own
templates set its date and tags. The CLI needs the app running:

```sh
obsidian templater:create-from-template template=_system/templates/<template> file=<path>
obsidian property:set path=<path> name=<property> value=<value>
obsidian append path=<path> content=<text>
```

If the CLI can't reach the app, write the file yourself, with the template's
frontmatter filled as Templater would fill it.

## 1. Phase

Use the phase note the person names. Otherwise write one from the brief in
`phases/`, by `project-phase.md`:

- what to achieve, and why;
- `Method: [[...]]`, when a method note in the project's `context/` fits;
- `## Passes when`: a list of checks the person can make.

Describe outcomes. The method and the repository hold how to reach them, and a
second copy drifts.

Write public behaviour in plain English. Name the caller, what they supply,
what they can observe, and what happens in relevant failure cases. Link to
an existing contract when it already states those details. List open
contract decisions in the phase for the person to confirm before
implementation. Settled decisions live under `## Decisions` in the phase
note; append each with
`obsidian append path=<phase note> heading=Decisions content=<row>` (on a
note without that heading, `obsidian` prints `Error: Heading "Decisions" not
found` yet exits 0, so read its output and append `## Decisions` first), and
drop it from the open list.

## 2. Identify

Follow the phase's method. Without one, read the repository the project names,
and find the gaps between it and what the phase must achieve.

Size each task to be worth a review of its own, since each gets its own
branch, review, and merge. Merge small changes that are related, or that touch
the same files, into one task, since separate tasks on the same files conflict
at merge. For example, "Rename `getLabel` in `link`" and "Rename `getLabel` in
`button`" become one task: "Rename `getLabel` across components".

Check each task against INVEST before writing it:

- **Independent**. Give it an outcome that can be reviewed on its own.
  Link any prerequisite in `depends_on`.
- **Negotiable**. State the agreed behaviour. Leave implementation choices
  to the person doing the work unless the brief settles them.
- **Valuable**. Make clear who benefits and what becomes possible for them.
- **Estimable**. Check that the scope and dependencies are clear enough to
  apply the shared task-size rubric. Name any decision that prevents sizing.
- **Small**. Keep it within one focused review. Split distinct outcomes.
- **Testable**. State the observable result the reviewer can check.

## 3. Write

Write each task in `tasks/`, by `project-task.md`:

- properties: `phase`, linking the phase note, and `size`;
- body: its title as the heading, then one `Done when:` line.

For a task that requires another task to finish first, set `depends_on` to a
YAML list of links to the prerequisite task notes. Keep the build order in
those links. The phase template embeds the `phaseDependencies` Dataview
view so readers can see the graph in Obsidian.

Use the shared rubric in the vault's
`_system/config/vocabularies/task-sizes.yml`. Size each task against that
rubric across projects. Compare the work to the rubric before looking at
the other tasks in the phase. Split work that needs separate reviews.

A `Done when:` line is one outcome a reviewer can check without asking anyone.

| Not this                                                                                                     | This                                                      |
| :----------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| `Done when: link's tests are better.`                                                                        | `Done when: link's tests pass on the shared runner.`      |
| `Done when: specs citing the row show it with tokens unset and set, pass, and the diff stays in one folder.` | `Done when: a separator with no tokens set is visible.`   |
| `Done when: parse errors are handled per the rules in CONTRIBUTING.md.`                                      | `Done when: every parse error names its line and column.` |

Reply with a link to the project note, whose board shows the tasks.
