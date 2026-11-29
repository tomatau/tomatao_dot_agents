import { describe, expect, test } from 'bun:test'
import { parseAdaptersConfig } from './adapters'

describe('an item naming its adapter', () => {
  test('is served by that adapter when its name contains it', () => {
    const config = parseAdaptersConfig({
      'hermes-coder': { adapter: 'hermes' },
    })

    expect(config['hermes-coder'].adapter).toBe('hermes')
  })

  test('rejects a name that does not contain it', () => {
    expect(() =>
      parseAdaptersConfig({ claude: { adapter: 'antigravity' } }),
    ).toThrow(
      'config/adapters[.local].yml: claude: the name must contain its adapter `antigravity`',
    )
  })
})
