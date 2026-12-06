import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import { SEARCH_YML, configWhere, readConfigYaml, resolvePath } from './yaml'

export const SEARCH_WHERE = configWhere(SEARCH_YML)

const Index = v.strictObject({
  /** The fidx database to search. */
  db: v.pipe(nonEmpty, v.transform(resolvePath)),
  /** What the index holds, so an agent can pick the right one. */
  description: nonEmpty,
})

const Search = mapping(
  v.strictObject({
    indexes: v.nullish(mapping(v.record(v.string(), Index)), {}),
  }),
)

export type SearchIndex = v.InferOutput<typeof Index> & {
  /** What an agent passes to choose this index. */
  name: string
}

/**
 * The indexes declared in `raw`, each a name mapped to its database and
 * description. A database path follows `resolvePath`. Declaring none, in any
 * form, offers none.
 */
export function parseSearchIndexes(raw: unknown): SearchIndex[] {
  const { indexes } = parseWith(SEARCH_WHERE, Search, raw ?? {})
  return Object.entries(indexes).map(([name, index]) => ({ name, ...index }))
}

/** The indexes this machine offers agents. */
export function loadSearchIndexes(): SearchIndex[] {
  return parseSearchIndexes(readConfigYaml(SEARCH_YML))
}
