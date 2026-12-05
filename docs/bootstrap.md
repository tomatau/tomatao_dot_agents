# Machine setup

Clone this repository into `~/.agents`, then run `bun install`. Migration of an
existing directory is separate from bootstrap.

Before running setup, customise:

| Choice                      | Location                                                   |
| --------------------------- | ---------------------------------------------------------- |
| Extraction provider         | `hindsight/env.local`, copied from `hindsight/env.example` |
| Vault location              | `config/vault.local.yml`, as `dir: ~/path/to/vault`        |
| Vault sync and search scope | `config/vault.yml`                                         |
| Shared instructions         | `personalisation/*.md`                                     |
| Skills                      | `skills/` — remove the ones you do not want                |
| Memory banks                | `config/hindsight.yml`                                     |

`env.local` is the memory service's environment: a shell file sourced by both
CLI commands and the service. Assignments in it override inherited environment
values; shell expansion and quoting apply. Bootstrap stops before installation
or linking if the provider command is unavailable. If `env.local` is missing, a
real run creates it from the template and stops for you to edit it. A dry run
leaves it absent.

Any `config/<name>.yml` can be adjusted for one machine in a gitignored
`config/<name>.local.yml` beside it. The local file is laid over the shared one:
mappings merge key by key at every depth, a scalar or a list replaces the
shared value whole, and `null` removes it. Either file may be absent. A key a
config does not know is refused, so a misspelt setting is not mistaken for one
nobody made. A fault is reported against `config/<name>[.local].yml`, as it
may sit in either file.

A vault sits somewhere different on each machine, so its `dir` belongs in
`config/vault.local.yml`. A machine that sets no `dir` has no vault: bootstrap
and sync skip the vault-fed steps and set everything else up.

## Hermes profiles

Hermes runs one profile per role, each with its own home and its own skills.
So each profile is its own entry, `hermes-<profile>` with `adapter: hermes`,
declared in `config/adapters.local.yml`. Its skill links name the skills they
take in `only:`. They land in a sibling of the profile's native `skills/`, which
`mount:` adds to the profile's `skills.external_dirs`, because the Hermes curator
treats mounted skills as read-only and so will not rewrite them through the links.
Its `mcp: file:` names the same `config.yaml`, whose `mcp_servers` it pins.
A profile whose config does not exist yet is reported, never created.

## Run setup

```sh
just bootstrap --dry-run
just bootstrap
```

Bootstrap asks which harnesses to use and whether to add a missing Git remote.
It records the choice in `config/adapters.local.yml`, and only where it departs
from `config/adapters.yml`, which stays as every machine has it. Sync
retires the repo-owned personalisation and skill links of a harness that is
switched off.

When `origin` points to the canonical repository, bootstrap keeps it. When
`origin` points to your fork, bootstrap offers to add the canonical repository
as `upstream`. It leaves an existing `upstream` alone.

Memory service installation uses macOS launchd. Bootstrap installs
`hindsight-api`, starts the service if necessary, waits for it to answer, and
ensures the configured banks exist. It then runs the same convergence steps as
`just sync`. Vault-fed steps run only when a vault is declared and both
configured scope notes exist in it.

For chezmoi or another non-interactive caller, pass your selection explicitly:

```sh
just bootstrap --yes --harnesses=claude,pi
```

Dry runs list the actions without applying them. When Hindsight is offline,
they list banks to ensure after startup rather than trying to inspect an absent
server. Preview requires usable settings, just as installation does.

## Memory on its own

```sh
just memory install --dry-run
just memory install
just memory banks --dry-run
just memory banks
```
