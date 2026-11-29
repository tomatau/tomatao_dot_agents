import type { McpServer, McpTransport } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import type { McpAdapter, McpRow } from '../types'
import {
  plainEntry,
  plainTransport,
  transportIdentity,
} from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { cliMcpAdapter } from '../mcp-cli'
import { readProfile, writeProfile } from './profile'

// A Hermes profile reads servers from `mcp_servers` in its `config.yaml`, in
// the same plain shape as Claude Desktop: a `url`, or a `command` and `args`.
// It can also limit a server to the tools in `tools.include`.
const SERVERS = 'mcp_servers'

interface HermesEntry {
  tools?: { include?: string[] }
}

function entryOf(server: McpServer): Record<string, unknown> {
  const tools = server.tools && { tools: { include: server.tools } }
  return { ...plainEntry(server.transport), ...tools }
}

function identityOf(transport: McpTransport, tools?: string[]): string {
  const limit = tools ? ` tools ${[...tools].sort().join(',')}` : ''
  return `${transportIdentity(transport)}${limit}`
}

/** `entry` names the rows, as profiles share this adapter. */
export function mcp(cfg: McpConfig, entry: string): McpAdapter {
  const file = mcpTarget(entry, cfg, 'file')

  // Only reached past the `exists()` gate below, so the file is there.
  const profile = async () => (await readProfile(file))!

  async function edit(name: string, server?: McpServer): Promise<void> {
    const doc = await profile()
    if (server) {
      doc.setIn([SERVERS, name], doc.createNode(entryOf(server)))
    } else {
      doc.deleteIn([SERVERS, name])
    }
    await writeProfile(file, doc)
  }

  const servers = cliMcpAdapter({
    name: entry,

    async list() {
      const found = new Map<string, string>()
      const pinned = (await profile()).toJSON()?.[SERVERS] ?? {}
      for (const [name, value] of Object.entries(pinned)) {
        const transport = plainTransport(value)
        const tools = (value as HermesEntry | null)?.tools?.include
        if (transport) found.set(name, identityOf(transport, tools))
      }
      return found
    },

    identity: server => identityOf(server.transport, server.tools),

    add: server => edit(server.name, server),
    // Setting the key keeps its place, so an update shows as a change.
    update: server => edit(server.name, server),
    remove: name => edit(name),
  })

  // A profile not created yet is reported, never created.
  const absent = (): McpRow[] => [
    { name: entry, server: '', state: 'no-config', detail: file },
  ]
  const exists = async () => (await readProfile(file)) !== undefined

  return {
    name: entry,
    apply: async (desired, managed) =>
      (await exists()) ? servers.apply(desired, managed) : absent(),
    verify: async (desired, managed) =>
      (await exists()) ? servers.verify(desired, managed) : absent(),
  }
}
