import type { McpTransport } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter } from '../types'
import { mcpTarget } from '../../settings/mcp'
import { jsonMcpAdapter } from '../json-mcp'

// `opencode mcp add` can create entries but there is no `remove`, so we converge
// `~/.config/opencode/opencode.jsonc` directly. It splits remote/local by `type`,
// and a local server's command and args share one array.
export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  return jsonMcpAdapter({
    name: label,
    file: mcpTarget(label, cfg, 'file'),
    key: ['mcp'],
    entry: s =>
      s.transport.kind === 'http'
        ? { type: 'remote', url: s.transport.url }
        : {
            type: 'local',
            command: [s.transport.command, ...s.transport.args],
          },
    transportOf: (e): McpTransport | undefined => {
      const entry = e as { url?: string; command?: string[] } | null
      if (entry?.url) return { kind: 'http', url: entry.url }
      const [command, ...args] = entry?.command ?? []
      return command ? { kind: 'stdio', command, args } : undefined
    },
  })
}
