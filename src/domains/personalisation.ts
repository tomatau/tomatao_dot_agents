import {
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import type {
  AgentMountAdapter,
  AgentProfile,
  MountedAgent,
  RenderedFile,
  SourceFile,
} from '../adapters/types'
import type { Link } from '../lib/links'
import {
  agentMountAdapter,
  loadAgentsAdapters,
  loadPersonalisationAdapters,
} from '../adapters/index'
import { parseFrontmatter } from '../lib/frontmatter'
import { requireString } from '../lib/parse'
import { loadAdaptersConfig, loadDeclaredHarnesses } from '../settings/adapters'
import { ADAPTERS_YML, configWhere } from '../settings/yaml'
import { PERSONALISATION_DIR, REPO } from '../settings/paths'
import { personalisationDestinations, reconcileLinks } from './reconcile'
import { staleRenders } from './stale-renders'

const FRONTMATTER = /^---\n[\s\S]*?\n---\n/

/** Every `.md` a profile's folder holds or links to, in render order. */
async function profileNotes(profile: string): Promise<string[]> {
  const dir = join(PERSONALISATION_DIR, profile)
  const files = (await readdir(dir)).filter(f => f.endsWith('.md')).sort()
  if (files.length === 0) {
    throw new Error(`no .md sources found in ${dir}`)
  }
  return files.map(file => join(dir, file))
}

/** The notes a profile renders: every `.md` its folder holds or links to. */
export async function listSources(profile: string): Promise<SourceFile[]> {
  const sources: SourceFile[] = []
  for (const path of await profileNotes(profile)) {
    const raw = await readFile(path, 'utf8')
    sources.push({
      name: basename(path, extname(path)),
      content: raw.replace(FRONTMATTER, '').trim(),
    })
  }
  return sources
}

/**
 * A profile run as a subagent. When to use it is a fact about the profile, so
 * it reads from its first note's `description` property.
 */
export async function agentProfile(profile: string): Promise<AgentProfile> {
  const [first] = await profileNotes(profile)
  const { frontmatter } = parseFrontmatter(
    first,
    await readFile(first, 'utf8'),
  )
  return {
    name: profile,
    description: requireString(first, frontmatter, 'description'),
    sources: await listSources(profile),
  }
}

export type SourceState = 'ok' | 'local' | 'broken-link' | 'foreign-file'

export interface SourceCheck {
  name: string
  path: string
  state: SourceState
}

/** Every note in every folder: `sources/` and each profile alike. */
export async function inspectSources(): Promise<SourceCheck[]> {
  const folders = (await readdir(PERSONALISATION_DIR, { withFileTypes: true }))
    .filter(e => e.isDirectory())
    .map(e => join(PERSONALISATION_DIR, e.name))
    .sort()
  const checks = await Promise.all(folders.map(inspectFolder))
  return checks.flat()
}

async function inspectFolder(dir: string): Promise<SourceCheck[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = entries
    .filter(e => e.name.endsWith('.md'))
    .sort((a, b) => a.name.localeCompare(b.name))
  return Promise.all(
    files.map(async entry => {
      const path = join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        try {
          await stat(path)
          return { name: entry.name, path, state: 'ok' }
        } catch {
          return { name: entry.name, path, state: 'broken-link' }
        }
      }
      // A real .md file checked into the repo is a deliberate local source.
      if (entry.isFile()) return { name: entry.name, path, state: 'local' }
      return { name: entry.name, path, state: 'foreign-file' }
    }),
  )
}

/** A source that says nothing decides nothing, so bootstrap asks for its content. */
export function isEmptySource({ content }: SourceFile): boolean {
  return content.trim().length === 0
}

/**
 * Every file `render` writes, by harness: its profile, then its subagents.
 * Doctor checks the same plan, so a new kind of render cannot skip it.
 */
export async function planRenders(): Promise<Record<string, RenderedFile[]>> {
  const plan: Record<string, RenderedFile[]> = {}
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    plan[adapter.name] = adapter.render(await listSources(profile))
  }
  for (const { adapter, links } of await loadAgentsAdapters()) {
    const files = (plan[adapter.name] ??= [])
    for (const { profile, target } of links) {
      files.push({
        distPath: target,
        content: adapter.render(await agentProfile(profile)),
      })
    }
  }
  return plan
}

export async function renderPersonalisation(): Promise<void> {
  const rendered = Object.values(await planRenders()).flat()
  for (const file of rendered) {
    await mkdir(dirname(file.distPath), { recursive: true })
    await writeFile(file.distPath, file.content)
    console.log(`rendered     ${file.distPath}`)
  }
  for (const path of await staleRenders(rendered.map(f => f.distPath))) {
    await rm(path)
    console.log(`removed      ${path}`)
  }
}

export async function linkPersonalisation(): Promise<void> {
  // A harness switched off here keeps its declaration but gives up its links,
  // so the file nothing renders any more does not stay wired up.
  await reconcileLinks({
    destinations: personalisationDestinations(await loadDeclaredHarnesses()),
    wanted: Object.values(await planPersonalisationLinks()).flat(),
    ownedRoot: REPO,
  })
  for (const { adapter, file, agent } of await agentMounts()) {
    console.log(`${(await adapter.apply(agent)).padEnd(13)}${file}`)
  }
}

/** A harness config file that must name one rendered subagent. */
export interface AgentMount {
  harness: string
  adapter: AgentMountAdapter
  file: string
  agent: MountedAgent
}

/** One mount for each subagent that names a config file in `mount:`. */
export async function agentMounts(): Promise<AgentMount[]> {
  const mounts: AgentMount[] = []
  for (const [harness, cfg] of Object.entries(await loadAdaptersConfig())) {
    for (const link of cfg.agents ?? []) {
      if (!('mount' in link)) continue
      const { profile, target, mount } = link
      const adapter = agentMountAdapter(cfg.adapter, mount)
      if (!adapter) {
        throw new Error(
          `${configWhere(ADAPTERS_YML)}: ${harness} agents: adapter \`${cfg.adapter}\` cannot mount subagents`,
        )
      }
      const { name, description } = await agentProfile(profile)
      mounts.push({
        harness,
        adapter,
        file: mount,
        agent: { name, description, file: target },
      })
    }
  }
  return mounts
}

/**
 * The links every harness wants, by harness: its profile's notes, then its
 * subagents. Doctor checks the same plan.
 */
export async function planPersonalisationLinks(): Promise<
  Record<string, Link[]>
> {
  const plan: Record<string, Link[]> = {}
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    plan[adapter.name] = adapter.links(await listSources(profile))
  }
  for (const { adapter, links } of await loadAgentsAdapters()) {
    const wanted = (plan[adapter.name] ??= [])
    for (const link of links) {
      if ('dest' in link) wanted.push({ dest: link.dest, target: link.target })
    }
  }
  return plan
}
