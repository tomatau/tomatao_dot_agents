import type {
  AdapterLink,
  AgentLink,
  HarnessConfig,
  ModelsConfig,
} from '../settings/adapters'
import type {
  AdapterLabel,
  AgentMountAdapter,
  AgentsAdapter,
  McpAdapter,
  ModelsAdapter,
  PersonalisationAdapter,
  SkillMountAdapter,
} from './types'
import { loadAdaptersConfig } from '../settings/adapters'
import { ADAPTERS_YML, configWhere } from '../settings/yaml'
import { mcp as antigravityMcp } from './antigravity/mcp'
import { personalisation as antigravity } from './antigravity/personalisation'
import { agents as claudeAgents } from './claude/agents'
import { mcp as claudeMcp } from './claude/mcp'
import { personalisation as claude } from './claude/personalisation'
import {
  agents as codexAgents,
  mount as codexAgentMount,
} from './codex/agents'
import { mcp as codexMcp } from './codex/mcp'
import { personalisation as codex } from './codex/personalisation'
import { mcp as cursorMcp } from './cursor/mcp'
import { personalisation as cursor } from './cursor/personalisation'
import { mcp as hermesMcp } from './hermes/mcp'
import { skills as hermesSkills } from './hermes/skills'
import { mcp as opencodeMcp } from './opencode/mcp'
import { personalisation as opencode } from './opencode/personalisation'
import { mcp as piMcp } from './pi/mcp'
import { models as piModels } from './pi/models'
import { personalisation as pi } from './pi/personalisation'
import { agents as vibeAgents } from './vibe/agents'
import { mcp as vibeMcp } from './vibe/mcp'
import { personalisation as vibe } from './vibe/personalisation'
import { mcp as warpMcp } from './warp/mcp'
import { personalisation as warp } from './warp/personalisation'
import { mcp as zedMcp } from './zed/mcp'
import { models as zedModels } from './zed/models'
import { personalisation as zed } from './zed/personalisation'

const PERSONALISATION: Record<
  string,
  (links: AdapterLink[]) => PersonalisationAdapter
> = { antigravity, claude, codex, opencode, zed, cursor, warp, pi, vibe }

/** A harness's personalisation adapter, with the profile whose notes it renders. */
export interface HarnessPersonalisation {
  adapter: PersonalisationAdapter
  profile: string
}

export async function loadPersonalisationAdapters(): Promise<
  HarnessPersonalisation[]
> {
  const config = await loadAdaptersConfig()
  return Object.entries(PERSONALISATION).flatMap(([name, adapter]) => {
    const cfg = config[name]
    return cfg?.personalisation && cfg.profile
      ? [{ adapter: adapter(cfg.personalisation), profile: cfg.profile }]
      : []
  })
}

const AGENTS: Record<string, AgentsAdapter> = {
  claude: claudeAgents,
  codex: codexAgents,
  vibe: vibeAgents,
}

/** A harness's subagent adapter, with the profiles it offers. */
export interface HarnessAgents {
  adapter: AgentsAdapter
  links: AgentLink[]
}

export async function loadAgentsAdapters(): Promise<HarnessAgents[]> {
  const config = await loadAdaptersConfig()
  return Object.entries(config)
    .filter(([, cfg]) => cfg.agents != null)
    .map(([name, cfg]) => ({
      adapter: agentsAdapter(name, cfg),
      links: cfg.agents!,
    }))
}

function agentsAdapter(name: string, cfg: HarnessConfig) {
  const found = AGENTS[cfg.adapter]
  if (found) return found
  throw new Error(
    `${configWhere(ADAPTERS_YML)}: ${name} agents: adapter \`${cfg.adapter}\` cannot define subagents`,
  )
}

const MCP: Record<
  string,
  (cfg: NonNullable<HarnessConfig['mcp']>, label: AdapterLabel) => McpAdapter
> = {
  antigravity: antigravityMcp,
  claude: claudeMcp,
  codex: codexMcp,
  opencode: opencodeMcp,
  zed: zedMcp,
  cursor: cursorMcp,
  hermes: hermesMcp,
  vibe: vibeMcp,
  warp: warpMcp,
  pi: piMcp,
}

/** A harness's MCP adapter, with the source ids it opted in to. */
export interface HarnessMcp {
  adapter: McpAdapter
  enable: string[]
}

/** MCP adapters for the harnesses whose `adapters.yml` carries an `mcp:` block. */
export async function loadMcpAdapters(): Promise<HarnessMcp[]> {
  const config = await loadAdaptersConfig()
  return Object.entries(config)
    .filter(([, cfg]) => cfg.mcp != null)
    .map(([name, cfg]) => ({
      adapter: mcpAdapter(name, cfg)(cfg.mcp!, { label: name }),
      enable: cfg.mcp!.enable ?? [],
    }))
}

function mcpAdapter(name: string, cfg: HarnessConfig) {
  const found = MCP[cfg.adapter]
  if (found) return found
  throw new Error(
    `${configWhere(ADAPTERS_YML)}: ${name} mcp: adapter \`${cfg.adapter}\` cannot pin MCP servers`,
  )
}

const MODELS: Record<
  string,
  (cfg: ModelsConfig, label: AdapterLabel) => ModelsAdapter
> = {
  pi: piModels,
  zed: zedModels,
}

/** Models adapters for the harnesses whose `adapters.yml` carries a `models:` block. */
export async function loadModelsAdapters(): Promise<ModelsAdapter[]> {
  const config = await loadAdaptersConfig()
  return Object.entries(config)
    .filter(([, cfg]) => cfg.models != null)
    .map(([name, cfg]) =>
      modelsAdapter(name, cfg)(cfg.models!, { label: name }),
    )
}

function modelsAdapter(name: string, cfg: HarnessConfig) {
  const found = MODELS[cfg.adapter]
  if (found) return found
  throw new Error(
    `${configWhere(ADAPTERS_YML)}: ${name} models: adapter \`${cfg.adapter}\` cannot list model providers`,
  )
}

const AGENT_MOUNTS: Record<string, (file: string) => AgentMountAdapter> = {
  codex: codexAgentMount,
}

/** `adapter`'s mount for one config file, if the adapter mounts subagents. */
export function agentMountAdapter(
  adapter: string,
  file: string,
): AgentMountAdapter | undefined {
  return AGENT_MOUNTS[adapter]?.(file)
}

const SKILL_MOUNTS: Record<string, (file: string) => SkillMountAdapter> = {
  hermes: hermesSkills,
}

/** `adapter`'s mount for one config file, if the adapter mounts skills. */
export function skillMountAdapter(
  adapter: string,
  file: string,
): SkillMountAdapter | undefined {
  return SKILL_MOUNTS[adapter]?.(file)
}
