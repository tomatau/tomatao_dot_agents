import { describe, expect, test } from 'bun:test'
import { agents } from './agents'

const worker = {
  name: 'worker',
  description: 'A coding worker. Use "worker" only when asked.',
  sources: [{ name: 'Worker', content: '# Worker\n\nSay "done" when done.\n' }],
}

describe('rendering a profile as a Vibe subagent', () => {
  test('writes a subagent file with the profile as its instructions', () => {
    const toml = Bun.TOML.parse(agents.render(worker))

    expect(toml).toEqual({
      agent_type: 'subagent',
      description: worker.description,
      instructions: expect.stringContaining('Say "done" when done.'),
    })
  })
})
