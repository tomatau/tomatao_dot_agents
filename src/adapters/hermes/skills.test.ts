import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { skills } from './skills'

const ours = '/home/.hermes/profiles/coder/agents-skills'
const theirs = '/elsewhere/skills'

let dir: string
let file: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'hermes-skills-'))
  file = join(dir, 'config.yaml')
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('mounting skills in a Hermes profile', () => {
  test('adds the directory, keeping comments and entries it was not asked for', async () => {
    // Arrange: a profile that already mounts someone else's skills.
    const profile = [
      '# The coder profile.',
      'model:',
      '  default: some-model # pinned',
      'skills:',
      '  external_dirs:',
      `    - ${theirs}`,
      '',
    ].join('\n')
    await writeFile(file, profile)

    // Act
    const state = await skills(file).apply(ours)

    // Assert: only our entry is new.
    expect(state).toBe('added')
    expect(await readFile(file, 'utf8')).toBe(`${profile}    - ${ours}\n`)
  })

  test('starts the list in a profile that mounts nothing yet', async () => {
    await writeFile(file, 'model:\n  default: some-model\n')

    await skills(file).apply(ours)

    expect(await skills(file).verify(ours)).toBe('ok')
  })

  test('reports what it would add, then leaves a converged file alone', async () => {
    await writeFile(file, 'skills:\n  external_dirs: []\n')

    expect(await skills(file).verify(ours)).toBe('missing')
    await skills(file).apply(ours)
    expect(await skills(file).apply(ours)).toBe('ok')
  })

  test('never creates a profile that does not exist', async () => {
    expect(await skills(file).apply(ours)).toBe('no-config')
    expect(await Bun.file(file).exists()).toBe(false)
  })
})
