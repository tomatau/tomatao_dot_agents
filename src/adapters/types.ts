import type { Link } from '../lib/links'
import type { McpServer } from '../lib/mcp'

/** One personalisation source: a vault note, frontmatter stripped. */
export interface SourceFile {
  name: string
  content: string
}

export interface RenderedFile {
  distPath: string
  content: string
}

/** A profile offered as a subagent: its notes, and when to use it. */
export interface AgentProfile {
  name: string
  description: string
  sources: SourceFile[]
}

/** Writes a profile as one of the harness's subagent definitions. */
export interface AgentsAdapter {
  name: string
  render(agent: AgentProfile): string
}

export interface PersonalisationAdapter {
  name: string
  render(sources: SourceFile[]): RenderedFile[]
  links(sources: SourceFile[]): Link[]
}

export type McpState =
  | 'ok'
  | 'added'
  | 'updated'
  | 'stale'
  | 'missing'
  /** Pinned, but not as wanted: its transport or tools differ. */
  | 'outdated'
  | 'conflict'
  /** A harness config file that does not exist, which is never created. */
  | 'no-config'

export interface McpRow {
  name: string
  server: string
  state: McpState
  detail: string
}

/** How an adapter names its rows and errors; it never changes what is written. */
export interface AdapterLabel {
  /** The `config/adapters.yml` item the adapter serves. */
  label: string
}

/**
 * Converges one harness's MCP config. `managed` names every server this repo
 * owns; anything pinned outside that set is the user's and is left alone.
 */
export interface McpAdapter {
  name: string
  /** Converge the harness so exactly `desired` of the `managed` names are pinned. */
  apply(desired: McpServer[], managed: Set<string>): Promise<McpRow[]>
  /** Report the harness's current pins against `desired`, without writing. */
  verify(desired: McpServer[], managed: Set<string>): Promise<McpRow[]>
}

/** An OpenAI-compatible endpoint a harness lists as one provider. */
export interface ModelEndpoint {
  /** The provider id the harness lists it under. */
  name: string
  baseUrl: string
  /** The model ids it answers to, in order. */
  models: string[]
}

/** `outdated` is an entry that differs from the endpoint; `apply` rewrites it. */
export type ModelsState = 'ok' | 'added' | 'updated' | 'missing' | 'outdated'

export interface ModelsRow {
  name: string
  state: ModelsState
  /** The endpoint's provider id. */
  detail: string
}

/**
 * Converges one harness's entry for an endpoint. Every other provider in the
 * file is the user's and is left alone.
 */
export interface ModelsAdapter {
  name: string
  apply(endpoint: ModelEndpoint): Promise<ModelsRow>
  /** Report the harness's entry against `endpoint`, without writing. */
  verify(endpoint: ModelEndpoint): Promise<ModelsRow>
}

/** `no-config` is a harness config file that does not exist, which is never created. */
export type MountState = 'ok' | 'added' | 'missing' | 'no-config'

/**
 * Makes one harness config file mount skill directories. Entries it was not
 * asked for are the user's and are left alone.
 */
export interface SkillMountAdapter {
  name: string
  /** Add `dir` when the file does not mount it yet. */
  apply(dir: string): Promise<MountState>
  /** Report whether the file mounts `dir`, without writing. */
  verify(dir: string): Promise<MountState>
}

/** `conflict`: the file names the agent, but not as this repo renders it. */
export type AgentMountState = MountState | 'conflict'

/** A rendered subagent a harness config file must name. */
export interface MountedAgent {
  name: string
  description: string
  /** The rendered agent file. */
  file: string
}

/**
 * Makes one harness config file name a subagent. An entry that differs is
 * the user's to settle, so it is reported rather than rewritten.
 */
export interface AgentMountAdapter {
  name: string
  /** Add the agent when the file does not name it yet. */
  apply(agent: MountedAgent): Promise<AgentMountState>
  /** Report whether the file names the agent, without writing. */
  verify(agent: MountedAgent): Promise<AgentMountState>
}
