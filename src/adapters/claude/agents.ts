import type { AgentsAdapter } from '../types'
import { aggregate } from '../render'

/**
 * A Claude Code subagent: frontmatter, then the profile as its system prompt.
 * `omitClaudeMd` keeps the user's CLAUDE.md out, so the profile is the agent's
 * only personalisation.
 */
export const agents: AgentsAdapter = {
  name: 'claude',
  render({ name, description, sources }) {
    const frontmatter = Bun.YAML.stringify(
      { name, description, omitClaudeMd: true },
      null,
      2,
    )
    return `---\n${frontmatter.trimEnd()}\n---\n\n${aggregate(sources)}`
  },
}
