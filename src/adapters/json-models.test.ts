import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ModelEndpoint } from './types'
import { parse } from 'jsonc-parser'
import { jsonModelsAdapter } from './json-models'

const router: ModelEndpoint = {
  name: 'router',
  baseUrl: 'http://127.0.0.1:9000/v1',
  models: ['cheap', 'strong'],
}

let dir: string
let file: string

const adapter = () =>
  jsonModelsAdapter({
    name: 'harness',
    file,
    key: endpoint => ['providers', endpoint.name],
    entry: endpoint => ({
      baseUrl: endpoint.baseUrl,
      models: endpoint.models,
    }),
  })

const providers = async (): Promise<Record<string, unknown>> =>
  parse(await readFile(file, 'utf8')).providers

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'json-models-'))
  file = join(dir, 'models.json')
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('listing an endpoint in a harness config', () => {
  test('adds it beside the user’s providers, keeping their comments', async () => {
    // Arrange
    await writeFile(
      file,
      '{\n  // mine\n  "providers": { "theirs": { "baseUrl": "https://x.test" } }\n}\n',
    )

    // Act
    const row = await adapter().apply(router)

    // Assert
    expect(row).toEqual({ name: 'harness', state: 'added', detail: 'router' })
    expect(await readFile(file, 'utf8')).toContain('// mine')
    expect(await providers()).toEqual({
      theirs: { baseUrl: 'https://x.test' },
      router: { baseUrl: router.baseUrl, models: router.models },
    })
  })

  test('is idempotent, reporting no change on a second run', async () => {
    await adapter().apply(router)
    const before = await readFile(file, 'utf8')

    const row = await adapter().apply(router)

    expect(row.state).toBe('ok')
    expect(await readFile(file, 'utf8')).toBe(before)
  })

  test('rewrites an entry that no longer matches the endpoint', async () => {
    await adapter().apply(router)

    const row = await adapter().apply({ ...router, models: ['cheap'] })

    expect(row.state).toBe('updated')
    expect(await providers()).toEqual({
      router: { baseUrl: router.baseUrl, models: ['cheap'] },
    })
  })
})

describe('verifying a harness config', () => {
  test('reports a missing entry without writing', async () => {
    const row = await adapter().verify(router)

    expect(row.state).toBe('missing')
    expect(await Bun.file(file).exists()).toBe(false)
  })

  test('reports an entry that differs as outdated', async () => {
    await adapter().apply(router)

    const row = await adapter().verify({
      ...router,
      baseUrl: 'http://127.0.0.1:9001/v1',
    })

    expect(row.state).toBe('outdated')
  })
})
