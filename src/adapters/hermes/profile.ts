import { readFile, writeFile } from 'node:fs/promises'
import type { Document } from 'yaml'
import { parseDocument } from 'yaml'

// 0 never folds a long line, so only the edited entries show in a diff.
const KEEP_LINES = { lineWidth: 0 }

// A Hermes profile's `config.yaml` may be tracked in another repository, so it
// is edited in place: comments and order survive. A profile that does not
// exist reads as `undefined`, and is never created.
export async function readProfile(file: string): Promise<Document | undefined> {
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

export async function writeProfile(file: string, doc: Document): Promise<void> {
  await writeFile(file, doc.toString(KEEP_LINES))
}
