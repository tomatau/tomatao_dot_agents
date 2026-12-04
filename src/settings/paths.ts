import { homedir } from 'node:os'
import { join } from 'node:path'

export const REPO = join(import.meta.dir, '..', '..')
export const PERSONALISATION_DIR = join(REPO, 'personalisation')
export const SKILLS_DIR = join(REPO, 'skills')
export const MCP_DIR = join(REPO, 'mcp')
/** Names last pinned, so a deleted source can still be cleaned up. */
export const MCP_STATE = join(MCP_DIR, '.state.json')
/** The stdio server a harness spawns for per-project memory. */
export const PROJECT_MEMORY_ENTRY = join(REPO, 'src/entries/project-memory.ts')
export const SEARCH_ENTRY = join(REPO, 'src/entries/search.ts')

export const HINDSIGHT_DIR = join(REPO, 'hindsight')
export const HINDSIGHT_ENV_LOCAL = join(HINDSIGHT_DIR, 'env.local')
export const HINDSIGHT_ENV_EXAMPLE = join(HINDSIGHT_DIR, 'env.example')
export const HINDSIGHT_WRAPPER = join(HINDSIGHT_DIR, 'hindsight-api.sh')
export const HINDSIGHT_LOGS_DIR = join(HINDSIGHT_DIR, 'logs')
export const HINDSIGHT_LOG_FILE = join(HINDSIGHT_LOGS_DIR, 'hindsight-api.log')
/** The bridge never prints to stdout — that is its JSON-RPC channel. */
export const BRIDGE_LOG_FILE = join(HINDSIGHT_LOGS_DIR, 'bridge.log')
export const HINDSIGHT_LABEL = 'io.hindsight.api'
export const HINDSIGHT_PLIST_NAME = `${HINDSIGHT_LABEL}.plist`
export const HINDSIGHT_PLIST_REPO = join(HINDSIGHT_DIR, HINDSIGHT_PLIST_NAME)

export const MODEL_ROUTER_DIR = join(REPO, 'model-router')
export const MODEL_ROUTER_WRAPPER = join(MODEL_ROUTER_DIR, 'model-router.sh')
export const MODEL_ROUTER_LOGS_DIR = join(MODEL_ROUTER_DIR, 'logs')
export const MODEL_ROUTER_LOG_FILE = join(MODEL_ROUTER_LOGS_DIR, 'gateway.log')
export const MODEL_ROUTER_LABEL = 'ai.respan.gateway'
export const MODEL_ROUTER_PLIST_NAME = `${MODEL_ROUTER_LABEL}.plist`
export const MODEL_ROUTER_PLIST_REPO = join(
  MODEL_ROUTER_DIR,
  MODEL_ROUTER_PLIST_NAME,
)
/** Generated and gitignored: what the gateway reads. */
export const MODEL_ROUTER_GATEWAY = join(MODEL_ROUTER_DIR, 'gateway.toml')

export function displayPath(path: string): string {
  const home = homedir()
  return path.startsWith(home) ? `~${path.slice(home.length)}` : path
}

export const VAULT_SYNC_CACHE = join(HINDSIGHT_DIR, '.sync-cache.json')

/**
 * One fidx database per index, so each keeps its own scope and can be rebuilt
 * or deleted alone. They stay out of the vault, so no derived copy of a note
 * is written into it.
 */
export const FIDX_DIR = join(REPO, 'fidx')
/** A uv tool the dotfiles install; harnesses need not have it on PATH. */
export const FIDX_BIN = join(homedir(), '.local/bin/fidx')

export function fidxDb(name: string): string {
  return join(FIDX_DIR, `${name}.db`)
}
