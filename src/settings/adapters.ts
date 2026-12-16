import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import { McpBlock } from './mcp'
import { ADAPTERS_YML, configWhere, filePath, readConfigYaml } from './yaml'

const WHERE = configWhere(ADAPTERS_YML)

/** A file or directory this machine links into place rather than generates. */
const Link = v.strictObject({
  /** Where the file should live, in absolute or `~` form. */
  dest: filePath,
  /** What it should be a copy or link of. */
  target: filePath,
})

/** A profile linked to where its harness reads agent files. */
const LinkedAgent = v.strictObject({
  /** The `personalisation/` folder the agent runs on. */
  profile: nonEmpty,
  dest: filePath,
  target: filePath,
})

/** A profile named in its harness's config file, for one that skips links. */
const MountedAgent = v.strictObject({
  profile: nonEmpty,
  target: filePath,
  /** The harness config file that names the render. */
  mount: filePath,
})

const isMountedAgent = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && 'mount' in value

/**
 * A profile the harness offers as a subagent, named after the profile. A
 * union cannot carry a nested fault out of a branch, so `mount` picks the
 * branch the entry is read against, and the union only types it.
 */
const AgentLink = v.pipe(
  v.unknown(),
  v.rawCheck(({ dataset, addIssue }) => {
    const branch = isMountedAgent(dataset.value) ? MountedAgent : LinkedAgent
    for (const issue of v.safeParse(branch, dataset.value).issues ?? [])
      addIssue(issue)
  }),
  v.union([LinkedAgent, MountedAgent]),
)

/** A link into `skills/`, with rules only a skill link needs. */
const SkillLink = v.strictObject({
  dest: filePath,
  target: filePath,
  /** The skills this link takes, rather than every skill in `skills/`. */
  only: v.optional(v.array(nonEmpty)),
  /** A harness config file that must mount `dest`. */
  mount: v.optional(filePath),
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
  file: filePath,
})

const Harness = v.strictObject({
  /** The adapter that serves this entry. */
  adapter: v.optional(nonEmpty),
  /** False when this machine does not use the harness. */
  enabled: v.optional(v.boolean()),
  /** The `personalisation/` folder whose notes this harness renders. */
  profile: v.optional(nonEmpty),
  personalisation: v.optional(v.array(Link)),
  agents: v.optional(v.array(AgentLink)),
  skills: v.optional(Skills),
  /** Pinning settings for this harness. */
  mcp: v.optional(McpBlock),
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
          message: `${name}: the name must contain its adapter \`${adapter}\``,
        })
    }
  }),
  // Which notes a harness renders is a choice, so a harness that renders
  // any names its profile rather than falling back to one.
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return
    for (const [name, cfg] of Object.entries(dataset.value)) {
      if (cfg.personalisation && !cfg.profile)
        addIssue({
          message: `${name}: personalisation needs a \`profile\``,
        })
    }
  }),
  // A harness's adapter is its own name unless it says otherwise.
  v.transform(harnesses =>
    Object.fromEntries(
      Object.entries(harnesses).map(([name, cfg]) => [
        name,
        { ...cfg, adapter: cfg.adapter ?? name },
      ]),
    ),
  ),
)

/** Every path, file, or link an adapter wants from the settings file. */
export type AdaptersConfig = v.InferOutput<typeof Adapters>

/** One harness's slice of `config/adapters.yml`. */
export type HarnessConfig = AdaptersConfig[string]

/** `harness -> link list`, the shape the skill-link planner works over. */
export type HarnessLinks = Record<string, SkillLink[]>

/** Where a harness lists its model providers. */
export type ModelsConfig = v.InferOutput<typeof Models>

/** A file or directory this machine links into place rather than generates. */
export type AdapterLink = v.InferOutput<typeof Link>

/** A profile the harness offers as a subagent, named after the profile. */
export type AgentLink = v.InferOutput<typeof AgentLink>

/** A link into `skills/`, with rules only a skill link needs. */
export type SkillLink = v.InferOutput<typeof SkillLink>

/** Read every harness the file lists. */
export function parseAdaptersConfig(value: unknown): AdaptersConfig {
  return parseWith(WHERE, Adapters, value ?? {})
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
