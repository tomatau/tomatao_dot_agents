import { appendFile } from 'node:fs/promises'
import type {
  AgentMountAdapter,
  AgentMountState,
  AgentsAdapter,
  MountedAgent,
} from '../types'
import { readToml } from '../../lib/toml'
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

/** The part of `config.toml` that names custom agents. */
interface CodexConfig {
  agents?: Record<string, { config_file?: unknown; description?: unknown }>
}

const BARE_KEY = /^[\w-]+$/

/** `undefined` when the file does not exist: a missing one is never created. */
async function readConfig(file: string): Promise<CodexConfig | undefined> {
  return (await readToml(file)) as CodexConfig | undefined
}

function mountState(config: CodexConfig, agent: MountedAgent): AgentMountState {
  const entry = config.agents?.[agent.name]
  if (!entry) return 'missing'
  return entry.config_file === agent.file &&
    entry.description === agent.description
    ? 'ok'
    : 'conflict'
}

function agentTable({ name, file, description }: MountedAgent): string {
  const key = BARE_KEY.test(name) ? name : JSON.stringify(name)
  return [
    `[agents.${key}]`,
    `config_file = ${JSON.stringify(file)}`,
    `description = ${JSON.stringify(description)}`,
    '',
  ].join('\n')
}

/**
 * Codex skips agent files linked into its `agents/` folder, so its
 * `config.toml` names the render instead. The file is the user's, so a new
 * table is appended and nothing already there is rewritten.
 */
export function mount(file: string): AgentMountAdapter {
  return {
    name: 'codex',

    async apply(agent) {
      const config = await readConfig(file)
      if (!config) return 'no-config'
      const state = mountState(config, agent)
      if (state !== 'missing') return state
      await appendFile(file, `\n${agentTable(agent)}`)
      return 'added'
    },

    async verify(agent) {
      const config = await readConfig(file)
      return config ? mountState(config, agent) : 'no-config'
    },
  }
}
