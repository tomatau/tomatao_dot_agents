import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter } from '../types'
import { plainEntry, plainTransport } from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { jsonMcpAdapter } from '../json-mcp'

// Cursor has no MCP CLI; it reads `~/.cursor/mcp.json` (plain JSON).
export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  return jsonMcpAdapter({
    name: label,
    file: mcpTarget(label, cfg, 'file'),
    key: ['mcpServers'],
    entry: s => plainEntry(s.transport),
    transportOf: plainTransport,
  })
}
