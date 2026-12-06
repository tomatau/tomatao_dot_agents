import { describe, expect, spyOn, test } from 'bun:test'
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseAdaptersConfig } from '../settings/adapters'
import {
  checkSkillLinks,
  listSkills,
  planSkillLinks,
  reconcileSkillLinks,
  skillLinks,
  skillMounts,
} from './skills'

test('links around a skill another tool installed, leaving it in place', async () => {
  const root = await mkdtemp(join(tmpdir(), 'skill-links-'))
  const output = spyOn(console, 'log').mockImplementation(() => {})
  try {
    // Arrange: a harness holding its own copy of one skill and none of the other.
    const repo = join(root, 'repo')
    const harness = join(root, 'harness')
    const theirs = {
      dest: join(harness, 'theirs'),
      target: join(repo, 'theirs'),
    }
    const ours = { dest: join(harness, 'ours'), target: join(repo, 'ours') }
    const theirCopy = 'installed by another tool'
    await mkdir(theirs.dest, { recursive: true })
    await writeFile(join(theirs.dest, 'SKILL.md'), theirCopy)

    // Act
    await reconcileSkillLinks({
      destinations: [harness],
      planned: [theirs, ours],
      ownedRoot: repo,
    })

    // Assert: their copy is untouched and reported, and ours is linked.
    const states = await checkSkillLinks({ links: [theirs, ours] })
    expect(states.map(check => check.state)).toEqual(['external', 'ok'])
    expect(await readFile(join(theirs.dest, 'SKILL.md'), 'utf8')).toBe(
      theirCopy,
    )
  } finally {
    output.mockRestore()
    await rm(root, { recursive: true, force: true })
  }
})

test('discovers skill directories through symlink chains', async () => {
  const root = await mkdtemp(join(tmpdir(), 'skill-discovery-'))
  try {
    await mkdir(join(root, 'real'))
    await writeFile(join(root, 'file'), 'not a skill')
    await symlink('real', join(root, 'linked'))
    await symlink('linked', join(root, 'chained'))
    await symlink('missing', join(root, 'broken'))

    expect(await listSkills(root)).toEqual(['chained', 'linked', 'real'])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

describe('a harness that takes only some skills', () => {
  const base = { dest: '/harness/skills', target: '/repo/skills' }
  const planFor = (only: string[]) =>
    planSkillLinks({
      config: skillLinks(
        parseAdaptersConfig({
          'hermes-coder': { skills: [{ ...base, only }] },
        }),
      ),
      skills: ['a11y-specs', 'rex', 'testing-standard'],
    })

  test('links only the skills it names', () => {
    expect(planFor(['a11y-specs', 'testing-standard'])).toEqual({
      'hermes-coder': [
        {
          dest: '/harness/skills/a11y-specs',
          target: '/repo/skills/a11y-specs',
        },
        {
          dest: '/harness/skills/testing-standard',
          target: '/repo/skills/testing-standard',
        },
      ],
    })
  })

  test('rejects a skill that skills/ does not hold', () => {
    expect(() => planFor(['code-review'])).toThrow(
      'config/adapters[.local].yml: hermes-coder skills: no skill `code-review` in skills/',
    )
  })
})

describe('a harness that mounts its skills', () => {
  // Each harness is served by the adapter it is named after.
  const mountsFor = (harness: string) =>
    skillMounts(
      parseAdaptersConfig({
        [harness]: {
          skills: [
            {
              dest: '/profile/agents-skills/',
              target: '/repo/skills',
              mount: '/profile/config.yaml',
            },
          ],
        },
      }),
    )

  test('names the file that mounts each linked directory', () => {
    const [mount] = mountsFor('hermes')

    expect(mount.adapter.name).toBe('hermes')
    expect(mount).toMatchObject({
      harness: 'hermes',
      file: '/profile/config.yaml',
      dir: '/profile/agents-skills',
    })
  })

  test('rejects an adapter that cannot mount skills', () => {
    expect(() => mountsFor('claude')).toThrow(
      'config/adapters[.local].yml: claude skills: adapter `claude` cannot mount skills',
    )
  })
})
