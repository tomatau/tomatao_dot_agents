import { writeFile } from 'node:fs/promises'
import type { McpServer } from '../../lib/mcp'
import { plainEntry, plainTransport } from '../../lib/mcp'
import { readToml } from '../../lib/toml'

// A Vibe config file's `[[mcp_servers]]`, read as the shared server model. A
// table is reduced to its name and transport, so the fragment this repo owns
// holds only what `entryOf` writes: anything else is dropped at the next write.

const SERVERS = 'mcp_servers'

// Vibe names each table's transport. Remote servers take `streamable-http`,
// Vibe's own default, rather than its separate `http`.
const VIBE_TRANSPORT = { http: 'streamable-http', stdio: 'stdio' } as const

function entryOf({ name, transport }: McpServer): Record<string, unknown> {
  return {
    name,
    transport: VIBE_TRANSPORT[transport.kind],
    ...plainEntry(transport),
  }
}

/** Each value as JSON, a valid TOML string or array of strings. */
function render(servers: McpServer[]): string {
  return servers
    .map(server =>
      [
        `[[${SERVERS}]]`,
        ...Object.entries(entryOf(server)).map(
          ([key, value]) => `${key} = ${JSON.stringify(value)}`,
        ),
        '',
      ].join('\n'),
    )
    .join('\n')
}

/** The servers a Vibe config file defines; none when it does not exist. */
export async function readServers(file: string): Promise<McpServer[]> {
  const doc = (await readToml(file)) as Record<string, unknown> | undefined
  const tables = doc?.[SERVERS]
  if (!Array.isArray(tables)) return []
  return tables.flatMap(table => {
    const name = (table as { name?: unknown }).name
    const transport = plainTransport(table)
    return typeof name === 'string' && transport ? [{ name, transport }] : []
  })
}

export async function writeServers(
  file: string,
  servers: McpServer[],
): Promise<void> {
  await writeFile(file, render(servers))
}
