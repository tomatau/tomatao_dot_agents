import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { ParseError } from 'jsonc-parser'
import { applyEdits, modify, parse } from 'jsonc-parser'

// jsonc-parser edits in place: comments, key order, and formatting survive.
const FORMAT = { insertSpaces: true, tabSize: 2 } as const

// Written values take sorted keys, the order chezmoi renders, so a managed
// file keeps one order whichever tool wrote it last.
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value === null || typeof value !== 'object') return value
  const record = value as Record<string, unknown>
  return Object.fromEntries(
    Object.keys(record)
      .sort()
      .map(key => [key, sortKeys(record[key])]),
  )
}

async function readText(file: string): Promise<string> {
  try {
    return await readFile(file, 'utf8')
  } catch {
    return ''
  }
}

/** The value at `path` in a JSON/JSONC file; `undefined` when either is absent. */
export async function readJsonc(
  file: string,
  path: string[],
): Promise<unknown> {
  const text = await readText(file)
  if (!text.trim()) return undefined
  const errors: ParseError[] = []
  const data = parse(text, errors, { allowTrailingComma: true })
  if (errors.length) throw new Error(`${file}: not valid JSON/JSONC`)
  return path.reduce<unknown>(
    (node, key) => (node as Record<string, unknown> | undefined)?.[key],
    data,
  )
}

/**
 * Set the value at `path`, or remove it when `value` is `undefined`, leaving
 * the rest of the file as written. Creates the file when it is absent.
 */
export async function editJsonc(
  file: string,
  path: string[],
  value: unknown,
): Promise<void> {
  const text = (await readText(file)) || '{}'
  const next = applyEdits(
    text,
    modify(text, path, sortKeys(value), { formattingOptions: FORMAT }),
  )
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, next)
}
