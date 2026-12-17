# Personalisation pipeline

How stable personalisation reaches every harness. Content is authored once in
the vault; this repo distributes it.

## Flow

```
vault note (SoT), or a repo-owned note in personalisation/sources/
  └─ symlinked into personalisation/<profile>/<same-name>.md
       └─ each harness renders its profile's *.md to dist/
            └─ dist/ files symlinked into each harness's expected path
```

- **Profiles**: a profile is a folder in `personalisation/`, such as
  `assistant/`. It renders whatever notes it holds or links to. Each harness
  in `config/adapters.yml` names its `profile`. Profile folders are
  machine-local and untracked, so each machine builds its own.
- **Reusable notes**: a note the repo owns lives in `sources/`, and each
  profile that wants it links to it, such as
  `assistant/Shared memory.md → ../sources/Shared memory.md`. A vault note is
  linked straight into the profiles that use it.
- **Source of truth**: the vault note, or the file in `sources/`. Never edit
  `dist/` (generated, but committed).
- **Adding a personalisation file**: link it into each profile that wants it,
  and run `just sync-personalisation`. No config edits needed.
- **Removing a personalisation file**: delete its link from the profile and
  run `just sync-personalisation`. The render deletes the file it left in
  `dist/`, and the link step retires the symlink that pointed at it.

## Conventions

- **Filename drives identity**: for cursor (one rule per source), the source
  filename becomes the rule filename _and_ its `description:` frontmatter.
- **Order**: a profile renders its notes in filename order. Number a link,
  such as `worker/1 Worker.md`, to put it first.
- **Frontmatter is stripped** from sources before rendering — Obsidian
  properties are vault metadata, not agent instructions.
- **Aggregating vs per-file adapters**: claude/codex/opencode fold all sources
  into one document each; cursor maps sources 1:1.

## Config contract

`config/adapters.yml` declares **paths and a profile** — where rendered files
land (`target`, inside `dist/`), where harnesses expect them (`dest`), and the
`profile` folder whose notes they render. A harness with `personalisation`
must name its `profile`. Cursor's
entry names directories; its adapter derives `<name>.mdc` per source.
Everything behavioural lives in `src/adapters/<harness>.ts`.

## Harness targets

| Harness     | Destination                    | Behaviour             |
| ----------- | ------------------------------ | --------------------- |
| antigravity | `~/.gemini/config/AGENTS.md`   | aggregate             |
| claude      | `~/.claude/CLAUDE.md`          | aggregate             |
| codex       | `~/.codex/AGENTS.md`           | aggregate             |
| opencode    | `~/.config/opencode/AGENTS.md` | aggregate             |
| zed         | `~/.config/zed/AGENTS.md`      | aggregate             |
| cursor      | `~/.cursor/rules/<name>.mdc`   | 1:1 rules             |
| pi          | `~/.pi/agent/AGENTS.md`        | aggregate             |
| warp        | `~/.agents/AGENTS.md`          | aggregate             |
| vibe        | `~/.vibe/AGENTS.md`            | aggregate             |
| hermes      | —                              | stub, not implemented |

## Commands

```sh
just render-personalisation   # personalisation/<profile>/ -> dist/
just link-personalisation     # ensure symlinks dest -> dist (never overwrites foreign files)
just sync-personalisation     # both
just doctor                   # verify every link points where it should
```

`link` fails loudly rather than replacing an existing non-symlink file.
