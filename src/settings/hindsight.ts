import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import { readSettingsFile } from './local'
import { HINDSIGHT_ENV_LOCAL } from './paths'
import { HINDSIGHT_YML, configWhere, readConfigYaml } from './yaml'

const WHERE = configWhere(HINDSIGHT_YML)
const ACCESS = ['read', 'write'] as const

let serviceEnvironment: Record<string, string> | undefined

/** Load once per command, just as the service sources its environment once at startup. */
function serviceSetting(key: string): string | undefined {
  serviceEnvironment ??= readSettingsFile(HINDSIGHT_ENV_LOCAL)
  return serviceEnvironment[key]?.trim() || undefined
}

const Bank = v.strictObject({
  /** What a caller passes to name this bank. */
  id: nonEmpty,
  /** Whether the caller may only read this bank, or write to it too. */
  access: v.picklist(ACCESS),
})

const Hindsight = mapping(
  v.strictObject({
    /** Server base URL; the `HINDSIGHT_API_*` env vars override it. */
    url: v.pipe(
      nonEmpty,
      v.url(),
      v.transform(url => url.replace(/\/$/, '')),
    ),
    /** The banks this service holds, each at least one of them declared. */
    banks: v.pipe(
      v.array(Bank),
      v.minLength(1, 'must list at least one entry'),
    ),
  }),
)

export type BankConfig = v.InferOutput<typeof Bank>

export type HindsightConfig = v.InferOutput<typeof Hindsight>

/**
 * What the config declares: where the service runs, and the banks it holds.
 */
export function parseHindsightConfig(raw: unknown): HindsightConfig {
  return parseWith(WHERE, Hindsight, raw ?? {})
}

export async function loadHindsightConfig(): Promise<HindsightConfig> {
  return parseHindsightConfig(readConfigYaml(HINDSIGHT_YML))
}

/**
 * Hindsight API base URL: `HINDSIGHT_API_URL`, else `HINDSIGHT_API_HOST`/`_PORT`,
 * else the `url` from config/hindsight.yml that the caller passes in.
 */
export function hindsightApiUrl(configured: string): string {
  const explicit = serviceSetting('HINDSIGHT_API_URL')
  if (explicit) return explicit.replace(/\/$/, '')
  // A half-set env overrides only its half; the rest comes from `configured`.
  const base = new URL(configured)
  const host = serviceSetting('HINDSIGHT_API_HOST')
  const port = serviceSetting('HINDSIGHT_API_PORT')
  if (host) base.hostname = host
  if (port) base.port = port
  return base.origin
}
