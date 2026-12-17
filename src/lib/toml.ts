import { readFile } from 'node:fs/promises'

/**
 * A harness's TOML config, parsed. `undefined` when the file does not exist,
 * so the caller decides whether a missing file is an error.
 */
export async function readToml(file: string): Promise<unknown> {
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch {
    return undefined
  }
  try {
    return Bun.TOML.parse(text)
  } catch (cause) {
    throw new Error(`${file}: not valid TOML`, { cause })
  }
}
