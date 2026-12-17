import { mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { McpServer } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter, McpRow } from '../types'
import { transportIdentity } from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { cliMcpAdapter } from '../mcp-cli'
import { readServers, writeServers } from './fragment'

// Vibe merges `<VIBE_HOME>/config.d/*.toml` below its `config.toml` and never
// writes there, so the repo owns one fragment rather than editing
// `config.toml`, which Vibe rewrites whenever it saves a setting. Servers merge
// by name and `config.toml` wins, so a server it also defines is a conflict.
// Vibe has no per-server tool allow-list, so `tools` is not pinned.

const identities = async (file: string) =>
  new Map(
    (await readServers(file)).map(s => [s.name, transportIdentity(s.transport)]),
  )

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  const file = mcpTarget(label, cfg, 'file')
  // The fragment sits in `<VIBE_HOME>/config.d/`.
  const home = dirname(dirname(file))

  async function edit(name: string, server?: McpServer): Promise<void> {
    const servers = await readServers(file)
    const at = servers.findIndex(s => s.name === name)
    const next = server ? [server] : []
    if (at === -1) servers.push(...next)
    else servers.splice(at, 1, ...next)
    await writeServers(file, servers)
  }

  const servers = cliMcpAdapter({
    name: label,
    list: () => identities(file),
    add: server => edit(server.name, server),
    // Replacing the table keeps its place, so an update shows as a change.
    update: server => edit(server.name, server),
    remove: name => edit(name),
  })

  /** Mark each row whose server `config.toml` defines otherwise. */
  async function withConflicts(rows: McpRow[], desired: McpServer[]) {
    const theirs = await identities(join(home, 'config.toml'))
    return rows.map((row): McpRow => {
      const found = theirs.get(row.server)
      const want = desired.find(s => s.name === row.server)
      return found && want && found !== transportIdentity(want.transport)
        ? { ...row, state: 'conflict', detail: `config.toml: ${found}` }
        : row
    })
  }

  // Vibe not installed is reported; its home is never created.
  const absent = (): McpRow[] => [
    { name: label, server: '', state: 'no-config', detail: home },
  ]

  return {
    name: label,
    async apply(desired, managed) {
      if (!(await isDirectory(home))) return absent()
      await mkdir(dirname(file), { recursive: true })
      return withConflicts(await servers.apply(desired, managed), desired)
    },
    async verify(desired, managed) {
      if (!(await isDirectory(home))) return absent()
      return withConflicts(await servers.verify(desired, managed), desired)
    },
  }
}
