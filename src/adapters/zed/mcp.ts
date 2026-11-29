import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter } from '../types'
import { plainEntry, plainTransport } from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { jsonMcpAdapter } from '../json-mcp'

// Zed has no MCP CLI; it reads `context_servers` from `~/.config/zed/settings.json`
// (JSONC, hand-maintained — edits must preserve comments and formatting).
export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  return jsonMcpAdapter({
    name: label,
    file: mcpTarget(label, cfg, 'file'),
    key: ['context_servers'],
    entry: s => plainEntry(s.transport),
    transportOf: plainTransport,
  })
}
