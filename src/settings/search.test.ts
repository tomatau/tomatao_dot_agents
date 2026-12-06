import { expect, test } from 'bun:test'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { REPO } from './paths'
import { parseSearchIndexes } from './search'

test('reads each index, resolving its database like other config paths', () => {
  // Arrange
  const raw = {
    indexes: {
      notes: { db: 'fidx/notes.db', description: 'My notes.' },
      specs: { db: '~/specs/index.db', description: 'Specs.' },
    },
  }
  const expected = [
    {
      name: 'notes',
      db: join(REPO, 'fidx/notes.db'),
      description: 'My notes.',
    },
    {
      name: 'specs',
      db: join(homedir(), 'specs/index.db'),
      description: 'Specs.',
    },
  ]

  // Act
  const indexes = parseSearchIndexes(raw)

  // Assert
  expect(indexes).toEqual(expected)
})

test.each([
  ['a misspelt key', { indexs: {} }, 'indexs: Invalid key: Expected never'],
  [
    'a misspelt index setting',
    { indexes: { notes: { db: 'x.db', descripton: 'x' } } },
    'indexes.notes.descripton: Invalid key: Expected never',
  ],
  ['the config as a list', [], 'config/search[.local].yml: must be a mapping'],
  [
    'indexes as a list of keys',
    { indexes: ['notes'] },
    'indexes: must be a mapping',
  ],
  [
    'indexes as a list of entries',
    { indexes: [{ db: 'x.db', description: 'x' }] },
    'indexes: must be a mapping',
  ],
  [
    'an index without a database',
    { indexes: { notes: { description: 'x' } } },
    'indexes.notes.db: Invalid key: Expected "db" but received undefined',
  ],
  [
    'an index with a blank database',
    { indexes: { notes: { db: '   ', description: 'x' } } },
    'indexes.notes.db: must not be empty',
  ],
  [
    'an index without a description',
    { indexes: { notes: { db: 'x.db' } } },
    'indexes.notes.description: Invalid key: Expected "description"',
  ],
])('refuses %s', (_case, raw, message) => {
  // Act / Assert
  expect(() => parseSearchIndexes(raw)).toThrow(message)
})

test.each([
  ['nothing declared', undefined],
  ['an empty file', null],
  ['an empty `indexes`', { indexes: {} }],
  ['a null `indexes`', { indexes: null }],
])('offers no indexes for %s', (_case, raw) => {
  expect(parseSearchIndexes(raw)).toEqual([])
})
