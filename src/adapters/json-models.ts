import type { ModelEndpoint, ModelsAdapter, ModelsState } from './types'
import { editJsonc, readJsonc } from '../lib/jsonc-file'

/** The harness-specific half of a JSON/JSONC-file models adapter. */
export interface JsonModels {
  name: string
  /** Absolute path to the harness's config file. */
  file: string
  /** Property path to the endpoint's entry, e.g. `['providers', name]`. */
  key: (endpoint: ModelEndpoint) => string[]
  /** The entry stored at `key`. */
  entry: (endpoint: ModelEndpoint) => Record<string, unknown>
}

/** What a read can find; `apply` reports what it did about each. */
type Found = Extract<ModelsState, 'ok' | 'missing' | 'outdated'>

const APPLIED: Record<Found, ModelsState> = {
  ok: 'ok',
  missing: 'added',
  outdated: 'updated',
}

/** Build a `ModelsAdapter` that converges one entry in a harness's config file. */
export function jsonModelsAdapter(cfg: JsonModels): ModelsAdapter {
  async function check(endpoint: ModelEndpoint) {
    const wanted = cfg.entry(endpoint)
    const found = await readJsonc(cfg.file, cfg.key(endpoint))
    const state: Found =
      found === undefined
        ? 'missing'
        : Bun.deepEquals(found, wanted)
          ? 'ok'
          : 'outdated'
    return { wanted, state }
  }

  const row = (endpoint: ModelEndpoint, state: ModelsState) => ({
    name: cfg.name,
    state,
    detail: endpoint.name,
  })

  return {
    name: cfg.name,

    async verify(endpoint) {
      return row(endpoint, (await check(endpoint)).state)
    },

    async apply(endpoint) {
      const { wanted, state } = await check(endpoint)
      if (state !== 'ok') await editJsonc(cfg.file, cfg.key(endpoint), wanted)
      return row(endpoint, APPLIED[state])
    },
  }
}
