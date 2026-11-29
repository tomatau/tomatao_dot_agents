import type { McpServer } from '../lib/mcp'
import type { McpAdapter, McpRow } from './types'
import { transportIdentity } from '../lib/mcp'

/** The harness-specific half of a CLI-driven MCP adapter. */
export interface CliMcp {
  name: string
  /** Every server the harness has pinned, as `name -> identity`. */
  list(): Promise<Map<string, string>>
  /** What a pin is compared by; its transport, unless the harness keeps more. */
  identity?(server: McpServer): string
  /** Pin a server; throw on failure. */
  add(server: McpServer): Promise<void>
  /** Unpin a server by name. */
  remove(name: string): Promise<void>
  /** Replace a pinned server where it stands; without it, remove then add. */
  update?(server: McpServer): Promise<void>
}

/** Build an `McpAdapter` that converges a harness's config via its `CliMcp`. */
export function cliMcpAdapter(cli: CliMcp): McpAdapter {
  const identity = cli.identity ?? (s => transportIdentity(s.transport))
  const replace =
    cli.update ??
    (async (s: McpServer) => {
      await cli.remove(s.name)
      await cli.add(s)
    })
  const row = (
    server: string,
    state: McpRow['state'],
    detail: string,
  ): McpRow => ({
    name: cli.name,
    server,
    state,
    detail,
  })

  // Pinned, ours to manage, but no longer wanted here.
  const staleNames = (
    have: Map<string, string>,
    desired: McpServer[],
    managed: Set<string>,
  ): string[] =>
    [...have.keys()].filter(
      n => managed.has(n) && !desired.some(s => s.name === n),
    )

  return {
    name: cli.name,

    async verify(desired, managed) {
      const have = await cli.list()
      const rows = desired.map(s => {
        const want = identity(s)
        const found = have.get(s.name)
        return row(
          s.name,
          found === want ? 'ok' : found === undefined ? 'missing' : 'outdated',
          found ?? want,
        )
      })
      for (const n of staleNames(have, desired, managed))
        rows.push(row(n, 'stale', have.get(n) ?? ''))
      return rows
    },

    async apply(desired, managed) {
      const have = await cli.list()
      const rows: McpRow[] = []
      for (const s of desired) {
        const want = identity(s)
        const found = have.get(s.name)
        if (found === want) {
          rows.push(row(s.name, 'ok', want))
          continue
        }
        if (found === undefined) await cli.add(s)
        else await replace(s)
        rows.push(row(s.name, found === undefined ? 'added' : 'updated', want))
      }
      for (const n of staleNames(have, desired, managed)) {
        await cli.remove(n)
        rows.push(row(n, 'stale', 'removed'))
      }
      return rows
    },
  }
}
