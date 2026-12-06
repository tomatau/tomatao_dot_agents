import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import { ADAPTERS_YML, configWhere, resolvePath } from './yaml'

/**
 * Where a harness keeps its MCP configuration: a CLI scope, a CLI home, or a
 * file we converge. Exactly one, so a harness can never be told nothing or two
 * contradictory things.
 */
export type McpTarget = { scope: string } | { home: string } | { file: string }

const WHERE = configWhere(ADAPTERS_YML)
const TARGETS = ['scope', 'home', 'file'] as const

/** Settings for pinning MCP servers into one harness. */
export type McpConfig = McpTarget & {
  /** Ids of the MCP sources to pin here; see `src/entries/kinds.ts`. */
  enable?: string[]
}

/** Each target, and the ids to pin here when the block declares none of a kind. */
const Block = mapping(
  v.strictObject({
    scope: v.optional(nonEmpty),
    home: v.optional(nonEmpty),
    file: v.optional(nonEmpty),
    enable: v.optional(v.array(v.string()), []),
  }),
)

const Target = v.pipe(
  Block,
  // A union says only that the shape is wrong, so the one target it found is
  // named here, and a block naming two says which two.
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return
    const found = TARGETS.filter(key => dataset.value[key] !== undefined)
    if (found.length !== 1)
      addIssue({
        message:
          'needs exactly one of `scope`, `home`, or `file`' +
          (found.length ? ` (found ${found.join(', ')})` : ''),
      })
  }),
  v.transform(mcp => {
    const [key] = TARGETS.filter(k => mcp[k] !== undefined)
    const target = mcp[key]!
    return {
      [key]: key === 'scope' ? target : resolvePath(target),
      enable: mcp.enable,
    } as McpConfig
  }),
)

/** Read one harness's `mcp:` block, rejecting a shape no adapter could use. */
export function parseMcpConfig(harness: string, raw: unknown): McpConfig {
  return parseWith(`${WHERE}: ${harness} mcp`, Target, raw)
}

/** The one target a harness was configured with, when the adapter needs it. */
export function mcpTarget(
  harness: string,
  cfg: McpConfig,
  key: (typeof TARGETS)[number],
): string {
  const value = (cfg as Record<string, unknown>)[key]
  if (typeof value !== 'string' || !value) {
    throw new Error(`${WHERE}: ${harness} mcp needs \`${key}\``)
  }
  return value
}
