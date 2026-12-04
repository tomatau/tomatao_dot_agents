import { describe, expect, test } from 'bun:test'
import { parseModelRouterConfig } from '../../settings/model-router'
import { gatewayToml } from './gateway'

const declared = {
  listen: '127.0.0.1:9000',
  blend: { input: 3, output: 1 },
  tiers: { free: 0, cheap: 3, premium: 5 },
  bands: { low: [0, 20], high: [20, 100] },
  providers: {
    known: {
      vendor: 'openrouter',
      keyEnv: 'KNOWN_KEY',
      models: [
        { model: 'weak:free', score: 5 },
        { model: 'tie-first', score: 30 },
        { model: 'dear', score: 60, price: { in: 4, out: 8 } },
      ],
    },
    compatible: {
      baseUrl: 'https://example.test/v1',
      keyEnv: 'COMPATIBLE_KEY',
      models: [
        { model: 'strong', score: 40 },
        { model: 'tie-second', score: 30, estimated: true },
        { model: 'on-the-limit', score: 35, price: { in: 1, out: 9 } },
      ],
    },
  },
  routes: {
    up: { band: 'high', tiers: ['free', 'cheap', 'premium'] },
    down: { band: 'low', tiers: ['free'] },
  },
  pinned: { decide: ['known/jev'] },
}

const written = (config: unknown) =>
  gatewayToml(parseModelRouterConfig('config/example.yml', config))

const rendered = (config: unknown) =>
  Bun.TOML.parse(written(config)) as {
    listen: string
    providers: Record<string, unknown>
    routes: Record<string, { to: string[] }>
  }

describe('the rendered gateway config', () => {
  test('orders a route by tier, then score, then declaration', () => {
    const { routes } = rendered(declared)

    expect(routes.up?.to).toEqual([
      'compatible/strong',
      'known/tie-first',
      'compatible/tie-second',
      'compatible/on-the-limit',
      'known/dear',
    ])
  })

  test('keeps a route within its band, and a pinned route as declared', () => {
    const { routes } = rendered(declared)

    expect(routes.down?.to).toEqual(['known/weak:free'])
    expect(routes.decide?.to).toEqual(['known/jev'])
  })

  test('connects each provider by its vendor or its endpoint', () => {
    const { listen, providers } = rendered(declared)

    expect(listen).toBe(declared.listen)
    expect(providers).toEqual({
      known: { vendor: 'openrouter', key: 'env:KNOWN_KEY' },
      compatible: {
        formats: ['openai-chat'],
        base_url: 'https://example.test/v1',
        key: 'env:COMPATIBLE_KEY',
      },
    })
  })

  test('lists several targets one to a line', () => {
    const several = { ...declared, pinned: { decide: ['known/a', 'known/b'] } }

    expect(written(several)).toContain(
      '[routes.decide]\nto = [\n  "known/a",\n  "known/b",\n]\ntries = 1',
    )
  })
})

test.each([
  [
    'a model priced above every tier',
    { tiers: { free: 0, cheap: 3, premium: 4 } },
    'known/dear: blended price 5.00 is above every tier',
  ],
  [
    'a route with nothing in its band',
    { routes: { up: { band: 'low', tiers: ['premium'] } } },
    'route up: no model in its band and tiers',
  ],
])('refuses %s', (_case, change, expectedDetail) => {
  const changed = { ...declared, ...change }

  expect(() => written(changed)).toThrow(expectedDetail)
})
