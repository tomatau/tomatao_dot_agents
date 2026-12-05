import type { ModelsConfig } from '../../settings/adapters'
import type { AdapterLabel, ModelsAdapter } from '../types'
import { jsonModelsAdapter } from '../json-models'

// Zed reads custom providers from `language_models.openai_compatible` in
// `~/.config/zed/settings.json`. Each model needs a context window; 128k is
// the size pi assumes when it is not told.
const CONTEXT_WINDOW = 128_000

export function models(
  { file }: ModelsConfig,
  { label }: AdapterLabel,
): ModelsAdapter {
  return jsonModelsAdapter({
    name: label,
    file,
    key: endpoint => ['language_models', 'openai_compatible', endpoint.name],
    entry: endpoint => ({
      api_url: endpoint.baseUrl,
      available_models: endpoint.models.map(name => ({
        name,
        max_tokens: CONTEXT_WINDOW,
      })),
    }),
  })
}
