import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter } from '../types'
import { plainEntry, plainTransport } from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { jsonMcpAdapter } from '../json-mcp'

// Antigravity reads `~/.gemini/config/mcp_config.json`.
export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  return jsonMcpAdapter({
    name: label,
    file: mcpTarget(label, cfg, 'file'),
    key: ['mcpServers'],
    entry: s => plainEntry(s.transport),
    transportOf: plainTransport,
  })
}
