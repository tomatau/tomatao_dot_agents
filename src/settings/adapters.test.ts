import { describe, expect, test } from 'bun:test'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseAdaptersConfig } from './adapters'

const home = homedir()
const repo = process.cwd()

describe('reading the declared harnesses', () => {
  test('serves each entry from the adapter it declares', () => {
    const config = parseAdaptersConfig({
      'hermes-coder': { adapter: 'hermes' },
      claude: { adapter: 'claude' },
    })

    expect(config['hermes-coder'].adapter).toBe('hermes')
    expect(config['claude'].adapter).toBe('claude')
  })

  test('serves an entry naming no adapter from itself', () => {
    const config = parseAdaptersConfig({ 'zed-config': {} })

    expect(config['zed-config']).toEqual({
      adapter: 'zed-config',
      mcp: undefined,
    })
  })

  test('reads every path like the rest of the config does', () => {
    const config = parseAdaptersConfig({
      'cursor-warp': {
        adapter: 'warp',
        profile: 'assistant',
        personalisation: [{ dest: '~/.cursor/rules', target: 'skills' }],
        skills: [
          { dest: '~/.cursor/AGENTS.md', target: 'skills', mount: 'config' },
        ],
        models: { file: '~/.cursor/models.json' },
      },
    })

    expect(config['cursor-warp']).toEqual({
      adapter: 'warp',
      mcp: undefined,
      profile: 'assistant',
      personalisation: [
        { dest: join(home, '.cursor/rules'), target: join(repo, 'skills') },
      ],
      skills: [
        {
          dest: join(home, '.cursor/AGENTS.md'),
          target: join(repo, 'skills'),
          mount: join(repo, 'config'),
        },
      ],
      models: { file: join(home, '.cursor/models.json') },
    })
  })

  test('reads `native` skills and a switch off, leaving their types as declared', () => {
    const config = parseAdaptersConfig({
      'claude-code': { adapter: 'claude', skills: 'native', enabled: false },
    })

    expect(config['claude-code'].skills).toBe('native')
    expect(config['claude-code'].enabled).toBe(false)
  })

  test('reads an mcp block with its target resolved and its list kept', () => {
    const config = parseAdaptersConfig({
      'codex-config': {
        adapter: 'codex',
        mcp: { file: '~/.codex/config.toml', enable: ['shared-memory'] },
      },
    })

    expect(config['codex-config'].mcp).toEqual({
      file: join(home, '.codex/config.toml'),
      enable: ['shared-memory'],
    })
  })
})

describe('refusing what no adapter could use', () => {
  test.each([
    [
      'the config as a list',
      [],
      'config/adapters[.local].yml: must be a mapping',
    ],
    [
      'an entry as a list',
      { claude: [] },
      'config/adapters[.local].yml: claude: must be a mapping',
    ],
    [
      'an entry a bare string names',
      { claude: 'claude' },
      'claude: Invalid type: Expected Object but received "claude"',
    ],
    [
      'an adapter its name does not contain',
      { claude: { adapter: 'antigravity' } },
      'config/adapters[.local].yml: claude: the name must contain its adapter `antigravity`',
    ],
    [
      'a misspelt key in the entry',
      { claude: { dest: 'x' } },
      'claude.dest: Invalid key: Expected never but received "dest"',
    ],
    [
      'a misspelt key in the mcp block',
      { claude: { mcp: { dest: 'x', file: 'f' } } },
      'claude.mcp.dest: Invalid key: Expected never but received "dest"',
    ],
    [
      'a misspelt key in a link',
      { claude: { personalisation: [{ dest: 'x' }] } },
      'claude.personalisation.0.target: Invalid key: Expected "target" but received undefined',
    ],
    [
      'a misspelt key in the models list',
      { claude: { models: { file: 'f', key: 'k' } } },
      'claude.models.key: Invalid key: Expected never but received "key"',
    ],
    [
      'a skill link naming no target',
      { claude: { skills: [{ dest: 'x' }] } },
      'claude.skills.0.target: Invalid key: Expected "target" but received undefined',
    ],
    [
      'an `only` list that is not a list',
      { claude: { skills: [{ dest: 'x', target: 'y', only: 'code' }] } },
      'claude.skills.0.only: Invalid type: Expected Array but received "code"',
    ],
    [
      'skills that are neither `native` nor a list',
      { claude: { skills: 'every skill' } },
      'claude.skills: must be `native` or a list of links',
    ],
    [
      'a blank name in an `only` list',
      { claude: { skills: [{ dest: 'x', target: 'y', only: ['  '] }] } },
      'claude.skills.0.only.0: must not be empty',
    ],
    [
      'a switch off that is not a yes or no',
      { claude: { enabled: 'false' } },
      'claude.enabled: Invalid type: Expected boolean but received "false"',
    ],
    [
      'a link path that is blank',
      { claude: { personalisation: [{ dest: ' ', target: 'y' }] } },
      'claude.personalisation.0.dest: must not be empty',
    ],
    [
      'personalisation naming no profile',
      { claude: { personalisation: [{ dest: 'x', target: 'y' }] } },
      'config/adapters[.local].yml: claude: personalisation needs a `profile`',
    ],
  ])('refuses %s', (_case, raw, message) => {
    // Act / Assert
    expect(() => parseAdaptersConfig(raw)).toThrow(message)
  })
})
