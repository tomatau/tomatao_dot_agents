import type { AgentsAdapter } from '../types'
import { aggregate } from '../render'

/**
 * A Vibe custom subagent: the model spawns it by its file name, so the name
 * is not written. A JSON string is a valid TOML basic string, so each value
 * is written as one.
 */
export const agents: AgentsAdapter = {
  name: 'vibe',
  render({ description, sources }) {
    return [
      'agent_type = "subagent"',
      `description = ${JSON.stringify(description)}`,
      `instructions = ${JSON.stringify(aggregate(sources))}`,
      '',
    ].join('\n')
  },
}
