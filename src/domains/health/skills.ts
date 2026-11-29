import type { Row, Section } from '../../lib/report'
import { loadAdaptersConfig } from '../../settings/adapters'
import { SKILLS_DIR, displayPath } from '../../settings/paths'
import {
  checkSkillLinks,
  inspectSkills,
  listSkills,
  planSkillLinks,
  skillLinks,
  skillMounts,
} from '../skills'

export async function skillSourceRows(): Promise<Row[]> {
  return (await inspectSkills()).map(c => ({
    state: c.state,
    detail: displayPath(c.path),
  }))
}

export async function skillLinkRows(): Promise<Row[]> {
  const plan = planSkillLinks({
    config: skillLinks(await loadAdaptersConfig()),
    skills: await listSkills(),
  })
  const rows: Row[] = []
  for (const [name, links] of Object.entries(plan)) {
    for (const check of await checkSkillLinks({ links })) {
      rows.push({
        name,
        state: check.state,
        detail: displayPath(check.link.dest),
      })
    }
  }
  return rows
}

export async function skillMountRows(): Promise<Row[]> {
  return Promise.all(
    skillMounts(await loadAdaptersConfig()).map(async m => ({
      name: m.harness,
      state: await m.adapter.verify(m.dir),
      detail: displayPath(m.file),
    })),
  )
}

export function nativeSection(harnesses: string[]): Section {
  return {
    title: 'skills (native)',
    rows: harnesses.map(name => ({
      name,
      state: 'native',
      detail: `${displayPath(SKILLS_DIR)} (discovered directly)`,
    })),
    informational: true,
  }
}
