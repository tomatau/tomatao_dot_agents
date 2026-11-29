import { readFile, writeFile } from 'node:fs/promises'
import type { Document, YAMLSeq } from 'yaml'
import type { SkillMountAdapter } from '../types'
import { isSeq, parseDocument } from 'yaml'

const EXTERNAL_DIRS = ['skills', 'external_dirs']
// 0 never folds a long line, so only the added entries show in a diff.
const KEEP_LINES = { lineWidth: 0 }

// A Hermes profile mounts read-only skill directories from
// `skills.external_dirs` in its `config.yaml`. The file may be tracked in
// another repository, so it is edited in place: comments and order survive.
async function readProfile(file: string): Promise<Document | undefined> {
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch {
    return undefined
  }
  const doc = parseDocument(text)
  if (doc.errors.length) throw new Error(`${file}: not valid YAML`)
  return doc
}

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
      await writeFile(file, doc.toString(KEEP_LINES))
      return 'added'
    },

    async verify(dir) {
      const doc = await readProfile(file)
      if (!doc) return 'no-config'
      return isMounted(file, doc, dir) ? 'ok' : 'missing'
    },
  }
}
