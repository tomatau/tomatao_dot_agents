import { expect, test } from 'bun:test'
import { parseHindsightConfig } from './hindsight'

const VALID = {
  url: 'http://127.0.0.1:8888',
  banks: [
    { id: 'profile', access: 'read' },
    { id: 'learnings', access: 'write' },
  ],
}

test('reads the service URL, dropping the slash a caller typed after it', () => {
  // Act
  const config = parseHindsightConfig({
    ...VALID,
    url: 'http://127.0.0.1:8888/',
  })

  // Assert
  expect(config.url).toBe('http://127.0.0.1:8888')
})

test('reads each bank, keeping the access it declares', () => {
  // Act
  const config = parseHindsightConfig(VALID)

  // Assert
  expect(config.banks).toEqual([
    { id: 'profile', access: 'read' },
    { id: 'learnings', access: 'write' },
  ])
})

test.each([
  [
    'the config as a list',
    [],
    'config/hindsight[.local].yml: must be a mapping',
  ],
  [
    'a misspelt key',
    { url: 'http://a.example', banks: [], bank: [] },
    'bank: Invalid key: Expected never',
  ],
  [
    'the URL missing',
    { banks: [{ id: 'profile', access: 'read' }] },
    'url: Invalid key: Expected "url" but received undefined',
  ],
  [
    'the URL unparsable',
    { url: '127.0.0.1:8888', banks: [{ id: 'profile', access: 'read' }] },
    'url: Invalid URL: Received "127.0.0.1:8888"',
  ],
  [
    'no banks',
    { url: 'http://a.example', banks: [] },
    'banks: must list at least one entry',
  ],
  [
    'banks given as a mapping',
    {
      url: 'http://a.example',
      banks: { profile: { id: 'profile', access: 'read' } },
    },
    'banks: Invalid type: Expected Array but received Object',
  ],
  [
    'a bank given by name alone',
    { url: 'http://a.example', banks: ['profile'] },
    'banks.0: Invalid type: Expected Object but received "profile"',
  ],
  [
    'an access neither reader nor writer',
    { url: 'http://a.example', banks: [{ id: 'profile', access: 'admin' }] },
    'banks.0.access: Invalid type: Expected ("read" | "write") but received "admin"',
  ],
  [
    'a bank without an id',
    { url: 'http://a.example', banks: [{ access: 'read' }] },
    'banks.0.id: Invalid key: Expected "id" but received undefined',
  ],
])('refuses %s', (_case, raw, message) => {
  // Act / Assert
  expect(() => parseHindsightConfig(raw)).toThrow(message)
})
