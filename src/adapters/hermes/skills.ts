import type { Document, YAMLSeq } from 'yaml'
import type { SkillMountAdapter } from '../types'
import { isSeq } from 'yaml'
import { readProfile, writeProfile } from './profile'

// A Hermes profile mounts read-only skill directories from
// `skills.external_dirs` in its `config.yaml`.
const EXTERNAL_DIRS = ['skills', 'external_dirs']

function mountedList(file: string, doc: Document): YAMLSeq | undefined {
  const mounted = doc.getIn(EXTERNAL_DIRS)
  if (mounted === undefined || isSeq(mounted)) return mounted
  throw new Error(`${file}: \`skills.external_dirs\` is not a list`)
}

function isMounted(file: string, doc: Document, dir: string): boolean {
  return (mountedList(file, doc)?.toJSON() ?? []).includes(dir)
}

export function skills(file: string): SkillMountAdapter {
  return {
    name: 'hermes',

    async apply(dir) {
      const doc = await readProfile(file)
      if (!doc) return 'no-config'
      if (isMounted(file, doc, dir)) return 'ok'
      const list = mountedList(file, doc)
      if (list) list.add(dir)
      else doc.setIn(EXTERNAL_DIRS, doc.createNode([dir]))
      await writeProfile(file, doc)
      return 'added'
    },

    async verify(dir) {
      const doc = await readProfile(file)
      if (!doc) return 'no-config'
      return isMounted(file, doc, dir) ? 'ok' : 'missing'
    },
  }
}
