import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { McpServer } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import { mcp } from './mcp'

const remote: McpServer = {
  name: 'shared-memory-profile',
  transport: { kind: 'http', url: 'http://127.0.0.1:8888/mcp/profile/' },
}
const local: McpServer = {
  name: 'project-memory',
  transport: { kind: 'stdio', command: 'bun', args: ['bridge.ts'] },
}
const managed = new Set([remote.name, local.name])
const LABEL = 'vibe'

let home: string
let file: string
const adapter = () => mcp({ file }, { label: LABEL })
const servers = async () =>
  (Bun.TOML.parse(await readFile(file, 'utf8')) as { mcp_servers: unknown[] })
    .mcp_servers

beforeEach(async () => {
  home = join(await mkdtemp(join(tmpdir(), 'vibe-mcp-')), '.vibe')
  file = join(home, 'config.d', 'agents.toml')
})
afterEach(async () => {
  await rm(join(home, '..'), { recursive: true, force: true })
})

describe('pinning servers in a Vibe config fragment', () => {
  test('writes both transports into a fragment of its own', async () => {
    await mkdir(home)

    const rows = await adapter().apply([remote, local], managed)

    expect(rows.map(r => r.state)).toEqual(['added', 'added'])
    expect(await servers()).toEqual([
      {
        name: remote.name,
        transport: 'streamable-http',
        url: 'http://127.0.0.1:8888/mcp/profile/',
      },
      {
        name: local.name,
        transport: 'stdio',
        command: 'bun',
        args: ['bridge.ts'],
      },
    ])
  })

  test('keeps only what it writes, so a hand-added table cannot break the fragment', async () => {
    // Arrange: a server with an auth table, which Vibe's parser needs as TOML.
    await mkdir(join(home, 'config.d'), { recursive: true })
    await writeFile(
      file,
      '[[mcp_servers]]\nname = "theirs"\ntransport = "streamable-http"\nurl = "http://theirs/"\n\n[mcp_servers.auth]\ntype = "static"\n',
    )

    // Act
    await adapter().apply([remote], managed)

    // Assert: their server stays, reduced to its transport, and only ours added.
    expect(await readFile(file, 'utf8')).not.toContain('auth')
    expect(await servers()).toEqual([
      { name: 'theirs', transport: 'streamable-http', url: 'http://theirs/' },
      expect.objectContaining({ name: remote.name }),
    ])
  })

  test('reads its own writing back, then removes a server it no longer wants', async () => {
    await mkdir(home)
    await adapter().apply([remote, local], managed)

    const rows = await adapter().verify([remote, local], managed)
    await adapter().apply([remote], managed)

    expect(rows.map(r => r.state)).toEqual(['ok', 'ok'])
    expect(await servers()).toEqual([
      expect.objectContaining({ name: remote.name }),
    ])
  })

  test('reports a Vibe home that does not exist, and never creates it', async () => {
    const rows = await adapter().apply([remote], managed)

    expect(rows.map(r => r.state)).toEqual(['no-config'])
    expect(await Bun.file(file).exists()).toBe(false)
  })

  test('reports a conflict when config.toml defines a server it pins, since that one wins', async () => {
    // Arrange: the user's config.toml names the server with another endpoint.
    await mkdir(home)
    await writeFile(
      join(home, 'config.toml'),
      '[[mcp_servers]]\nname = "shared-memory-profile"\ntransport = "streamable-http"\nurl = "http://elsewhere/"\n',
    )

    // Act
    const applied = await adapter().apply([remote, local], managed)
    const verified = await adapter().verify([remote, local], managed)

    // Assert: the fragment is still written, and both runs name the clash.
    expect(applied.map(r => r.state)).toEqual(['conflict', 'added'])
    expect(verified.map(r => r.state)).toEqual(['conflict', 'ok'])
    expect(verified[0].detail).toContain('http://elsewhere/')
  })

  test('names the entry when its config gives no file', () => {
    expect(() => mcp({ scope: 'user' } as McpConfig, { label: LABEL })).toThrow(
      `config/adapters[.local].yml: ${LABEL} mcp needs \`file\``,
    )
  })
})
