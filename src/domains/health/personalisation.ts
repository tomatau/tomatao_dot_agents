import { readFile } from 'node:fs/promises'
import type { RenderedFile } from '../../adapters/types'
import type { Row } from '../../lib/report'
import { checkLinks } from '../../lib/links'
import { displayPath } from '../../settings/paths'
import {
  agentMounts,
  inspectSources,
  planPersonalisationLinks,
  planRenders,
} from '../personalisation'

export async function personalisationSourceRows(): Promise<Row[]> {
  return (await inspectSources()).map(c => ({
    state: c.state,
    detail: displayPath(c.path),
  }))
}

// Compares what `render` would write with the committed dist file.
async function freshness(
  file: RenderedFile,
): Promise<'fresh' | 'stale' | 'missing'> {
  try {
    return (await readFile(file.distPath, 'utf8')) === file.content
      ? 'fresh'
      : 'stale'
  } catch {
    return 'missing'
  }
}

export async function renderRows(): Promise<Row[]> {
  const rows: Row[] = []
  for (const [harness, files] of Object.entries(await planRenders())) {
    for (const file of files) {
      rows.push({
        name: harness,
        state: await freshness(file),
        detail: displayPath(file.distPath),
      })
    }
  }
  return rows
}

export async function personalisationLinkRows(): Promise<Row[]> {
  const plan = await planPersonalisationLinks()
  const rows: Row[] = []
  for (const [harness, links] of Object.entries(plan)) {
    for (const check of await checkLinks({ links })) {
      rows.push({
        name: harness,
        state: check.state,
        detail: displayPath(check.link.dest),
      })
    }
  }
  return rows
}

export async function agentMountRows(): Promise<Row[]> {
  return Promise.all(
    (await agentMounts()).map(async m => ({
      name: m.harness,
      state: await m.adapter.verify(m.agent),
      detail: displayPath(m.file),
    })),
  )
}
