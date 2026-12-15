import type { AgentsAdapter } from '../types'
import { aggregate } from '../render'

/**
 * A Codex custom agent: the profile as its `developer_instructions`. A JSON
 * string is a valid TOML basic string, so each value is written as one.
 */
export const agents: AgentsAdapter = {
  name: 'codex',
  render({ name, description, sources }) {
    return [
      `name = ${JSON.stringify(name)}`,
      `description = ${JSON.stringify(description)}`,
      `developer_instructions = ${JSON.stringify(aggregate(sources))}`,
      '',
    ].join('\n')
  },
}
