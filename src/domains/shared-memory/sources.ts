import type { McpResolver, McpServer } from '../../lib/mcp'
import type { HindsightConfig } from '../../settings/hindsight'
import { requireString } from '../../lib/parse'
import { hindsightApiUrl, loadHindsightConfig } from '../../settings/hindsight'

/** How an MCP client reaches a bank, from `mcp/<id>.yml`. */
export interface BankEndpoint {
  /** Per-bank path, with `{bank}` standing in for the bank id. */
  path: string
}

const BANK = '{bank}'

/**
 * The Hindsight MCP tools that only read. A `read` bank is pinned with just
 * these where a harness can limit tools, so an agent can recall from it but
 * never write to it. A tool Hindsight adds later stays hidden until listed.
 */
const READ_TOOLS = [
  'get_bank',
  'get_document',
  'get_knowledge_base_tree',
  'get_knowledge_page',
  'get_memory',
  'get_mental_model',
  'get_operation',
  'list_directives',
  'list_documents',
  'list_memories',
  'list_mental_models',
  'list_operations',
  'list_tags',
  'recall',
  'reflect',
  'search_knowledge_base',
]

/** Read the endpoint settings, rejecting a file that cannot address a bank. */
export function parseEndpoint(
  where: string,
  raw: Record<string, unknown>,
): BankEndpoint {
  const path = requireString(where, raw, 'path')
  if (!path.includes(BANK)) {
    throw new Error(`${where}: \`path\` must contain "${BANK}"`)
  }
  return { path }
}

/** One MCP server per hindsight bank, named `<id>-<bank>`. */
export function bankServers(
  hindsight: HindsightConfig,
  id: string,
  endpoint: BankEndpoint,
): McpServer[] {
  const base = hindsightApiUrl(hindsight.url)
  return hindsight.banks.map(bank => ({
    name: `${id}-${bank.id}`,
    transport: {
      kind: 'http',
      url: `${base}${endpoint.path.replaceAll(BANK, bank.id)}`,
    },
    tools: bank.access === 'read' ? READ_TOOLS : undefined,
  }))
}

/** One MCP server per configured bank, for the memory shared across all repos. */
export const sharedMemorySource: McpResolver = async (id, where, raw) =>
  bankServers(await loadHindsightConfig(), id, parseEndpoint(where, raw))
