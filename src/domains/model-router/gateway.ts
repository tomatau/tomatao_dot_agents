import { writeFile } from 'node:fs/promises'
import type { ModelRouterConfig, Provider } from '../../settings/model-router'
import { loadModelRouterConfig } from '../../settings/model-router'
import { MODEL_ROUTER_GATEWAY, displayPath } from '../../settings/paths'
import { assembleRoutes } from './routes'

const HEADER = `# Generated from config/model-router.yml by \`just model-router render\`.
# Respan Gateway config: https://www.respan.ai/docs/oss-gateway/introduction`

const BARE_KEY = /^[A-Za-z0-9_-]+$/

const tomlKey = (key: string): string =>
  BARE_KEY.test(key) ? key : JSON.stringify(key)

/** JSON's strings, numbers, booleans, and flat lists are TOML's too. */
function tomlValue(value: unknown): string {
  if (!Array.isArray(value) || value.length < 2) return JSON.stringify(value)
  const items = value.map(item => `  ${JSON.stringify(item)},`)
  return ['[', ...items, ']'].join('\n')
}

function table(header: string, entries: Record<string, unknown>): string {
  const lines = Object.entries(entries).map(
    ([key, value]) => `${key} = ${tomlValue(value)}`,
  )
  return [`[${header}]`, ...lines].join('\n')
}

function providerTable(
  name: string,
  { vendor, baseUrl, keyEnv }: Provider,
): string {
  const endpoint = vendor
    ? { vendor }
    : { formats: ['openai-chat'], base_url: baseUrl }
  return table(`providers.${tomlKey(name)}`, {
    ...endpoint,
    key: `env:${keyEnv}`,
  })
}

/** The whole config the gateway reads. */
export function gatewayToml(config: ModelRouterConfig): string {
  const server = [
    `listen = ${JSON.stringify(config.listen)}`,
    'log = "text"',
    'ui = true',
  ].join('\n')
  const routes = [...assembleRoutes(config)].map(([name, targets]) =>
    table(`routes.${tomlKey(name)}`, { to: targets, tries: 1 }),
  )
  const sections = [
    HEADER,
    server,
    ...Object.entries(config.providers).map(([name, provider]) =>
      providerTable(name, provider),
    ),
    ...routes,
    table('plugins.request_log', { history: 1000 }),
  ]
  return `${sections.join('\n\n')}\n`
}

export async function render(): Promise<void> {
  await writeFile(MODEL_ROUTER_GATEWAY, gatewayToml(loadModelRouterConfig()))
  console.log(`wrote ${displayPath(MODEL_ROUTER_GATEWAY)}`)
}
