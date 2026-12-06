import type { McpConfig } from './mcp'
import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import { parseMcpConfig } from './mcp'
import { ADAPTERS_YML, configWhere, readConfigYaml, resolvePath } from './yaml'

const WHERE = configWhere(ADAPTERS_YML)

/** An absolute or home-relative path, resolved like every other config path. */
const path = v.pipe(
  nonEmpty,
  v.transform((p: string) => resolvePath(p)),
)

/** A file or directory this machine links into place rather than generates. */
const Link = v.strictObject({
  /** Where the file should live, in absolute or `~` form. */
  dest: path,
  /** What it should be a copy or link of. */
  target: path,
})

/** A link into `skills/`, with rules only a skill link needs. */
const SkillLink = v.strictObject({
  dest: path,
  target: path,
  /** The skills this link takes, rather than every skill in `skills/`. */
  only: v.optional(v.array(nonEmpty)),
  /** A harness config file that must mount `dest`. */
  mount: v.optional(path),
})

const SkillLinks = v.array(SkillLink)

/**
 * `native`, or the links that mirror `skills/`. A union cannot carry a nested
 * fault out of a branch, so the links are read where they sit, and the union
 * only picks the branch.
 */
const Skills = v.pipe(
  v.unknown(),
  v.rawCheck(({ dataset, addIssue }) => {
    if (dataset.value === undefined || dataset.value === 'native') return
    if (!Array.isArray(dataset.value))
      return addIssue({ message: 'must be `native` or a list of links' })
    for (const issue of v.safeParse(SkillLinks, dataset.value).issues ?? [])
      addIssue(issue)
  }),
  v.union([v.literal('native'), SkillLinks]),
)

/** The model-list provider a harness reads, and the file that lists it. */
const Models = v.strictObject({
  /** The config file that lists the model router as a provider. */
  file: path,
})

const Harness = v.strictObject({
  /** The adapter that serves this entry. */
  adapter: v.optional(nonEmpty),
  /** False when this machine does not use the harness. */
  enabled: v.optional(v.boolean()),
  personalisation: v.optional(v.array(Link)),
  skills: v.optional(Skills),
  /** Read by `parseMcpConfig`, which names its own faults per harness. */
  mcp: v.optional(v.unknown()),
  models: v.optional(Models),
})

const Adapters = v.pipe(
  mapping(v.record(v.string(), mapping(Harness))),
  // The schema cannot say which adapter a name serves, so the rule that binds
  // them reads here: a harness's adapter appears in its name.
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return
    for (const [name, cfg] of Object.entries(dataset.value)) {
      const adapter = cfg.adapter ?? name
      if (!name.includes(adapter))
        addIssue({
          path: [
            {
              type: 'object',
              origin: 'value',
              input: dataset.value,
              value: cfg,
              key: name,
            },
          ],
          message: `the name must contain its adapter \`${adapter}\``,
        })
    }
  }),
)

/** Every path, file, or link an adapter wants from the settings file. */
export type AdaptersConfig = Record<string, HarnessConfig>

/** One harness's slice of `config/adapters.yml`. */
export type HarnessConfig = Omit<
  v.InferOutput<typeof Harness>,
  'adapter' | 'mcp'
> & {
  /** The adapter that serves this entry. */
  adapter: string
  /** Pinning settings for this harness, from its own block. */
  mcp?: McpConfig
}

/** `harness -> link list`, the shape the skill-link planner works over. */
export type HarnessLinks = Record<string, SkillLink[]>

/** Where a harness lists its model providers. */
export type ModelsConfig = v.InferOutput<typeof Models>

/** A file or directory this machine links into place rather than generates. */
export type AdapterLink = v.InferOutput<typeof Link>

/** A link into `skills/`, with rules only a skill link needs. */
export type SkillLink = v.InferOutput<typeof SkillLink>

/** Read every harness the file lists, each with its mcp block's own faults named. */
export function parseAdaptersConfig(value: unknown): AdaptersConfig {
  const declared = parseWith(WHERE, Adapters, value ?? {})
  return Object.fromEntries(
    Object.entries(declared).map(([name, cfg]) => {
      const { mcp, ...rest } = cfg
      const harness: HarnessConfig = {
        ...rest,
        adapter: cfg.adapter ?? name,
        mcp: mcp === undefined ? undefined : parseMcpConfig(name, mcp),
      }
      return [name, harness]
    }),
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
