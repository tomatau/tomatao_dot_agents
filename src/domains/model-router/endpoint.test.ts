import { expect, test } from 'bun:test'
import { parseModelRouterConfig } from '../../settings/model-router'
import { routerEndpoint } from './endpoint'

test('offers the banded routes at the listen address, leaving pinned ones out', () => {
  const config = parseModelRouterConfig('config/example.yml', {
    listen: '127.0.0.1:9000',
    blend: { input: 1, output: 1 },
    tiers: { free: 0 },
    bands: { any: [0, 100] },
    providers: {
      known: {
        vendor: 'openrouter',
        keyEnv: 'KNOWN_KEY',
        models: [{ model: 'm', score: 50 }],
      },
    },
    routes: {
      second: { band: 'any', tiers: ['free'] },
      first: { band: 'any', tiers: ['free'] },
    },
    pinned: { decide: ['known/jev'] },
  })

  expect(routerEndpoint(config)).toEqual({
    name: 'model-router',
    baseUrl: 'http://127.0.0.1:9000/v1',
    models: ['second', 'first'],
  })
})
