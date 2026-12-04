import { expect, test } from 'bun:test'
import { parseModelRouterConfig } from './model-router'

const WHERE = 'config/example.yml'

const provider = (settings: object) => ({
  providers: { known: { keyEnv: 'KNOWN_KEY', ...settings } },
})

const declared = {
  listen: '127.0.0.1:9000',
  blend: { input: 1, output: 1 },
  tiers: { free: 0, cheap: 3 },
  bands: { any: [0, 100] },
  ...provider({ vendor: 'openrouter' }),
  routes: { up: { band: 'any', tiers: ['free'] } },
}

test.each([
  [
    'a band whose bounds are reversed',
    { bands: { any: [100, 0] } },
    'bands.any: must be [lower, upper], lower below upper',
  ],
  [
    'an estimate that is not true or false',
    provider({
      vendor: 'openrouter',
      models: [{ model: 'vague', score: 5, estimated: 'roughly' }],
    }),
    'providers.known.models.0.estimated: Invalid type: Expected boolean but received "roughly"',
  ],
  [
    'a price below zero',
    provider({
      vendor: 'openrouter',
      models: [{ model: 'odd', score: 5, price: { in: -1, out: 1 } }],
    }),
    'providers.known.models.0.price.in: must be 0 or more',
  ],
  [
    'a provider with both a vendor and an endpoint',
    provider({ vendor: 'openrouter', baseUrl: 'https://example.test/v1' }),
    'providers.known: needs either `vendor` or `baseUrl`',
  ],
  [
    'tiers out of price order',
    { tiers: { cheap: 3, free: 0 } },
    'tiers: must rise in price, cheapest first',
  ],
  [
    'a route naming an unknown band',
    { routes: { up: { band: 'vast', tiers: ['free'] } } },
    'route up: unknown band `vast`',
  ],
  [
    'a route naming an unknown tier',
    { routes: { up: { band: 'any', tiers: ['gratis'] } } },
    'route up: unknown tier `gratis`',
  ],
  [
    'a pinned target with no provider',
    { pinned: { decide: ['absent/jev'] } },
    'pinned decide: `absent/jev` names no declared provider',
  ],
  [
    'a name both banded and pinned',
    { pinned: { up: ['known/jev'] } },
    'route up is also pinned',
  ],
])('refuses %s', (_case, change, expectedDetail) => {
  const changed = { ...declared, ...change }

  expect(() => parseModelRouterConfig(WHERE, changed)).toThrow(expectedDetail)
})
