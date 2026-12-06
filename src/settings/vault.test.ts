import { expect, test } from 'bun:test'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { REPO } from './paths'
import { parseVaultConfig } from './vault'

test('reads the two paths, leaving them as the vault declares them', () => {
  // Arrange
  const raw = {
    syncConfig: '_system/config/memory-sync.yml',
    searchConfig: '_system/config/search-sync.yml',
  }

  // Act
  const vault = parseVaultConfig(raw)

  // Assert
  expect(vault.syncConfig).toBe('_system/config/memory-sync.yml')
  expect(vault.searchConfig).toBe('_system/config/search-sync.yml')
})

test('resolves the vault location like other config paths', () => {
  // Arrange
  const raw = {
    dir: '~/Documents/obsidian/notes',
    syncConfig: 'a.yml',
    searchConfig: 'b.yml',
  }

  // Act
  const vault = parseVaultConfig(raw)

  // Assert: a bare path sits in this checkout, `~` in home.
  expect(vault.dir).toBe(join(homedir(), 'Documents/obsidian/notes'))
  expect(
    parseVaultConfig({ dir: REPO, syncConfig: 'a', searchConfig: 'b' }).dir,
  ).toBe(REPO)
})

test('offers no location when the local file declares none', () => {
  expect(
    parseVaultConfig({ syncConfig: 'a.yml', searchConfig: 'b.yml' }).dir,
  ).toBeUndefined()
})

test.each([
  ['the config as a list', [], 'config/vault[.local].yml: must be a mapping'],
  [
    'a misspelt key',
    { syncConfigPath: 'a.yml' },
    'syncConfigPath: Invalid key: Expected never',
  ],
  [
    'the sync path missing',
    { searchConfig: 'b.yml' },
    'syncConfig: Invalid key: Expected "syncConfig" but received undefined',
  ],
  [
    'the search path missing',
    { syncConfig: 'a.yml' },
    'searchConfig: Invalid key: Expected "searchConfig" but received undefined',
  ],
  [
    'a blank path',
    { syncConfig: '  ', searchConfig: 'b.yml' },
    'syncConfig: must not be empty',
  ],
  [
    'a path that is a number',
    { syncConfig: 3, searchConfig: 'b.yml' },
    'syncConfig: Invalid type: Expected string but received 3',
  ],
  [
    'a location that is a list',
    { dir: ['a'], syncConfig: 'a', searchConfig: 'b' },
    'dir: Invalid type: Expected string but received Array',
  ],
])('refuses %s', (_case, raw, message) => {
  // Act / Assert
  expect(() => parseVaultConfig(raw)).toThrow(message)
})
