import type { Row } from '../../lib/report'
import { checkFreshness } from '../../adapters/freshness'
import { loadPersonalisationAdapters } from '../../adapters/index'
import { checkLinks } from '../../lib/links'
import { displayPath } from '../../settings/paths'
import { agentMounts, inspectSources, listSources } from '../personalisation'

export async function personalisationSourceRows(): Promise<Row[]> {
  return (await inspectSources()).map(c => ({
    state: c.state,
    detail: displayPath(c.path),
  }))
}

export async function renderRows(): Promise<Row[]> {
  const rows: Row[] = []
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    for (const check of await checkFreshness(
      adapter,
      await listSources(profile),
    )) {
      rows.push({
        name: check.name,
        state: check.state,
        detail: displayPath(check.distPath),
      })
    }
  }
  return rows
}

export async function personalisationLinkRows(): Promise<Row[]> {
  const rows: Row[] = []
  for (const { adapter, profile } of await loadPersonalisationAdapters()) {
    const links = adapter.links(await listSources(profile))
    for (const check of await checkLinks({ links })) {
      rows.push({
        name: adapter.name,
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
