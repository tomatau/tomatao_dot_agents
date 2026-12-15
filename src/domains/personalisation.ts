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
  AgentProfile,
  RenderedFile,
  SourceFile,
} from '../adapters/types'
import type { Link } from '../lib/links'
import {
  loadAgentsAdapters,
  loadPersonalisationAdapters,
} from '../adapters/index'
import { parseFrontmatter } from '../lib/frontmatter'
import { requireString } from '../lib/parse'
import { loadDeclaredHarnesses } from '../settings/adapters'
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

export async function renderPersonalisation(): Promise<void> {
  const rendered: RenderedFile[] = []
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    rendered.push(...adapter.render(await listSources(profile)))
  }
  for (const { adapter, links } of await loadAgentsAdapters()) {
    for (const { profile, target } of links) {
      rendered.push({
        distPath: target,
        content: adapter.render(await agentProfile(profile)),
      })
    }
  }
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
    wanted: await wantedPersonalisationLinks(),
    ownedRoot: REPO,
  })
}

/** The links every harness wants, each from its own profile's notes. */
export async function wantedPersonalisationLinks(): Promise<Link[]> {
  const wanted: Link[] = []
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    wanted.push(...adapter.links(await listSources(profile)))
  }
  for (const { links } of await loadAgentsAdapters()) {
    wanted.push(...links)
  }
  return wanted
}
