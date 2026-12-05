import type { McpTransport, McpServer } from '../lib/mcp'
import type { McpAdapter } from './types'
import { editJsonc, readJsonc } from '../lib/jsonc-file'
import { transportIdentity } from '../lib/mcp'
import { cliMcpAdapter } from './mcp-cli'

/** The harness-specific half of a JSON/JSONC-file MCP adapter. */
export interface JsonMcp {
  name: string
  /** Absolute path to the harness's config file. */
  file: string
  /** Property path to the servers object, e.g. `['mcpServers']` or `['mcp']`. */
  key: string[]
  /** The entry stored under `<key>.<server-name>`. */
  entry: (server: McpServer) => Record<string, unknown>
  /** Read an entry back into the shared transport model, for diffing. */
  transportOf: (entry: unknown) => McpTransport | undefined
}

/** Build an `McpAdapter` that converges a harness's config file. */
export function jsonMcpAdapter(cfg: JsonMcp): McpAdapter {
  const edit = (name: string, value: unknown) =>
    editJsonc(cfg.file, [...cfg.key, name], value)

  return cliMcpAdapter({
    name: cfg.name,

    async list() {
      const servers = (await readJsonc(cfg.file, cfg.key)) ?? {}
      const found = new Map<string, string>()
      for (const [name, entry] of Object.entries(servers)) {
        const transport = cfg.transportOf(entry)
        if (transport) found.set(name, transportIdentity(transport))
      }
      return found
    },

    add: (s: McpServer) => edit(s.name, cfg.entry(s)),
    // Modifying the key keeps its place, so an update shows as a change.
    update: (s: McpServer) => edit(s.name, cfg.entry(s)),
    remove: (name: string) => edit(name, undefined),
  })
}
