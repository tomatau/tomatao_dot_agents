import type { McpConfig } from './mcp'
import { asRecord, asRecordOf, requireString, stringArray } from '../lib/parse'
import { MCP_KEYS, parseMcpConfig } from './mcp'
import { ADAPTERS_YML, configWhere, readConfigYaml, resolvePath } from './yaml'

const WHERE = configWhere(ADAPTERS_YML)
const HARNESS_KEYS = [
  'adapter',
  'enabled',
  'personalisation',
  'skills',
  'mcp',
  'models',
]
const MODELS_KEYS = ['file']
const LINK_KEYS = ['dest', 'target']
const SKILL_LINK_KEYS = [...LINK_KEYS, 'only', 'mount']

export interface AdapterLink {
  dest: string
  target: string
}

/** A link to mirror `skills/` through, narrowed to `only` the skills it names. */
export interface SkillLink extends AdapterLink {
  only?: string[]
  /** A harness config file that must mount `dest`, for a harness that reads skills there. */
  mount?: string
}

/** `harness -> link list`, the shape the skill-link planner works over. */
export type HarnessLinks = Record<string, SkillLink[]>

/** One harness's slice of `config/adapters.yml`. */
export interface HarnessConfig {
  /** The adapter that serves this entry: its own name unless it says otherwise. */
  adapter: string
  /** False when this machine does not use the harness, so nothing is wired for it. */
  enabled?: boolean
  personalisation?: AdapterLink[]
  /** Links to mirror `skills/` into, or `"native"` when the harness finds them itself. */
  skills?: SkillLink[] | 'native'
  mcp?: McpConfig
  /** The config file that lists the model router as a provider. */
  models?: ModelsConfig
}

/** Where a harness lists its model providers. */
export interface ModelsConfig {
  file: string
}

export type AdaptersConfig = Record<string, HarnessConfig>

function linkEntries(where: string, value: unknown): unknown[] {
  if (!Array.isArray(value))
    throw new Error(`${where}: expected a list of links`)
  return value
}

function parseLink(at: string, raw: Record<string, unknown>): AdapterLink {
  return {
    dest: resolvePath(requireString(at, raw, 'dest')),
    target: resolvePath(requireString(at, raw, 'target')),
  }
}

function parseLinks(where: string, value: unknown): AdapterLink[] {
  return linkEntries(where, value).map((entry, i) => {
    const at = `${where}: link ${i + 1}`
    return parseLink(at, asRecordOf(at, entry, LINK_KEYS))
  })
}

function parseSkills(where: string, value: unknown): HarnessConfig['skills'] {
  if (value === undefined) return undefined
  if (value === 'native') return 'native'
  return linkEntries(`${where} skills`, value).map((entry, i) => {
    const at = `${where} skills: link ${i + 1}`
    const raw = asRecordOf(at, entry, SKILL_LINK_KEYS)
    const only =
      raw.only === undefined ? undefined : stringArray(at, raw, 'only')
    const mount =
      raw.mount === undefined
        ? undefined
        : resolvePath(requireString(at, raw, 'mount'))
    return { ...parseLink(at, raw), only, mount }
  })
}

function parseModels(where: string, value: unknown): ModelsConfig {
  const at = `${where} models`
  const raw = asRecordOf(at, value, MODELS_KEYS)
  return { file: resolvePath(requireString(at, raw, 'file')) }
}

function parseEnabled(where: string, value: unknown): boolean | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'boolean') {
    throw new Error(`${where}: \`enabled\` must be true or false`)
  }
  return value
}

/**
 * An item's adapter, which its name must contain, so the name says which
 * harness it wires (`hermes-coder` for `hermes`) and its rows never mislead.
 */
function parseAdapter(
  where: string,
  name: string,
  raw: Record<string, unknown>,
): string {
  if (raw.adapter === undefined) return name
  const adapter = requireString(where, raw, 'adapter')
  if (!name.includes(adapter)) {
    throw new Error(
      `${where}: the name must contain its adapter \`${adapter}\``,
    )
  }
  return adapter
}

function parseHarness(name: string, value: unknown): HarnessConfig {
  const where = `${WHERE}: ${name}`
  const raw = asRecordOf(where, value, HARNESS_KEYS)
  return {
    adapter: parseAdapter(where, name, raw),
    enabled: parseEnabled(where, raw.enabled),
    personalisation:
      raw.personalisation === undefined
        ? undefined
        : parseLinks(`${where} personalisation`, raw.personalisation),
    skills: parseSkills(where, raw.skills),
    mcp:
      raw.mcp === undefined
        ? undefined
        : parseMcpConfig(name, asRecordOf(`${where} mcp`, raw.mcp, MCP_KEYS)),
    models:
      raw.models === undefined ? undefined : parseModels(where, raw.models),
  }
}

export function parseAdaptersConfig(value: unknown): AdaptersConfig {
  const raw = asRecord(WHERE, value ?? {})
  return Object.fromEntries(
    Object.entries(raw).map(([name, cfg]) => [name, parseHarness(name, cfg)]),
  )
}

/** Every harness the file lists, enabled or not — what bootstrap asks about. */
export async function loadDeclaredHarnesses(): Promise<AdaptersConfig> {
  return parseAdaptersConfig(readConfigYaml(ADAPTERS_YML))
}

/**
 * Only the harnesses this machine uses. Filtering here means no loader, and
 * therefore no adapter, ever acts on a harness that is switched off — so
 * nothing creates its config directory, or leaves a stale pin behind.
 */
export async function loadAdaptersConfig(): Promise<AdaptersConfig> {
  const declared = await loadDeclaredHarnesses()
  return Object.fromEntries(
    Object.entries(declared).filter(([, cfg]) => cfg.enabled !== false),
  )
}
