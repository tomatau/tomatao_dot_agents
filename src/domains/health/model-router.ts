import type { Row } from '../../lib/report'
import { loadModelsAdapters } from '../../adapters/index'
import { loadModelRouterConfig } from '../../settings/model-router'
import { routerEndpoint } from '../model-router/endpoint'

// Read-only equivalent of `just model-router wire` — reports whether each
// opted-in harness lists the router as it stands.
export async function routerProviderRows(): Promise<Row[]> {
  const adapters = await loadModelsAdapters()
  if (adapters.length === 0) return []
  const endpoint = routerEndpoint(loadModelRouterConfig())
  return Promise.all(adapters.map(adapter => adapter.verify(endpoint)))
}
