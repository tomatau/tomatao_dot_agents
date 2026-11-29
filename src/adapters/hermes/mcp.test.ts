import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { McpServer } from '../../lib/mcp'
import type { McpConfig } from '../../settings/mcp'
import { parse } from 'yaml'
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
const LABEL = 'hermes-coder'

let dir: string
let file: string
const adapter = () => mcp({ file }, { label: LABEL })
const servers = async () => parse(await readFile(file, 'utf8')).mcp_servers

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'hermes-mcp-'))
  file = join(dir, 'config.yaml')
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('pinning servers in a Hermes profile', () => {
  test('writes both transports, keeping comments and servers it does not manage', async () => {
    // Arrange: a profile with a comment and someone else's server.
    const theirs = { command: 'npx', args: ['their-server'] }
    await writeFile(
      file,
      '# The coder profile.\nmcp_servers:\n  theirs:\n    command: npx\n    args: [their-server]\n',
    )

    // Act
    await adapter().apply([remote, local], managed)

    // Assert
    expect(await readFile(file, 'utf8')).toStartWith('# The coder profile.\n')
    expect(await servers()).toEqual({
      theirs,
      [remote.name]: { url: 'http://127.0.0.1:8888/mcp/profile/' },
      [local.name]: { command: 'bun', args: ['bridge.ts'] },
    })
  })

  test('reads its own writing back, then removes a server it no longer wants', async () => {
    await writeFile(file, 'model:\n  default: some-model\n')
    await adapter().apply([remote, local], managed)

    const rows = await adapter().verify([remote, local], managed)
    await adapter().apply([remote], managed)

    expect(rows.map(r => [r.name, r.state])).toEqual([
      [LABEL, 'ok'],
      [LABEL, 'ok'],
    ])
    expect(Object.keys(await servers())).toEqual([remote.name])
  })

  test('reports a profile that does not exist, and never creates it', async () => {
    const rows = await adapter().apply([remote], managed)

    expect(rows.map(r => r.state)).toEqual(['no-config'])
    expect(await Bun.file(file).exists()).toBe(false)
  })

  test('limits a server to the tools it may use, and adds the limit to an existing pin', async () => {
    // Arrange: the server is already pinned, without a limit.
    const readOnly = { ...remote, tools: ['recall', 'reflect'] }
    await writeFile(file, 'model:\n  default: some-model\n')
    await adapter().apply([remote, local], managed)

    // Act
    const rows = await adapter().apply([readOnly, local], managed)

    // Assert: the limited server is updated where it stands.
    expect(rows.map(r => r.state)).toEqual(['updated', 'ok'])
    expect(Object.keys(await servers())).toEqual([remote.name, local.name])
    expect((await servers())[remote.name]).toEqual({
      url: 'http://127.0.0.1:8888/mcp/profile/',
      tools: { include: ['recall', 'reflect'] },
    })
    expect((await adapter().verify([readOnly, local], managed))[0].state).toBe(
      'ok',
    )
  })

  test('names the entry when its config gives no file', () => {
    expect(() => mcp({ scope: 'user' } as McpConfig, { label: LABEL })).toThrow(
      `config/adapters[.local].yml: ${LABEL} mcp needs \`file\``,
    )
  })
})
