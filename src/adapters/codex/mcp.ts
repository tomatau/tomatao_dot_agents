import type { McpTransport, McpServer } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import type { AdapterLabel, McpAdapter } from '../types'
import { transportIdentity } from '../../lib/mcp'
import { mcpTarget } from '../../settings/mcp'
import { cliMcpAdapter } from '../mcp-cli'

interface CodexServer {
  name: string
  transport?: { type?: string; url?: string; command?: string; args?: string[] }
}

// Codex owns its MCP config through the `codex mcp` CLI (writes <CODEX_HOME>/config.toml).
// `home` from adapters.yml always pins CODEX_HOME: trusting an inherited one is
// the hazard this field exists to prevent (this repo injects an isolated auth dir).
export function mcp(cfg: McpConfig, { label }: AdapterLabel): McpAdapter {
  const env = { ...process.env, CODEX_HOME: mcpTarget(label, cfg, 'home') }
  const run = (args: string[]) =>
    Bun.$`codex mcp ${args}`.quiet().nothrow().env(env)

  return cliMcpAdapter({
    name: label,

    async list() {
      const out = (await run(['list', '--json'])).stdout.toString()
      const found = new Map<string, string>()
      for (const s of JSON.parse(out || '[]') as CodexServer[]) {
        const t = s.transport
        const transport: McpTransport | undefined = t?.url
          ? { kind: 'http', url: t.url }
          : t?.command
            ? { kind: 'stdio', command: t.command, args: t.args ?? [] }
            : undefined
        if (transport) found.set(s.name, transportIdentity(transport))
      }
      return found
    },

    async add(s: McpServer) {
      const args =
        s.transport.kind === 'http'
          ? ['add', s.name, '--url', s.transport.url]
          : ['add', s.name, '--', s.transport.command, ...s.transport.args]
      const res = await run(args)
      if (res.exitCode !== 0) {
        throw new Error(
          `codex mcp add ${s.name}: ${res.stderr.toString().trim()}`,
        )
      }
    },

    async remove(name: string) {
      await run(['remove', name])
    },
  })
}
